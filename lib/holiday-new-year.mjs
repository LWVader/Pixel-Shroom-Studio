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
 <canvas class="new-year-fireworks"></canvas>
 <div class="new-year-impact"><b></b>${shards}</div>
 <div class="new-year-standing"><img src="${assets}new-year-shroomalot.webp" alt="" draggable="false"></div>
 <div class="new-year-caption">Happy New Year!</div>
</div>`;

export const newYearFlight = `<div class="new-year-flight" aria-hidden="true" hidden>
 <div class="new-year-rig">
  <span class="new-year-chain">${Array.from({length:15},(_,i)=>`<i style="--link:${i}"></i>`).join('')}</span>
  <img class="new-year-ball" src="${assets}new-year-crystal-ball.webp" alt="" draggable="false">
  <img class="new-year-rider" src="${assets}new-year-shroomalot.webp" alt="" draggable="false">
 </div>
</div>`;

export const NEW_YEAR_CSS = `
.new-year-interior{display:none}
.holiday-card-stage[data-theme=new-year] .holiday-card-inside-left{display:none}
.holiday-card-stage[data-theme=new-year] .new-year-interior{
 display:block;position:absolute;inset:0;overflow:hidden;isolation:isolate;container-type:inline-size;
 background:linear-gradient(180deg,#04071946,#08051816 70%,#0b0b258f),url('/assets/holiday-cards/new-year-midnight-cave.webp') center / cover;
 border:1px solid #ebc274;border-radius:inherit
}
.holiday-scene:has([data-theme=new-year]){
 background:linear-gradient(180deg,#08091666,#0b08219c),url('/assets/holiday-cards/new-year-midnight-cave.webp') center 59% / cover,#080916
}
.holiday-scene:has([data-theme=new-year]) :is(.winter-art,.winter-snowfall,.santa-flight-overlay){display:none}
.holiday-card-stage .card-cover.new-year .card-content,.holiday-card-stage .card-cover.new-year .card-footer{display:none}
.holiday-card-stage .card-cover.new-year::before{display:none}
.holiday-card-stage[data-theme=new-year] .note-title{color:#432567}
.new-year-interior::after{content:"";position:absolute;inset:4%;border:1px solid #ffd79580;pointer-events:none;z-index:5}
.new-year-fireworks{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.new-year-flight{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}
.new-year-rig{position:absolute;top:0;left:0;width:0;height:var(--chain-length);transform-origin:top}
.new-year-chain{position:absolute;bottom:calc(var(--ball-size) * .43);left:0;width:calc(var(--ball-size) * .105);height:75%;transform:translateX(-50%);filter:drop-shadow(1px 2px 2px #000b)}
.new-year-chain i{position:absolute;left:0;top:calc(var(--link) * 100% / 15);width:100%;height:9%;border:clamp(1px, .55cqw, 3px) solid #7d8697;border-top-color:#f0f4ff;border-right-color:#424c62;border-bottom-color:#8799b6;border-radius:47%;box-shadow:inset 0 -1px 1px #101022,0 1px 1px #161321;transform:rotate(-12deg)}
.new-year-chain i:nth-child(even){z-index:1;transform:rotate(16deg) scaleX(.6);border-color:#959eb0 #49546a #59667d #edf2ff}
.new-year-ball,.new-year-rider{display:block;position:absolute;left:0;width:var(--ball-size);height:var(--ball-size);max-width:none;transform:translateX(-50%);object-fit:contain;pointer-events:none}
.new-year-ball{bottom:calc(var(--ball-size) * -.5);filter:drop-shadow(0 0 10px #7a9dff73)}
.new-year-rider{width:calc(var(--ball-size) * 1.13);height:calc(var(--ball-size) * 1.13);bottom:calc(var(--ball-size) * .29);transform:translateX(-28%) rotate(-12deg);filter:drop-shadow(0 5px 5px #000a)}
.new-year-impact{position:absolute;z-index:2;left:22%;top:49cqw;pointer-events:none}
.new-year-impact i,.new-year-impact b{position:absolute;display:block;opacity:0}
.new-year-impact i{width:var(--piece-size);aspect-ratio:1;clip-path:polygon(13% 9%,99% 28%,46% 99%,0 58%);background:linear-gradient(132deg,#fff 0%,var(--piece-color) 33%,#17173d 100%)}
.new-year-impact b{width:20cqw;aspect-ratio:1;border:2px solid #ffe7a7;border-radius:50%;box-shadow:0 0 12px #ffc76c,inset 0 0 10px #ffc76c}
.new-year-standing{position:absolute;z-index:3;width:47cqw;left:50%;top:calc(91% - 47cqw);transform:translateX(-50%)}
.new-year-standing img{display:block;width:100%;transform-origin:50% 91%;filter:drop-shadow(0 6px 5px #0009)}
.new-year-caption{position:absolute;z-index:4;bottom:5%;left:0;right:0;padding-inline:8%;text-align:center;color:#ffe5ac;text-shadow:0 1px 3px #05020d,0 2px 8px #000,0 0 12px #100318;font:italic clamp(14px,6cqw,22px)/1.1 Georgia,serif}
@media(prefers-reduced-motion:no-preference){
 .new-year-interior.is-awaiting-impact .new-year-standing{visibility:hidden}
 .new-year-interior.has-impacted .new-year-standing{animation:new-year-land .68s both}
 .new-year-interior.has-impacted .new-year-standing img{animation:new-year-bow 1s .68s ease-in-out both}
 .new-year-interior.has-impacted .new-year-impact i{animation:new-year-shard .91s cubic-bezier(.14,.54,.31,1) both}
 .new-year-interior.has-impacted .new-year-impact b{animation:new-year-impact .35s ease-out both}
}
@keyframes new-year-land{
 0%{left:25%;top:14cqw;transform:translateX(-50%) rotate(-18deg);opacity:0}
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
}
`;
