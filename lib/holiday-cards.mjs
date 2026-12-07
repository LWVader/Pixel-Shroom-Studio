import { CARD_3D_CSS, wrapHolidayCard } from "./holiday-card-3d.mjs";
import { isNewYearCover, NEW_YEAR_CSS } from "./holiday-new-year.mjs";
import {
  HOLIDAY_CARD_PATH,
  HOLIDAY_CARD_PRICE_CENTS,
  startHolidayCheckout,
  paidHolidayCard,
  resumeHolidayCheckout,
  processHolidayWebhook,
  findHolidayCard,
  holidayCardPhoto,
  holidayCheckoutReady,
  createComplimentaryHolidayCard,
} from "./holiday-card-payments.mjs";

const holidayCardPrice = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format(HOLIDAY_CARD_PRICE_CENTS / 100);
function illustratedCover(name, slug) {
  return {
    name,
    title: "Merry Christmas",
    subtitle: "",
    icon: "",
    art: "/assets/holiday-cards/" + slug + ".webp",
    thumbnail: "/assets/holiday-cards/" + slug + "-thumb.webp",
  };
}
const newYearCopy = {
  title: "Happy New Year!",
  noteTitle: "Cheers to the New Year!",
  greeting: "Wishing you a bright New Year filled with laughter, good company, and a little magic.",
  description:
    "Sir Shroomalot swings into the card on a sparkling crystal ball. It shatters as fireworks light up the cave. Close and reopen the card to replay.",
};
const themes = {
  evergreen: {
    name: "Evergreen",
    title: "Merry Christmas",
    subtitle: "A little holiday magic",
    icon: "✦",
  },
  snow: {
    name: "Winter Glow",
    title: "Happy Holidays",
    subtitle: "Warm wishes, snowy nights",
    icon: "❄",
  },
  gold: {
    name: "Golden Night",
    title: "Season’s Greetings",
    subtitle: "Make the season sparkle",
    icon: "✧",
  },
  ruby: {
    name: "Classic Christmas",
    title: "Merry Christmas",
    subtitle: "Warm wishes for the season",
    icon: "✦",
  },
  "magical-forest": illustratedCover("Magical Christmas Forest Celebration", "magical-forest"),
  "aurora-village": illustratedCover(
    "Enchanted Christmas Village Under Aurora Lights",
    "aurora-village",
  ),
  "candy-village": illustratedCover("Pixel Shroom Candy Winter Village", "candy-village"),
  "snowfall-wonderland": illustratedCover(
    "Enchanted Christmas Snowfall Wonderland",
    "snowfall-wonderland",
  ),
  "new-year": {
    ...illustratedCover("Sir Shroomalot’s New Year Celebration", "new-year"),
    ...newYearCopy,
  },
  "new-year-neon-rooftop": {
    ...illustratedCover("Neon Rooftop Countdown", "new-year-neon-rooftop"),
    ...newYearCopy,
  },
  "new-year-lantern-lake": {
    ...illustratedCover("Lantern Lake Fireworks", "new-year-lantern-lake"),
    ...newYearCopy,
  },
  "new-year-frostlight-cavern": {
    ...illustratedCover("Frostlight Cavern Gala", "new-year-frostlight-cavern"),
    ...newYearCopy,
  },
};
// Keep the original artwork available when opening cards sent with retired covers.
const retiredThemes = {
  "new-year-midnight": {
    ...illustratedCover("Midnight Mushroom Cave", "new-year-midnight-cave"),
    ...newYearCopy,
  },
  "new-year-fireworks": {
    ...illustratedCover("Midnight Fireworks", "new-year-fireworks"),
    art: "/assets/holiday-cards/new-year-fireworks.jpg",
    ...newYearCopy,
  },
};
const contentPolicy =
  "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const security = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Cache-Control": "no-store",
  "Content-Security-Policy": contentPolicy,
};
const e = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...security, "Content-Type": "application/json; charset=utf-8" },
  });
function html(body, status = 200, title = "Holiday Postcards", editor = false) {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const scripts =
    (editor ? `<script nonce="${nonce}">${JS}</script>` : "") +
    `<script nonce="${nonce}" defer src="/assets/holiday-cards/card-motion.js?v=new-year-pendulum"></script>`;
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>' +
      e(title) +
      "</title><style>" +
      CSS +
      CARD_3D_CSS +
      NEW_YEAR_CSS +
      "</style></head><body>" +
      body +
      scripts +
      "</body></html>",
    {
      status,
      headers: {
        ...security,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": `${contentPolicy}; script-src 'nonce-${nonce}'`,
        // Keep Cloudflare analytics and JavaScript Detections from rewriting card HTML.
        "Cache-Control": "no-store, no-transform",
      },
    },
  );
}
function formatCardName(label, value) {
  const prefix = label === "To" ? /^(?:to\s*:\s*)+/i : /^(?:from\s*:\s*)+/i;
  const name = String(value ?? "")
    .trim()
    .replace(prefix, "");
  return name ? label + ": " + name : "";
}
function card(c, photo = "", scenic = false) {
  const t = Object.hasOwn(themes, c.theme)
    ? themes[c.theme]
    : Object.hasOwn(retiredThemes, c.theme)
      ? retiredThemes[c.theme]
      : themes.evergreen;
  const artwork = photo || t.art;
  const coverClass = c.theme + (t.art && !photo ? " illustrated-cover" : "");
  const artAlt = photo ? "Your front card artwork" : t.name;
  const front =
    '<article class="card card-cover ' +
    e(coverClass) +
    '" id="holidayCard"><img id="cardPhoto" class="card-photo front-art" alt="' +
    e(artAlt) +
    '" ' +
    (artwork ? 'src="' + e(artwork) + '"' : "hidden") +
    '><div class="card-border"></div><div class="sparkles" aria-hidden="true"><i>✦</i><i>·</i><i>✧</i><i>·</i><i>✦</i><i>✧</i></div><div class="corner top">❋</div><div class="card-content"><div class="ornament" aria-hidden="true">' +
    t.icon +
    '</div><p class="card-kicker" id="cardKicker">' +
    e(t.subtitle) +
    '</p><h2 id="cardTitle">' +
    e(t.title) +
    '</h2><div class="rule"><span>✧</span></div><p class="cover-label">A CARD FOR YOU</p></div><div class="card-footer">Happy Holidays</div></article>';
  const inside =
    '<article class="holiday-card-inside-right"><div class="note-content" tabindex="0"><h2 class="note-title">' +
    e(t.noteTitle || "Made just for you") +
    '</h2><div class="rule"><span>✧</span></div><p class="recipient" id="cardRecipient">' +
    e(formatCardName("To", c.recipient)) +
    '</p><p class="greeting back-greeting" id="cardGreeting">' +
    e(c.greeting) +
    '</p><p class="sender" id="cardSender">' +
    e(formatCardName("From", c.sender)) +
    "</p></div></article>";
  return wrapHolidayCard(front, inside, e(c.theme), scenic);
}
const brandHeader = (admin) =>
  `<header class="nav"><a class="brand" href="/holiday-cards"><img class="holiday-brand-logo" src="/assets/holiday-cards/christmas-1254-logo.webp" width="80" height="80" alt=""><span>Holiday<span class="brand-accent">Postcards.</span></span></a><a class="nav-action" href="${admin ? "/admin.html" : "/"}">${admin ? "Back to admin" : "Back to studio"}</a></header>`;
const brand = brandHeader(false);
const footer =
  '<footer class="site-footer" id="contact"><div class="wrap footer-row"><div class="wordmark"><a href="/admin.html" aria-label="Studio administrator sign-in"><img src="/assets/pixel-shroom-logo-128.webp" width="36" height="36" alt=""></a><span>PIXEL SHROOM <b>STUDIO</b></span></div><a href="mailto:lwvader@pixelshroomstudio.com">Email the studio</a><a href="/privacy.html">Privacy</a><span>© 2026 Pixel Shroom Studio</span></div></footer>';
const featuredCover = "candy-village";
const defaults = {
  recipient: "Someone special",
  sender: "Your name",
  greeting: "May your holidays be filled with warmth, laughter, and a little everyday magic.",
  theme: "evergreen",
};
const christmasDescription =
  "Open the Christmas card to see Santa and his reindeer, then read your personalized greeting.";
