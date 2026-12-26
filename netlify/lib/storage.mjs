// Private files (the videos and setup pack) in Cloudflare R2. The bucket is never public:
// buyers get links that stop working after 12 hours, made fresh each time they open their page.
//
// Needs environment variables in Netlify:
//   R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY
//   (from an R2 API token with "Object Read only" permission for this one bucket)
import { createHash, createHmac } from "node:crypto";
import { LESSONS } from "./lessons.mjs";

const HOURS_12 = 12 * 60 * 60;
const hmac = (key, text) => createHmac("sha256", key).update(text).digest();
const encode = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

// A signed GET address (AWS Signature Version 4, which R2 uses)
export function signUrl({ host, path, query = {}, region, keyId, secret, expires, now = new Date() }) {
  const time = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const scope = `${time.slice(0, 8)}/${region}/s3/aws4_request`;
  const params = Object.entries({
    ...query,
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${keyId}/${scope}`,
    "X-Amz-Date": time,
    "X-Amz-Expires": String(expires),
    "X-Amz-SignedHeaders": "host",
  }).map(([k, v]) => `${encode(k)}=${encode(v)}`).sort().join("&");
  const uri = path.split("/").map(encode).join("/");
  const request = ["GET", uri, params, `host:${host}`, "", "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", time, scope, createHash("sha256").update(request).digest("hex")].join("\n");
  const key = [time.slice(0, 8), region, "s3", "aws4_request"].reduce(hmac, `AWS4${secret}`);
  return `https://${host}${uri}?${params}&X-Amz-Signature=${createHmac("sha256", key).update(toSign).digest("hex")}`;
}

function r2Url(key, query, expires = HOURS_12) {
  const [account, bucket, keyId, secret] = ["R2_ACCOUNT_ID", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"].map((n) => Netlify.env.get(n));
  if (!account || !bucket || !keyId || !secret) throw new Error("Cloudflare R2 is not set up in Netlify yet");
  return signUrl({ host: `${account}.r2.cloudflarestorage.com`, path: `/${bucket}${key ? `/${key}` : ""}`, query, region: "auto", keyId, secret, expires });
}

async function listFiles() {
  const res = await fetch(r2Url("", { "list-type": "2" }, 60));
  if (!res.ok) throw new Error(`R2 error ${res.status}`);
  const unescape = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'" };
  return [...(await res.text()).matchAll(/<Key>([^<]*)<\/Key>/g)].map((m) => m[1].replace(/&(amp|lt|gt|quot|#39|apos);/g, (e) => unescape[e]));
}

// { "lesson-1": "https://…" } for each lesson whose video has been uploaded
export async function videoUrls() {
  const files = await listFiles();
  const urls = {};
  for (const { file } of LESSONS) {
    const key = files.find((f) => f.toLowerCase().replace(/[\s_]+/g, "-") === `${file}.mp4`);
    if (key) urls[file] = r2Url(key, { "response-content-type": "video/mp4" });
  }
  return urls;
}

export async function setupPackUrl() {
  const key = (await listFiles()).find((f) => /setup.?pack.*\.zip$/i.test(f));
  if (!key) throw new Error("No setup pack zip in the R2 bucket");
  return r2Url(key, { "response-content-disposition": 'attachment; filename="Jen Ettia setup pack.zip"' }, 300);
}
