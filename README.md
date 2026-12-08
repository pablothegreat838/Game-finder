# Lowkey Loot

A mobile-friendly Next.js demo for finding low-price gaming gear at Walmart by ZIP code. The included catalog and nearby-store availability are mock data—not live Walmart inventory.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home page starts with results for ZIP code `10001`. Without an API key, searching any valid 5-digit ZIP uses the mock catalog with a ZIP-specific nearby-store label.

## Features

- Search by 5-digit ZIP code, with category filters for Games, Controllers, Headsets, and Accessories.
- Product cards show an illustrative photo, price, previous price, UPC, category, nearby demo availability, and a Walmart search link.
- Items priced from $0.50–$5.00 are included, as are items marked clearance.
- Anonymous “Report a find” submissions accept a product name, price, UPC, store, and optional image (up to 3 MB).
- Search results are cached in server memory by ZIP for five minutes.
- A configured API key selects the external provider; provider errors are shown rather than silently replaced with mock data.
- Loading, empty, and validation/error states are included.

## Data layer

- `src/lib/types.ts` defines the product and API response shapes.
- `src/lib/mock-products.ts` contains 12 gaming-related sample deals and mock store availability.
- `src/lib/catalog-provider.ts` defines the provider interface and provider error type.
- `src/lib/walmart-api-provider.ts` calls a configured external catalog endpoint, validates its response, and filters for eligible prices or clearance items. No direct retailer scraping is used.
- `src/lib/search-service.ts` selects the API provider when `WALMART_API_KEY` is set; otherwise it uses the mock provider. It wraps either provider in the same five-minute ZIP cache.
- `src/app/api/deals/route.ts` serves ZIP searches. `src/app/api/reports/route.ts` validates and accepts anonymous find reports.
- `src/lib/report-service.ts` keeps reports in process memory for this first version. Reports and uploaded photos are temporary and reset when the server restarts.

## External catalog configuration

Copy `.env.example` to `.env.local` and set:

```env
WALMART_API_BASE_URL=https://your-provider.example/v1/
WALMART_API_KEY=your-api-key
```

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

`category` must be `Games`, `Controllers`, `Headsets`, or `Accessories`; `status` must be `In stock`, `Limited stock`, or `Out of stock`. `wasPrice`, `isClearance`, and `availability` are optional. Adapt the provider's response to this contract in `walmart-api-provider.ts`. Keep the API key server-side; do not prefix it with `NEXT_PUBLIC_`.

For production, use a licensed/authorized data provider and persistent storage, then verify price and store availability before presenting them as current.