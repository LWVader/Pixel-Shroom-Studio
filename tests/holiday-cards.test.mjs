import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import vm from "node:vm";
import worker from "../worker.mjs";
import { cleanupHolidayCards } from "../lib/holiday-card-payments.mjs";

const origin = "https://www.pixelshroomstudio.com";
const root = "/holiday-cards";

function model() {
  const sqlite = new DatabaseSync(":memory:", { enableForeignKeyConstraints: true });
  sqlite.exec(
    readFileSync(new URL("../migrations/campaign/0008_holiday_cards.sql", import.meta.url), "utf8"),
  );
  const env = {
    STRIPE_SECRET_KEY: "sk_test_mock",
    STRIPE_HOLIDAY_WEBHOOK_SECRET: "whsec_test_mock",
    CAMPAIGN_DB: {
      prepare(sql) {
        return {
          bind(...values) {
            const statement = sqlite.prepare(sql);
            const args = values.map((v) => (v instanceof ArrayBuffer ? new Uint8Array(v) : v));
            return {
              first: async () => statement.get(...args),
              run: async () => statement.run(...args),
              all: async () => ({ results: statement.all(...args) }),
            };
          },
        };
      },
      async batch(statements) {
        sqlite.exec("BEGIN");
        try {
          const results = [];
          for (const statement of statements) results.push(await statement.run());
          sqlite.exec("COMMIT");
          return results;
        } catch (error) {
          sqlite.exec("ROLLBACK");
          throw error;
        }
      },
    },
  };
  return {
    sqlite,
    env,
    request: (path, init) => worker.fetch(new Request(origin + path, init), env),
  };
}

