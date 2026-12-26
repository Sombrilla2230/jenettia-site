// Shows prices in the visitor's currency, chosen by their country (from Netlify's geolocation).
// Runs on the home page only. If anything fails, Netlify serves the page unchanged (USD).
//
// HOW TO CHANGE PRICES: edit the PRICES table below. Each amount must match the
// same currency on the Stripe price behind the Payment Link, or buyers will see
// a different number at checkout.
// Test a currency on the live site with ?currency=AUD (or NZD, GBP, EUR, CAD, USD).

import type { Config, Context } from "@netlify/edge-functions";

type Currency = "USD" | "AUD" | "NZD" | "GBP" | "EUR" | "CAD";

interface PriceSet {
  symbol: string;   // shown before the amount
  workshop: number;
  build: number;
  care: number;     // per month
  note: string;     // line under the offer cards
}

export const PRICES: Record<Currency, PriceSet> = {
  USD: { symbol: "US$", workshop: 99, build: 1800, care: 200,
         note: "Prices are in US dollars. Stripe shows the final amount, in your currency where it can, before you pay." },
  AUD: { symbol: "A$", workshop: 149, build: 2500, care: 300,
         note: "Prices are in Australian dollars and include GST." },
  NZD: { symbol: "NZ$", workshop: 169, build: 2990, care: 340,
         note: "Prices are in New Zealand dollars." },
  GBP: { symbol: "£", workshop: 79, build: 1400, care: 160,
         note: "Prices are in pounds sterling." },
  EUR: { symbol: "€", workshop: 89, build: 1650, care: 180,
         note: "Prices are in euros." },
  CAD: { symbol: "CA$", workshop: 135, build: 2450, care: 275,
         note: "Prices are in Canadian dollars." },
};

// Euro countries (ISO 3166 codes). Everyone not listed anywhere gets USD.
const EURO = ["AT","BE","HR","CY","EE","FI","FR","DE","GR","IE","IT","LV","LT","LU","MT","NL","PT","SK","SI","ES"];

export function currencyFor(country: string | undefined): Currency {
  switch (country) {
    case "AU": return "AUD";
    case "NZ": return "NZD";
    case "GB": return "GBP";
    case "CA": return "CAD";
    default: return country && EURO.includes(country) ? "EUR" : "USD";
  }
}

const LESSONS = 7; // lessons in the recorded series

const fmt = (n: number) => n.toLocaleString("en-AU");

export function localise(html: string, cur: Currency): string {
  const p = PRICES[cur];
  const value: Record<string, string> = {
    workshop: p.symbol + fmt(p.workshop),
    // Rounds up to the next whole amount, so "less than" is always true.
    lessons: `${LESSONS} lessons for ${p.symbol}${fmt(p.workshop)}${cur === "AUD" ? " including GST" : ""}. ` +
      `That's less than ${p.symbol}${fmt(Math.floor(p.workshop / LESSONS) + 1)} a lesson.`,
    build: p.symbol + fmt(p.build),
    care: p.symbol + fmt(p.care),
    code: cur,
    note: p.note,
  };
  // Replace the text inside any element marked data-price="key". Marked elements hold plain text only.
  return html.replace(
    /(<(\w+)[^>]*\sdata-price="(\w+)"[^>]*>)([^<]*)(<\/\2>)/g,
    (whole, open, _tag, key, _old, close) => (key in value ? open + value[key] + close : whole),
  );
}

export default async (request: Request, context: Context) => {
  const asked = new URL(request.url).searchParams.get("currency")?.toUpperCase();
  const cur: Currency = asked && asked in PRICES ? (asked as Currency) : currencyFor(context.geo?.country?.code);
  if (cur === "USD") return; // the static page already shows USD

  const response = await context.next();
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(localise(await response.text(), cur), { status: response.status, headers });
};

export const config: Config = {
  path: ["/", "/index.html"],
  onError: "bypass",
};
