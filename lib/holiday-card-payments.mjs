import { stripeApi } from "./stripe-api.mjs";

export const HOLIDAY_CARD_PATH = "/holiday-cards";
export const HOLIDAY_CARD_PRICE_CENTS = 295;
export const HOLIDAY_CARD_MAX_PHOTO = 5 * 1024 * 1024;

const studioOrigin = "https://www.pixelshroomstudio.com";
const checkoutPurpose = "pixel_shroom_holiday_card";
const lifetime = 7 * 24 * 60 * 60 * 1000;
const photoPartSize = 512 * 1024;
const maxCheckoutBody = HOLIDAY_CARD_MAX_PHOTO + 64 * 1024;
const secretPattern = /^(?:sk|rk)_(live|test)_/;
const sessionPattern = /^cs_(?:live|test)_[A-Za-z0-9]{8,200}$/;
const tokenPattern = /^[a-f0-9]{64}$/;
const encoder = new TextEncoder();

function issue(status, message) {
  return Object.assign(new Error(message), { status });
}

function hex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

function database(env) {
  if (!env.CAMPAIGN_DB) throw issue(503, "Card storage is temporarily unavailable.");
  return env.CAMPAIGN_DB;
}

function stripeSettings(env) {
  const mode = secretPattern.exec(env.STRIPE_SECRET_KEY || "")?.[1];
  if (!mode || !env.STRIPE_HOLIDAY_WEBHOOK_SECRET) {
    throw issue(503, "Holiday card checkout is temporarily unavailable.");
  }
  return { stripe: stripeApi(env.STRIPE_SECRET_KEY), live: mode === "live" };
}

export async function holidayCheckoutReady(env) {
  if (
    !secretPattern.test(env.STRIPE_SECRET_KEY || "") ||
    !env.STRIPE_HOLIDAY_WEBHOOK_SECRET ||
    !env.CAMPAIGN_DB
  )
    return false;
  try {
    const schema = await env.CAMPAIGN_DB.prepare(
      "SELECT count(*) AS available FROM sqlite_master WHERE type='table' AND name IN ('holiday_cards','holiday_card_photo_parts','holiday_card_checkout_limits')",
    )
      .bind()
      .first();
    return schema?.available === 3;
  } catch {
    return false;
  }
}

async function rateLimit(request, env, now) {
  const address = request.headers.get("CF-Connecting-IP") || "unknown";
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.STRIPE_HOLIDAY_WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const hash = await crypto.subtle.sign("HMAC", key, encoder.encode(address));
  const window = Math.floor(now / 3600000);
  const row = await database(env)
    .prepare(
      "INSERT INTO holiday_card_checkout_limits(limiter_key,window_start,attempts) VALUES(?,?,1) " +
        "ON CONFLICT(window_start,limiter_key) DO UPDATE SET attempts=attempts+1 RETURNING attempts",
    )
    .bind(hex(new Uint8Array(hash)), window)
    .first();
  if (row.attempts > 12) throw issue(429, "Too many card checkouts. Please try again later.");
}

