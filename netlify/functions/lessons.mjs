// The buyers' page. Stripe sends people here after they pay: /lessons?id={CHECKOUT_SESSION_ID}
import { checkAccess } from "../lib/buyers.mjs";
import { forBuyer, lessonsPage, respond } from "../lib/lessons-page.mjs";
import { videoUrls } from "../lib/storage.mjs";

export default (req) => forBuyer(req, checkAccess, async (id) => respond(lessonsPage(id, await videoUrls())));

export const config = { path: "/lessons", method: "GET" };
