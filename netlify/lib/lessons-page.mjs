// The HTML of the buyers' page and its messages.
import { LESSONS } from "./lessons.mjs";
import { SUPPORT, esc } from "./buyers.mjs";

const page = (title, body) => `<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Jen Ettia</title>
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400..800;1,400..800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/lessons.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap head-inner"><a class="wordmark" href="/">Jen Ettia</a></div></header>
<main id="main" class="page"><div class="wrap">
${body}
</div></main>
<footer class="site-foot"><div class="wrap">
  <p class="fine">Need help? Email <a href="mailto:${SUPPORT}">${SUPPORT}</a>. &copy; Jen Ettia. <a href="/privacy">Privacy policy</a> &middot; <a href="/terms">Refunds and terms</a></p>
</div></footer>
</body>
</html>`;

const lesson = ({ file, label, title, minutes }, videos) => `<li>
  ${videos[file] ? `<video controls playsinline preload="metadata" aria-label="${label}: ${title}" src="${esc(videos[file])}"></video>` : `<div class="lesson-blank">Video to come</div>`}
  <h3><span>${label}</span> ${title}</h3>
  <p>${minutes} minutes</p>
</li>`;

export const lessonsPage = (id, videos) => page("Your lessons", `<h1>Build your first AI worker</h1>
<p>Welcome. Your seven lessons and setup pack are all here. Save this page, or use the link in your email to come back.</p>
<section class="pack" aria-labelledby="pack-h">
  <h2 id="pack-h">Before you start: get your setup pack</h2>
  <ul>
    <li>Step-by-step guide to follow beside the lessons</li>
    <li>Business profile template, with a finished example</li>
    <li>5 ready-made skills: enquiry replies, quotes, invoice reminders, follow-ups and social posts</li>
  </ul>
  <a class="btn btn-primary" href="/lessons/setup-pack?id=${esc(id)}">Download the setup pack</a>
  <ol>
    <li>Unzip the pack. On a Mac, double-click it. On Windows, right-click it and choose Extract All.</li>
    <li>Leave the zip files inside the Skills folder as they are.</li>
    <li>Sign in at <a href="https://claude.ai" target="_blank" rel="noopener">claude.ai</a>. The free plan is enough to start.</li>
    <li>Fill in your business profile before lesson 4.</li>
  </ol>
</section>
<h2>Your lessons</h2>
<ol class="lessons">${LESSONS.map((l) => lesson(l, videos)).join("\n")}</ol>`);

const linkForm = `<form class="guide-form lost" method="POST" action="/lessons/send-link">
  <label for="email">Email you used to buy the lessons</label>
  <input id="email" name="email" type="email" autocomplete="email" maxlength="254" required>
  <button class="btn btn-primary" type="submit">Email me my link</button>
</form>`;

export const findPage = () => page("Find your lessons", `<h1>Find your lessons</h1>
<p>Open the link in the email I sent when you bought them. Can't find it? I'll send it again.</p>
${linkForm}
<p class="fine">Haven't bought them yet? <a href="/#workshop">See what's in the lessons</a>.</p>`);

export const sentPage = () => page("Check your email", `<h1>Check your email</h1>
<p>If that address was used to buy the lessons, your link is on its way. Look in your junk folder too.</p>
<p>Nothing after 10 minutes? You may have paid with a different email. Try that one, or email <a href="mailto:${SUPPORT}">${SUPPORT}</a>.</p>
<p><a class="btn btn-quiet" href="/lessons">Try another email</a></p>`);

export const pendingPage = () => page("Payment on its way", `<h1>Your payment is still going through</h1>
<p>Some payment types take a few days. I'll email your lessons link as soon as it clears.</p>`);

export const refundedPage = () => page("Lessons closed", `<h1>This purchase was refunded</h1>
<p>The lessons link has been closed. If that's a mistake, email <a href="mailto:${SUPPORT}">${SUPPORT}</a>.</p>`);

export const errorPage = () => page("Try again soon", `<h1>That didn't load</h1>
<p>Your purchase is safe. Please try again in a few minutes. If it still doesn't work, email <a href="mailto:${SUPPORT}">${SUPPORT}</a> and I'll sort it out.</p>`);

export const respond = (html, status = 200) => new Response(html, {
  status,
  headers: {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "private, no-store",
    "referrer-policy": "no-referrer", // the link is private, so don't pass it to other sites
  },
});

// Runs `open` only for a paid purchase. Everyone else gets the page that fits.
export async function forBuyer(req, checkAccess, open) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return respond(findPage());
  try {
    const { status } = await checkAccess(id);
    if (status === "ok") return await open(id);
    if (status === "pending") return respond(pendingPage());
    if (status === "refunded") return respond(refundedPage(), 403);
    return respond(findPage(), 403);
  } catch (err) {
    console.error(err.message);
    return respond(errorPage(), 503);
  }
}
