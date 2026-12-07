const assets = "/assets/holiday-cards/";
export const isNewYearCover = (theme) => theme === "new-year" || theme.startsWith("new-year-");
const colors = ["#45d7ff", "#7e6dff", "#ff584a", "#ffd480", "#f4faff", "#ff79d3"];
const shards = Array.from({ length: 42 }, (_, index) => {
  const angle = index * 2.39996;
  const distance = 18 + ((index * 13) % 44);
  const x = Math.round(Math.cos(angle) * distance);
  const y = Math.round(Math.sin(angle) * distance);
  return `<i style="--piece-x:${x}cqw;--piece-y:${y}cqw;--piece-spin:${index * 79 - 860}deg;--piece-size:${2 + (index % 5)}cqw;--piece-color:${colors[index % colors.length]}"></i>`;
}).join("");

export const newYearInterior = `<div class="new-year-interior" aria-hidden="true">
 <canvas class="new-year-fireworks"></canvas>
 <div class="new-year-impact"><b></b><span></span>${shards}</div>
 <div class="new-year-standing"><img src="${assets}new-year-shroomalot.webp" alt="" draggable="false"></div>
 <div class="new-year-caption">Happy New Year!</div>
</div>`;

export const newYearFlight = `<div class="new-year-flight" aria-hidden="true" hidden>
 <div class="new-year-rig">
  <div class="new-year-chain"></div>
  <img class="new-year-ball" src="${assets}new-year-crystal-ball.webp" alt="" draggable="false">
  <img class="new-year-rider" src="${assets}new-year-shroomalot.webp" alt="" draggable="false">
 </div>
</div>`;

