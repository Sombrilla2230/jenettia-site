// Checks with Stripe that someone has bought the lessons, and emails buyers their link.
//
// Needs environment variables in Netlify (never put the values in this repository):
//   STRIPE_LESSONS_KEY     - a restricted Stripe key, read only: Checkout Sessions, PaymentIntents, Charges
//   STRIPE_WEBHOOK_SECRET  - the signing secret of the Stripe webhook (starts whsec_)
//   LESSONS_PAYMENT_LINK   - the ID of the lessons payment link (starts plink_)
//   BREVO_API_KEY          - already set, used by the free guide email
//
// A buyer's link holds their Stripe checkout ID. Stripe makes it long and random, so it can't
// be guessed, and nothing about buyers has to be stored on this site.
import { createHmac, timingSafeEqual } from "node:crypto";

const STRIPE = "https://api.stripe.com/v1";
const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
export const SUPPORT = "hello@jenettia.com";
const SENDER = { name: "Jen Ettia", email: SUPPORT };

const env = (name) => Netlify.env.get(name);

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function stripeGet(path, params) {
  const key = env("STRIPE_LESSONS_KEY");
  if (!key || !env("LESSONS_PAYMENT_LINK")) throw new Error("Lesson sales are not set up in Netlify yet");
  const res = await fetch(`${STRIPE}${path}?${new URLSearchParams(params)}`, {
    headers: { authorization: `Bearer ${key}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Stripe error ${res.status}`);
  return res.json();
}

const isLessonsSale = (session) => session.payment_link === env("LESSONS_PAYMENT_LINK");

// "ok", "pending" (a slow payment that hasn't cleared), "refunded" or "none"
function statusOf(session) {
  if (!session || !isLessonsSale(session) || session.status !== "complete") return "none";
  if (session.payment_status === "unpaid") return "pending";
  return session.payment_intent?.latest_charge?.refunded ? "refunded" : "ok";
}

export async function checkAccess(id) {
  if (!SESSION_ID.test(id ?? "")) return { status: "none" };
  const session = await stripeGet(`/checkout/sessions/${id}`, { "expand[]": "payment_intent.latest_charge" });
  return { status: statusOf(session), session };
}

export async function findPurchase(email) {
  for (const address of new Set([email, email.toLowerCase()])) {
    const list = await stripeGet("/checkout/sessions", {
      "customer_details[email]": address,
      limit: "100",
      "expand[]": "data.payment_intent.latest_charge",
    });
    const session = list?.data.find((s) => statusOf(s) === "ok");
    if (session) return session;
  }
  return null;
}

export function validSignature(body, header, now = Date.now()) {
  const secret = env("STRIPE_WEBHOOK_SECRET");
  if (!secret || !header) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const time = parts.find(([k]) => k === "t")?.[1];
  if (!time || !(Math.abs(now / 1000 - Number(time)) <= 300)) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${time}.${body}`).digest("hex"));
  return parts.some(([k, v]) => {
    const given = Buffer.from(v ?? "");
    return k === "v1" && given.length === expected.length && timingSafeEqual(given, expected);
  });
}

// Previews link to themselves, everything else links to the real site.
export function lessonsUrl(id, requestUrl) {
  const { origin, hostname } = new URL(requestUrl);
  return `${hostname.endsWith("--jen-ettia-preview.netlify.app") ? origin : "https://jenettia.com"}/lessons?id=${id}`;
}

export function buyerEmail(name, link) {
  const first = (name ?? "").trim().split(/\s+/)[0].slice(0, 60);
  const hi = first ? `Hi ${first},` : "Hi there,";
  const pink = "#ff2aa6";
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const para = `margin:0 0 16px;font-size:16px;line-height:1.6;color:#e6e8ec;${font}`;
  const steps = [
    "Open your lessons page and download the setup pack.",
    "Unzip it, then fill in your business profile. There's a finished example to copy from.",
    "Press play on the welcome lesson.",
  ];
  const html = `<!DOCTYPE html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only"><title>Your lessons and setup pack</title></head>
<body style="margin:0;padding:0;background-color:#000000;" bgcolor="#000000">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#0b0b0e" style="max-width:580px;background-color:#0b0b0e;border-top:6px solid ${pink};border-bottom:6px solid ${pink};border-radius:6px;">
<tr><td style="padding:34px;${font}">
<h1 style="margin:0 0 20px;font-size:32px;line-height:1.1;font-weight:800;color:#ffffff;${font}">Your lessons are ready.</h1>
<p style="${para}">${esc(hi)}</p>
<p style="${para}">Thanks for buying <strong style="color:#ffffff;">Build your first AI worker</strong>. Everything is on your own lessons page: the seven lessons and your setup pack.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 26px;"><tr><td bgcolor="${pink}" style="background-color:${pink};border-radius:99px;">
<a href="${esc(link)}" style="display:inline-block;padding:16px 32px;font-size:17px;font-weight:bold;color:#000000;text-decoration:none;${font}">Open my lessons</a></td></tr></table>
<p style="${para}color:#ffffff;font-weight:bold;">Do this first</p>
<ol style="margin:0 0 20px;padding-left:22px;font-size:16px;line-height:1.6;color:#e6e8ec;${font}">${steps.map((s) => `<li style="margin-bottom:6px;">${s}</li>`).join("")}</ol>
<p style="${para}">Keep this email. The link is just for you and your business, so please don't share it. If you lose it, get it again at <a href="https://jenettia.com/lessons" style="color:${pink};">jenettia.com/lessons</a>.</p>
<p style="${para}">Stuck? Reply to this email and I'll help you.</p>
<p style="margin:0;font-size:17px;font-weight:bold;color:#ffffff;${font}">Jen</p>
</td></tr></table>
<p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#8a909b;${font}">Jen Ettia &middot; Sombrilla Digital, Sydney &middot; ABN 96 507 192 054<br>You're getting this because you bought the recorded lessons.</p>
</td></tr></table></body></html>`;
  const text = `${hi}

Thanks for buying Build your first AI worker. Your seven lessons and setup pack are on your own lessons page:
${link}

Do this first:
${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

Keep this email. The link is just for you and your business, so please don't share it. If you lose it, get it again at https://jenettia.com/lessons

Stuck? Reply to this email and I'll help you.

Jen

Jen Ettia · Sombrilla Digital, Sydney · ABN 96 507 192 054`;
  return { html, text };
}

export async function sendLink(session, requestUrl) {
  const { email, name } = session.customer_details ?? {};
  if (!email) throw new Error("Stripe has no email address for this sale");
  const { html, text } = buyerEmail(name, lessonsUrl(session.id, requestUrl));
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env("BREVO_API_KEY") ?? "", "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: SENDER,
      replyTo: SENDER,
      to: [{ email }],
      subject: "Your lessons and setup pack",
      htmlContent: html,
      textContent: text,
      tags: ["lessons"],
    }),
  });
  if (!res.ok) throw new Error(`Brevo error ${res.status}`);
}
