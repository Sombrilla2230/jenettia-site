# jenettia.com

Jen Ettia personal brand site. Plain HTML/CSS, hosted on Netlify (project `jen-ettia-preview`), no build step.

- `index.html` one-page site; `privacy.html`, `terms.html`, `thanks.html` (free-guide form success), `404.html`
- Email capture uses Netlify Forms (form name `free-guide`).
- Prices: the static page shows USD. `netlify/edge-functions/localise-prices.ts` swaps in AUD, NZD, GBP, EUR or CAD by visitor country (elements marked `data-price`). Change prices in its `PRICES` table, and keep them identical to the Stripe price's currency options. Test with `?currency=AUD`.
- Placeholders are marked with the `.ph` class (dashed yellow outline).

## Before launch
- Remove the preview bar, the `noindex` meta tags (keep it on thanks.html) and the robots.txt block.
- Add og:image, fill every `.ph` placeholder, replace `#todo-*` links with real Stripe, Cal.com and social URLs.