export const NEW_YEAR_CSS = `
.new-year-interior {
  display: none;
}
.holiday-card-stage[data-occasion="new-year"] .holiday-card-inside-left {
  display: none;
}
.holiday-card-stage[data-occasion="new-year"] .new-year-interior {
  display: block;
  position: absolute;
  inset: 0;
  overflow: hidden;
  isolation: isolate;
  container-type: inline-size;
  background:
    linear-gradient(180deg, #04071946, #08051816 70%, #0b0b258f),
    url("/assets/holiday-cards/new-year-midnight-cave.webp") center / cover;
  border: 1px solid #ebc274;
  border-radius: inherit;
}
.holiday-scene:has([data-occasion="new-year"]) {
  background:
    linear-gradient(180deg, #08091635, #0b08216e),
    url("/assets/holiday-cards/new-year-wide-cave.webp") center / 100% 100% no-repeat,
    #080916;
}
.full-preview:has([data-occasion="new-year"]) {
  display: flex;
  flex-direction: column;
}
.full-preview .holiday-scene:has([data-occasion="new-year"]) {
  flex: 1;
  min-height: calc(100svh - 64px);
  background:
    linear-gradient(180deg, #0809163d, #0b082180),
    url("/assets/holiday-cards/new-year-shroombridge-portrait.webp") right center / cover no-repeat,
    #080916;
}
@media (min-width: 601px) and (min-aspect-ratio: 5/4) {
  .full-preview .holiday-scene:has([data-occasion="new-year"]) {
    background:
      linear-gradient(180deg, #0809163d, #0b082180),
      url("/assets/holiday-cards/new-year-shroombridge-wide.webp") center / cover no-repeat,
      #080916;
  }
}
.holiday-scene:has([data-occasion="new-year"])
  :is(.winter-art, .winter-snowfall, .santa-flight-overlay) {
  display: none;
}
.holiday-card-stage[data-occasion="new-year"] .card-cover :is(.card-content, .card-footer) {
  display: none;
}
.holiday-card-stage[data-occasion="new-year"] .card-cover::before {
  display: none;
}
.holiday-card-stage[data-occasion="new-year"] .note-title {
  color: #432567;
}
.new-year-interior::after {
  content: "";
  position: absolute;
  inset: 4%;
  border: 1px solid #ffd79580;
  pointer-events: none;
  z-index: 5;
}
.new-year-fireworks {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.new-year-flight {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  overflow: hidden;
}
.new-year-rig {
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  height: var(--chain-length);
  transform-origin: top;
}
.new-year-chain {
  position: absolute;
  inset: 0 auto calc(var(--ball-size) * 0.46) 0;
  width: calc(var(--ball-size) * 0.105);
  transform: translateX(-50%);
  overflow: hidden;
  filter: drop-shadow(1px 2px 2px #000b);
}
.new-year-chain i {
  position: absolute;
  left: 0;
  top: calc(var(--link) * var(--link-step));
  width: 100%;
  height: calc(var(--link-step) * 1.49);
  border: clamp(1px, 0.55cqw, 3px) solid #7d8697;
  border-top-color: #f0f4ff;
  border-right-color: #424c62;
  border-bottom-color: #8799b6;
  border-radius: 47%;
  box-shadow:
    inset 0 -1px 1px #101022,
    0 1px 1px #161321;
  transform: rotate(-12deg);
}
.new-year-chain i:nth-child(even) {
  z-index: 1;
  transform: rotate(16deg) scaleX(0.6);
  border-color: #959eb0 #49546a #59667d #edf2ff;
}
.new-year-ball,
.new-year-rider {
  display: block;
  position: absolute;
  left: 0;
  width: var(--ball-size);
  height: var(--ball-size);
  max-width: none;
  transform: translateX(-50%);
  object-fit: contain;
  pointer-events: none;
}
.new-year-ball {
  bottom: calc(var(--ball-size) * -0.5);
  filter: drop-shadow(0 0 10px #7a9dff73);
}
.new-year-rider {
  width: calc(var(--ball-size) * 1.13);
  height: calc(var(--ball-size) * 1.13);
  bottom: calc(var(--ball-size) * 0.29);
  transform: translateX(-28%) rotate(-12deg);
  filter: drop-shadow(0 5px 5px #000a);
}
.new-year-impact {
  position: absolute;
  z-index: 2;
  left: 50%;
  top: 50%;
  pointer-events: none;
}
.new-year-impact :is(i, b, span) {
  position: absolute;
  display: block;
  opacity: 0;
}
.new-year-impact i {
  width: var(--piece-size);
  aspect-ratio: 1;
  clip-path: polygon(13% 9%, 99% 28%, 46% 99%, 0 58%);
  background: linear-gradient(132deg, #fff 0%, var(--piece-color) 33%, #17173d 100%);
}
.new-year-impact b {
  width: 37cqw;
  aspect-ratio: 1;
  border: 2px solid #fff5cf;
  border-radius: 50%;
  box-shadow:
    0 0 16px #ffc76c,
    inset 0 0 12px #ffc76c;
}
.new-year-impact b::after {
  content: "";
  position: absolute;
  inset: 13%;
  border: 1px solid #69eaff;
  border-radius: inherit;
  box-shadow: 0 0 10px #69eaff;
}
.new-year-impact span {
  width: 55cqw;
  aspect-ratio: 1;
  background: radial-gradient(circle, #fff9e4 0%, #ffe393 12%, #ff845a75 57%, transparent 72%);
  clip-path: polygon(
    50% 0%,
    58% 37%,
    80% 16%,
    73% 44%,
    100% 50%,
    68% 59%,
    82% 84%,
    56% 71%,
    50% 100%,
    42% 68%,
    15% 85%,
    31% 58%,
    0 50%,
    37% 40%,
    17% 16%,
    43% 37%
  );
}
.new-year-standing {
  position: absolute;
  z-index: 3;
  width: 47cqw;
  left: 50%;
  top: calc(91% - 47cqw);
  transform: translateX(-50%);
}
.new-year-standing img {
  display: block;
  width: 100%;
  transform-origin: 50% 91%;
  filter: drop-shadow(0 6px 5px #0009);
}
.new-year-caption {
  position: absolute;
  z-index: 4;
  bottom: 5%;
  left: 0;
  right: 0;
  padding-inline: 8%;
  text-align: center;
  color: #ffe5ac;
  text-shadow:
    0 1px 3px #05020d,
    0 2px 8px #000,
    0 0 12px #100318;
  font:
    italic clamp(14px, 6cqw, 22px)/1.1 Georgia,
    serif;
}
@media (prefers-reduced-motion: no-preference) {
  .new-year-interior.is-awaiting-impact .new-year-standing {
    visibility: hidden;
  }
  .new-year-interior.has-impacted {
    animation: new-year-recoil 0.46s ease-out;
  }
  .new-year-interior.has-impacted .new-year-standing {
    animation: new-year-land 0.68s both;
  }
  .new-year-interior.has-impacted .new-year-impact i {
    animation: new-year-shard 1.16s cubic-bezier(0.14, 0.54, 0.31, 1) both;
  }
  .new-year-interior.has-impacted .new-year-impact b {
    animation: new-year-impact 0.59s ease-out both;
  }
  .new-year-interior.has-impacted .new-year-impact span {
    animation: new-year-impact 0.32s ease-out both;
  }
}
@keyframes new-year-land {
  0% {
    left: 50%;
    top: calc(50% - 35cqw);
    transform: translateX(-50%) rotate(-12deg);
    opacity: 0;
  }
  8% {
    opacity: 1;
  }
  40% {
    left: 43%;
    top: 19cqw;
    transform: translateX(-50%) rotate(13deg);
  }
  79% {
    left: 51%;
    top: calc(91% - 46cqw);
    transform: translateX(-50%) scale(1.06, 0.93);
  }
  100% {
    left: 50%;
    top: calc(91% - 47cqw);
    transform: translateX(-50%);
    opacity: 1;
  }
}
@keyframes new-year-recoil {
  0%,
  100% {
    transform: none;
  }
  16% {
    transform: translate(-2.5%, 1%) scale(1.07);
  }
  34% {
    transform: translate(1.8%, -0.6%) scale(1.04);
  }
  55% {
    transform: translate(-0.9%, 0.5%) scale(1.02);
  }
  75% {
    transform: translate(0.4%, 0);
  }
}
@keyframes new-year-shard {
  0% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(0.25);
  }
  48% {
    opacity: 1;
    transform: translate(var(--piece-x), var(--piece-y)) rotate(calc(var(--piece-spin) * 0.58));
  }
  100% {
    opacity: 0;
    transform: translate(calc(var(--piece-x) * 1.3), calc(var(--piece-y) + 40cqw))
      rotate(var(--piece-spin));
  }
}
@keyframes new-year-impact {
  0% {
    opacity: 0.76;
    transform: translate(-50%, -50%) scale(0.35);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.65);
  }
}
/* Show the animation above the greeting on phones, where the facing pages do not fit. */
@media (max-width: 600px), (max-width: 900px) and (max-height: 500px) {
  .holiday-card-stage.is-open[data-occasion="new-year"] {
    overflow: visible;
  }
  .holiday-scene .holiday-card-stage.is-open[data-occasion="new-year"] .holiday-book {
    display: grid;
    aspect-ratio: auto;
    margin-inline: auto;
    transform: none;
    gap: 8px;
  }
  .holiday-card-stage.is-open[data-occasion="new-year"] .holiday-card-cover {
    position: relative;
    inset: auto;
    transform: none;
    order: -1;
    aspect-ratio: 5/4;
    cursor: default;
  }
  .holiday-card-stage.is-open[data-occasion="new-year"]
    :is(.holiday-card-front, .holiday-card-depth) {
    display: none;
  }
  .holiday-card-stage.is-open[data-occasion="new-year"] .holiday-card-left {
    transform: none;
    border-radius: 12px;
  }
  .holiday-card-stage.is-open[data-occasion="new-year"] .holiday-card-right {
    position: relative;
    inset: auto;
    transform: none;
    border-radius: 12px;
  }
  .holiday-card-stage.is-open[data-occasion="new-year"] .holiday-card-inside-right {
    height: auto;
    min-height: 0;
    padding: 22px 15px;
    border-radius: 12px;
  }
  .holiday-card-stage.is-open[data-occasion="new-year"] .note-content {
    max-height: none;
    overflow: visible;
  }
  .holiday-card-stage.is-open[data-occasion="new-year"] + .holiday-card-scroll-hint {
    display: none;
  }
}
@media (max-width: 600px) {
  .holiday-scene:has([data-occasion="new-year"]) {
    background-image:
      linear-gradient(180deg, #08091635, #0b08216e),
      url("/assets/holiday-cards/new-year-midnight-cave.webp");
  }
}
`;
