/// <reference types="@cloudflare/workers-types" />

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { CatalogProviderError, type CatalogProvider } from "@/lib/catalog-provider";
import { getMockProducts } from "@/lib/mock-products";
import { isProductCategory, type GamingDeal } from "@/lib/types";
import { WalmartApiCatalogProvider } from "@/lib/walmart-api-provider";

export const runtime = "nodejs";

type CloudflareEnv = {
  FINDS_DB?: D1Database;
  WALMART_API_BASE_URL?: string;
  WALMART_API_KEY?: string;
};

const CACHE_TTL_SECONDS = 45 * 60;

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function getCatalogProvider(env: CloudflareEnv): CatalogProvider {
  const apiKey = env.WALMART_API_KEY?.trim();
  if (!apiKey) {
    return {
      async search(zipCode) {
        return getMockProducts(zipCode);
      },
    };
  }

  return new WalmartApiCatalogProvider({
    apiKey,
    baseUrl: env.WALMART_API_BASE_URL?.trim(),
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const zipCode = searchParams.get("zip")?.trim() ?? "";

  if (!/^\d{5}$/.test(zipCode)) {
    return jsonResponse({ error: "Enter a valid 5-digit ZIP code." }, 400);
  }

  const requestedCategories = searchParams.getAll("category");
  const categories = requestedCategories.filter(isProductCategory);
  if (categories.length !== requestedCategories.length) {
    return jsonResponse(
      { error: "One or more product categories are invalid." },
      400,
    );
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    const cloudflareEnv = env as CloudflareEnv;
    const cacheKey = `deals:${zipCode}`;
    const now = Math.floor(Date.now() / 1000);
    const cachedEntry = cloudflareEnv.FINDS_DB
      ? await cloudflareEnv.FINDS_DB.prepare(
          `SELECT products_json AS productsJson
           FROM deal_search_cache
           WHERE cache_key = ? AND expires_at > ?`,
        )
          .bind(cacheKey, now)
          .first<{ productsJson: string }>()
      : null;
    let products: GamingDeal[];
    let cached = false;

    if (cachedEntry) {
      products = JSON.parse(cachedEntry.productsJson) as GamingDeal[];
      cached = true;
    } else {
      products = await getCatalogProvider(cloudflareEnv).search(zipCode);
      if (cloudflareEnv.FINDS_DB) {
        await cloudflareEnv.FINDS_DB.prepare(
          `INSERT INTO deal_search_cache (cache_key, products_json, expires_at)
           VALUES (?, ?, ?)
           ON CONFLICT(cache_key) DO UPDATE SET
             products_json = excluded.products_json,
             expires_at = excluded.expires_at`,
        )
          .bind(cacheKey, JSON.stringify(products), now + CACHE_TTL_SECONDS)
          .run();
      }
    }

    const filteredProducts = categories.length
      ? products.filter((product) => categories.includes(product.category))
      : products;

    return jsonResponse({ zipCode, products: filteredProducts, cached });
  } catch (error) {
    console.error("Catalog search failed.", error);
    return jsonResponse(
      {
        error:
          error instanceof CatalogProviderError
            ? error.message
            : "The product catalog could not be loaded.",
      },
      502,
    );
  }
}
