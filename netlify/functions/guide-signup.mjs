// On each free-guide or AI safety checklist signup:
//   1. adds the person to the Brevo list (for future updates)
//   2. emails them the download straight away via Brevo
// Needs environment variables in Netlify (scope: Functions):
//   BREVO_API_KEY  - the Brevo API key (never put it in this file)
//   BREVO_LIST_ID  - the Brevo list number for guide signups (3)

const SENDER = { name: "Jen Ettia", email: "hello@jenettia.com" };
const REPLY_TO = { name: "Jen Ettia", email: "jenny@sombrilladigital.com.au" };
// Unsubscribing is by email, so one request covers every kind of email we send.
// When one arrives, remove the person in Brevo within 5 working days (Spam Act).
const UNSUBSCRIBE_URL = `mailto:${REPLY_TO.email}?subject=unsubscribe`;

// What each form sends. The form's hidden "download" field picks one; with no match, the guide is sent.
const GUIDE = {
  subject: "Your free guide: 5 jobs to hand to AI this week",
  sentLog: "Guide email sent",
  tag: "free-guide",
  url: "https://jenettia.com/guide/5-jobs-to-hand-to-AI.pdf",
  cover: "https://jenettia.com/guide/guide-cover.jpg",
  coverAlt: "Cover of the free guide: 5 jobs to hand to AI this week",
  title: "Your free guide",
  label: "FREE GUIDE",
  headline: (pink) => `5 jobs to hand to ${pink("AI")} this week.`,
  strap: "Copy-and-paste prompts. Plain English. You approve everything.",
  thanks: "Thanks for grabbing the guide.",
  button: "Download the free guide (PDF)",
  tip: "don't try all five at once. Pick the job you dislike most, try the prompt three times this week, and see how much faster the third go is.",
  asked: "the free guide",
};
const CHECKLIST = {
  subject: "Your checklist: Is your AI safe?",
  sentLog: "Checklist email sent",
  tag: "ai-safety-checklist",
  url: "https://jenettia.com/checklist/is-your-ai-safe.pdf",
  cover: "https://jenettia.com/checklist/checklist-cover.jpg",
  coverAlt: "Cover of the free checklist: Is your AI safe?",
  title: "Your AI safety checklist",
  label: "FREE CHECKLIST",
  headline: (pink) => `Is your ${pink("AI")} safe?`,
  strap: "15 checks. About 15 minutes. Plain English.",
  thanks: "Thanks for asking for the checklist.",
  button: "Download the checklist (PDF)",
  tip: "tick only what you're sure of. The boxes you leave empty are your to-do list, and page 4 shows which to fix first.",
  asked: "the AI safety checklist",
};
const DOWNLOADS = new Map([["ai-safety-checklist", CHECKLIST]]);

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function emailHtml(firstName, item) {
  const hi = firstName ? `Hi ${esc(firstName)},` : "Hi there,";
  const P = "#ff2aa6";
  const pink = (s) => `<span style="color:${P};">${s}</span>`;
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const para = `margin:0 0 16px;font-size:16px;line-height:1.6;color:#e6e8ec;${font}`;
  return `<!DOCTYPE html>
<html lang="en-AU" style="color-scheme:light only;supported-color-schemes:light only;">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${item.title}</title>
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
<p style="margin:0 0 18px;"><span style="display:inline-block;border:2px solid ${P};border-radius:99px;padding:6px 14px;font-size:11px;font-weight:bold;letter-spacing:2px;color:${P};${font}">${item.label}</span></p>
<h1 class="tw" style="margin:0 0 8px;font-size:38px;line-height:1.05;font-weight:800;color:#ffffff;letter-spacing:-1px;${font}">${item.headline(pink)}</h1>
<p style="margin:0;font-size:15px;color:#9aa1ad;${font}">${item.strap}</p>
</td></tr>

<!-- cover image -->
<tr><td bgcolor="#0b0b0e" align="center" style="background-color:#0b0b0e;padding:22px 34px 6px;">
<a href="${item.url}" style="text-decoration:none;"><img src="${item.cover}" width="240" alt="${item.coverAlt}" style="display:block;width:240px;max-width:70%;height:auto;border:0;border-radius:10px;"></a>
</td></tr>

<!-- body -->
<tr><td bgcolor="#0b0b0e" style="background-color:#0b0b0e;padding:24px 34px 8px;${font}">
<p class="tw" style="${para}color:#ffffff;font-weight:bold;">${hi}</p>
<p style="${para}">${item.thanks} Here it is:</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 26px;"><tr>
<td bgcolor="${P}" style="background-color:${P};border-radius:99px;">
<a href="${item.url}" style="display:inline-block;padding:16px 32px;font-size:17px;font-weight:bold;color:#000000;text-decoration:none;border-radius:99px;${font}">${item.button} &rarr;</a>
</td></tr></table>
<p style="${para}"><span style="color:${P};font-weight:bold;">My tip:</span> ${item.tip}</p>
<p style="${para}">And remember the golden rule: <span class="tw" style="color:#ffffff;font-weight:bold;">AI drafts, you approve.</span></p>
<p style="${para}">If you have a question, just reply to this email. It comes straight to me.</p>
<p class="tw" style="margin:0 0 30px;font-size:17px;font-weight:bold;color:#ffffff;${font}">Jen</p>
</td></tr>

<!-- workshop panel -->
<tr><td bgcolor="#0b0b0e" style="background-color:#0b0b0e;padding:0 34px 34px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#1a0b14" style="background-color:#1a0b14;border:1px solid #4a1838;border-radius:14px;">
<tr><td style="padding:22px 24px;${font}">
<p style="margin:0 0 6px;font-size:11px;font-weight:bold;letter-spacing:2px;color:${P};${font}">LIVE ON ZOOM</p>
<p class="tw" style="margin:0 0 8px;font-size:20px;line-height:1.25;font-weight:800;color:#ffffff;${font}">Build your first AI worker with me.</p>
<p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#c3c8d0;${font}">Friday 15 January 2027, 12 to 2pm Sydney time. 20 seats, recording included.</p>
<a href="https://jenettia.com/workshop" style="display:inline-block;font-size:14px;font-weight:bold;color:${P};text-decoration:none;border:2px solid ${P};border-radius:99px;padding:9px 18px;${font}">See the workshop details &rarr;</a>
</td></tr></table>
</td></tr>

<!-- pink bottom bar -->
<tr><td bgcolor="${P}" style="background-color:${P};height:6px;line-height:6px;font-size:6px;border-radius:0 0 6px 6px;">&nbsp;</td></tr>
</table>

<p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#8a909b;${font}">Jen Ettia &middot; AI workers for small business &middot; Sombrilla Digital, Sydney &middot; ABN 96 507 192 054<br>You're getting this because you asked for ${item.asked} at <a href="https://jenettia.com" style="color:${P};">jenettia.com</a>.<br>Don't want emails from me? <a href="${UNSUBSCRIBE_URL}" style="color:${P};">Unsubscribe</a>, or reply with "unsubscribe" in the subject line.</p>

</td></tr></table>
</body></html>`;
}

