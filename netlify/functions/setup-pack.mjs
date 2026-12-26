// Downloads the setup pack, for buyers only, through a private link that lasts 5 minutes.
import { checkAccess } from "../lib/buyers.mjs";
import { forBuyer } from "../lib/lessons-page.mjs";
import { setupPackUrl } from "../lib/storage.mjs";

export default (req) => forBuyer(req, checkAccess, async () => new Response(null, {
  status: 302,
  headers: { location: await setupPackUrl(), "cache-control": "private, no-store", "referrer-policy": "no-referrer" },
}));

export const config = { path: "/lessons/setup-pack", method: "GET" };
