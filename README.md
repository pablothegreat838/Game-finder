# Lowkey Loot

A mobile-friendly Next.js static frontend with Cloudflare Pages Functions for finding gaming deals by ZIP and sharing anonymous in-store finds. The built-in catalog and store availability are mock data—not live Walmart inventory.

## Local development

Install dependencies, create local bindings, then run Pages locally:

```bash
npm install
npx wrangler kv namespace create DEALS_CACHE
npx wrangler d1 create lowkey-loot-reports
npx wrangler r2 bucket create lowkey-loot-find-photos
```

Add the returned resources in the Cloudflare Pages dashboard under **Settings → Bindings**:

- `DEALS_CACHE`: KV namespace
- `FINDS_DB`: D1 database
- `FIND_PHOTOS`: R2 bucket

Create a local secret file and apply the D1 schema:

```bash
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev:pages
```

Open the local URL Wrangler prints. `npm run dev` alone serves Next.js but does not run the Pages Functions; use `npm run dev:pages` to test search and reports end-to-end.

## Deploy to Cloudflare Pages

This project uses a static Next.js export (`out/`) and Pages Functions in `functions/api/`, so the UI and API deploy together to one Pages project.

1. Create the KV namespace, D1 database, and R2 bucket using the commands above.
2. Add `DEALS_CACHE`, `FINDS_DB`, and `FIND_PHOTOS` bindings in Pages project settings.
3. Apply the D1 migration with `npm run db:migrate:remote`.
4. In Pages project settings, add the secret `WALMART_API_KEY` for production and preview if you have a compatible data provider. Leave it unset to use mock products. Use separate preview bindings if you want previews isolated from production data.
5. In **Settings → Builds & deployments → Build configuration**, set **Build command** to `npm run build` and **Build output directory** to `out`. The output directory is also declared in `wrangler.toml`.

The checked-in `wrangler.toml` configures the Pages build and runtime compatibility settings. Resource bindings are managed in the Cloudflare Pages dashboard and are not checked into this repository with placeholder IDs. `npm run pages:deploy` builds and uploads the Pages site directly with Wrangler.

If a deployment log says `No build command specified. Skipping build step.` followed by `Output directory "out" not found`, the Pages project's dashboard build command is blank. Set it to `npm run build` and retry; this is a Pages project setting, not a field supported by `wrangler.toml`.

## Features

- Search by 5-digit ZIP code and filter by Games, Controllers, Headsets, or Accessories without a page reload.
- Product cards show illustrative photos, prices, previous prices, UPCs, and nearby mock availability.
- Deals from $0.50–$5.00 or explicitly marked clearance are included.
- “Report a find” opens a validated modal for product name, price, UPC, store, and optional photo (up to 3 MB).
- Recent reports are stored in D1 and shown on the homepage. Optional photos are stored in R2.
- Search results are cached by ZIP in Workers KV for 45 minutes.

## Data layer

- `src/lib/types.ts` contains shared product and response types.
- `src/lib/mock-products.ts` contains 12 gaming-related sample deals and mock store availability.
- `src/lib/catalog-provider.ts` defines the catalog adapter interface.
- `src/lib/walmart-api-provider.ts` calls a configured external catalog endpoint, validates its response, and filters eligible items. No direct retailer scraping is used.
- `functions/api/deals.ts` validates ZIP/category input, selects the API or mock provider, and caches unfiltered ZIP results in KV.
- `functions/api/reports.ts` validates submissions, stores report data in D1 and optional photos in R2, and serves the latest reports.
- `migrations/0001_create_find_reports.sql` creates the D1 report table.

## External catalog configuration

Set `WALMART_API_BASE_URL` in `wrangler.toml` and add `WALMART_API_KEY` as a Cloudflare Pages Function secret. Keep the key server-side; never use a `NEXT_PUBLIC_` prefix.

The adapter sends `GET {WALMART_API_BASE_URL}/search?zip=10001` with `Authorization: Bearer <key>`. The provider must return JSON in this normalized shape:

```json
{
  "products": [
    {
      "id": "item-123",
      "name": "Gaming accessory",
      "price": 4.99,
      "wasPrice": 12.99,
      "upc": "012345678905",
      "category": "Accessories",
      "imageUrl": "https://images.example.com/item.jpg",
      "productUrl": "https://www.walmart.com/ip/item/123",
      "isClearance": true,
      "availability": [
        {
          "storeName": "Walmart Supercenter",
          "address": "123 Main St",
          "distance": "2.4 mi",
          "status": "In stock"
        }
      ]
    }
  ]
}
```

`category` must be `Games`, `Controllers`, `Headsets`, or `Accessories`; `status` must be `In stock`, `Limited stock`, or `Out of stock`. `wasPrice`, `isClearance`, and `availability` are optional. Adapt provider-specific results in `src/lib/walmart-api-provider.ts`.

## Cloudflare notes

Cloudflare Pages supports this Next.js frontend as a static export; the dynamic API functionality runs in Pages Functions. KV, D1, and R2 bindings must be created and configured before local preview or deployment. Local KV/D1 state is separate from production data. For details, see the [Cloudflare static Next.js guide](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/) and [Pages Functions bindings guide](https://developers.cloudflare.com/pages/functions/bindings/).