async function readLimited(request, limit) {
  const announced = Number(request.headers.get("Content-Length"));
  if (announced > limit) throw issue(413, "The upload is too large.");
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw issue(413, "The upload is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

async function coverPhoto(file) {
  if (!file || typeof file === "string" || !file.size) return { type: null, bytes: null };
  if (file.size > HOLIDAY_CARD_MAX_PHOTO)
    throw issue(413, "Front card images must be 5 MB or smaller.");
  const signature = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const signatureText = String.fromCharCode(...signature);
  const type =
    signature[0] === 255 && signature[1] === 216 && signature[2] === 255
      ? "image/jpeg"
      : signature.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10"
        ? "image/png"
        : signatureText.startsWith("RIFF") && signatureText.slice(8, 12) === "WEBP"
          ? "image/webp"
          : null;
  if (!type) throw issue(400, "Choose a JPEG, PNG or WebP front card image.");
  return { type, bytes: new Uint8Array(await file.arrayBuffer()) };
}

function validCheckoutUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.origin === "https://checkout.stripe.com" && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

function cardFormContentType(request) {
  const contentType = request.headers.get("Content-Type") || "";
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    throw issue(403, "Submit the card form from the studio.");
  }
  if (!contentType.startsWith("multipart/form-data;")) throw issue(400, "Invalid card form.");
  return contentType;
}

async function saveHolidayCard(request, contentType, db, themes, expiresAt, cardToken = null) {
  const bytes = await readLimited(request, maxCheckoutBody);
  let form;
  try {
    form = await new Response(bytes, { headers: { "Content-Type": contentType } }).formData();
  } catch {
    throw issue(400, "Invalid card form.");
  }
  const field = (name) => (typeof form.get(name) === "string" ? form.get(name).trim() : "");
  const recipient = field("recipient"),
    sender = field("sender"),
    greeting = field("greeting"),
    theme = field("theme");
  if (
    recipient.length > 60 ||
    sender.length > 60 ||
    !greeting ||
    greeting.length > 280 ||
    !Object.hasOwn(themes, theme)
  ) {
    throw issue(
      400,
      "Choose a cover and enter a greeting of up to 280 characters. Names can be up to 60 characters.",
    );
  }
  const image = await coverPhoto(form.get("photo"));
  const draft = randomToken();
  const statements = [
    db
      .prepare(
        "INSERT INTO holiday_cards(draft_id,recipient,sender,greeting,theme,photo_type,expires_at,card_token) VALUES(?,?,?,?,?,?,?,?)",
      )
      .bind(draft, recipient, sender, greeting, theme, image.type, expiresAt, cardToken),
  ];
  if (image.bytes) {
    for (let offset = 0; offset < image.bytes.length; offset += photoPartSize) {
      const buffer = image.bytes.slice(offset, offset + photoPartSize).buffer;
      statements.push(
        db
          .prepare("INSERT INTO holiday_card_photo_parts(draft_id,part_index,bytes) VALUES(?,?,?)")
          .bind(draft, offset / photoPartSize, buffer),
      );
    }
  }
  await db.batch(statements);
  return draft;
}

export async function createComplimentaryHolidayCard(request, env, themes, now = Date.now()) {
  const contentType = cardFormContentType(request);
  const token = randomToken();
  const expiresAt = now + lifetime;
  await saveHolidayCard(request, contentType, database(env), themes, expiresAt, token);
  return { path: HOLIDAY_CARD_PATH + "/card/" + token, expiresAt };
}

export async function startHolidayCheckout(request, env, themes, now = Date.now()) {
  const { stripe, live } = stripeSettings(env);
  const db = database(env);
  const contentType = cardFormContentType(request);
  await rateLimit(request, env, now);
  const draft = await saveHolidayCard(request, contentType, db, themes, now + lifetime);
  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        adaptive_pricing: { enabled: false },
        expires_at: Math.floor(now / 1000) + 3600,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: HOLIDAY_CARD_PRICE_CENTS,
              product_data: { name: "Pixel Shroom Studio Holiday Card" },
            },
          },
        ],
        metadata: { purpose: checkoutPurpose, draft },
        success_url: studioOrigin + HOLIDAY_CARD_PATH + "?session_id={CHECKOUT_SESSION_ID}",
        cancel_url: studioOrigin + HOLIDAY_CARD_PATH + "?draft=" + draft,
      },
      { idempotencyKey: "holiday-card/" + draft },
    );
    if (
      !sessionPattern.test(session.id || "") ||
      session.livemode !== live ||
      !validCheckoutUrl(session.url)
    ) {
      throw new Error("Unexpected Stripe session.");
    }
    await db
      .prepare("UPDATE holiday_cards SET checkout_session=? WHERE draft_id=?")
      .bind(session.id, draft)
      .run();
    return { url: session.url };
  } catch (error) {
    await db
      .prepare("DELETE FROM holiday_cards WHERE draft_id=? AND checkout_session IS NULL")
      .bind(draft)
      .run()
      .catch(() => {});
    throw error;
  }
}

async function fulfillHolidayCheckout(session, env, now = Date.now()) {
  const { live } = stripeSettings(env);
  const draft = session?.metadata?.draft;
  if (
    !sessionPattern.test(session?.id || "") ||
    !tokenPattern.test(draft || "") ||
    session.metadata.purpose !== checkoutPurpose ||
    session.livemode !== live ||
    session.mode !== "payment" ||
    session.currency !== "usd" ||
    session.amount_total !== HOLIDAY_CARD_PRICE_CENTS
  ) {
    throw issue(404, "Checkout could not be verified.");
  }
  if (session.status !== "complete" || session.payment_status !== "paid") {
    throw issue(409, "Stripe has not confirmed payment yet.");
  }
  const db = database(env);
  // Guard the write so the return page and duplicate webhooks always yield the same link.
  await db
    .prepare(
      "UPDATE holiday_cards SET card_token=?,expires_at=? " +
        "WHERE draft_id=? AND checkout_session=? AND card_token IS NULL AND expires_at>?",
    )
    .bind(randomToken(), now + lifetime, draft, session.id, now)
    .run();
  const paid = await db
    .prepare(
      "SELECT card_token,expires_at FROM holiday_cards WHERE draft_id=? AND checkout_session=? AND card_token IS NOT NULL AND expires_at>?",
    )
    .bind(draft, session.id, now)
    .first();
  if (!paid) throw issue(410, "This card is no longer available.");
  return { path: HOLIDAY_CARD_PATH + "/card/" + paid.card_token, expiresAt: paid.expires_at };
}