export const ADMIN_HOLIDAY_CARD_PATH = "/admin/holiday-cards";
const complimentaryLabel = "Create complimentary card link";
const landing = (checkoutReady, complimentary = false) =>
  html(
    '<a class="studio-skip" href="#editor">Skip to card editor</a>' +
      brandHeader(complimentary) +
      `
<main class="studio-main">
 ${
   complimentary
     ? ""
     : `<section id="checkout-state" class="editor checkout-state" aria-labelledby="checkout-heading" hidden>
  <h2 id="checkout-heading" tabindex="-1">Card checkout</h2>
  <p id="checkout-message" role="status"></p>
  <a id="resume-checkout" class="btn primary" hidden>Resume Stripe checkout</a>
  <button type="button" id="check-payment" class="btn secondary" hidden>Check payment again</button>
  <a class="btn secondary" href="/holiday-cards#editor">Create a new card</a>
 </section>
 <section class="hero" aria-labelledby="hero-title">
  <a class="new-year-neon" href="#editor" data-choose-new-year>
   <span class="neon-spark neon-spark-blue" aria-hidden="true">+</span>
   <span class="neon-spark neon-spark-gold" aria-hidden="true"></span>
   <span class="neon-spark neon-spark-coral" aria-hidden="true">+</span>
   <span class="neon-lettering">New Years<br>Cards are<br>Here!</span>
  </a>
  <div class="hero-copy">
   <h1 id="hero-title">Send a little<br><em>holiday magic.</em></h1>
   <p class="lead">Make a folded holiday card with your own photo and message. Share it with a link that lasts seven days. ${holidayCardPrice} per send.</p>
   <div class="hero-actions">
    <a class="btn primary" href="#editor">Personalize your card <span aria-hidden="true">↓</span></a>
    <a class="btn secondary" href="#editor" data-choose-new-year>Make a New Year’s card</a>
   </div>
  </div>
  <div class="hero-art">${card({ ...defaults, theme: featuredCover }).replace(/ id="[^"]+"/g, "")}</div>
 </section>`
 }
 <section id="editor" class="editor" aria-labelledby="editor-title" tabindex="-1">
  <div class="section-head">
   ${
     complimentary
       ? '<h1 id="editor-title">Complimentary holiday card</h1><p>Create a free card for a customer who needs help. Choose a cover and add your greeting.</p>'
       : '<h2 id="editor-title">Make your card</h2><p>Choose a cover, then add your greeting.</p>'
   }
  </div>
  <nav class="card-editor-links" aria-label="Card editor sections">
   <a href="#form">Personalize</a>
   <a href="#full-preview">Live preview</a>
  </nav>
  <div class="editor-grid">
   <form id="form" class="panel" tabindex="-1" method="post" enctype="multipart/form-data" action="${complimentary ? ADMIN_HOLIDAY_CARD_PATH : HOLIDAY_CARD_PATH + "/checkout"}"${complimentary ? " data-complimentary" : ""}>
    <fieldset>
     <legend>Occasion</legend>
     <div class="occasion-options">
      <label><input type="radio" name="occasion" value="christmas" checked> Christmas</label>
      <label><input type="radio" name="occasion" value="new-year"> New Year’s</label>
     </div>
    </fieldset>
    <fieldset>
     <legend>Front cover</legend>
     <div class="themes">
      ${Object.entries(themes)
        .map(
          ([key, t]) => `
       <label class="theme-option" data-cover-occasion="${isNewYearCover(key) ? "new-year" : "christmas"}"${isNewYearCover(key) ? " hidden" : ""}>
        <input type="radio" name="theme" value="${key}" ${key === "evergreen" ? "checked" : ""}>
        ${
          t.thumbnail
            ? `<img class="cover-thumb" src="${t.thumbnail}" alt="" width="160" height="224" loading="lazy" decoding="async">`
            : `<span class="swatch ${key}" aria-hidden="true">${t.icon}</span>`
        }
        <span>${e(t.name)}</span>
       </label>`,
        )
        .join("")}
     </div>
     <p id="design-details" class="meta" aria-live="polite">${christmasDescription}</p>
    </fieldset>
    <div class="fields">
     <label>To: <span class="optional">Optional</span><input name="recipient" maxlength="60" placeholder="Recipient name"></label>
     <label>From: <span class="optional">Optional</span><input name="sender" maxlength="60" placeholder="Your name"></label>
    </div>
    <div class="greeting-field">
     <div class="field-heading"><label for="greeting">Your greeting</label><span id="count">0 / 280</span></div>
     <textarea id="greeting" name="greeting" maxlength="280" aria-describedby="count greeting-error" required placeholder="Write a holiday message"></textarea>
     <p id="greeting-error" class="field-error" role="alert" hidden></p>
    </div>
    <div class="photo-field">
     <label for="cover-photo">Upload your own cover <span class="optional">Optional</span></label>
     <div class="upload">
      <span class="upload-icon" aria-hidden="true">＋</span>
      <div><strong id="fileName">Choose or replace the front card image</strong><small id="photo-help">JPG, PNG or WebP, up to 5 MB. The full image fits within the cover.</small></div>
      <input id="cover-photo" type="file" name="photo" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-help photo-error">
     </div>
     <p id="photo-error" class="field-error" role="alert" hidden></p>
     <button type="button" class="text-btn" id="remove" hidden>Restore selected cover</button>
    </div>
    <p id="error" class="field-error" role="alert" tabindex="-1" hidden></p>
    <div class="form-actions">
     <a href="#full-preview" class="btn secondary preview-link">Open full-page preview</a>
     <button type="submit" class="btn primary" id="save" ${checkoutReady ? "" : "disabled"}>${complimentary ? complimentaryLabel : "Continue to Stripe · " + holidayCardPrice}</button>
    </div>
    ${checkoutReady ? "" : '<p role="status">Paid sharing is being set up. You can still personalize and preview a card.</p>'}
   </form>
   <aside class="sharing-guide" aria-labelledby="sharing-title">
    <div class="sharing-image" aria-hidden="true">
     <div class="sharing-card"><img src="${themes[featuredCover].art}" alt="" loading="lazy" decoding="async"></div>
    </div>
    <div class="sharing-copy">
     <h3 id="sharing-title">Share it your way</h3>
     <p>Send the link by email, text, or your device’s share menu.</p>
     ${
       complimentary
         ? "<p>No payment is required. Anyone with the link can open the card for seven days.</p>"
         : `<p>Stripe confirms your one-time ${holidayCardPrice} payment before you can share the link. Anyone with it can open the card for seven days.</p>`
     }
    </div>
   </aside>
  </div>
  <section class="result" id="result" hidden aria-labelledby="result-title">
   <h2 id="result-title" tabindex="-1">Your card is ready to share</h2>
   <label for="shareUrl">Shareable link</label>
   <div class="share-link"><input id="shareUrl" readonly><button type="button" class="btn primary" id="copy">Copy link</button></div>
   <div class="actions">
    <a class="btn secondary" id="email">Email</a>
    <a class="btn secondary" id="sms">Text message</a>
    <button type="button" class="btn secondary" id="share" hidden>Share…</button>
    <a class="btn secondary" id="view" target="_blank" rel="noopener noreferrer">View card</a>
   </div>
   <p id="expiryText"></p>
   <p id="copyStatus" role="status"></p>
  </section>
 </section>
 <section class="preview full-preview" id="full-preview" aria-labelledby="preview-title" tabindex="-1">
  <div class="preview-head">
   <h2 id="preview-title">LIVE PREVIEW</h2>
   <a href="#editor" class="preview-back">← Edit card</a>
  </div>
  ${card({ ...defaults, recipient: "", sender: "" }, "", "editor")}
 </section>
</main>` +
      footer,
    200,
    complimentary ? "Complimentary holiday card · Studio admin" : "Holiday Postcards",
    true,
  );
const CSS = `
* {
  box-sizing: border-box;
}
html {
  scroll-behavior: smooth;
}
body {
  margin: 0;
  background: #fcf9f3;
  color: #26352d;
  font:
    16px/1.55 system-ui,
    sans-serif;
}
button,
input,
textarea {
  font: inherit;
}
button,
a,
input,
textarea {
  touch-action: manipulation;
}
a {
  color: inherit;
  text-decoration: none;
}
button {
  cursor: pointer;
}
a:focus-visible,
button:focus-visible,
input:focus-visible,
textarea:focus-visible {
  outline: 3px solid #bc8d43;
  outline-offset: 3px;
}
[hidden] {
  display: none !important;
}
.nav {
  max-width: 1240px;
  margin: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 48px;
  gap: 20px;
  border-bottom: 1px solid #dedbd0;
}
.brand {
  font:
    700 23px Georgia,
    serif;
  display: flex;
  gap: 9px;
  align-items: center;
  white-space: nowrap;
}
.brand-icon {
  background: #1d493b;
  color: #f6d99d;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font: 23px Georgia;
}
.brand-accent {
  color: #936732;
}
.nav-label {
  font-size: 14px;
  color: #66736a;
}
.badge {
  color: #3d674e;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
  border: 1px solid #c2cfc0;
  border-radius: 40px;
  padding: 7px 12px;
  white-space: nowrap;
}
main {
  max-width: 1240px;
  margin: auto;
}
.hero {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 60px;
  padding: 70px 60px 56px;
  overflow: hidden;
}
.eyebrow {
  font-size: 12px;
  letter-spacing: 0.18em;
  font-weight: 800;
  color: #8f6835;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 18px;
}
.eyebrow span {
  height: 7px;
  width: 7px;
  border-radius: 50%;
  background: #aa783a;
}
.hero h1 {
  font:
    normal clamp(3.3rem, 6vw, 5.8rem)/0.97 Georgia,
    serif;
  letter-spacing: -0.055em;
  margin: 0 0 25px;
  color: #1d4034;
}
.hero h1 em {
  font-weight: 400;
  color: #9d6b35;
}
.lead {
  font-size: 18px;
  max-width: 490px;
  color: #5b675f;
  margin: 0 0 28px;
}
.btn {
  border: none;
  border-radius: 8px;
  padding: 14px 20px;
  font-weight: 750;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  text-align: center;
  min-height: 48px;
}
.primary {
  background: #214b3c;
  color: #fff9e8;
  box-shadow: 0 5px 15px #214b3c1c;
}
.primary:hover {
  background: #143b2d;
}
.secondary {
  border: 1px solid #b9c0b5;
  background: #fff;
  color: #214b3c;
}
.hero-notes {
  display: flex;
  gap: 19px;
  color: #657269;
  font-size: 13px;
  margin-top: 19px;
  flex-wrap: wrap;
}
.hero-art {
  position: relative;
  padding: 24px 35px;
  background: radial-gradient(ellipse, #e0e6d9, #fcf9f3 70%);
}
.hero-art .card {
  transform: rotate(2deg);
}
.floating-label {
  position: absolute;
  bottom: 0;
  right: 4px;
  background: #fffaf1;
  box-shadow: 0 6px 22px #293d3520;
  border: 1px solid #dfd3b8;
  border-radius: 30px;
  padding: 10px 18px;
  color: #7c5c2a;
  font-size: 13px;
  font-weight: 700;
}
.card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  min-height: 480px;
  aspect-ratio: auto;
  border-radius: 12px;
  padding: 38px 28px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  box-shadow: 0 14px 32px #1e39272f;
  background: radial-gradient(ellipse at top, #376a53, #113a2e 62%, #0b2a21);
  color: #fff5dc;
}
.card.snow {
  background: radial-gradient(ellipse at top, #547d96, #244962 57%, #142c45);
}
.card.gold {
  background: radial-gradient(ellipse at top, #715535, #3d2a27 57%, #20191c);
}
.card-border {
  position: absolute;
  inset: 13px;
  border: 1px solid #e4bf7990;
  border-radius: 8px;
  pointer-events: none;
}
.card-border:after {
  content: "";
  position: absolute;
  inset: 5px;
  border: 1px solid #e4bf7940;
  border-radius: 5px;
}
.card-content {
  position: relative;
  z-index: 2;
  max-width: 100%;
  width: 100%;
  padding: 6px 12px;
  overflow-wrap: anywhere;
}
.ornament {
  color: #e4c480;
  font-size: 48px;
  line-height: 1;
  margin-bottom: 16px;
  text-shadow: 0 0 20px #dfbb7855;
}
.card-kicker {
  font: 700 11px/1.4 system-ui;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #efd09a;
  margin: 0 0 8px;
}
.card h2 {
  font:
    italic normal clamp(2rem, 4vw, 3.65rem)/1.05 Georgia,
    serif;
  letter-spacing: -0.04em;
  margin: 0 0 17px;
  text-shadow: 0 3px 14px #0003;
}
.rule {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #e3c48a;
  margin: 12px auto;
  width: 70%;
}
.rule:before,
.rule:after {
  content: "";
  height: 1px;
  flex: 1;
  background: #e4bf7980;
}
.recipient {
  font:
    italic 18px Georgia,
    serif;
  color: #f2d7a7;
  margin: 12px 0;
}
.greeting {
  font:
    17px/1.55 Georgia,
    serif;
  white-space: pre-wrap;
  color: #fff6e4;
  margin: 10px auto;
  max-width: 330px;
}
.sender {
  font:
    italic 17px Georgia,
    serif;
  margin: 18px 0 4px;
  color: #edcf95;
}
.card-footer {
  font-size: 9px;
  letter-spacing: 0.22em;
  color: #dbc18b;
  margin-top: 18px;
}
.corner {
  position: absolute;
  color: #d9b97688;
  font-size: 48px;
  line-height: 1;
  z-index: -1;
}
.corner.top {
  top: 20px;
  left: 20px;
}
.corner.bottom {
  bottom: 20px;
  right: 20px;
  transform: rotate(180deg);
}
.sparkles {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}
.sparkles i {
  position: absolute;
  font-style: normal;
  color: #f9e6aa88;
  animation: twinkle 4s ease-in-out infinite alternate;
}
.sparkles i:nth-child(1) {
  top: 10%;
  left: 80%;
  font-size: 23px;
}
.sparkles i:nth-child(2) {
  top: 24%;
  left: 12%;
  animation-delay: 1s;
}
.sparkles i:nth-child(3) {
  top: 53%;
  right: 6%;
  animation-delay: 0.5s;
}
.sparkles i:nth-child(4) {
  bottom: 14%;
  left: 15%;
  animation-delay: 2s;
}
.sparkles i:nth-child(5) {
  bottom: 7%;
  right: 25%;
  animation-delay: 0.7s;
}
.sparkles i:nth-child(6) {
  top: 7%;
  right: 27%;
  animation-delay: 2s;
}
@keyframes twinkle {
  from {
    opacity: 0.35;
    transform: translateY(0);
  }
  to {
    opacity: 1;
    transform: translateY(5px);
  }
}
.card-photo {
  width: min(100%, 200px);
  max-height: 150px;
  object-fit: contain;
  border-radius: 8px;
  display: block;
  margin: 13px auto;
  box-shadow: 0 3px 14px #0004;
}
.steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  padding: 27px 60px;
  border-block: 1px solid #dedbd0;
  background: #f2f2e9;
}
.steps > div {
  display: flex;
  gap: 15px;
  align-items: center;
}
.steps b {
  font: italic 30px Georgia;
  color: #ab8149;
}
.steps span {
  font-size: 13px;
  color: #657269;
}
.steps strong {
  display: block;
  font-size: 15px;
  color: #294737;
}
.editor {
  padding: 65px 60px 80px;
  scroll-margin-top: 10px;
}
.section-head h2,
.result h2 {
  font: normal 42px Georgia;
  color: #214b3c;
  letter-spacing: -0.035em;
  margin: 0 0 8px;
}
.section-head > p:last-child {
  color: #657269;
  margin: 0 0 28px;
}
.editor-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 44px;
  align-items: start;
}
.panel {
  background: white;
  border: 1px solid #deded2;
  padding: 26px;
  border-radius: 14px;
  box-shadow: 0 8px 25px #344b3010;
}
.panel-title {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 22px;
}
.panel-title > span {
  color: #a7783f;
  background: #f7f0df;
  border-radius: 7px;
  padding: 5px 9px;
  font-weight: 700;
}
.panel-title h3 {
  margin: 0;
  font: normal 25px Georgia;
}
label,
legend {
  font-weight: 750;
  font-size: 14px;
}
label > span {
  color: #7e877e;
  font-size: 12px;
  font-weight: 500;
}
fieldset {
  border: 0;
  margin: 0 0 20px;
  padding: 0;
}
.themes {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 9px;
  margin-top: 8px;
}
.theme-option {
  display: grid;
  gap: 6px;
  text-align: center;
  position: relative;
  cursor: pointer;
  padding: 7px;
  border: 1px solid #deded2;
  border-radius: 8px;
}
.theme-option:has(input:checked) {
  border: 2px solid #24573e;
  padding: 6px;
}
.theme-option input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}
.theme-option:has(input:focus-visible) {
  outline: 3px solid #bc8d43;
}
.theme-option > span:last-child {
  font-weight: 650;
  font-size: 12px;
  color: #39483e;
}
.swatch {
  display: grid;
  place-items: center;
  font-size: 25px !important;
  color: #efd099 !important;
  height: 52px;
  border-radius: 5px;
  background: #214b3c;
}
.swatch.snow {
  position: static;
  background: #315975;
}
.swatch.gold {
  background: #50352c;
}
.fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 13px;
}
input:not([type="radio"]):not([type="file"]),
textarea {
  width: 100%;
  border: 1px solid #d5d9d0;
  background: #fafbf8;
  border-radius: 7px;
  padding: 11px;
  color: #233c30;
  margin-top: 6px;
  margin-bottom: 16px;
}
textarea {
  min-height: 112px;
  resize: vertical;
}
.upload {
  display: flex;
  gap: 12px;
  align-items: center;
  border: 1px dashed #b6c4b4;
  border-radius: 8px;
  padding: 15px;
  position: relative;
  margin: 7px 0 10px;
  background: #f6f8f3;
  cursor: pointer;
}
.upload-icon {
  font-size: 24px;
  color: #527256;
}
.upload small {
  display: block;
  font-size: 12px;
  color: #68796b;
  font-weight: 500;
}
.upload input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  cursor: pointer;
}
.upload:focus-within {
  outline: 3px solid #bc8d43;
}
.text-btn {
  border: 0;
  background: none;
  text-decoration: underline;
  color: #315f43;
  font-size: 14px;
}
.notice {
  background: #f1f4eb;
  display: flex;
  gap: 10px;
  padding: 12px;
  border-radius: 8px;
  margin: 16px 0;
  color: #50614f;
  font-size: 13px;
}
.notice p {
  margin: 0;
}
.notice > span {
  font-size: 23px;
}
.full {
  width: 100%;
}
#error {
  color: #a12d29;
  font-size: 14px;
  margin: 8px 0 0;
}
.preview {
  padding: 18px 22px 10px;
  background: #eaece3;
  border-radius: 14px;
  border: 1px solid #d6ddcf;
  position: sticky;
  top: 16px;
}
.preview-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  letter-spacing: 0.12em;
  font-weight: 800;
  color: #315e42;
  margin-bottom: 13px;
}
.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #51865e;
}
.preview-head small {
  margin-left: auto;
  letter-spacing: 0;
  color: #708070;
  font-weight: 500;
  font-size: 12px;
}
.result {
  margin-top: 26px;
  background: #fff;
  border: 1px solid #cbd9ce;
  border-radius: 14px;
  padding: 27px;
}
.result-mark {
  display: grid;
  place-items: center;
  color: white;
  background: #407451;
  border-radius: 50%;
  width: 44px;
  height: 44px;
  font-size: 24px;
  margin-bottom: 10px;
}
.actions {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
}
.result p {
  color: #627063;
}
.viewer {
  max-width: 560px;
  margin: 40px auto;
  padding: 0 20px;
  text-align: center;
}
.viewer .card {
  margin-bottom: 22px;
  min-height: 420px;
  aspect-ratio: auto;
  padding: 55px 30px;
}
.viewer .card h2 {
  font-size: clamp(2.8rem, 7vw, 4rem);
}
.viewer p.meta {
  font-size: 14px;
  color: #637065;
}
.empty {
  text-align: center;
  padding: 100px 24px;
}
.empty h1 {
  font: normal 48px Georgia;
  color: #214b3c;
}
footer {
  text-align: center;
  padding: 24px;
  border-top: 1px solid #dedbd0;
  color: #7a8173;
  font-size: 13px;
}
footer span {
  color: #ae884d;
  margin: 0 8px;
}
@media (max-width: 800px) {
  .nav {
    padding: 17px 20px;
  }
  .nav-label {
    display: none;
  }
  .hero {
    grid-template-columns: 1fr;
    gap: 20px;
    padding: 40px 22px 35px;
  }
  .hero-art {
    padding: 15px 16px;
    max-width: 470px;
    margin: auto;
    width: 100%;
  }
  .hero h1 {
    font-size: clamp(3rem, 11vw, 4.8rem);
  }
  .steps {
    grid-template-columns: 1fr;
    gap: 17px;
    padding: 24px;
  }
  .editor {
    padding: 40px 20px;
  }
  .editor-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .preview {
    position: static;
  }
  .card h2 {
    font-size: clamp(2.25rem, 8vw, 3.5rem);
  }
  .card {
    min-height: 420px;
    aspect-ratio: auto;
  }
  .panel {
    padding: 18px;
  }
  .section-head h2,
  .result h2 {
    font-size: 34px;
  }
  .fields {
    grid-template-columns: 1fr;
  }
  .badge {
    font-size: 10px;
    padding: 6px 8px;
  }
  .brand {
    font-size: 19px;
  }
  .brand-icon {
    height: 30px;
    width: 30px;
  }
  .preview {
    padding: 14px;
  }
  .hero-notes {
    gap: 10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}

/* Match the Pixel Shroom Studio storefront tokens in public/studio.css. */
:root {
  color-scheme: dark;
  --studio-background: #100e15;
  --studio-surface: #191520;
  --studio-surface-light: #21192b;
  --studio-text: #f7f3fa;
  --studio-muted: #c6bbce;
  --studio-line: #332b3d;
  --studio-accent: #d9ff55;
  --studio-accent-hover: #ecffac;
  --studio-accent-text: #141608;
  --studio-control-line: #796a86;
  --studio-error: #ffabab;
  --studio-serif: Georgia, "Times New Roman", serif;
}
body {
  background: var(--studio-background);
  color: var(--studio-text);
}
.brand-accent,
.upload-icon,
.text-btn {
  color: var(--studio-accent);
}
.hero h1,
.section-head h2,
.result h2,
.empty h1,
.panel .theme-option > span:last-child {
  color: var(--studio-text);
}
.result p {
  color: var(--studio-muted);
}
.site-footer {
  position: relative;
  background: var(--studio-background);
  border-top: 1px solid var(--studio-line);
  padding: 0;
  text-align: left;
}
.site-footer .wrap {
  width: min(calc(100% - 100px), 1320px);
  margin-inline: auto;
}
.site-footer .footer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.15rem;
  min-height: 78px;
  flex-wrap: wrap;
  padding-block: 0.8rem;
  font-size: 0.8rem;
  color: var(--studio-muted);
}
.site-footer .wordmark {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  font-size: 0.79rem;
  font-weight: 800;
  letter-spacing: 0.09em;
  white-space: nowrap;
}
.site-footer .wordmark img {
  display: block;
  border-radius: 50%;
  background: #201632;
  object-fit: cover;
}
.site-footer .wordmark b,
.site-footer a:hover {
  color: var(--studio-accent);
}
.site-footer span {
  margin: 0;
  color: inherit;
}
@media (max-width: 1050px) {
  .site-footer .wrap {
    width: min(calc(100% - 56px), 1320px);
  }
}
@media (max-width: 590px) {
  .site-footer .wrap {
    width: calc(100% - 34px);
  }
  .site-footer .wordmark {
    font-size: 0.64rem;
    gap: 0.45rem;
  }
  .site-footer .wordmark img {
    width: 33px;
    height: 33px;
  }
}
.btn.primary,
:is(.studio-main, .viewer) :is(.hero-art, .holiday-scene) .holiday-card-tools .open-button {
  background: var(--studio-accent);
  color: var(--studio-accent-text);
  border: 1px solid var(--studio-accent);
  box-shadow: none;
}
.btn.primary:not(:disabled):hover,
:is(.studio-main, .viewer) :is(.hero-art, .holiday-scene) .holiday-card-tools .open-button:hover {
  background: var(--studio-accent-hover);
  color: var(--studio-accent-text);
}
.btn.secondary {
  background: var(--studio-surface);
  color: var(--studio-text);
  border-color: var(--studio-control-line);
}
.btn.secondary:hover {
  background: var(--studio-surface-light);
}
.nav {
  position: relative;
  z-index: 1;
  background: var(--studio-background);
  max-width: 1240px;
  padding: 12px clamp(16px, 4vw, 56px);
  gap: 12px;
  border-color: var(--studio-line);
}
.nav-action {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding-inline: 14px;
  border: 1px solid var(--studio-accent);
  border-radius: 8px;
  background: var(--studio-accent);
  color: var(--studio-accent-text);
  font-size: 0.875rem;
  font-weight: 750;
  text-align: center;
  flex: none;
}
.brand {
  white-space: normal;
  min-width: 0;
  overflow-wrap: anywhere;
}
.holiday-brand-logo {
  display: block;
  width: clamp(54px, 7vw, 80px);
  height: auto;
  aspect-ratio: 1;
  object-fit: contain;
  flex: none;
  mix-blend-mode: screen;
}
.nav-action:hover {
  background: var(--studio-accent-hover);
}
:is(a, button, input, textarea, section[tabindex], h2[tabindex], .note-content):focus-visible {
  outline: 3px solid var(--studio-accent);
  outline-offset: 3px;
}
.btn {
  min-height: 48px;
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}
.btn:disabled {
  cursor: wait;
  opacity: 0.72;
}
.studio-main {
  max-width: none;
  position: relative;
  isolation: isolate;
}
.studio-main::before {
  content: "";
  position: fixed;
  inset: calc(clamp(54px, 7vw, 80px) + 25px) 0 0;
  z-index: -1;
  pointer-events: none;
  background: url("/assets/holiday-cards/candy-canes-in-snow.webp") center / cover no-repeat;
  opacity: 0.3;
}
.studio-main > .hero,
.studio-main > .editor {
  max-width: 1240px;
  margin-inline: auto;
}
.studio-main > .hero {
  position: relative;
  padding: clamp(24px, 5vw, 64px) clamp(16px, 4vw, 56px);
  gap: clamp(24px, 5vw, 68px);
}
.new-year-neon {
  display: grid;
  place-items: center;
  position: relative;
  isolation: isolate;
  container-type: inline-size;
  width: min(43vw, 190px);
  aspect-ratio: 1;
  border-radius: 50%;
  justify-self: end;
  align-self: start;
  color: #fff3fd;
  text-align: center;
  animation: neon-breathe 3.8s ease-in-out infinite;
}
.new-year-neon::before,
.new-year-neon::after {
  content: "";
  position: absolute;
  z-index: -1;
  border-radius: 50%;
  transform: rotate(-22deg);
  pointer-events: none;
}
.new-year-neon::before {
  inset: 6%;
  border: 3px solid #fff0b0;
  border-inline-color: transparent;
  box-shadow:
    0 -3px 7px -3px #ffb743,
    0 3px 7px -3px #ffb743;
  filter: drop-shadow(0 0 3px #ff9319) drop-shadow(0 0 9px #ff9b37a6);
}
.new-year-neon::after {
  inset: 12%;
  border: 2px solid #ffc2fa;
  border-inline-color: transparent;
  filter: drop-shadow(0 0 3px #fc27ff) drop-shadow(0 0 7px #dc2cbf);
}
.neon-lettering {
  position: relative;
  width: 86%;
  transform: rotate(-12deg);
  font:
    italic 800 clamp(0.82rem, 11.1cqw, 1.6rem)/1.07 "Trebuchet MS",
    system-ui,
    sans-serif;
  letter-spacing: 0.015em;
  text-transform: uppercase;
  text-shadow:
    0 0 2px #fff,
    0 0 5px #ff4b9a,
    0 0 9px #ff0d7d,
    0 0 17px #fb2b7b,
    1px 2px 4px #3b0625;
}
.neon-spark {
  display: grid;
  place-items: center;
  position: absolute;
  line-height: 1;
  font-weight: 800;
  text-shadow:
    0 0 3px currentColor,
    0 0 8px currentColor;
}
.neon-spark-blue {
  left: 1%;
  top: 43%;
  color: #7beeff;
  font-size: clamp(0.75rem, 9cqw, 1.15rem);
}
.neon-spark-gold {
  top: 11%;
  left: 16%;
  width: 6%;
  aspect-ratio: 1;
  border: 2px solid #ffe89c;
  border-radius: 50%;
  box-shadow: 0 0 8px #ffb335;
}
.neon-spark-coral {
  right: 5%;
  bottom: 16%;
  color: #ff857a;
  font-size: clamp(0.75rem, 9cqw, 1.15rem);
}
@keyframes neon-breathe {
  0%,
  100% {
    filter: brightness(0.94);
  }
  50% {
    filter: brightness(1.24);
  }
}
@media (prefers-reduced-motion: reduce) {
  .new-year-neon {
    animation: none;
  }
}
@media (min-width: 1100px) {
  .studio-main > .hero {
    max-width: 1480px;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) clamp(165px, 16vw, 232px);
    gap: clamp(20px, 3vw, 44px);
  }
  .new-year-neon {
    grid-column: 3;
    grid-row: 1;
    width: 100%;
    margin-block-start: 10px;
  }
}
@media (min-width: 801px) and (max-width: 1099px) {
  .hero-copy {
    grid-column: 1;
    grid-row: 1 / span 2;
  }
  .new-year-neon {
    grid-column: 2;
    grid-row: 1;
  }
  .hero-art {
    grid-column: 2;
    grid-row: 2;
  }
}
@media (max-width: 800px) {
  .studio-main > .hero {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    padding-block: 24px 32px;
  }
  .new-year-neon {
    grid-row: 1;
  }
  .hero h1 {
    font-size: clamp(2.5rem, 13vw, 4.1rem);
  }
  .hero-art {
    max-width: 420px;
  }
}
.hero h1 {
  font-family: var(--studio-serif);
  font-size: clamp(2.8rem, 6.6vw, 6rem);
  text-wrap: balance;
}
.hero h1 em {
  color: var(--studio-accent);
}
.hero .lead {
  color: var(--studio-muted);
  max-width: 38ch;
}
.hero-art {
  width: 100%;
  max-width: none;
  min-width: 0;
  margin: 0;
  padding: clamp(14px, 3vw, 36px);
  border-radius: 20px;
  border: 1px solid var(--studio-line);
  background:
    linear-gradient(#100e1533, #100e158c),
    url("/assets/holiday-cards/winter-wonderland.webp") center / cover,
    var(--studio-background);
}
.hero-art .holiday-card-tools {
  margin-bottom: 0;
}

.editor {
  padding: clamp(24px, 5vw, 64px) clamp(16px, 4vw, 56px);
  scroll-margin-top: 16px;
}
.section-head h2,
.result h2,
.sharing-copy h3,
.recipient-header h1 {
  font-family: var(--studio-serif);
  text-wrap: balance;
}
.section-head h1 {
  font: normal clamp(2rem, 5vw, 2.625rem)/1.15 var(--studio-serif);
  margin: 0 0 8px;
  text-wrap: balance;
}
.section-head > p:last-child {
  color: var(--studio-muted);
}
.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
#design-details {
  margin: 12px 0 0;
  color: var(--studio-muted);
  font-size: 0.875rem;
}
.studio-main .editor-grid {
  grid-template-columns: minmax(0, 1fr) minmax(250px, 340px);
  gap: clamp(20px, 4vw, 44px);
  align-items: start;
}
.panel,
.result,
.sharing-guide {
  min-width: 0;
  background: var(--studio-surface);
  border: 1px solid var(--studio-line);
  border-radius: 16px;
}
.panel {
  padding: clamp(16px, 3vw, 32px);
}
.panel fieldset {
  margin: 0 0 24px;
  padding: 0;
  border: 0;
  min-width: 0;
}
.panel legend,
.panel label,
.result label {
  font-weight: 700;
  color: var(--studio-text);
}
.panel .themes {
  gap: 8px;
  margin-top: 12px;
}
.occasion-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.occasion-options label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--studio-line);
  border-radius: 8px;
  cursor: pointer;
}
.occasion-options label:has(:checked) {
  border-color: var(--studio-accent);
  background: var(--studio-surface-light);
}
.occasion-options input {
  accent-color: var(--studio-accent);
}
.panel .theme-option {
  min-height: 72px;
  border-color: var(--studio-line);
  background: var(--studio-surface);
}
.panel .theme-option:has(input:checked) {
  border-color: var(--studio-accent);
  background: var(--studio-surface-light);
  box-shadow: inset 0 0 0 1px var(--studio-accent);
}
.panel .theme-option:has(input:checked) > span:last-child {
  font-weight: 800;
}
.panel .theme-option:has(input:focus-visible),
.upload:focus-within {
  outline: 3px solid var(--studio-accent);
  outline-offset: 3px;
}
.panel .theme-option > span:last-child {
  font-size: 0.8125rem;
}
.panel .swatch {
  height: 36px;
}
.panel .themes {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.panel .theme-option {
  overflow-wrap: anywhere;
}
.panel .theme-option:has(.cover-thumb) {
  align-content: start;
}
.cover-thumb {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 5/7;
  object-fit: contain;
  border-radius: 5px;
  background: #08171d;
}
.holiday-card-stage .card-cover.illustrated-cover:before,
.holiday-card-stage .card-cover.illustrated-cover :is(.card-content, .card-footer, .corner) {
  display: none;
}
.fields {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.optional,
#count {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--studio-muted);
}
.panel input:not([type="radio"]):not([type="file"]),
.panel textarea,
.share-link input {
  min-height: 48px;
  min-width: 0;
  border-color: var(--studio-control-line);
  background: var(--studio-background);
  color: var(--studio-text);
}
.panel textarea {
  min-height: 128px;
  margin-bottom: 0;
  resize: vertical;
}
.field-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.greeting-field,
.photo-field {
  margin-bottom: 20px;
}
.upload {
  background: var(--studio-surface-light);
  border-color: var(--studio-control-line);
}
.upload:hover {
  background: #2b2137;
}
.upload:has([aria-invalid="true"]) {
  border-color: var(--studio-error);
}
.upload strong,
.upload small {
  overflow-wrap: anywhere;
}
.upload small {
  color: var(--studio-muted);
  font-size: 0.8125rem;
}
.field-error {
  color: var(--studio-error);
  font-size: 0.875rem;
  margin: 8px 0 0;
}
#error {
  margin: 0 0 12px;
}
[aria-invalid="true"]:not([type="file"]) {
  outline: 2px solid var(--studio-error);
  outline-offset: 1px;
}
.text-btn {
  min-height: 44px;
}
.form-actions,
.share-link {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.form-actions > * {
  flex: 1 1 180px;
}
.form-actions .preview-link {
  margin: 0;
}
.sharing-guide {
  overflow: hidden;
  box-shadow: 0 8px 22px #0003;
}
.sharing-image {
  display: grid;
  place-items: center;
  aspect-ratio: 16/11;
  min-height: 148px;
  padding: 12px;
  background:
    url("/assets/holiday-cards/winter-wonderland.webp") right center / cover,
    var(--studio-background);
}
.sharing-card {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  width: clamp(68px, 38%, 116px);
  aspect-ratio: 5/7;
  padding: 6px;
  border: 2px solid #e9c983;
  border-radius: 8px;
  background: #08171d;
  box-shadow:
    0 8px 22px #0009,
    inset 0 0 0 1px #796741;
}
.sharing-card img {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: contain;
  border: 1px solid #b89c63;
  border-radius: 3px;
}
.sharing-copy {
  padding: 20px;
}
.sharing-copy h3 {
  font-size: 1.5rem;
  margin: 0 0 10px;
}
.sharing-copy p {
  color: var(--studio-muted);
  margin: 0 0 8px;
}
.sharing-copy p:last-child {
  margin-bottom: 0;
}
.result {
  margin-top: 24px;
  padding: clamp(16px, 3vw, 28px);
}
.result h2 {
  margin: 0 0 16px;
}
.checkout-state .btn {
  margin: 0 8px 8px 0;
}
.checkout-state h2 {
  font: normal 2rem var(--studio-serif);
  margin: 0 0 8px;
}
.share-link {
  margin: 6px 0 16px;
}
.share-link #shareUrl {
  width: auto;
  flex: 1 1 220px;
  margin: 0;
}
.share-link button {
  white-space: nowrap;
}
.full-preview {
  width: 100%;
  min-height: 100svh;
  padding: 0;
  border: 0;
  border-radius: 0;
  position: relative;
  top: auto;
  background: var(--studio-background);
  color: #fff;
  scroll-margin-top: 0;
}
.full-preview .preview-head,
.recipient-header {
  min-height: 64px;
  padding: 10px clamp(16px, 4vw, 56px);
  margin: 0;
  background: var(--studio-background);
  gap: 12px;
  color: var(--studio-text);
}
.preview-head h2 {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 750;
  letter-spacing: 0.1em;
}
.preview-back {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  margin-left: auto;
  border: 1px solid var(--studio-control-line);
  padding: 6px 13px;
  border-radius: 8px;
  letter-spacing: 0;
  font-size: 0.875rem;
  font-weight: 650;
  white-space: nowrap;
}
.preview-back:hover {
  background: #ffffff18;
}
.preview-back:focus-visible,
.hero-art button:focus-visible,
.holiday-scene button:focus-visible {
  outline-color: var(--studio-accent);
}
.viewer:has(.holiday-scene) {
  max-width: none;
  margin: 0;
  padding: 0;
}
.recipient-header {
  display: grid;
  place-items: center;
}
.recipient-header h1 {
  font-size: clamp(1.25rem, 3.4vw, 1.8rem);
  margin: 0;
}
.viewer .holiday-scene + .meta {
  padding-inline: 20px;
  color: var(--studio-muted);
}
.viewer:has(.holiday-scene) > .btn {
  margin-bottom: 24px;
}
@media (max-width: 600px), (max-width: 900px) and (max-height: 500px) {
  .nav:has(+ .viewer .holiday-scene) {
    padding-block: 5px;
  }
  .nav:has(+ .viewer .holiday-scene) .holiday-brand-logo {
    width: 40px;
  }
  .nav:has(+ .viewer .holiday-scene) .nav-action {
    border-color: var(--studio-control-line);
    background: transparent;
    color: var(--studio-text);
  }
  .viewer .recipient-header {
    min-height: 0;
    padding-block: 8px 10px;
  }
  .viewer .recipient-header h1 {
    font-size: 1.125rem;
    line-height: 1.3;
  }
  .viewer .holiday-scene {
    --recipient-card-width: min(
      350px,
      calc(100vw - 54px),
      max(126px, calc((100svh - 218px) * 5 / 7))
    );
    min-height: 0;
    padding: 12px 16px 14px;
  }
  .viewer .holiday-scene .holiday-card-stage {
    margin-block: 0;
    padding: 8px 0;
  }
  .viewer .holiday-scene .holiday-card-stage .holiday-book {
    width: var(--recipient-card-width);
  }
  .viewer .holiday-card-stage .card-cover h2 {
    font-size: clamp(1.125rem, calc(var(--recipient-card-width) / 10), 2.6rem);
  }
  .viewer .holiday-scene .holiday-card-stage.is-open .holiday-book {
    width: var(--recipient-card-width);
    margin-left: var(--recipient-card-width);
    margin-right: 0;
  }
  .viewer .holiday-card-inside-right .note-title {
    font-size: clamp(1.375rem, 6vw, 2rem);
  }
  .viewer .holiday-card-inside-right .greeting {
    font-size: 1.0625rem;
    line-height: 1.5;
  }
  .viewer .holiday-card-inside-right :is(.recipient, .sender) {
    font-size: 1rem;
  }
  .viewer .holiday-scene .holiday-card-ground {
    height: 10px;
    margin-top: 0;
  }
  .viewer .holiday-scene .holiday-card-tools {
    margin: 6px 0 0;
  }
  .viewer .holiday-scene .holiday-card-tools .open-button {
    width: min(100%, 16rem);
    min-height: 48px;
    font-size: 1rem;
  }
  .viewer .holiday-scene + .meta {
    margin: 12px auto;
  }
}
@media (min-width: 601px) and (max-width: 900px) and (max-height: 500px) {
  .viewer .holiday-scene {
    --recipient-card-width: min(210px, 43.5svh);
    padding: 4px 16px 6px;
  }
  .viewer .recipient-header {
    padding-block: 4px 6px;
  }
  .viewer .holiday-scene .holiday-card-stage {
    padding: 4px 0;
  }
  .viewer .holiday-scene .holiday-card-stage.is-open .holiday-book {
    width: var(--recipient-card-width);
    margin-left: 50%;
  }
  .viewer .holiday-card-stage.is-open .holiday-card-inside-right {
    padding: 12px 20px;
  }
  .viewer .holiday-card-inside-right .note-title {
    font-size: 1.4rem;
    margin-bottom: 4px;
  }
  .viewer .holiday-card-inside-right :is(.recipient, .sender, .greeting, .rule) {
    margin-block: 4px;
  }
  .viewer .holiday-scene .holiday-card-ground {
    height: 4px;
  }
  .viewer .holiday-scene .holiday-card-tools {
    margin: 2px 0 0;
  }
  .viewer .holiday-scene .holiday-card-tools .open-button {
    width: auto;
    min-height: 40px;
    padding: 6px 16px;
    font-size: 0.875rem;
  }
}
@media (max-width: 850px) {
  .studio-main .editor-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .sharing-guide {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  }
  .sharing-image {
    aspect-ratio: auto;
  }
}
@media (max-width: 460px) {
  .panel .themes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .fields {
    grid-template-columns: minmax(0, 1fr);
  }
  .form-actions > *,
  .share-link > * {
    flex-basis: 100%;
  }
  .nav {
    padding-inline: 16px;
    gap: 8px;
  }
  .nav-action {
    min-height: 44px;
    padding-inline: 8px;
    font-size: 0.8125rem;
  }
  .brand {
    font-size: clamp(0.875rem, 4.2vw, 1.1rem);
  }
  .sharing-guide {
    grid-template-columns: minmax(0, 1fr);
  }
  .sharing-image {
    aspect-ratio: 16/10;
  }
}
@media (max-width: 360px) {
  .holiday-brand-logo {
    width: 46px;
  }
  .brand {
    font-size: 0.875rem;
    gap: 6px;
  }
  .nav-action {
    font-size: 0.75rem;
  }
  .hero h1 {
    font-size: 2.35rem;
  }
  .hero-art {
    padding: 10px;
  }
}
.studio-skip {
  position: absolute;
  z-index: 20;
  inset: 1rem auto auto 1rem;
  background: var(--studio-surface);
  color: var(--studio-text);
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  transform: translateY(calc(-100% - 2rem));
}
.studio-skip:focus {
  transform: none;
}
.card-editor-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0 0 1rem;
}
.card-editor-links a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--studio-text);
  background: var(--studio-surface);
  border: 1px solid var(--studio-line);
  border-radius: 0.55rem;
  padding: 0.45rem 0.85rem;
  font-weight: 700;
}
.card-editor-links a:hover {
  text-decoration: underline;
}
.card-editor-links a:focus-visible,
.studio-skip:focus-visible {
  outline: 2px solid #d9ff55;
  outline-offset: 3px;
}
.preview-back,
.occasion-options label {
  min-height: 44px;
}
.preview-back {
  display: inline-flex;
  align-items: center;
}

`;
const JS = `
const formatCardName = ${formatCardName.toString()};
const defaultGreeting = ${JSON.stringify(defaults.greeting)};
const christmasDescription = ${JSON.stringify(christmasDescription)};
const isNewYearCover = ${isNewYearCover.toString()};
const form = document.getElementById("form"),
  preview = document.querySelector(".preview .holiday-card-display"),
  photo = preview.querySelector("#cardPhoto"),
  fields = form.elements,
  themes = ${JSON.stringify(themes)};
const complimentary = form.hasAttribute("data-complimentary");
let blobUrl = "";
const cover = preview.querySelector(".card-cover");
const coverChoices = [...form.querySelectorAll("[data-cover-occasion]")];
const selectedCovers = { christmas: "evergreen", "new-year": "new-year" };
function syncOccasion() {
  const occasion = fields.occasion.value;
  for (const label of coverChoices) label.hidden = label.dataset.coverOccasion !== occasion;
  fields.theme.value = selectedCovers[occasion];
}
function updateCoverClass() {
  const key = fields.theme?.value || "evergreen";
  cover.className =
    "card card-cover " + key + (themes[key]?.art && !blobUrl ? " illustrated-cover" : "");
}
function syncCoverArtwork() {
  const theme = themes[fields.theme?.value] || themes.evergreen;
  const artwork = blobUrl || theme.art;
  photo.hidden = !artwork;
  photo.alt = blobUrl ? "Your front card artwork" : theme.name;
  if (artwork) photo.src = artwork;
  else photo.removeAttribute("src");
  updateCoverClass();
}
function update() {
  const key = fields.theme.value;
  const t = themes[key];
  const stage = preview.querySelector(".holiday-card-stage");
  if (stage.dataset.theme !== key) {
    stage.dataset.theme = key;
    stage.dataset.occasion = isNewYearCover(key) ? "new-year" : "christmas";
    stage.dispatchEvent(new Event("cardthemechange"));
    document.getElementById("design-details").textContent = t.description || christmasDescription;
    fields.greeting.placeholder = t.greeting || "Write a holiday message";
  }
  updateCoverClass();
  preview.querySelector(".ornament").textContent = t.icon;
  preview.querySelector("#cardTitle").textContent = t.title;
  preview.querySelector("#cardKicker").textContent = t.subtitle;
  preview.querySelector(".note-title").textContent = t.noteTitle || "Made just for you";
  preview.querySelector("#cardRecipient").textContent = formatCardName(
    "To",
    fields.recipient.value,
  );
  preview.querySelector("#cardSender").textContent = formatCardName("From", fields.sender.value);
  preview.querySelector("#cardGreeting").textContent =
    fields.greeting.value || t.greeting || defaultGreeting;
  document.getElementById("count").textContent = fields.greeting.value.length + " / 280";
}
form.addEventListener("input", (event) => {
  if (event.target.name === "occasion" || event.target.name === "theme") return;
  update();
});
form.addEventListener("change", (event) => {
  if (event.target.name === "occasion") syncOccasion();
  else if (event.target.name === "theme")
    selectedCovers[fields.occasion.value] = fields.theme.value;
  else return;
  update();
  syncCoverArtwork();
});
for (const link of document.querySelectorAll("[data-choose-new-year]"))
  link.addEventListener("click", () => {
    const choice = form.querySelector('[name="occasion"][value="new-year"]');
    choice.checked = true;
    choice.dispatchEvent(new Event("change", { bubbles: true }));
  });
const file = fields.photo;
const save = document.getElementById("save");
const saveLabel = save.textContent;
const saveAvailable = !save.disabled;
const remove = document.getElementById("remove");
const fileName = document.getElementById("fileName");
const error = document.getElementById("error");
const photoError = document.getElementById("photo-error");
const greetingError = document.getElementById("greeting-error");
const result = document.getElementById("result");

function showError(element, message, field) {
  element.textContent = message;
  element.hidden = !message;
  if (field) {
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }
}
function clearPhoto() {
  if (blobUrl) URL.revokeObjectURL(blobUrl);
  blobUrl = "";
  file.value = "";
  syncCoverArtwork();
  remove.hidden = true;
  fileName.textContent = "Choose or replace the front card image";
}
file.addEventListener("change", () => {
  showError(photoError, "", file);
  const image = file.files[0];
  if (!image) {
    clearPhoto();
    return;
  }
  if (
    image.size > 5 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(image.type)
  ) {
    clearPhoto();
    showError(
      photoError,
      "Choose a JPG, PNG or WebP image no larger than 5 MB, or restore the selected cover.",
      file,
    );
    remove.hidden = false;
    return;
  }
  if (blobUrl) URL.revokeObjectURL(blobUrl);
  blobUrl = URL.createObjectURL(image);
  syncCoverArtwork();
  remove.hidden = false;
  fileName.textContent = image.name;
});
remove.addEventListener("click", () => {
  showError(photoError, "", file);
  clearPhoto();
  file.focus();
});
fields.greeting.addEventListener("invalid", () => {
  showError(greetingError, "Write a greeting for your card.", fields.greeting);
});
fields.greeting.addEventListener("input", () => {
  if (fields.greeting.value.trim()) showError(greetingError, "", fields.greeting);
});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!saveAvailable || save.disabled) return;
  showError(error, "");
  if (!fields.greeting.value.trim()) {
    showError(greetingError, "Write a greeting for your card.", fields.greeting);
    fields.greeting.focus();
    return;
  }
  showError(greetingError, "", fields.greeting);
  if (!photoError.hidden) {
    file.focus();
    return;
  }
  save.disabled = true;
  save.textContent = complimentary ? "Creating card link…" : "Opening Stripe checkout…";
  const failure = complimentary ? "Could not create the card link." : "Could not start checkout.";
  try {
    const response = await fetch(form.action, { method: "POST", body: new FormData(form) });
    const created = await response.json();
    if (!response.ok) throw Error(created.error || failure);
    if (complimentary) {
      showShareResult(created);
      save.disabled = false;
      save.textContent = saveLabel;
    } else {
      location.assign(created.url);
    }
  } catch (err) {
    showError(error, err.message || failure);
    error.focus();
    save.disabled = false;
    save.textContent = saveLabel;
  }
});
window.addEventListener("pageshow", () => {
  save.disabled = !saveAvailable;
  save.textContent = saveLabel;
  const key = fields.theme.value;
  if (key && (isNewYearCover(key) ? "new-year" : "christmas") === fields.occasion.value) {
    selectedCovers[fields.occasion.value] = key;
  }
  syncOccasion();
  update();
  syncCoverArtwork();
});

function showShareResult(card) {
  const url = new URL(card.path, location.origin).href;
  document.getElementById("shareUrl").value = url;
  document.getElementById("view").href = url;
  document.getElementById("email").href =
    "mailto:?subject=" +
    encodeURIComponent("A holiday card for you!") +
    "&body=" +
    encodeURIComponent("I made a holiday card for you: " + url);
  document.getElementById("sms").href =
    "sms:?body=" + encodeURIComponent("A holiday card for you! " + url);
  document.getElementById("expiryText").textContent =
    "Expires " + new Date(card.expiresAt).toLocaleString();
  document.getElementById("copyStatus").textContent = "";
  const share = document.getElementById("share");
  share.hidden = !navigator.share;
  share.onclick = () => navigator.share({ title: "A holiday card for you", url }).catch(() => {});
  result.hidden = false;
  document.getElementById("result-title").focus();
}

const checkoutParams = new URL(location.href).searchParams;
const sessionId = checkoutParams.get("session_id");
const draftId = checkoutParams.get("draft");
if (!complimentary && (sessionId || draftId)) {
  const state = document.getElementById("checkout-state");
  const message = document.getElementById("checkout-message");
  const resume = document.getElementById("resume-checkout");
  const retry = document.getElementById("check-payment");
  state.hidden = false;
  document.getElementById("checkout-heading").focus();
  const check = async () => {
    retry.hidden = true;
    message.textContent = sessionId
      ? "Checking payment with Stripe…"
      : "Checking your saved checkout…";
    try {
      const path = sessionId
        ? "/holiday-cards/checkout/result?session_id=" + encodeURIComponent(sessionId)
        : "/holiday-cards/checkout/resume?draft=" + encodeURIComponent(draftId);
      const response = await fetch(path);
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Could not verify checkout.");
      if (sessionId || data.paid) {
        state.hidden = true;
        showShareResult(data.paid || data);
      } else {
        message.textContent = "Checkout was canceled. Resume to use your saved card.";
        resume.href = data.url;
        resume.hidden = false;
      }
    } catch (err) {
      message.textContent = err.message || "Could not verify checkout.";
      retry.hidden = false;
    }
  };
  retry.addEventListener("click", check);
  check();
}
document.getElementById("copy").addEventListener("click", async () => {
  let input = document.getElementById("shareUrl");
  try {
    await navigator.clipboard.writeText(input.value);
    document.getElementById("copyStatus").textContent = "Copied!";
  } catch {
    input.focus();
    input.select();
    document.getElementById("copyStatus").textContent = "Select and copy the link above.";
  }
});
`;

// The Worker authenticates every request to this route before calling it.
export async function adminHolidayCardsRoute(request, env) {
  if (request.method === "GET") return landing(true, true);
  if (request.method !== "POST") return json({ error: "GET or POST required." }, 405);
  try {
    return json(await createComplimentaryHolidayCard(request, env, themes), 201);
  } catch (error) {
    return cardRouteError(error);
  }
}

export async function holidayCardsRoute(request, env, url = new URL(request.url)) {
  const path = url.pathname;
  try {
    if (path === HOLIDAY_CARD_PATH || path === HOLIDAY_CARD_PATH + "/") {
      if (request.method === "HEAD") return new Response(null, { headers: landing().headers });
      if (request.method !== "GET") return json({ error: "GET required." }, 405);
      return landing(await holidayCheckoutReady(env));
    }
    if (path === HOLIDAY_CARD_PATH + "/checkout") {
      if (request.method !== "POST") return json({ error: "POST required." }, 405);
      return json(await startHolidayCheckout(request, env, themes), 201);
    }
    if (path === HOLIDAY_CARD_PATH + "/stripe-webhook") {
      if (request.method !== "POST") return json({ error: "POST required." }, 405);
      return json(await processHolidayWebhook(request, env));
    }
    if (request.method !== "GET") return json({ error: "GET required." }, 405);
    if (path === HOLIDAY_CARD_PATH + "/checkout/result") {
      return json(await paidHolidayCard(url.searchParams.get("session_id"), env));
    }
    if (path === HOLIDAY_CARD_PATH + "/checkout/resume") {
      return json(await resumeHolidayCheckout(url.searchParams.get("draft"), env));
    }
    const match = /^\/holiday-cards\/card\/([a-f0-9]{64})(\/photo)?$/.exec(path);
    if (!match) return json({ error: "Page not found." }, 404);
    const saved = await findHolidayCard(env, match[1]);
    if (match[2]) {
      if (!saved?.photo_type) return json({ error: "Image not available." }, 404);
      const photo = await holidayCardPhoto(env, saved);
      return photo
        ? new Response(photo, { headers: { ...security, "Content-Type": saved.photo_type } })
        : json({ error: "Image not available." }, 404);
    }
    if (!saved)
      return html(
        brand +
          '<main class="empty"><h1>This card is unavailable</h1><p>The link may have expired.</p><a class="btn secondary" href="/holiday-cards">Create a holiday card</a></main>' +
          footer,
        404,
      );
    const photo = saved.photo_type
      ? HOLIDAY_CARD_PATH + "/card/" + saved.card_token + "/photo"
      : "";
    const heading = isNewYearCover(saved.theme)
      ? "A New Year’s card for you"
      : "A holiday card for you";
    return html(
      brand +
        '<main class="viewer"><header class="recipient-header"><h1>' +
        heading +
        "</h1></header>" +
        card(saved, photo, true) +
        '<p class="meta">Available until ' +
        e(new Date(saved.expires_at).toUTCString()) +
        '.</p><a href="/holiday-cards#editor" class="btn secondary">Create your own holiday card</a></main>' +
        footer,
      200,
      heading,
    );
  } catch (error) {
    return cardRouteError(error);
  }
}

function cardRouteError(error) {
  if (
    Number.isInteger(error.status) &&
    error.status >= 400 &&
    error.status < 500 &&
    error.name !== "StripeRequestError"
  ) {
    return json({ error: error.message }, error.status);
  }
  if (error.status === 503 && error.name !== "StripeRequestError" && error.constructor === Error)
    return json({ error: error.message }, 503);
  console.error("Holiday card request failed", error?.name);
  return json({ error: "Holiday card service is temporarily unavailable. Please try again." }, 503);
}
