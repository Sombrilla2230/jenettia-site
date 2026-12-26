// "Email me my link" for buyers who have lost it. The answer is the same whether or not the
// address bought the lessons, so nobody can use this form to find out who is a customer.
import { findPurchase, sendLink } from "../lib/buyers.mjs";
import { errorPage, respond, sentPage } from "../lib/lessons-page.mjs";

export default async (req) => {
  const email = String((await req.formData()).get("email") ?? "").trim();
  try {
    if (email.includes("@") && email.length <= 254) {
      const session = await findPurchase(email);
      if (session) await sendLink(session, req.url);
    }
    return respond(sentPage());
  } catch (err) {
    console.error(err.message);
    return respond(errorPage(), 503);
  }
};

export const config = {
  path: "/lessons/send-link",
  method: "POST",
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
