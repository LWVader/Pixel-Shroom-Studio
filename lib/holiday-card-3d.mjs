/*
 * Holiday Card 3D — folded greeting-card adaptation.
 * Reference: uploaded Card(1).js / Card_1.js and style(1).css / style_1.css.
 * Their 350 × 490 card footprint is retained (5:7 portrait), but the
 * collectible flip becomes a left-edge hinge. Nothing in NFT-BUILD is changed.
 */
export const CARD_3D_CSS = `
.holiday-card-display{width:100%;max-width:700px;margin-inline:auto}
.holiday-card-stage{position:relative;perspective:1200px;width:100%;max-width:700px;padding:10px 0;touch-action:pan-y;outline-offset:5px}
.holiday-book{position:relative;width:min(350px,100%);aspect-ratio:5/7;margin-inline:auto;transform-style:preserve-3d;transform:rotateX(var(--tilt-x,-4deg)) rotateY(var(--tilt-y,-18deg));transition:width .65s ease,margin-left .65s ease,margin-right .65s ease,transform .55s ease}
.holiday-card-stage.is-open .holiday-book{width:min(350px,50%);margin-left:50%;margin-right:0;transform:none}
.holiday-card-cover{position:absolute;inset:0;transform-origin:left center;transform:rotateY(0deg);transform-style:preserve-3d;transition:transform .8s cubic-bezier(.22,.8,.25,1);z-index:3;cursor:pointer}
.holiday-card-stage.is-opening .holiday-book{transform:none}
.holiday-card-stage.is-opening .holiday-card-cover{transform:rotateY(-42deg);transition:transform 740ms cubic-bezier(.35,.02,.78,.85);cursor:default}
.holiday-card-stage.is-impact .holiday-card-cover{transform:rotateY(-42deg);transition:none}
.holiday-card-stage.is-measuring .holiday-book,.holiday-card-stage.is-measuring .holiday-card-cover{transition:none!important}
.holiday-card-stage.is-open .holiday-card-cover{transform:rotateY(-180deg);cursor:default}
.holiday-card-face,.holiday-card-right{position:absolute;inset:0;min-width:0;min-height:0;border-radius:20px;overflow:hidden;box-shadow:0 6px 14px #18372d21}
.holiday-card-face{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.holiday-card-front{transform:translateZ(6px)}
.holiday-card-left{transform:rotateY(180deg) translateZ(6px)}
.holiday-card-right{z-index:1;transform:translateZ(-8px);border-radius:0 12px 12px 0}
.holiday-card-stage .card{position:relative;width:100%;height:100%;min-height:0;max-height:none;aspect-ratio:auto;margin:0;padding:0;border-radius:20px;box-shadow:none;transform:none}
.holiday-card-stage .card-cover{padding:8% 7%;gap:0;border:2px solid #e9c46a66;box-shadow:inset 0 0 0 2px #d7b76b77}
.holiday-card-stage .card-cover .card-content{padding:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;min-height:0}
.holiday-card-stage .card-cover{
  --cover-frame-inset:5%;
  --cover-inner-line-inset:5px;
  --cover-art-inset:calc(var(--cover-frame-inset) + var(--cover-inner-line-inset) + 2px);
}
.holiday-card-stage .card-border{inset:var(--cover-frame-inset);border-radius:8px}
.holiday-card-stage .card-border:after{inset:var(--cover-inner-line-inset)}
.holiday-card-stage .card-cover .corner{font-size:clamp(20px,3vw,32px);inset:auto}
.holiday-card-stage .card-cover .corner.top{top:8%;left:8%}
.holiday-card-stage .card-cover .ornament{font-size:clamp(1.9rem,4vw,3.7rem);margin-bottom:10%;color:#f2d293}
.holiday-card-stage .card-cover .card-kicker{font-size:clamp(9px,1.2vw,12px);letter-spacing:.15em;margin:0 0 10px}
.holiday-card-stage .card-cover h2{font-size:clamp(1.65rem,3.1vw,2.85rem);line-height:1.06;margin:0 0 8px}
.holiday-card-stage .card-cover .rule{width:62%;margin:7px auto}
.holiday-card-stage .card-cover .front-art{position:absolute;inset:var(--cover-art-inset);width:calc(100% - var(--cover-art-inset) * 2);height:calc(100% - var(--cover-art-inset) * 2);max-height:none;object-fit:contain;object-position:center;border-radius:4px;margin:0;border:0;box-shadow:none;z-index:0;background:#08171d}
.holiday-card-stage .card-cover:has(.front-art:not([hidden])) .card-content{justify-content:flex-end;padding:0 4% 3%;z-index:2}
.holiday-card-stage .card-cover:has(.front-art:not([hidden])){background:#08171d}
.holiday-card-stage .card-cover:has(.front-art:not([hidden])) :is(.sparkles,.corner.top){display:none}
.holiday-card-stage .card-cover:has(.front-art:not([hidden])):before{inset:var(--cover-art-inset);border-radius:4px;mix-blend-mode:normal;background:linear-gradient(180deg,transparent 66%,#08171d20 78%,#08171dc9 100%)}
.holiday-card-stage .card-cover:has(.front-art:not([hidden])) .ornament,.holiday-card-stage .card-cover:has(.front-art:not([hidden])) .card-kicker,.holiday-card-stage .card-cover:has(.front-art:not([hidden])) .cover-label,.holiday-card-stage .card-cover:has(.front-art:not([hidden])) .rule{display:none}
.holiday-card-stage .card-cover:has(.front-art:not([hidden])) h2{font-size:clamp(1.4rem,2.4vw,2.1rem);margin:0 0 4px;text-shadow:0 2px 9px #000}
.holiday-card-stage .card-cover:has(.front-art:not([hidden])) .card-footer{position:relative;z-index:2}
.holiday-card-stage .card-cover:has(.card-photo:not([hidden])) .ornament{font-size:32px;margin:0 0 5px}
.holiday-card-stage .card-footer{margin:8px 0 2px;font-size:9px;letter-spacing:.15em;text-transform:uppercase}
.holiday-card-stage .card-cover .cover-label{font-size:11px;letter-spacing:.16em;color:#edcf95;margin:8px 0 0;font-weight:700}
.holiday-card-stage .card-cover.ruby{background:radial-gradient(ellipse at top,#d84948,#b3202f 58%,#5e101d)}
.swatch.ruby{background:#b3202f}
.holiday-card-inside-left,.holiday-card-inside-right{height:100%;background:#fff4dc;color:#3f382f;position:relative;display:flex;flex-direction:column;justify-content:center;text-align:center;padding:10% 9%;overflow:hidden}
.holiday-card-inside-left{
  border-radius:12px 0 0 12px;
  border:1px solid #c8a369;
  isolation:isolate;
  background:
    radial-gradient(ellipse at 15% 18%,#b51b393b 0,transparent 36%),
    radial-gradient(ellipse at 96% 62%,#147c6638 0,transparent 47%),
    radial-gradient(ellipse at 50% 33%,#172f3e,#08171e 81%);
}
.holiday-light-rain{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.holiday-light-track{
  position:absolute;
  top:0;
  left:var(--light-x);
  height:100%;
  width:var(--bulb-width);
  transform:translateY(var(--rest-y));
  animation:holiday-lights-fall var(--fall-time) linear var(--fall-delay) infinite;
  animation-play-state:paused;
}
.holiday-card-stage.is-open .holiday-light-track{animation-play-state:running}
.holiday-light-track::before{
  content:"";
  position:absolute;
  top:0;
  left:50%;
  transform:translateX(-50%);
  width:2px;
  height:var(--trail-length);
  border-radius:999px;
  background:linear-gradient(transparent,rgb(var(--light-rgb) / .5));
  box-shadow:0 1px 6px rgb(var(--light-rgb) / .38);
}
.holiday-light-bulb{
  position:absolute;
  top:var(--trail-length);
  left:0;
  width:100%;
  height:calc(var(--bulb-width) * 1.6);
  border-radius:28% 28% 48% 48% / 22% 22% 67% 67%;
  background:
    radial-gradient(ellipse at 34% 29%,#fff8e7 0%,#fff8e790 12%,transparent 38%),
    radial-gradient(ellipse at 49% 60%,rgb(var(--light-rgb)) 25%,rgb(var(--light-rgb) / .62) 79%,#effbff 100%);
  box-shadow:inset 0 0 2px #fff8ea,0 0 6px rgb(var(--light-rgb)),0 0 14px rgb(var(--light-rgb) / .64);
}
.holiday-light-bulb::before{
  content:"";
  position:absolute;
  width:70%;
  height:25%;
  bottom:96%;
  left:15%;
  border-radius:2px 2px 0 0;
  background:linear-gradient(90deg,#102821,#56806b 35%,#19352a 70%,#102821);
  box-shadow:0 1px 1px #0007;
}
@keyframes holiday-lights-fall{
  0%{transform:translateY(-30%);opacity:0}
  15%{opacity:.8}
  76%{opacity:.8}
  100%{transform:translateY(104%);opacity:0}
}
.holiday-card-inside-left > :is(.inside-medallion,h3,.inside-caption){position:relative;z-index:1}
@media(prefers-reduced-motion:reduce){
  .holiday-light-track{animation:none;opacity:.62}
}
.holiday-card-inside-left:after{content:"";position:absolute;inset:6%;border:1px solid #e9c48080;pointer-events:none;z-index:2}
.holiday-card-inside-left .inside-medallion{
  width:38%;
  aspect-ratio:1;
  border-radius:50%;
  display:grid;
  place-items:center;
  align-self:center;
  background:radial-gradient(circle at 30% 22%,#e1f7e9,#9cd2b4 47%,#53947c 77%,#275b4f);
  box-shadow:inset 0 0 0 2px #d8f1dc,inset 0 0 0 5px #477f69,0 4px 12px #03161980;
  margin-bottom:15%;
}
.inside-tree{position:relative;width:54%;height:66%;filter:drop-shadow(0 2px 2px #153a2f80)}
.inside-tree::before{
  content:"";
  position:absolute;
  inset:16% 0 0;
  clip-path:polygon(50% 0,72% 33%,64% 33%,83% 62%,73% 62%,100% 89%,59% 89%,59% 100%,41% 100%,41% 89%,0 89%,27% 62%,17% 62%,36% 33%,28% 33%);
  background:
    radial-gradient(circle at 44% 30%,#ffd479 0 4%,transparent 5%),
    radial-gradient(circle at 65% 49%,#df404e 0 4%,transparent 5%),
    radial-gradient(circle at 32% 59%,#ffdc79 0 4%,transparent 5%),
    radial-gradient(circle at 63% 74%,#84deff 0 4%,transparent 5%),
    radial-gradient(circle at 39% 77%,#ed4a54 0 4%,transparent 5%),
    linear-gradient(125deg,#39966b,#073e2d 72%,#69472b 91%);
}
.inside-tree::after{
  content:"";
  position:absolute;
  inset:0 35% 75%;
  background:#ffe2a0;
  clip-path:polygon(50% 0,62% 36%,100% 37%,70% 60%,80% 100%,50% 76%,19% 100%,30% 60%,0 37%,38% 36%);
}
.holiday-card-inside-left h3{font:italic 1.3rem/1.22 Georgia,serif;color:#fff0ce;text-shadow:0 2px 6px #030a10,0 0 14px #030a10;margin:0 0 10%}
.holiday-card-inside-left .inside-caption{font-size:10px;letter-spacing:.15em;text-transform:uppercase;color:#f2d095;text-shadow:0 1px 5px #030a10}
.holiday-card-inside-right{border-radius:0 12px 12px 0;background:linear-gradient(90deg,#e2cd9c 0%,#fff4dc 7%,#fff9ec 78%,#f6e9cf 100%);border:1px solid #ddc69b;align-items:center;padding:8% 9%}
.holiday-card-inside-right:after{content:"";position:absolute;inset:5%;border:1px solid #c4a16a66;pointer-events:none}
.holiday-card-inside-right .note-content{position:relative;z-index:1;max-height:100%;width:100%;overflow-y:auto;scrollbar-width:thin;overflow-wrap:anywhere}
.holiday-card-inside-right .note-title{font:italic clamp(1.45rem,2.8vw,2rem)/1.08 Georgia,serif;color:#285140;letter-spacing:-.03em;margin:0 0 10px}
.holiday-card-inside-right .recipient,.holiday-card-inside-right .sender{font:italic clamp(.8rem,1.4vw,1rem)/1.35 Georgia,serif;color:#92662e;margin:8px 0}
.holiday-card-inside-right .greeting{font:clamp(.8rem,1.45vw,1.05rem)/1.43 Georgia,serif;color:#353d32;margin:8px 0;white-space:pre-wrap}
.holiday-card-inside-right .rule{width:55%;margin:8px auto;color:#ad864c}
.holiday-card-inside-right .rule:before,.holiday-card-inside-right .rule:after{background:#bca06e}
.holiday-card-stage[data-theme=snow] .note-title{color:#315975}
.holiday-card-stage[data-theme=gold] .note-title{color:#76502b}
.holiday-card-stage[data-theme=ruby] .note-title{color:#b3202f}
.holiday-card-ground{height:16px;width:min(350px,75%);background:radial-gradient(ellipse,#27382b44,transparent 72%);margin:4px auto 0;pointer-events:none}
.holiday-card-tools{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:6px 0 8px}
.holiday-card-tools button{border:1px solid #b6c4b4;background:#fffdf6;border-radius:7px;padding:9px 15px;font-size:14px;font-weight:700;color:#214b3c;min-height:44px}
.holiday-card-tools .open-button{background:#214b3c;color:#fff9e8;border-color:#214b3c}
.holiday-card-tools .open-button:hover{background:#143b2d;color:#fff9e8}
.hero-art .holiday-card-stage .card{transform:none}
.hero-art .floating-label{position:static;width:max-content;margin:4px auto}
.viewer{max-width:800px}
.viewer .holiday-card-stage{margin:12px 0}
.preview .holiday-card-stage{margin:4px 0}
.themes{grid-template-columns:repeat(4,1fr)}
@media(min-width:801px){.editor-grid{gap:30px}.hero{gap:28px}}
/* At phone widths, the front still hinges; the open note remains full size
   instead of squeezing two miniature pages into the screen. */
@media(max-width:600px){
 .holiday-card-stage{overflow:hidden;padding:10px 3px}
 .holiday-card-stage.is-open .holiday-book{width:min(350px,100%);margin-inline:auto}
 .holiday-card-stage .card-cover h2{font-size:clamp(1.65rem,8.5vw,2.6rem)}
 .holiday-card-inside-right .note-title{font-size:clamp(1.6rem,6vw,2rem)}
 .holiday-card-inside-right .greeting{font-size:clamp(.9rem,4vw,1.05rem)}
 .holiday-card-inside-right .recipient,.holiday-card-inside-right .sender{font-size:.95rem}
 .themes{grid-template-columns:repeat(2,1fr)}
}
/* The sleigh is a decorative, canvas-local layer. */
.santa-flight-overlay{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;isolation:isolate}
.santa-flight-overlay.is-crashing{z-index:5}
.santa-flight-team{position:absolute;z-index:1;top:0;left:0;width:clamp(155px,38cqw,470px);aspect-ratio:3/1;will-change:transform,opacity}
.santa-flight-team img{width:100%;height:100%;object-fit:contain;display:block;filter:none;transform:scaleX(var(--santa-direction,1));user-select:none}
.santa-impact-flash{position:absolute;z-index:0;width:var(--impact-size);height:var(--impact-size);pointer-events:none;background:#fffdf3;clip-path:polygon(50% 0%,58% 25%,78% 9%,76% 36%,100% 30%,84% 50%,100% 70%,74% 67%,79% 92%,58% 76%,50% 100%,40% 76%,18% 93%,23% 66%,0% 72%,16% 50%,0% 28%,24% 34%,20% 8%,41% 25%);animation:santa-impact-flash .42s ease-out both}
@keyframes santa-impact-flash{0%{opacity:0;transform:translate(-50%,-50%) scale(.12)}10%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}35%{opacity:.9;transform:translate(-50%,-50%) scale(.92)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.36)}}
.santa-flight-spark{position:absolute;z-index:2;font-size:clamp(17px,2.2vw,30px);color:#ffda72;text-shadow:0 1px 3px #854d18,0 0 12px #fff9b2;line-height:1;animation:santa-spark-burst .75s ease-out both}
@keyframes santa-spark-burst{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}17%{opacity:1}100%{opacity:0;transform:translate(var(--spark-x),var(--spark-y)) rotate(160deg) scale(.2)}}
@media(max-width:600px){.santa-flight-team{width:clamp(145px,60cqw,300px)}}

/* Restored dimensional shell, rounded corners, gold trim and interactive tilt. */
.holiday-card-depth{position:absolute;inset:0;border-radius:20px;background:linear-gradient(130deg,#f2d9a0 0%,#95632f 24%,#e7c487 55%,#785025 100%);transform:translateZ(var(--layer));pointer-events:none}
.holiday-card-stage .holiday-card-cover{touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-user-drag:none}
.holiday-book.is-tilting{transition:none;cursor:grabbing}
.holiday-card-stage .card-cover{border:3px solid #e9c46a;box-shadow:inset 0 0 0 2px #72462177,inset 0 0 28px #0a17154a}
.holiday-card-stage .card-cover:before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(125deg,#fff8 0%,#fff1 18%,transparent 40%,#ffde8b12 70%,transparent 90%);mix-blend-mode:soft-light}

.holiday-scene{position:relative;isolation:isolate;overflow:hidden;container-type:inline-size;min-height:max(640px,calc(100svh - 100px));width:100%;display:grid;place-items:center;background:#254e6b;padding:48px 22px 24px;color:#f8f4e8}
.winter-art,.winter-snowfall{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1}
.winter-art{object-fit:cover;object-position:right center;user-select:none}
.winter-snowfall{background-image:radial-gradient(circle,#fff 1.5px,transparent 2.5px),radial-gradient(circle,#fff9 1px,transparent 2px),radial-gradient(circle,#fff8 2px,transparent 3.6px);background-size:91px 127px,151px 199px,233px 271px;animation:winter-drift 22s linear infinite;opacity:.35}
@keyframes winter-drift{from{background-position:0 0,27px 35px,84px 12px}to{background-position:91px 381px,-124px 433px,317px 554px}}
.holiday-scene .holiday-card-display{position:relative;z-index:1;max-width:760px}
.holiday-scene .holiday-card-stage{margin-inline:auto;max-width:700px}
.holiday-scene .holiday-card-ground{background:radial-gradient(ellipse,#091b2d88,transparent 72%);height:23px}
.holiday-scene .holiday-card-tools{position:relative;z-index:7}
.holiday-scene .holiday-card-tools .open-button{background:#f7e5b4;color:#213e3a;border:1px solid #fff1d1;box-shadow:0 4px 16px #102b4566;padding-inline:24px}
.holiday-scene .holiday-card-tools .open-button:hover{background:#fff0ce}
@media(max-width:600px){
 .holiday-scene{padding:30px 12px 18px;min-height:max(575px,calc(100svh - 100px))}
 .holiday-scene .winter-art{width:100%;height:100%}
 .holiday-scene .holiday-card-stage{padding:15px 11px;overflow:visible}
 .holiday-scene .holiday-card-stage .holiday-book{width:min(350px,92%)}
 .holiday-scene .holiday-card-stage.is-open .holiday-book{width:min(350px,92%);margin-inline:auto}
}
@media(prefers-reduced-motion:reduce){.winter-snowfall{animation:none}.holiday-book{transform:none!important}}
@media(prefers-reduced-motion:reduce){.holiday-book,.holiday-card-cover{transition:none!important}.santa-flight-overlay{display:none!important}}
`;
const WINTER_SCENE = '<img class="winter-art" src="/assets/holiday-cards/winter-wonderland.webp" alt="" aria-hidden="true" draggable="false">';

