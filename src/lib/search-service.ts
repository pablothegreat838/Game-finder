import { CatalogProviderError, type CatalogProvider } from "@/lib/catalog-provider";
import { getMockProducts } from "@/lib/mock-products";
import type { GamingDeal, ProductCategory } from "@/lib/types";
import { WalmartApiCatalogProvider } from "@/lib/walmart-api-provider";

const CACHE_TTL_MS = 5 * 60 * 1000;

const mockCatalogProvider: CatalogProvider = {
  async search(zipCode) {
    return getMockProducts(zipCode);
  },
};

const cache = new Map<string, { products: GamingDeal[]; expiresAt: number }>();

function getCatalogProvider(): CatalogProvider {
  const apiKey = process.env.WALMART_API_KEY?.trim();
  if (!apiKey) {
    return mockCatalogProvider;
  }

  return new WalmartApiCatalogProvider({
    apiKey,
    baseUrl: process.env.WALMART_API_BASE_URL?.trim(),
  });
}

export async function searchDeals(
  zipCode: string,
  categories?: ProductCategory[],
): Promise<{ products: GamingDeal[]; cached: boolean }> {
  const cachedResult = cache.get(zipCode);
  let products: GamingDeal[];
  let cached = false;

  if (cachedResult && cachedResult.expiresAt > Date.now()) {
    products = cachedResult.products;
    cached = true;
  } else {
    try {
      products = await getCatalogProvider().search(zipCode);
    } catch (error) {
      if (error instanceof CatalogProviderError) {
        throw error;
      }
      throw new CatalogProviderError("The product catalog search failed.", {
        cause: error,
      });
    }
    cache.set(zipCode, {
      products,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
  }

  return {
    products: categories
      ? products.filter((product) => categories.includes(product.category))
      : products,
    cached,
  };
}
