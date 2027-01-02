// Netlify runs this after every form submission on the site.
// On each review request (/review/): emails the request to Jen via Brevo. Nothing else.
// On each free-guide signup:
//   1. adds the person to the Brevo list (for future updates)
//   2. emails them the guide straight away via Brevo
// Needs environment variables in Netlify (scope: Functions):
//   BREVO_API_KEY  - the Brevo API key (never put it in this file)
//   BREVO_LIST_ID  - the Brevo list number for guide signups (3)

const SENDER = { name: "Jen Ettia", email: "hello@jenettia.com" };
const REPLY_TO = { name: "Jen Ettia", email: "jenny@sombrilladigital.com.au" };
// Unsubscribing is by email, so one request covers every kind of email we send.
// When one arrives, remove the person in Brevo within 5 working days (Spam Act).
const UNSUBSCRIBE_URL = `mailto:${REPLY_TO.email}?subject=unsubscribe`;
// Review requests go to both inboxes, so one mailbox problem can't hide an enquiry.
const REVIEW_TO = [
  { name: "Jen Ettia", email: REPLY_TO.email },
  { name: "Jen Ettia", email: "hello@jenettia.com" },
];
const REVIEW_TOPICS = {
  about_website: "Website", about_branding: "Branding", about_work: "The way they work",
  about_sales: "Getting more customers", about_costs: "Cutting costs", about_paid: "Getting paid on time",
  about_security: "Keeping data safe", about_unsure: "Not sure yet",
};
const GUIDE_URL = "https://jenettia.com/guide/5-jobs-to-hand-to-AI.pdf";

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function emailHtml(firstName) {
  const hi = firstName ? `Hi ${esc(firstName)},` : "Hi there,";
  const P = "#ff2aa6";
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const para = `margin:0 0 16px;font-size:16px;line-height:1.6;color:#e6e8ec;${font}`;
  return `<!DOCTYPE html>
<html lang="en-AU" style="color-scheme:light only;supported-color-schemes:light only;">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>Your free guide</title>
<style>
  :root { color-scheme: light only; supported-color-schemes: light only; }
  body, table, td { background-color: #000000; }
  @media (prefers-color-scheme: dark) { body, .bg { background-color: #000000 !important; } .tw { color: #ffffff !important; } }
</style>
</head>
<body style="margin:0;padding:0;background-color:#000000;" bgcolor="#000000">
<table role="presentation" class="bg" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="background-color:#000000;">
<tr><td align="center" bgcolor="#000000" style="padding:28px 12px;background-color:#000000;">

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="max-width:580px;background-color:#000000;">

<!-- pink top bar -->
<tr><td bgcolor="${P}" style="background-color:${P};height:6px;line-height:6px;font-size:6px;border-radius:6px 6px 0 0;">&nbsp;</td></tr>

<!-- header -->
<tr><td bgcolor="#0b0b0e" style="background-color:#0b0b0e;padding:34px 34px 10px;${font}">
<p style="margin:0 0 18px;"><span style="display:inline-block;border:2px solid ${P};border-radius:99px;padding:6px 14px;font-size:11px;font-weight:bold;letter-spacing:2px;color:${P};${font}">FREE GUIDE</span></p>
<h1 class="tw" style="margin:0 0 8px;font-size:38px;line-height:1.05;font-weight:800;color:#ffffff;letter-spacing:-1px;${font}">5 jobs to hand to <span style="color:${P};">AI</span> this week.</h1>
<p style="margin:0;font-size:15px;color:#9aa1ad;${font}">Copy-and-paste prompts. Plain English. You approve everything.</p>
</td></tr>

<!-- cover image -->
<tr><td bgcolor="#0b0b0e" align="center" style="background-color:#0b0b0e;padding:22px 34px 6px;">
<a href="${GUIDE_URL}" style="text-decoration:none;"><img src="https://jenettia.com/guide/guide-cover.jpg" width="240" alt="Cover of the free guide: 5 jobs to hand to AI this week" style="display:block;width:240px;max-width:70%;height:auto;border:0;border-radius:10px;"></a>
</td></tr>

<!-- body -->
<tr><td bgcolor="#0b0b0e" style="background-color:#0b0b0e;padding:24px 34px 8px;${font}">
<p class="tw" style="${para}color:#ffffff;font-weight:bold;">${hi}</p>
<p style="${para}">Thanks for grabbing the guide. Here it is:</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 26px;"><tr>
<td bgcolor="${P}" style="background-color:${P};border-radius:99px;">
<a href="${GUIDE_URL}" style="display:inline-block;padding:16px 32px;font-size:17px;font-weight:bold;color:#000000;text-decoration:none;border-radius:99px;${font}">Download the free guide (PDF) &rarr;</a>
</td></tr></table>
<p style="${para}"><span style="color:${P};font-weight:bold;">My tip:</span> don't try all five at once. Pick the job you dislike most, try the prompt three times this week, and see how much faster the third go is.</p>
<p style="${para}">And remember the golden rule: <span class="tw" style="color:#ffffff;font-weight:bold;">AI drafts, you approve.</span></p>
<p style="${para}">If you have a question, just reply to this email. It comes straight to me.</p>
<p class="tw" style="margin:0 0 30px;font-size:17px;font-weight:bold;color:#ffffff;${font}">Jen</p>
</td></tr>

<!-- workshop panel -->
<tr><td bgcolor="#0b0b0e" style="background-color:#0b0b0e;padding:0 34px 34px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#1a0b14" style="background-color:#1a0b14;border:1px solid #4a1838;border-radius:14px;">
<tr><td style="padding:22px 24px;${font}">
<p style="margin:0 0 6px;font-size:11px;font-weight:bold;letter-spacing:2px;color:${P};${font}">COMING SOON</p>
<p class="tw" style="margin:0 0 8px;font-size:20px;line-height:1.25;font-weight:800;color:#ffffff;${font}">Build your first AI worker: the recorded lessons.</p>
<p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#c3c8d0;${font}">Short video lessons to watch in your own time. I'll email you when they go on sale.</p>
<a href="https://jenettia.com/workshop" style="display:inline-block;font-size:14px;font-weight:bold;color:${P};text-decoration:none;border:2px solid ${P};border-radius:99px;padding:9px 18px;${font}">See what's in the lessons &rarr;</a>
</td></tr></table>
</td></tr>

<!-- pink bottom bar -->
<tr><td bgcolor="${P}" style="background-color:${P};height:6px;line-height:6px;font-size:6px;border-radius:0 0 6px 6px;">&nbsp;</td></tr>
</table>

<p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#8a909b;${font}">Jen Ettia &middot; Small business AI expert &middot; Sombrilla Digital, Sydney &middot; ABN 96 507 192 054<br>You're getting this because you asked for the free guide at <a href="https://jenettia.com" style="color:${P};">jenettia.com</a>.<br>Don't want emails from me? <a href="${UNSUBSCRIBE_URL}" style="color:${P};">Unsubscribe</a>, or reply with "unsubscribe" in the subject line.</p>

</td></tr></table>
</body></html>`;
}

