const assets = '/assets/holiday-cards/';
const colors = ['#45d7ff','#7e6dff','#ff584a','#ffd480','#f4faff','#ff79d3'];
const shards = Array.from({length:24}, (_, index) => {
 const angle = index * 2.39996;
 const distance = 14 + (index * 13 % 31);
 const x = Math.round(Math.cos(angle) * distance);
 const y = Math.round(Math.sin(angle) * distance);
 return `<i style="--piece-x:${x}cqw;--piece-y:${y}cqw;--piece-spin:${index*79-860}deg;--piece-size:${2+index%5}cqw;--piece-color:${colors[index%colors.length]}"></i>`;
}).join('');

export const newYearInterior = `<div class="new-year-interior" aria-hidden="true">
 <div class="new-year-rig">
  <span class="new-year-chain"></span>
  <img class="new-year-ball" src="${assets}new-year-ball.webp" alt="" draggable="false">
  <img class="new-year-rider" src="${assets}new-year-shroomalot.webp" alt="" draggable="false">
 </div>
 <div class="new-year-impact"><b></b>${shards}</div>
 <div class="new-year-standing"><img src="${assets}new-year-shroomalot.webp" alt="" draggable="false"></div>
 <div class="new-year-caption">Happy New Year!</div>
</div>`;