const lightColors = ['255 65 75','74 244 148','68 170 255','255 186 71','235 83 218','89 238 240'];
const lightTracks = Array.from({length:24}, (_, index) => {
  const column = 3 + index * 4;
  const restY = 4 + (index * 37) % 80;
  const bulbWidth = 5 + (index % 4) * 1.2;
  const trailLength = 18 + (index * 11) % 55;
  const fallTime = 2.9 + ((index * 17) % 23) / 10;
  const delay = -fallTime * ((index * 11) % 24) / 24;
  const style = [
    '--light-x:' + column + '%',
    '--rest-y:' + restY + '%',
    '--bulb-width:' + bulbWidth + 'px',
    '--trail-length:' + trailLength + 'px',
    '--fall-time:' + fallTime + 's',
    '--fall-delay:' + delay.toFixed(2) + 's',
    '--light-rgb:' + lightColors[index % lightColors.length]
  ].join(';');
  return '<span class="holiday-light-track" style="' + style + '"><span class="holiday-light-bulb"></span></span>';
}).join('');

export function wrapHolidayCard(front, inside, theme, scenic=false) {
 const depth=Array.from({length:7},(_,i)=>'<span aria-hidden="true" class="holiday-card-depth" style="--layer:'+(-5+i*1.6)+'px"></span>').join('');
 const display='<div class="holiday-card-display"><div class="holiday-card-stage" data-theme="'+theme+'" tabindex="0" role="group" aria-label="Folded 5 by 7 holiday greeting card. Press Enter to open or close."><div class="holiday-book"><div class="holiday-card-right" aria-hidden="true" inert>'+inside+'</div><div class="holiday-card-cover">'+depth+'<div class="holiday-card-face holiday-card-front">'+front+'</div><div class="holiday-card-face holiday-card-left" aria-hidden="true" inert><div class="holiday-card-inside-left"><div class="holiday-light-rain" aria-hidden="true">'+lightTracks+'</div><div class="inside-medallion" aria-hidden="true"><span class="inside-tree"></span></div><h3>A little holiday magic, just for you.</h3><p class="inside-caption">Happy Holidays</p></div></div></div></div></div><div class="holiday-card-ground"></div><div class="holiday-card-tools"><button type="button" class="open-button" aria-expanded="false">Open card</button></div></div>';
 return scenic?'<div class="holiday-scene">'+WINTER_SCENE+'<div class="winter-snowfall" aria-hidden="true"></div>'+display+'</div>':display;
}
function initHolidayCards(){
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
  const motion=scene&&typeof window!=='undefined'&&window.matchMedia&&typeof Element!=='undefined'&&Element.prototype.animate?createSantaFlight(scene):null;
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
   if(!motion?.canAnimate()){motion?.pause(stage);showState(true);return}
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
   if(open||opening){motion?.reset();showState(false)}
   else startOpening();
  }
  button.addEventListener('click',toggleCard);
  cover.addEventListener('click',()=>{if(!open&&!opening&&Date.now()>=suppressClickUntil)startOpening()});
  stage.addEventListener('keydown',event=>{if(event.target!==stage)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleCard()}else if(event.key==='Escape'&&(open||opening)){event.preventDefault();toggleCard()}});
  stage.querySelectorAll('img').forEach(img=>{img.draggable=false;img.addEventListener('dragstart',event=>event.preventDefault())});
 });
}
export const CARD_3D_JS='('+initHolidayCards.toString()+')();';
