// Stripe calls this after each payment, so the buyer gets their email even if they close the tab.
// Events to choose in Stripe: checkout.session.completed and checkout.session.async_payment_succeeded
import { checkAccess, sendLink, validSignature } from "../lib/buyers.mjs";

const EVENTS = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];

export default async (req) => {
  const body = await req.text();
  if (!validSignature(body, req.headers.get("stripe-signature"))) return new Response("Bad signature", { status: 400 });

  const event = JSON.parse(body);
  if (!EVENTS.includes(event.type)) return new Response("Ignored");
  try {
    // Other Sombrilla sales use the same Stripe account; checkAccess says "none" for those.
    const { status, session } = await checkAccess(event.data.object.id);
    if (status !== "ok") return new Response("Nothing to send");
    await sendLink(session, req.url);
    return new Response("Sent");
  } catch (err) {
    console.error(err.message);
    return new Response("Failed", { status: 500 }); // Stripe tries again later
  }
};

export const config = { path: "/api/stripe-webhook", method: "POST" };
