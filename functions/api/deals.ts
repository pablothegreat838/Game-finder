/// <reference types="@cloudflare/workers-types" />

import {
  CatalogProviderError,
  type CatalogProvider,
} from "../../src/lib/catalog-provider";
import { getMockProducts } from "../../src/lib/mock-products";
import {
  isProductCategory,
  type GamingDeal,
} from "../../src/lib/types";
import { WalmartApiCatalogProvider } from "../../src/lib/walmart-api-provider";

interface Env {
  DEALS_CACHE?: KVNamespace;
  WALMART_API_BASE_URL?: string;
  WALMART_API_KEY?: string;
}

const CACHE_TTL_SECONDS = 45 * 60;

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function getCatalogProvider(env: Env): CatalogProvider {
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

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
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
    const cacheKey = `deals:${zipCode}`;
    const cachedProducts = env.DEALS_CACHE
      ? await env.DEALS_CACHE.get<GamingDeal[]>(cacheKey, "json")
      : null;
    let products: GamingDeal[];
    let cached = false;

    if (cachedProducts) {
      products = cachedProducts;
      cached = true;
    } else {
      products = await getCatalogProvider(env).search(zipCode);
      if (env.DEALS_CACHE) {
        await env.DEALS_CACHE.put(cacheKey, JSON.stringify(products), {
          expirationTtl: CACHE_TTL_SECONDS,
        });
      }
    }

    const filteredProducts: GamingDeal[] = categories.length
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
};