function emailText(firstName) {
  return `${firstName ? `Hi ${firstName},` : "Hi there,"}

Thanks for grabbing the guide. Download it here:
${GUIDE_URL}

My tip: don't try all five at once. Pick the job you dislike most, try the prompt three times this week, and see how much faster the third go is.

And remember the golden rule: AI drafts, you approve.

If you have a question, just reply to this email. It comes straight to me.

Jen

Want to build your first AI worker? I'm recording a series of short lessons to watch in your own time. I'll email you when they go on sale.
https://jenettia.com/workshop

Jen Ettia · Small business AI expert · Sombrilla Digital, Sydney · ABN 96 507 192 054
You're getting this because you asked for the free guide at jenettia.com.
Don't want emails from me? Reply with "unsubscribe" in the subject line.`;
}

async function sendReviewRequest(data) {
  const get = (k, max) => String(data[k] || "").trim().slice(0, max);
  const name = get("name", 100);
  const email = get("email", 200);
  const topics = Object.keys(REVIEW_TOPICS).filter((k) => data[k]).map((k) => REVIEW_TOPICS[k]);
  const rows = [
    ["Name", name], ["Email", email], ["Mobile", get("phone", 40)], ["Website", get("website", 200)],
    ["Reply by", get("reply_by", 20)], ["Wants looked at", topics.join(", ")], ["Message", get("message", 4000)],
  ].map(([k, v]) => [k, v || "(left blank)"]);

  const apiKey = Netlify.env.get("BREVO_API_KEY");
  if (!apiKey) throw new Error("Review request NOT emailed: BREVO_API_KEY is missing. It is saved in Netlify Forms.");
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "jenettia.com review form", email: SENDER.email },
      replyTo: name ? { name, email } : { email },
      to: REVIEW_TO,
      subject: `New review request from ${name.replace(/\s+/g, " ") || email}`,
      htmlContent: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#15171c;">${rows.map(([k, v]) => `<p style="margin:0 0 12px;"><strong>${k}:</strong> ${esc(v).replace(/\n/g, "<br>")}</p>`).join("")}<p style="margin:20px 0 0;color:#4a4e58;">Reply to this email to answer them directly.</p></div>`,
      textContent: rows.map(([k, v]) => `${k}: ${v}`).join("\n") + "\n\nReply to this email to answer them directly.",
      tags: ["review-request"],
    }),
  });
  if (!res.ok) throw new Error(`Review request NOT emailed: Brevo ${res.status} ${await res.text()}. It is saved in Netlify Forms.`);
  console.log("Review request emailed to Jen");
}

export default {
  async formSubmitted(event) {
    const data = event.data || {};
    const email = String(data.email || "").trim().toLowerCase();
    const firstName = String(data.first_name || "").trim().slice(0, 60);

    // Ignore spam caught by the honeypot.
    if (!email || !email.includes("@") || data["bot-field"]) return;

    // Review requests stop here: these people didn't ask for the guide or the mailing list.
    if (data.form_kind === "review") return sendReviewRequest(data);

    const apiKey = Netlify.env.get("BREVO_API_KEY");
    const listId = Number(Netlify.env.get("BREVO_LIST_ID"));
    if (!apiKey) {
      console.log("Brevo not configured yet: signup kept in Netlify Forms only.");
      return;
    }
    const headers = { "api-key": apiKey, "content-type": "application/json", accept: "application/json" };

    // 1. Add to the list
    if (listId) {
      const r1 = await fetch("https://api.brevo.com/v3/contacts", {
        method: "POST",
        headers,
        body: JSON.stringify({
          email,
          attributes: firstName ? { FIRSTNAME: firstName } : {},
          listIds: [listId],
          updateEnabled: true,
        }),
      });
      console.log(r1.ok ? `Added to Brevo list ${listId}` : `Brevo contact error ${r1.status} ${await r1.text()}`);
    }

    // 2. Send the guide email
    const r2 = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers,
      body: JSON.stringify({
        sender: SENDER,
        replyTo: REPLY_TO,
        to: [{ email, name: firstName || undefined }],
        subject: "Your free guide: 5 jobs to hand to AI this week",
        htmlContent: emailHtml(firstName),
        textContent: emailText(firstName),
        tags: ["free-guide"],
      }),
    });
    console.log(r2.ok ? "Guide email sent" : `Brevo email error ${r2.status} ${await r2.text()}`);
  },
};
