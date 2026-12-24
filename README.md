# jenettia.com

Jen Ettia personal brand site. Plain HTML/CSS, hosted on Netlify (project `jen-ettia-preview`), no build step.

- `index.html` one-page site; `privacy.html`, `terms.html`, `thanks.html` (free-guide form success), `404.html`
- Email capture uses Netlify Forms (form name `free-guide`).
- Prices: the static page shows USD. `netlify/edge-functions/localise-prices.ts` swaps in AUD, NZD, GBP, EUR or CAD by visitor country (elements marked `data-price`). Change prices in its `PRICES` table, and keep them identical to the Stripe price's currency options. Test with `?currency=AUD`.
- Placeholders are marked with the `.ph` class (dashed yellow outline).

## Before launch
- Fill every remaining `.ph` placeholder: two screenshots in `index.html`; the date, cancellation notice, guarantee window and build deposit terms in `terms.html`; the date in `privacy.html`.
- Remove the "Draft for Jen to review" note on `terms.html` and `privacy.html` once they are approved.
- The preview bar, `noindex` tags (kept on `thanks.html` and `404.html`) and the robots.txt block are already removed on this version, so publishing it lets search engines in.

## Unsubscribes
The guide email asks people to unsubscribe by email. Remove them from Brevo within 5 working days.