function emailText(firstName, item) {
  return `${firstName ? `Hi ${firstName},` : "Hi there,"}

${item.thanks} Download it here:
${item.url}

My tip: ${item.tip}

And remember the golden rule: AI drafts, you approve.

If you have a question, just reply to this email. It comes straight to me.

Jen

Want to build your first AI worker with me? Live on Zoom, Friday 15 January 2027, 12 to 2pm Sydney time. 20 seats, recording included.
https://jenettia.com/workshop

Jen Ettia · Sombrilla Digital, Sydney · ABN 96 507 192 054
You're getting this because you asked for ${item.asked} at jenettia.com.
Don't want emails from me? Reply with "unsubscribe" in the subject line.`;
}

export default {
  async formSubmitted(event) {
    const data = event.data || {};
    const email = String(data.email || "").trim().toLowerCase();
    const item = DOWNLOADS.get(data.download) ?? GUIDE;
    const firstName = String(data.first_name || "").trim().slice(0, 60);

    // Only the signup forms have these fields; ignore spam caught by the honeypot.
    if (!email || !email.includes("@") || data["bot-field"]) return;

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

    // 2. Send the download email
    const r2 = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers,
      body: JSON.stringify({
        sender: SENDER,
        replyTo: REPLY_TO,
        to: [{ email, name: firstName || undefined }],
        subject: item.subject,
        htmlContent: emailHtml(firstName, item),
        textContent: emailText(firstName, item),
        tags: [item.tag],
      }),
    });
    console.log(r2.ok ? item.sentLog : `Brevo email error ${r2.status} ${await r2.text()}`);
  },
};
