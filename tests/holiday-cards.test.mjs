import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import {test} from 'node:test';
import worker from '../worker.mjs';
import {cleanupHolidayCards} from '../lib/holiday-card-payments.mjs';

const origin='https://www.pixelshroomstudio.com';
const root='/holiday-cards';

function model() {
 const sqlite=new DatabaseSync(':memory:',{enableForeignKeyConstraints:true});
 sqlite.exec(readFileSync(new URL('../migrations/campaign/0008_holiday_cards.sql',import.meta.url),'utf8'));
 const env={
  STRIPE_SECRET_KEY:'sk_test_mock',
  STRIPE_HOLIDAY_WEBHOOK_SECRET:'whsec_test_mock',
  CAMPAIGN_DB:{
   prepare(sql){
    return {bind(...values){
     const statement=sqlite.prepare(sql);
     const args=values.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);
     return {first:async()=>statement.get(...args),run:async()=>statement.run(...args),
      all:async()=>({results:statement.all(...args)})};
    }};
   },
   async batch(statements){
    sqlite.exec('BEGIN');
    try {
     const results=[];
     for (const statement of statements) results.push(await statement.run());
     sqlite.exec('COMMIT');
     return results;
    } catch(error) {
     sqlite.exec('ROLLBACK');
     throw error;
    }
   }
  }
 };
 return {sqlite,env,request:(path,init)=>worker.fetch(new Request(origin+path,init),env)};
}

test('studio sells exactly one USD 2.95 card and fulfills only verified payments', async t=>{
 const {sqlite,env,request}=model();
 t.after(()=>sqlite.close());
 let session, checkoutBody, stripeCalls=0;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.ok(url.startsWith('https://api.stripe.com/v1/checkout/sessions'));
  stripeCalls++;
  if (options.method==='POST') {
   checkoutBody=options.body;
   session={
    id:'cs_test_pixelshroomholidaycard',
    livemode:false,
    url:'https://checkout.stripe.com/c/pay/cs_test_pixelshroomholidaycard',
    status:'open',payment_status:'unpaid',mode:'payment',currency:'usd',amount_total:295,
    metadata:{purpose:checkoutBody.get('metadata[purpose]'),draft:checkoutBody.get('metadata[draft]')}
   };
  }
  return Response.json(session);
 });
 const page=await request(root);
 assert.equal(page.status,200);
 const html=await page.text();
 assert.match(html,/Continue to Stripe · \$2\.95/);
 assert.doesNotMatch(html,/class="corner bottom"/);
 assert.match(html,/Enchanted Christmas Village Under Aurora Lights/);
 assert.match(html,/\/assets\/holiday-cards\/aurora-village-thumb.webp/);
 for (const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(script[1]);

 const data=new FormData();
 for (const [name,value] of Object.entries({theme:'aurora-village',greeting:'Merry Christmas!',recipient:'Alex',sender:'Loren'})) data.set(name,value);
 const photo=new Uint8Array(1100000);
 photo.set([82,73,70,70,195,169,0,0,87,69,66,80]);
 photo[photo.length-1]=123;
 data.set('photo',new File([photo],'front.webp',{type:'image/webp'}));

 assert.equal((await request(root+'/checkout',{method:'POST',body:data,headers:{Origin:'https://unrelated.example'}})).status,403);
 assert.equal(stripeCalls,0);
 const started=await request(root+'/checkout',{method:'POST',body:data,headers:{Origin:origin}});
 assert.equal(started.status,201);
 assert.deepEqual(await started.json(),{url:session.url});
 assert.equal(checkoutBody.get('line_items[0][quantity]'),'1');
 assert.equal(checkoutBody.get('line_items[0][price_data][unit_amount]'),'295');
 assert.equal(checkoutBody.get('line_items[0][price_data][currency]'),'usd');
 assert.equal(checkoutBody.get('mode'),'payment');
 assert.equal(checkoutBody.get('success_url'),origin+root+'?session_id={CHECKOUT_SESSION_ID}');
 assert.equal(sqlite.prepare('SELECT count(*) n FROM holiday_card_photo_parts').get().n,3);
 assert.equal(sqlite.prepare('SELECT card_token FROM holiday_cards').get().card_token,null);
 const finish=root+'/checkout/result?session_id='+session.id;
 assert.equal((await request(finish)).status,409);
 assert.equal((await request(root+'/card/'+session.metadata.draft)).status,404);
 assert.equal((await request(root+'/checkout/resume?draft='+session.metadata.draft)).status,200);

 session.status='complete';
 session.payment_status='paid';
 const signedBody=JSON.stringify({type:'checkout.session.completed',data:{object:session}});
 const stamp=Math.floor(Date.now()/1000);
 const signature=createHmac('sha256',env.STRIPE_HOLIDAY_WEBHOOK_SECRET).update(stamp+'.'+signedBody).digest('hex');
 const event=root+'/stripe-webhook';
 assert.equal((await request(event,{method:'POST',body:signedBody})).status,400);
 assert.equal(sqlite.prepare('SELECT card_token FROM holiday_cards').get().card_token,null);
 session.amount_total=294;
 assert.equal((await request(finish)).status,404);
 session.amount_total=295;
 const signed=()=>request(event,{method:'POST',body:signedBody,headers:{'Stripe-Signature':'t='+stamp+',v1='+signature}});
 assert.equal((await signed()).status,200);
 const first=await (await request(finish)).json();
 assert.match(first.path,/\/holiday-cards\/card\/[a-f0-9]{64}$/);
 assert.equal((await signed()).status,200);
 assert.deepEqual(await (await request(finish)).json(),first);

 const shared=await (await request(first.path)).text();
 assert.match(shared,/To: Alex/);
 assert.match(shared,/From: Loren/);
 assert.match(shared,/Merry Christmas!/);
 assert.doesNotMatch(shared,/class="corner bottom"/);
 const image=await request(first.path+'/photo');
 assert.equal(image.status,200);
 assert.equal(image.headers.get('Content-Type'),'image/webp');
 assert.deepEqual(new Uint8Array(await image.arrayBuffer()),photo);
 await cleanupHolidayCards(env,first.expiresAt);
 assert.equal((await request(first.path)).status,404);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM holiday_card_photo_parts').get().n,0);
});

test('card preview is usable before payments are configured', async () => {
 const response=await worker.fetch(new Request(origin+root),{});
 assert.equal(response.status,200);
 const html=await response.text();
 assert.match(html,/id="save" disabled/);
 assert.match(html,/Paid sharing is being set up/);
 assert.match(html,/id="full-preview"/);
});