test("studio sells exactly one USD 2.95 card and fulfills only verified payments", async (t) => {
  const { sqlite, env, request } = model();
  t.after(() => sqlite.close());
  let session,
    checkoutBody,
    stripeCalls = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(url.startsWith("https://api.stripe.com/v1/checkout/sessions"));
    stripeCalls++;
    if (options.method === "POST") {
      checkoutBody = options.body;
      session = {
        id: "cs_test_pixelshroomholidaycard",
        livemode: false,
        url: "https://checkout.stripe.com/c/pay/cs_test_pixelshroomholidaycard",
        status: "open",
        payment_status: "unpaid",
        mode: "payment",
        currency: "usd",
        amount_total: 295,
        metadata: {
          purpose: checkoutBody.get("metadata[purpose]"),
          draft: checkoutBody.get("metadata[draft]"),
        },
      };
    }
    return Response.json(session);
  });
  const page = await request(root);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(
    html,
    /<script nonce="[^"]+" defer src="\/assets\/holiday-cards\/card-motion\.js\?v=new-year-pendulum"><\/script>/,
  );
  assert.match(page.headers.get("Content-Security-Policy"), /script-src 'nonce-[\w+/=]+'/);
  assert.match(html, /Continue to Stripe · \$2\.95/);
  assert.doesNotMatch(html, /class="corner bottom"/);
  assert.match(html, /Enchanted Christmas Village Under Aurora Lights/);
  assert.match(html, /\/assets\/holiday-cards\/aurora-village-thumb.webp/);
  for (const script of html.matchAll(/<script nonce="[^"]+">([\s\S]*?)<\/script>/g))
    new Function(script[1]);

  const data = new FormData();
  for (const [name, value] of Object.entries({
    theme: "aurora-village",
    greeting: "Merry Christmas!",
    recipient: "Alex",
    sender: "Morgan",
  }))
    data.set(name, value);
  const photo = new Uint8Array(1100000);
  photo.set([82, 73, 70, 70, 195, 169, 0, 0, 87, 69, 66, 80]);
  photo[photo.length - 1] = 123;
  data.set("photo", new File([photo], "front.webp", { type: "image/webp" }));

  assert.equal(
    (
      await request(root + "/checkout", {
        method: "POST",
        body: data,
        headers: { Origin: "https://unrelated.example" },
      })
    ).status,
    403,
  );
  const retired = new FormData();
  retired.set("greeting", "Happy New Year!");
  for (const theme of ["new-year-midnight", "new-year-fireworks"]) {
    retired.set("theme", theme);
    assert.equal(
      (
        await request(root + "/checkout", {
          method: "POST",
          body: retired,
          headers: { Origin: origin },
        })
      ).status,
      400,
    );
  }
  assert.equal(stripeCalls, 0);
  const started = await request(root + "/checkout", {
    method: "POST",
    body: data,
    headers: { Origin: origin },
  });
  assert.equal(started.status, 201);
  assert.deepEqual(await started.json(), { url: session.url });
  assert.equal(checkoutBody.get("line_items[0][quantity]"), "1");
  assert.equal(checkoutBody.get("line_items[0][price_data][unit_amount]"), "295");
  assert.equal(checkoutBody.get("line_items[0][price_data][currency]"), "usd");
  assert.equal(checkoutBody.get("mode"), "payment");
  assert.equal(
    checkoutBody.get("success_url"),
    origin + root + "?session_id={CHECKOUT_SESSION_ID}",
  );
  assert.equal(sqlite.prepare("SELECT count(*) n FROM holiday_card_photo_parts").get().n, 3);
  assert.equal(sqlite.prepare("SELECT card_token FROM holiday_cards").get().card_token, null);
  const finish = root + "/checkout/result?session_id=" + session.id;
  assert.equal((await request(finish)).status, 409);
  assert.equal((await request(root + "/card/" + session.metadata.draft)).status, 404);
  assert.equal(
    (await request(root + "/checkout/resume?draft=" + session.metadata.draft)).status,
    200,
  );

  session.status = "complete";
  session.payment_status = "paid";
  const signedBody = JSON.stringify({
    type: "checkout.session.completed",
    data: { object: session },
  });
  const stamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", env.STRIPE_HOLIDAY_WEBHOOK_SECRET)
    .update(stamp + "." + signedBody)
    .digest("hex");
  const event = root + "/stripe-webhook";
  assert.equal((await request(event, { method: "POST", body: signedBody })).status, 400);
  assert.equal(sqlite.prepare("SELECT card_token FROM holiday_cards").get().card_token, null);
  session.amount_total = 294;
  assert.equal((await request(finish)).status, 404);
  session.amount_total = 295;
  const signed = () =>
    request(event, {
      method: "POST",
      body: signedBody,
      headers: { "Stripe-Signature": "t=" + stamp + ",v1=" + signature },
    });
  assert.equal((await signed()).status, 200);
  const first = await (await request(finish)).json();
  assert.match(first.path, /\/holiday-cards\/card\/[a-f0-9]{64}$/);
  assert.equal((await signed()).status, 200);
  assert.deepEqual(await (await request(finish)).json(), first);

  const shared = await (await request(first.path)).text();
  assert.match(shared, /To: Alex/);
  assert.match(shared, /From: Morgan/);
  assert.match(shared, /Merry Christmas!/);
  assert.doesNotMatch(shared, /class="corner bottom"/);
  const image = await request(first.path + "/photo");
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("Content-Type"), "image/webp");
  assert.deepEqual(new Uint8Array(await image.arrayBuffer()), photo);
  await cleanupHolidayCards(env, first.expiresAt);
  assert.equal((await request(first.path)).status, 404);
  assert.equal(sqlite.prepare("SELECT count(*) n FROM holiday_card_photo_parts").get().n, 0);
});

test("card preview is usable before payments are configured", async () => {
  const response = await worker.fetch(new Request(origin + root), {});
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /id="save" disabled/);
  assert.match(html, /Paid sharing is being set up/);
  assert.match(html, /id="full-preview"/);
});

