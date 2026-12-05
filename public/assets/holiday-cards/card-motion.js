(function initHolidayCards(){
 const displays=document.querySelectorAll('.holiday-card-display');
 // Only an actual preview canvas owns a flight controller.
 function createSantaFlight(scene){
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const overlay=document.createElement('div');overlay.className='santa-flight-overlay';overlay.setAttribute('aria-hidden','true');overlay.hidden=true;
  const team=document.createElement('div');team.className='santa-flight-team';
  const art=document.createElement('img');art.alt='';art.draggable=false;
  team.append(art);overlay.append(team);scene.append(overlay);
  let animation=null,shake=null,active=null,completion=null,serial=0,direction=1,loaded=false,resizeTimer;
  const viewport=()=>{const rect=scene.getBoundingClientRect();return {w:rect.width,h:rect.height,left:rect.left,top:rect.top}};
  const width=()=>team.offsetWidth;
  const pose=(x,y,angle=0,sx=1,sy=1)=>'translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) rotate('+angle+'deg) scale('+sx+','+sy+')';
  const frame=(x,y,angle=0,sx=1,sy=1,opacity=1,offset)=>({transform:pose(x,y,angle,sx,sy),opacity,...(offset===undefined?{}:{offset})});
  function stop(){
   serial++;if(animation){animation.cancel();animation=null}
   if(shake){shake.cancel();shake=null}
   overlay.querySelectorAll('.santa-flight-spark,.santa-impact-flash').forEach(effect=>effect.remove());
  }
  function play(frames,duration,easing,done){
   if(animation)animation.cancel();
   const id=serial;
   animation=team.animate(frames,{duration,easing,fill:'both'});
   animation.onfinish=()=>{if(id===serial&&done)done()};
  }
  function fly(){
   if(!loaded||reduced.matches||active)return;
   const {w,h}=viewport(),s=width(),height=s/3;
   const left=direction===1?-s-30:w+30,right=direction===1?w+30:-s-30;
   art.style.setProperty('--santa-direction',direction);
   const top=Math.max(12,h*.13),low=Math.max(top+16,Math.min(h*.61,h-height-18));
   const mid=left+(right-left)*.5;
   play([frame(left,top,0,1,1,1,0),frame(left+(right-left)*.12,top-4,-direction*6,1,1,1,.12),frame(mid,low,direction*9,1,1,1,.5),frame(left+(right-left)*.82,top+13,-direction*8,1,1,1,.82),frame(right,top+5,0,1,1,1,1)],8200,'linear',()=>{direction*=-1;fly()});
  }
  function burst(x,y,size){
   const flash=document.createElement('span');flash.className='santa-impact-flash';
   flash.style.left=x+'px';flash.style.top=y+'px';flash.style.setProperty('--impact-size',size+'px');
   overlay.append(flash);flash.addEventListener('animationend',()=>flash.remove(),{once:true});
   for(let i=0;i<9;i++){
    const spark=document.createElement('span');spark.className='santa-flight-spark';spark.textContent=i%3===0?'✧':'✦';
    const theta=i*Math.PI*2/9,r=40+(i%3)*20;
    spark.style.left=x+'px';spark.style.top=y+'px';
    spark.style.setProperty('--spark-x',Math.cos(theta)*r+'px');spark.style.setProperty('--spark-y',Math.sin(theta)*r+'px');
    overlay.append(spark);spark.addEventListener('animationend',()=>spark.remove(),{once:true});
   }
  }
  function crash(stage,target,onImpact,onComplete){
   active=stage;completion=onComplete;
   if(!loaded||reduced.matches){finish();return}
   const current=team.getBoundingClientRect(),{w,h,left,top}=viewport(),s=width(),height=s/3;
   stop();overlay.hidden=false;overlay.classList.toggle('is-crashing',true);
   // The destination is the measured OUTSIDE of the partially opened cover,
   // not either inside page. Work exclusively in canvas-local coordinates.
   const targetLeft=target.left-left,center=targetLeft+target.width/2;
   const currentCenter=current.left-left+current.width/2;
   const visible=current.width&&current.right>left&&current.left<left+w;
   if(visible)direction=currentCenter<center?1:-1;
   const touchX=Math.max(25,Math.min(w-25,targetLeft+target.width*(direction===1?.16:.84)));
   const touchY=Math.max(height*.76+8,Math.min(h-height*.76-30,target.top-top+target.height*.43));
   art.style.setProperty('--santa-direction',direction);
   const anchorX=(scale)=>touchX-s/2-direction*(s*scale/2-5);
   const impactY=touchY-height/2;
   const impact=(scale,stretch,y=impactY,opacity=1,offset)=>frame(anchorX(scale),y,0,scale,stretch,opacity,offset);
   const currentX=current.left-left;
   const approaching=visible&&(direction===1?currentX+s<touchX:currentX>touchX);
   const startX=approaching?currentX:(direction===1?-s:w);
   const startY=approaching?Math.max(-height,Math.min(h,current.top-top)):Math.max(0,impactY-110);
   const approachX=anchorX(1)-direction*Math.min(155,s*.34);
   play([frame(startX,startY,0,1,1,1,0),frame(approachX,Math.max(0,impactY-14),-direction*3,1,1,1,.60),impact(1,1,impactY,1,1)],740,'cubic-bezier(.35,.02,.78,.85)',()=>{
    onImpact();
    burst(touchX,touchY,Math.min(190,height*1.6));
    shake=stage.animate([{transform:'translateX(0)'},{transform:'translateX('+direction*6+'px)'},{transform:'translateX('+(-direction*3)+'px)'},{transform:'translateX(0)'}],{duration:210,easing:'ease-out'});
    // A sudden, hard stop: squash against the cover and stay stuck there.
    // Unlike a springy recoil, the nose stays on the wall through the hold.
    play([impact(1,1,impactY,1,0),impact(.22,1.48,impactY,1,.065),impact(.30,1.40,impactY,1,.16),impact(.30,1.40,impactY,1,1)],1150,'linear',()=>{
     // The compressed team peels down the same vertical line, initially
     // barely moving, then speeding up under gravity before the floor.
     const floor=Math.max(impactY,h-height*(1+1.14)/2-12);
     play([impact(.30,1.40,impactY,1,0),impact(.31,1.38,Math.min(floor,impactY+8),1,.18),impact(.33,1.34,impactY+(floor-impactY)*.23,1,.48),impact(.35,1.28,impactY+(floor-impactY)*.70,1,.79),impact(.38,1.14,floor,1,1)],3100,'linear',()=>{
      // Settle visibly at the bottom before fading away.
      const groundedY=h-height*(1+.83)/2-8;
      const groundedX=Math.max(8-s*(1-.57)/2,Math.min(w-s*(1+.57)/2-8,anchorX(.57)));
      play([impact(.38,1.14,floor,1,0),frame(groundedX,groundedY,0,.57,.83,1,.13),frame(groundedX,groundedY,0,.57,.83,1,.55),frame(groundedX,groundedY+6,0,.57,.83,0,1)],1400,'linear',finish);
     });
    });
   });
  }
  // Opening is resumed only after the team has completed the slide and landing.
  // A preference change / resize can safely finish it rather than leave it stuck.
  function finish(){stop();overlay.hidden=true;overlay.classList.toggle('is-crashing',false);const done=completion;completion=null;done?.()}
  function reset(){stop();active=null;completion=null;overlay.classList.toggle('is-crashing',false);overlay.hidden=reduced.matches||!loaded;fly()}
  art.addEventListener('load',()=>{loaded=true;if(!active)reset()});
  art.addEventListener('error',()=>{loaded=false;if(completion)finish();overlay.hidden=true});
  const preferenceChanged=()=>{if(completion)finish();else if(active){stop();overlay.hidden=true}else reset()};
  if(reduced.addEventListener)reduced.addEventListener('change',preferenceChanged);
  let previousSize=viewport();
  const resize=()=>{const next=viewport();if(next.w===previousSize.w&&next.h===previousSize.h)return;previousSize=next;clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(completion)finish();else if(active){stop();overlay.hidden=true}else reset()},180)};
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(scene);else window.addEventListener('resize',resize);
  art.src='/assets/holiday-cards/santa-sleigh.webp?v=2';
  return {begin:crash,canAnimate:()=>loaded&&!reduced.matches,reset,pause(stage){stop();active=stage;completion=null;overlay.hidden=true}};

 }
 displays.forEach(display=>{
  const stage=display.querySelector('.holiday-card-stage'), cover=stage.querySelector('.holiday-card-cover');
  const front=stage.querySelector('.holiday-card-front'),left=stage.querySelector('.holiday-card-left'),right=stage.querySelector('.holiday-card-right');
  const button=display.querySelector('.open-button');
  const scene=display.closest?.('.holiday-scene');
  const newYear=()=>stage.dataset?.theme==='new-year';
  const motion=scene&&!newYear()&&typeof window!=='undefined'&&window.matchMedia&&typeof Element!=='undefined'&&Element.prototype.animate?createSantaFlight(scene):null;
  const book=stage.querySelector('.holiday-book');
  let open=false,opening=false,drag=null,suppressClickUntil=0,tiltX=-4,tiltY=-18;
  function applyTilt(){if(book?.style){book.style.setProperty('--tilt-x',tiltX+'deg');book.style.setProperty('--tilt-y',tiltY+'deg')}}
  const reducedMotion=()=>typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  cover.addEventListener('pointerdown',event=>{if(open||opening||reducedMotion()||event.button!==0)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,rx:tiltX,ry:tiltY,moved:false}});
  cover.addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.id)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<7)return;if(!drag.moved){drag.moved=true;cover.setPointerCapture?.(event.pointerId);book?.classList.add('is-tilting')}event.preventDefault?.();tiltX=Math.max(-24,Math.min(24,drag.rx-dy*.25));tiltY=Math.max(-45,Math.min(45,drag.ry+dx*.32));applyTilt()});
  const stopDrag=event=>{if(!drag||event.pointerId!==drag.id)return;if(drag.moved){suppressClickUntil=Date.now()+400;book?.classList.remove('is-tilting')}drag=null};
  cover.addEventListener('pointerup',stopDrag);cover.addEventListener('pointercancel',stopDrag);cover.addEventListener('lostpointercapture',stopDrag);
  function showState(next){
   opening=false;open=next;
   if(!open){tiltX=-4;tiltY=-18;applyTilt()}
   stage.classList.toggle('is-impact',false);stage.classList.toggle('is-opening',false);stage.classList.toggle('is-open',open);
   front.inert=open;front.setAttribute('aria-hidden',String(open));
   left.inert=!open;left.setAttribute('aria-hidden',String(!open));
   right.inert=!open;right.setAttribute('aria-hidden',String(!open));
   button.setAttribute('aria-expanded',String(open));button.removeAttribute?.('aria-busy');button.textContent=open?'Close card':'Open card';
  }
  function startOpening(){
   if(newYear()||!motion?.canAnimate()){motion?.pause(stage);showState(true);return}
   opening=true;button.textContent='Cancel opening';button.setAttribute('aria-busy','true');
   // Measure the real projected outside face at the precise 42-degree stopping
   // angle, without displaying an intermediate frame. Then animate to it.
   stage.classList.toggle('is-measuring',true);stage.classList.toggle('is-opening',true);
   const target=front.getBoundingClientRect();
   stage.classList.toggle('is-opening',false);void stage.offsetWidth;
   stage.classList.toggle('is-measuring',false);void stage.offsetWidth;
   stage.classList.toggle('is-opening',true);
   motion.begin(stage,target,()=>{if(opening){stage.classList.toggle('is-impact',true);}},()=>{if(opening)showState(true)});
  }
  function toggleCard(){
   if(open||opening){if(!newYear())motion?.reset();showState(false)}
   else startOpening();
  }
  button.addEventListener('click',toggleCard);
  stage.addEventListener('cardthemechange',()=>{
   if(newYear())motion?.pause(stage);
   else motion?.reset();
   showState(false);
   if(stage.scrollLeft)stage.scrollLeft=0;
  });
  cover.addEventListener('click',()=>{if(!open&&!opening&&Date.now()>=suppressClickUntil)startOpening()});
  stage.addEventListener('keydown',event=>{if(event.target!==stage)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleCard()}else if(event.key==='Escape'&&(open||opening)){event.preventDefault();toggleCard()}});
  stage.querySelectorAll('img').forEach(img=>{img.draggable=false;img.addEventListener('dragstart',event=>event.preventDefault())});
 });
})();
