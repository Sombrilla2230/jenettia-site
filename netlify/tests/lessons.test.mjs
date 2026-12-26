// Run with: node --test netlify/tests/*.test.mjs
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import lessons from "../functions/lessons.mjs";
import pack from "../functions/setup-pack.mjs";
import sendLinkForm from "../functions/send-lessons-link.mjs";
import webhook from "../functions/stripe-webhook.mjs";
import { buyerEmail, validSignature } from "../lib/buyers.mjs";
import { signUrl } from "../lib/storage.mjs";

const ENV = { STRIPE_LESSONS_KEY: "rk_test_x", STRIPE_WEBHOOK_SECRET: "whsec_x", LESSONS_PAYMENT_LINK: "plink_lessons", BREVO_API_KEY: "b",
  R2_ACCOUNT_ID: "acc", R2_BUCKET: "lessons", R2_ACCESS_KEY_ID: "id", R2_SECRET_ACCESS_KEY: "secret" };
globalThis.Netlify = { env: { get: (k) => ENV[k] } };

const sale = (id, over = {}) => ({
  id, status: "complete", payment_status: "paid", payment_link: "plink_lessons",
  customer_details: { email: "sam@example.com", name: "Sam <b>Lee" },
  payment_intent: { latest_charge: { refunded: false } }, ...over,
});
const SALES = Object.fromEntries([
  sale("cs_test_paid0000001"),
  sale("cs_test_unpaid00001", { payment_status: "unpaid" }),
  sale("cs_test_refunded001", { payment_intent: { latest_charge: { refunded: true } } }),
  sale("cs_test_othersale01", { payment_link: "plink_hosting" }),
  sale("cs_test_open0000001", { status: "open", payment_status: "unpaid" }),
  sale("cs_test_freecoupon1", { payment_status: "no_payment_required", payment_intent: null }),
].map((s) => [s.id, s]));

let emails, stripeUp, brevoUp, files;
beforeEach(() => { emails = []; stripeUp = brevoUp = true; files = ["Jen Ettia setup pack.zip", "Lesson 1.mp4"]; });
globalThis.fetch = async (url, init) => {
  const u = new URL(url);
  if (u.hostname === "api.brevo.com") {
    if (brevoUp) emails.push(JSON.parse(init.body));
    return new Response("{}", { status: brevoUp ? 201 : 500 });
  }
  if (u.hostname === "acc.r2.cloudflarestorage.com") return new Response(files.map((f) => `<Key>${f}</Key>`).join(""));
  assert.equal(u.hostname, "api.stripe.com");
  if (!stripeUp) return new Response("{}", { status: 500 });
  const id = u.pathname.split("/")[4];
  if (id) return SALES[id] ? Response.json(SALES[id]) : new Response("{}", { status: 404 });
  const email = u.searchParams.get("customer_details[email]");
  return Response.json({ data: Object.values(SALES).reverse().filter((s) => s.customer_details.email === email) });
};

const get = (fn, id) => fn(new Request(`https://jenettia.com/x${id === undefined ? "" : `?id=${id}`}`));
const signed = (type, id, time = Math.floor(Date.now() / 1000)) => {
  const body = JSON.stringify({ type, data: { object: { id } } });
  const v1 = createHmac("sha256", ENV.STRIPE_WEBHOOK_SECRET).update(`${time}.${body}`).digest("hex");
  return new Request("https://jenettia.com/api/stripe-webhook", { method: "POST", body, headers: { "stripe-signature": `t=${time},v1=${v1}` } });
};
const ask = (email) => sendLinkForm(new Request("https://jenettia.com/lessons/send-link", { method: "POST", body: new URLSearchParams({ email }) }));

test("a paid buyer sees the lessons and the pack link", async () => {
  const res = await get(lessons, "cs_test_paid0000001");
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /setup-pack\?id=cs_test_paid0000001/);
  assert.equal(html.match(/minutes<\/p>/g).length, 7);
  assert.equal(res.headers.get("cache-control"), "private, no-store");
});

test("a 100% discount still opens the lessons", async () => {
  assert.equal((await get(lessons, "cs_test_freecoupon1")).status, 200);
});

