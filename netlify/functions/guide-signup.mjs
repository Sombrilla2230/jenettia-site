// Adds each free-guide signup to a Brevo list.
// Brevo's automation (set up in Brevo) then emails the guide.
// Needs two environment variables in Netlify (scope: Functions):
//   BREVO_API_KEY  - the Brevo API key (never put it in this file)
//   BREVO_LIST_ID  - the number of the Brevo list for guide signups

export default {
  async formSubmitted(event) {
    const data = event.data || {};
    const email = String(data.email || "").trim().toLowerCase();
    const firstName = String(data.first_name || "").trim();

    // Only handle the guide form, and ignore spam caught by the honeypot.
    if (!email || data["bot-field"]) return;

    const apiKey = Netlify.env.get("BREVO_API_KEY");
    const listId = Number(Netlify.env.get("BREVO_LIST_ID"));
    if (!apiKey || !listId) {
      console.log("Brevo not configured yet: signup kept in Netlify Forms only.");
      return;
    }

    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        email,
        attributes: firstName ? { FIRSTNAME: firstName } : {},
        listIds: [listId],
        updateEnabled: true,
      }),
    });

    if (res.ok) {
      console.log("Guide signup added to Brevo list", listId);
    } else {
      console.log("Brevo error", res.status, await res.text());
    }
  },
};
