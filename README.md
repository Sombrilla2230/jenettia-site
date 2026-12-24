# jenettia.com

Jen Ettia personal brand site. Plain HTML/CSS, hosted on Netlify (project `jen-ettia-preview`), no build step.

- `index.html` one-page site; `privacy.html`, `terms.html`, `thanks.html` (free-guide form success), `404.html`
- Email capture uses Netlify Forms (form name `free-guide`).
- Prices: the static page shows USD. `netlify/edge-functions/localise-prices.ts` swaps in AUD, NZD, GBP, EUR or CAD by visitor country (elements marked `data-price`). Change prices in its `PRICES` table, and keep them identical to the Stripe price's currency options. Test with `?currency=AUD`.

## Terms and privacy
Update the "Last updated" date in `terms.html` and `privacy.html` whenever either page changes. The deposit terms appear in `terms.html` and on the build card in `index.html`.

## Unsubscribes
The guide email asks people to unsubscribe by email. Remove them from Brevo within 5 working days.