for (const id of ["cs_test_refunded001", "cs_test_othersale01", "cs_test_open0000001", "cs_test_missing0001", "../customers", "<script>"]) {
  test(`no lessons or pack for ${id}`, async () => {
    for (const fn of [lessons, pack]) {
      const res = await get(fn, encodeURIComponent(id));
      assert.equal(res.status, 403);
      assert.doesNotMatch(await res.text(), /Download the setup pack|<script>/);
    }
  });
}

test("a payment that hasn't cleared gets a waiting page, not the pack", async () => {
  assert.match(await (await get(pack, "cs_test_unpaid00001")).text(), /still going through/);
});

test("no id shows the lost link form", async () => {
  assert.match(await (await get(lessons)).text(), /Email me my link/);
});

test("Stripe being down gives a try again page", async () => {
  stripeUp = false;
  assert.equal((await get(lessons, "cs_test_paid0000001")).status, 503);
});

test("webhook emails the buyer their link", async () => {
  const res = await webhook(signed("checkout.session.completed", "cs_test_paid0000001"));
  assert.equal(res.status, 200);
  assert.equal(emails.length, 1);
  assert.deepEqual(emails[0].to, [{ email: "sam@example.com" }]);
  assert.match(emails[0].textContent, /https:\/\/jenettia\.com\/lessons\?id=cs_test_paid0000001/);
});

test("webhook sends nothing for other sales, unpaid sales or other events", async () => {
  await webhook(signed("checkout.session.completed", "cs_test_othersale01"));
  await webhook(signed("checkout.session.completed", "cs_test_unpaid00001"));
  await webhook(signed("charge.refunded", "cs_test_paid0000001"));
  assert.equal(emails.length, 0);
});

test("webhook refuses forged and old messages", async () => {
  const forged = signed("checkout.session.completed", "cs_test_paid0000001");
  forged.headers.set("stripe-signature", `t=${Math.floor(Date.now() / 1000)},v1=${"0".repeat(64)}`);
  assert.equal((await webhook(forged)).status, 400);
  assert.equal((await webhook(signed("checkout.session.completed", "cs_test_paid0000001", 1000))).status, 400);
  assert.equal(validSignature("{}", "t=abc,v1=x"), false);
  assert.equal(emails.length, 0);
});

test("webhook asks Stripe to retry when the email fails", async () => {
  brevoUp = false;
  assert.equal((await webhook(signed("checkout.session.completed", "cs_test_paid0000001"))).status, 500);
});

test("lost link form emails buyers only, and answers everyone the same", async () => {
  const buyer = await (await ask("Sam@Example.com ")).text();
  const stranger = await (await ask("nobody@example.com")).text();
  assert.equal(buyer, stranger);
  assert.equal(emails.length, 1);
  assert.match(emails[0].textContent, /cs_test_(paid|freecoupon)/);
});

test("names are escaped in the email", () => {
  assert.doesNotMatch(buyerEmail("<b>x", "https://jenettia.com/").html, /Hi <b>/);
});

test("uploaded videos show, and the rest say they're to come", async () => {
  const html = await (await get(lessons, "cs_test_paid0000001")).text();
  assert.equal(html.match(/<video/g).length, 1);
  assert.match(html, /lessons\/Lesson%201\.mp4\?/);
  assert.equal(html.match(/Video to come/g).length, 6);
});

test("a buyer's pack download goes to a short-lived private link", async () => {
  const res = await get(pack, "cs_test_paid0000001");
  assert.equal(res.status, 302);
  const to = new URL(res.headers.get("location"));
  assert.equal(to.pathname, "/lessons/Jen%20Ettia%20setup%20pack.zip");
  assert.equal(to.searchParams.get("X-Amz-Expires"), "300");
});

test("a missing pack gives a try again page", async () => {
  files = [];
  assert.equal((await get(pack, "cs_test_paid0000001")).status, 503);
});

test("signed links match Amazon's published example", () => {
  const url = signUrl({
    host: "examplebucket.s3.amazonaws.com", path: "/test.txt", region: "us-east-1", expires: 86400,
    keyId: "AKIAIOSFODNN7EXAMPLE", secret: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY", now: new Date("2013-05-24T00:00:00Z"),
  });
  assert.match(url, /X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404$/);
});