export async function paidHolidayCard(sessionId, env, now = Date.now()) {
  if (!sessionPattern.test(sessionId || "")) throw issue(404, "Checkout could not be verified.");
  const { stripe } = stripeSettings(env);
  const existing = await database(env)
    .prepare(
      "SELECT card_token,expires_at FROM holiday_cards WHERE checkout_session=? AND expires_at>?",
    )
    .bind(sessionId, now)
    .first();
  if (!existing) throw issue(404, "This checkout could not be found.");
  if (existing.card_token)
    return {
      path: HOLIDAY_CARD_PATH + "/card/" + existing.card_token,
      expiresAt: existing.expires_at,
    };
  return fulfillHolidayCheckout(await stripe.checkout.sessions.retrieve(sessionId), env, now);
}

export async function resumeHolidayCheckout(draft, env, now = Date.now()) {
  if (!tokenPattern.test(draft || "")) throw issue(404, "Checkout could not be found.");
  const { stripe } = stripeSettings(env);
  const row = await database(env)
    .prepare("SELECT checkout_session FROM holiday_cards WHERE draft_id=? AND expires_at>?")
    .bind(draft, now)
    .first();
  if (!row?.checkout_session) throw issue(404, "Checkout could not be found.");
  const session = await stripe.checkout.sessions.retrieve(row.checkout_session);
  if (session.status === "complete" && session.payment_status === "paid") {
    return { paid: await fulfillHolidayCheckout(session, env, now) };
  }
  if (session.status !== "open" || !validCheckoutUrl(session.url))
    throw issue(410, "Checkout expired. Create a new card to try again.");
  return { url: session.url };
}

export async function processHolidayWebhook(request, env, now = Date.now()) {
  stripeSettings(env);
  const signature = request.headers.get("Stripe-Signature") || "";
  const values = signature.split(",").map((value) => value.trim());
  const timestamp = values.find((value) => value.startsWith("t="))?.slice(2);
  const signatures = values
    .filter((value) => /^v1=[a-f0-9]{64}$/i.test(value))
    .map((value) => value.slice(3));
  if (
    !/^\d{10}$/.test(timestamp || "") ||
    Math.abs(now / 1000 - Number(timestamp)) > 300 ||
    !signatures.length
  ) {
    throw issue(400, "Invalid signature.");
  }
  const body = new TextDecoder().decode(await readLimited(request, 256 * 1024));
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.STRIPE_HOLIDAY_WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const valid = await Promise.all(
    signatures.map((hexSignature) =>
      crypto.subtle.verify(
        "HMAC",
        key,
        Uint8Array.from(hexSignature.match(/../g), (pair) => parseInt(pair, 16)),
        encoder.encode(timestamp + "." + body),
      ),
    ),
  );
  if (!valid.includes(true)) throw issue(400, "Invalid signature.");
  let event;
  try {
    event = JSON.parse(body);
  } catch {
    throw issue(400, "Invalid event.");
  }
  const session = event?.data?.object;
  if (
    ["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(
      event?.type,
    ) &&
    session?.metadata?.purpose === checkoutPurpose &&
    session.payment_status === "paid"
  ) {
    await fulfillHolidayCheckout(session, env, now);
  }
  return { received: true };
}

export async function findHolidayCard(env, token, now = Date.now()) {
  if (!tokenPattern.test(token)) return null;
  return database(env)
    .prepare("SELECT * FROM holiday_cards WHERE card_token=? AND expires_at>?")
    .bind(token, now)
    .first();
}

export async function holidayCardPhoto(env, card) {
  const { results } = await database(env)
    .prepare("SELECT bytes FROM holiday_card_photo_parts WHERE draft_id=? ORDER BY part_index")
    .bind(card.draft_id)
    .all();
  if (!results.length) return null;
  return new Blob(
    results.map((part) => new Uint8Array(part.bytes)),
    { type: card.photo_type },
  );
}

export async function cleanupHolidayCards(env, now = Date.now()) {
  if (!env.CAMPAIGN_DB) return;
  const db = database(env);
  await db.batch([
    db
      .prepare(
        "DELETE FROM holiday_cards WHERE draft_id IN (SELECT draft_id FROM holiday_cards WHERE expires_at<=? LIMIT 100)",
      )
      .bind(now),
    db
      .prepare("DELETE FROM holiday_card_checkout_limits WHERE window_start<?")
      .bind(Math.floor(now / 3600000) - 1),
  ]);
}