export const NEW_YEAR_CSS = `
.new-year-interior{display:none}
.holiday-card-stage[data-theme=new-year] .holiday-card-inside-left{display:none}
.holiday-card-stage[data-theme=new-year] .new-year-interior{
 display:block;position:absolute;inset:0;overflow:hidden;isolation:isolate;container-type:inline-size;
 background:linear-gradient(180deg,#08092528,#05051634 63%,#070817 97%),url('/assets/holiday-cards/new-year-fireworks.jpg') center 33% / cover;
 border:1px solid #ebc274;border-radius:inherit
}
.holiday-scene:has([data-theme=new-year]){background:radial-gradient(ellipse at 47% 46%,#242460,#100d24 69%,#080916)}
.holiday-scene:has([data-theme=new-year]) :is(.winter-art,.winter-snowfall,.santa-flight-overlay){display:none}
.holiday-card-stage .card-cover.new-year .card-content,.holiday-card-stage .card-cover.new-year .card-footer{display:none}
.holiday-card-stage .card-cover.new-year::before{display:none}
.holiday-card-stage[data-theme=new-year] .note-title{color:#432567}
.new-year-interior::after{content:"";position:absolute;inset:4%;border:1px solid #ffd79580;pointer-events:none;z-index:5}
.new-year-rig{position:absolute;z-index:2;top:0;left:50%;width:0;height:61cqw;transform-origin:top;visibility:hidden}
.new-year-chain{position:absolute;inset:0 auto 0 -2px;width:4px;background:repeating-linear-gradient(180deg,#e8eaff 0 3px,#41425e 3px 6px,#a2a4c0 6px 9px);box-shadow:0 0 4px #000}
.new-year-ball,.new-year-rider{display:block;position:absolute;left:0;width:29cqw;height:29cqw;max-width:none;transform:translateX(-50%);object-fit:contain;pointer-events:none}
.new-year-ball{bottom:-14.5cqw;filter:drop-shadow(0 0 9px #799bff90)}
.new-year-rider{width:39cqw;height:39cqw;bottom:9cqw;filter:drop-shadow(0 4px 4px #0009)}
.new-year-impact{position:absolute;z-index:2;left:16%;top:50cqw;pointer-events:none}
.new-year-impact i,.new-year-impact b{position:absolute;display:block;opacity:0}
.new-year-impact i{width:var(--piece-size);aspect-ratio:1;clip-path:polygon(13% 9%,99% 28%,46% 99%,0 58%);background:linear-gradient(132deg,#fff 0%,var(--piece-color) 33%,#17173d 100%)}
.new-year-impact b{width:20cqw;aspect-ratio:1;border:2px solid #ffe7a7;border-radius:50%;box-shadow:0 0 12px #ffc76c,inset 0 0 10px #ffc76c}
.new-year-standing{position:absolute;z-index:3;width:47cqw;left:50%;top:calc(91% - 47cqw);transform:translateX(-50%)}
.new-year-standing img{display:block;width:100%;transform-origin:50% 91%;filter:drop-shadow(0 6px 5px #0009)}
.new-year-caption{position:absolute;z-index:4;bottom:5%;left:0;right:0;padding-inline:8%;text-align:center;color:#ffdf9a;text-shadow:0 2px 6px #000;font:italic clamp(14px,6cqw,22px)/1.1 Georgia,serif}
.holiday-card-stage.is-open .new-year-interior{--ny-start:.85s;--ny-hit:calc(var(--ny-start) + 1.75s)}
@media(prefers-reduced-motion:no-preference){
 .is-open .new-year-rig{animation:new-year-swing 1.75s var(--ny-start) both}
 .is-open .new-year-standing{animation:new-year-land .68s var(--ny-hit) both}
 .is-open .new-year-standing img{animation:new-year-bow .82s calc(var(--ny-hit) + .68s) ease-in-out both}
 .is-open .new-year-impact i{animation:new-year-shard .91s var(--ny-hit) cubic-bezier(.14,.54,.31,1) both}
 .is-open .new-year-impact b{animation:new-year-impact .35s var(--ny-hit) ease-out both}
}
@keyframes new-year-swing{
 0%{transform:rotate(-48deg);visibility:visible;opacity:0}
 11%{opacity:1}
 34%{transform:rotate(26deg);animation-timing-function:ease-in-out}
 66%{transform:rotate(-33deg);animation-timing-function:cubic-bezier(.55,0,.83,.75)}
 99.9%{transform:rotate(34deg);visibility:visible;opacity:1}
 100%{transform:rotate(34deg);visibility:hidden;opacity:0}
}
@keyframes new-year-land{
 0%{left:16%;top:23cqw;transform:translateX(-50%) rotate(-18deg);opacity:0}
 8%{opacity:1}
 40%{left:43%;top:19cqw;transform:translateX(-50%) rotate(13deg)}
 79%{left:51%;top:calc(91% - 46cqw);transform:translateX(-50%) scale(1.06,.93)}
 100%{left:50%;top:calc(91% - 47cqw);transform:translateX(-50%);opacity:1}
}
@keyframes new-year-bow{0%,100%{transform:none}44%,60%{transform:perspective(360px) rotateX(30deg) rotateZ(-12deg) scaleY(.83)}}
@keyframes new-year-shard{
 0%{opacity:1;transform:translate(-50%,-50%) scale(.25)}
 48%{opacity:1;transform:translate(var(--piece-x),var(--piece-y)) rotate(calc(var(--piece-spin) * .58))}
 100%{opacity:0;transform:translate(calc(var(--piece-x) * 1.3),calc(var(--piece-y) + 40cqw)) rotate(var(--piece-spin))}
}
@keyframes new-year-impact{0%{opacity:.76;transform:translate(-50%,-50%) scale(.35)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.65)}}
/* Show the animation above the greeting on phones, where the facing pages do not fit. */
@media(max-width:600px),(max-width:900px) and (max-height:500px){
 .holiday-card-stage.is-open[data-theme=new-year]{overflow:visible}
 .holiday-scene .holiday-card-stage.is-open[data-theme=new-year] .holiday-book{
  display:grid;aspect-ratio:auto;margin-inline:auto;transform:none;gap:8px
 }
 .holiday-card-stage.is-open[data-theme=new-year] .holiday-card-cover{
  position:relative;inset:auto;transform:none;order:-1;aspect-ratio:5/4;cursor:default
 }
 .holiday-card-stage.is-open[data-theme=new-year] :is(.holiday-card-front,.holiday-card-depth){display:none}
 .holiday-card-stage.is-open[data-theme=new-year] .holiday-card-left{transform:none;border-radius:12px}
 .holiday-card-stage.is-open[data-theme=new-year] .holiday-card-right{position:relative;inset:auto;transform:none;border-radius:12px}
 .holiday-card-stage.is-open[data-theme=new-year] .holiday-card-inside-right{height:auto;min-height:0;padding:22px 15px;border-radius:12px}
 .holiday-card-stage.is-open[data-theme=new-year] .note-content{max-height:none;overflow:visible}
 .holiday-card-stage.is-open[data-theme=new-year]+.holiday-card-scroll-hint{display:none}
 .holiday-card-stage.is-open[data-theme=new-year] .new-year-interior{--ny-start:.1s}
}
`;
