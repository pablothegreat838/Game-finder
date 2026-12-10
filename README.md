# Lowkey Loot

A mobile-friendly Next.js app running on Cloudflare Workers for finding gaming deals by ZIP and sharing anonymous in-store finds. The built-in catalog and store availability are mock data—not live Walmart inventory.

## Local development

Install dependencies and run the regular Next.js development server:

```bash
npm install
npm run dev
```

For a full Cloudflare runtime preview, build the OpenNext worker and start Wrangler:

```bash
npm run preview
```

OpenNext loads local D1 and R2 bindings from Wrangler. Apply the schema to local D1 before exercising reports or cached searches:

```bash
npm run db:migrate:local
```

## Deploy to Cloudflare Workers

This project uses the official `@opennextjs/cloudflare` adapter. It is deployed as a Worker, not as a static `out/` export.

Create the Cloudflare resources before the first production deployment:

```bash
npx wrangler login
npx wrangler d1 create lowkey-loot-reports
npx wrangler r2 bucket create lowkey-loot-find-photos
npx wrangler r2 bucket create lowkey-loot-opennext-cache
```

Set the returned D1 UUID in the `FINDS_DB` entry in `wrangler.toml`:

```toml
[[d1_databases]]
binding = "FINDS_DB"
database_name = "lowkey-loot-reports"
database_id = "<returned-d1-uuid>"
migrations_dir = "migrations"
```

Apply the schema to production D1:

```bash
npm run db:migrate:remote
```

Add `WALMART_API_KEY` as a Worker secret if you have a compatible catalog provider:

```bash
npx wrangler secret put WALMART_API_KEY
```

Leave the key unset to use the built-in mock catalog.

Build and deploy:

```bash
npm run deploy
```

`npm run deploy` runs the build and adapter deployment in sequence. For a local production preview, first apply local migrations, then run:

```bash
npm run preview
```

## Features

- Search by 5-digit ZIP code and filter by Games, Controllers, Headsets, or Accessories without a page reload.
- Product cards show illustrative photos, prices, previous prices, UPCs, and nearby mock availability.
- Deals from $0.50–$5.00 or explicitly marked clearance are included.
- “Report a find” opens a validated modal for product name, price, UPC, store, and optional photo (up to 3 MB).
- Recent reports are stored in D1 and shown on the homepage. Optional photos are stored in R2.
- Search results are cached by ZIP in D1 for 45 minutes.

## Data layer

- `src/lib/types.ts` contains shared product and response types.
- `src/lib/mock-products.ts` contains 12 gaming-related sample deals and mock store availability.
- `src/lib/catalog-provider.ts` defines the catalog adapter interface.
- `src/lib/walmart-api-provider.ts` calls a configured external catalog endpoint, validates its response, and filters eligible items. No direct retailer scraping is used.
- `src/app/api/deals/route.ts` validates ZIP/category input, selects the API or mock provider, and caches unfiltered ZIP results in D1.
- `src/app/api/reports/route.ts` validates submissions, stores report data in D1 and optional photos in R2, and serves the latest reports.
- `migrations/0001_create_find_reports.sql` creates the D1 report table.
- `migrations/0002_create_deal_search_cache.sql` creates the D1 ZIP-search cache.

## External catalog configuration

Set `WALMART_API_BASE_URL` in `wrangler.toml` and add `WALMART_API_KEY` as a Cloudflare Worker secret. Keep the key server-side; never use a `NEXT_PUBLIC_` prefix.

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

Cloudflare Workers run this Next.js app through OpenNext. D1 stores community reports and ZIP-search cache entries; R2 stores optional photos and the OpenNext incremental cache. For details, see the [OpenNext Cloudflare guide](https://opennext.js.org/cloudflare) and [Cloudflare Workers bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/).
