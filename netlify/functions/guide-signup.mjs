// On each free-guide signup:
//   1. adds the person to the Brevo list (for future updates)
//   2. emails them the guide straight away via Brevo
// Needs environment variables in Netlify (scope: Functions):
//   BREVO_API_KEY  - the Brevo API key (never put it in this file)
//   BREVO_LIST_ID  - the Brevo list number for guide signups (3)

const SENDER = { name: "Jen Ettia", email: "jenny@sombrilladigital.com.au" };
const GUIDE_URL = "https://jenettia.com/guide/5-jobs-to-hand-to-AI.pdf";

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function emailHtml(firstName) {
  const hi = firstName ? `Hi ${esc(firstName)},` : "Hi there,";
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f4f4f6;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f6;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#07080a;border-radius:16px;">
<tr><td style="padding:36px 36px 8px;font-family:Arial,Helvetica,sans-serif;">
<p style="margin:0 0 18px;"><span style="display:inline-block;border:1.5px solid #ff2aa6;border-radius:99px;padding:5px 12px;font-size:11px;font-weight:bold;letter-spacing:2px;color:#ff2aa6;">FREE GUIDE</span></p>
<h1 style="margin:0 0 18px;font-size:30px;line-height:1.1;color:#ffffff;">5 jobs to hand to <span style="color:#ff2aa6;">AI</span> this week.</h1>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#c3c8d0;">${hi}</p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#c3c8d0;">Thanks for grabbing the guide. Here it is:</p>
<p style="margin:24px 0;"><a href="${GUIDE_URL}" style="display:inline-block;background:#ff2aa6;color:#0b0b0d;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 28px;border-radius:99px;">Download the free guide (PDF)</a></p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#c3c8d0;">My tip: don't try all five at once. Pick the job you dislike most, try the prompt three times this week, and see how much faster the third go is.</p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#c3c8d0;">And remember the golden rule: AI drafts, you approve.</p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#c3c8d0;">If you have a question, just reply to this email. It comes straight to me.</p>
<p style="margin:0 0 28px;font-size:16px;line-height:1.6;color:#ffffff;">Jen</p>
</td></tr>
<tr><td style="padding:22px 36px 30px;border-top:1px solid #262a33;font-family:Arial,Helvetica,sans-serif;">
<p style="margin:0 0 6px;font-size:15px;line-height:1.5;color:#ffffff;"><b>Want to build your first AI worker with me?</b></p>
<p style="margin:0 0 14px;font-size:14px;line-height:1.5;color:#9aa1ad;">Live on Zoom, Friday 15 January 2027, 12 to 2pm Sydney time. 20 seats, recording included.</p>
<p style="margin:0;"><a href="https://jenettia.com/workshop" style="color:#ff2aa6;font-size:14px;font-weight:bold;">See the workshop details</a></p>
</td></tr>
</table>
<p style="margin:16px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#9aa1ad;">Jen Ettia · AI workers for small business · Sombrilla Digital, Sydney · ABN 96 507 192 054<br>You're getting this because you asked for the free guide at jenettia.com.</p>
</td></tr></table></body></html>`;
}

function emailText(firstName) {
  return `${firstName ? `Hi ${firstName},` : "Hi there,"}

Thanks for grabbing the guide. Download it here:
${GUIDE_URL}

My tip: don't try all five at once. Pick the job you dislike most, try the prompt three times this week, and see how much faster the third go is.

And remember the golden rule: AI drafts, you approve.

If you have a question, just reply to this email. It comes straight to me.

Jen

Want to build your first AI worker with me? Live on Zoom, Friday 15 January 2027, 12 to 2pm Sydney time. 20 seats, recording included.
https://jenettia.com/workshop

Jen Ettia · Sombrilla Digital, Sydney · ABN 96 507 192 054
You're getting this because you asked for the free guide at jenettia.com.`;
}

export default {
  async formSubmitted(event) {
    const data = event.data || {};
    const email = String(data.email || "").trim().toLowerCase();
    const firstName = String(data.first_name || "").trim().slice(0, 60);

    // Only the guide form has these fields; ignore spam caught by the honeypot.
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

    // 2. Send the guide email
    const r2 = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers,
      body: JSON.stringify({
        sender: SENDER,
        replyTo: SENDER,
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