test("flight switches to anchored splat, held impact, gravity slide, landing and resets on close", async () => {
  const browserScript = readFileSync(
    new URL("../public/assets/holiday-cards/card-motion.js", import.meta.url),
    "utf8",
  );
  const animations = [],
    nodes = [];
  class FakeElement {
    constructor() {
      this.children = [];
      this.events = {};
      this.style = { setProperty() {} };
      this.classes = new Set();
      this.classList = {
        toggle: (n, flag) => (flag ? this.classes.add(n) : this.classes.delete(n)),
      };
      this.offsetWidth = 400;
    }
    append(node) {
      this.children.push(node);
    }
    addEventListener(n, f) {
      this.events[n] = f;
    }
    setAttribute(n, v) {
      this[n] = v;
    }
    querySelectorAll() {
      return [];
    }
    getBoundingClientRect() {
      return { width: 400, height: 133, left: 180, right: 580, top: 200 };
    }
    animate(frames, options) {
      let a = {
        frames,
        options,
        cancel() {
          this.cancelled = true;
        },
      };
      animations.push(a);
      return a;
    }
  }
  const stage = new FakeElement(),
    button = new FakeElement(),
    hint = new FakeElement(),
    cover = new FakeElement(),
    front = new FakeElement(),
    left = new FakeElement(),
    right = new FakeElement();
  stage.querySelector = (s) =>
    ({
      ".holiday-card-cover": cover,
      ".holiday-card-front": front,
      ".holiday-card-left": left,
      ".holiday-card-right": right,
    })[s];
  stage.getBoundingClientRect = () => ({ left: 350, top: 120, width: 550, height: 490 });
  const body = new FakeElement(),
    scene = new FakeElement(),
    media = { matches: false, addEventListener() {} };
  scene.getBoundingClientRect = () => ({ left: 200, top: 1200, width: 960, height: 720 });
  stage.getBoundingClientRect = () => ({ left: 350, top: 1320, width: 550, height: 490 });
  front.getBoundingClientRect = () => ({ left: 510, top: 1330, width: 250, height: 480 });
  const display = {
    closest: (s) => (s === ".holiday-scene" ? scene : null),
    querySelector: (s) =>
      ({ ".holiday-card-stage": stage, ".open-button": button, ".holiday-card-hint": hint })[s],
  };
  vm.runInNewContext(browserScript, {
    document: {
      querySelectorAll: () => [display],
      body,
      createElement: (tag) => {
        const n = new FakeElement();
        n.tag = tag;
        nodes.push(n);
        return n;
      },
    },
    window: { innerWidth: 1200, innerHeight: 800, matchMedia: () => media, addEventListener() {} },
    Element: FakeElement,
  });
  const img = nodes.find((n) => n.tag === "img");
  img.events.load();
  assert.equal(animations[0].options.duration, 8200);
  assert.equal(scene.children.length, 1);
  assert.equal(body.children.length, 0);
  assert.match(animations[0].frames.at(-1).transform, /translate3d\(990px,/);
  button.events.click();
  const approach = animations.at(-1);
  assert.equal(approach.options.duration, 740);
  assert.ok(stage.classes.has("is-opening"));
  assert.ok(!stage.classes.has("is-open"));
  assert.equal(button.textContent, "Cancel opening");
  approach.onfinish();
  const splat = animations.at(-1);
  assert.equal(splat.options.duration, 1150);
  assert.ok(stage.classes.has("is-impact"));
  assert.ok(!stage.classes.has("is-open"));
  assert.equal(nodes.find((n) => n.className === "santa-impact-flash").style.left, "350px");
  assert.equal(nodes.filter((n) => n.className === "santa-flight-spark").length, 9);
  assert.equal(nodes.filter((n) => n.className === "santa-impact-flash").length, 1);
  assert.match(splat.frames[1].transform, /scale\(0.22,1.48\)/);
  assert.equal(splat.frames[2].transform, splat.frames[3].transform);
  splat.onfinish();
  const slide = animations.at(-1);
  assert.equal(slide.options.duration, 3100);
  assert.ok(stage.classes.has("is-impact"));
  assert.ok(!stage.classes.has("is-open"));
  assert.equal(slide.frames[0].transform, splat.frames.at(-1).transform);
  const yOf = (f) => Number(f.transform.match(/translate3d\(-?\d+px,(-?\d+)px,0\)/)[1]);
  assert.ok(yOf(slide.frames.at(-1)) > yOf(slide.frames[0]));
  assert.ok(
    yOf(slide.frames[1]) - yOf(slide.frames[0]) < yOf(slide.frames[3]) - yOf(slide.frames[2]),
  );
  slide.onfinish();
  const land = animations.at(-1);
  assert.equal(land.options.duration, 1400);
  assert.ok(stage.classes.has("is-impact"));
  assert.equal(land.frames[1].transform, land.frames[2].transform);
  land.onfinish();
  assert.equal(scene.children[0].hidden, true);
  assert.equal(body.children.length, 0);
  assert.ok(stage.classes.has("is-open"));
  assert.ok(!stage.classes.has("is-impact"));
  assert.equal(button["aria-expanded"], "true");
  button.events.click();
  assert.equal(animations.at(-1).options.duration, 8200);
  assert.equal(scene.children[0].hidden, false);
  // Cancelling a pending opening must not allow stale callbacks to open the card.
  button.events.click();
  const cancelled = animations.at(-1);
  button.events.click();
  cancelled.onfinish();
  assert.equal(button["aria-expanded"], "false");
  assert.ok(!stage.classes.has("is-opening"));
  assert.ok(!stage.classes.has("is-open"));
});

test("the homepage examples show Candy Winter Village with an interactive top card", async () => {
  const html = await (await worker.fetch(new Request(origin + root), {})).text();
  const hero = html.split('<div class="hero-art">')[1].split("</section>")[0];
  assert.match(hero, /card card-cover candy-village illustrated-cover/);
  assert.match(hero, />Open card<\/button>/);
  const sharing = html.split('<div class="sharing-image"')[1].split('<div class="sharing-copy"')[0];
  assert.match(
    sharing,
    /class="sharing-card"><img src="\/assets\/holiday-cards\/candy-village\.webp"/,
  );
  assert.match(html, /value="evergreen" checked/);
});

test("New Year is selectable and its saved card renders the celebration with the personal greeting", async (t) => {
  const { sqlite, request } = model();
  t.after(() => sqlite.close());
  const landing = await (await request(root)).text();
  assert.match(landing, /name="theme" value="new-year"/);
  assert.match(landing, /new-year-thumb\.webp/);
  const covers = [
    ["new-year", "new-year.webp", true],
    ["new-year-neon-rooftop", "new-year-neon-rooftop.webp", true],
    ["new-year-lantern-lake", "new-year-lantern-lake.webp", true],
    ["new-year-frostlight-cavern", "new-year-frostlight-cavern.webp", true],
    ["new-year-midnight", "new-year-midnight-cave.webp", false],
    ["new-year-fireworks", "new-year-fireworks.jpg", false],
  ];
  for (const [index, [theme, art, selectable]] of covers.entries()) {
    assert.equal(landing.includes('name="theme" value="' + theme + '"'), selectable);
    const token = (index + 1).toString().repeat(64);
    sqlite
      .prepare(
        "INSERT INTO holiday_cards(draft_id,card_token,recipient,sender,greeting,theme,expires_at) VALUES(?,?,?,?,?,?,?)",
      )
      .run(token, token, "Avery", "Morgan", "Here’s to 2027!", theme, Date.now() + 60_000);
    const response = await request(root + "/card/" + token);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.includes('data-theme="' + theme + '" data-occasion="new-year"'));
    assert.ok(html.includes('src="/assets/holiday-cards/' + art + '"'));
    assert.match(html, /new-year-rig/);
    assert.match(html, /Cheers to the New Year!/);
    assert.match(html, /Here’s to 2027!/);
  }
});
