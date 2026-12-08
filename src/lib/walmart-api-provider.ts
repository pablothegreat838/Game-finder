import { CatalogProviderError, type CatalogProvider } from "@/lib/catalog-provider";
import { isProductCategory, type GamingDeal, type StoreAvailability } from "@/lib/types";

const API_TIMEOUT_MS = 10_000;

type WalmartApiConfig = {
  baseUrl: string | undefined;
  apiKey: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readPrice(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && /^\d+(?:\.\d{1,2})?$/.test(value.trim())) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
}

function readHttpsUrl(value: unknown): string | undefined {
  const rawUrl = readString(value);
  if (!rawUrl) {
    return undefined;
  }

  try {
    return new URL(rawUrl).protocol === "https:" ? rawUrl : undefined;
  } catch {
    return undefined;
  }
}

function readWalmartProductUrl(value: unknown): string | undefined {
  const url = readHttpsUrl(value);
  if (!url) {
    return undefined;
  }

  const hostname = new URL(url).hostname;
  return hostname === "walmart.com" || hostname.endsWith(".walmart.com")
    ? url
    : undefined;
}

function readAvailability(value: unknown): StoreAvailability[] | undefined {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    return undefined;
  }

  const availability: StoreAvailability[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) {
      return undefined;
    }

    const storeName = readString(entry.storeName);
    const address = readString(entry.address);
    const distance = readString(entry.distance);
    const status = entry.status;
    if (
      !storeName ||
      !address ||
      !distance ||
      (status !== "In stock" &&
        status !== "Limited stock" &&
        status !== "Out of stock")
    ) {
      return undefined;
    }

    availability.push({ storeName, address, distance, status });
  }

  return availability;
}

function parseProduct(value: unknown, index: number): GamingDeal {
  if (!isRecord(value)) {
    throw new CatalogProviderError(`The catalog returned an invalid product at position ${index + 1}.`);
  }

  const id = readString(value.id);
  const name = readString(value.name);
  const price = readPrice(value.price);
  const upc = readString(value.upc);
  const category = value.category;
  const imageUrl = readHttpsUrl(value.imageUrl);
  const productUrl = readWalmartProductUrl(value.productUrl);
  const availability = readAvailability(value.availability);
  const wasPrice =
    value.wasPrice === undefined || value.wasPrice === null
      ? undefined
      : readPrice(value.wasPrice);
  const isClearance = value.isClearance ?? false;

  if (
    !id ||
    !name ||
    price === undefined ||
    price < 0 ||
    !upc ||
    !/^\d{8,14}$/.test(upc) ||
    !isProductCategory(category) ||
    !imageUrl ||
    !productUrl ||
    availability === undefined ||
    (value.wasPrice !== undefined &&
      value.wasPrice !== null &&
      wasPrice === undefined) ||
    typeof isClearance !== "boolean"
  ) {
    throw new CatalogProviderError(`The catalog returned incomplete product data at position ${index + 1}.`);
  }

  return {
    id,
    name,
    price,
    wasPrice,
    upc,
    category,
    imageUrl,
    productUrl,
    isClearance,
    availability,
  };
}

function parseProducts(payload: unknown): GamingDeal[] {
  if (!isRecord(payload) || !Array.isArray(payload.products)) {
    throw new CatalogProviderError(
      'The catalog response must contain a "products" array.',
    );
  }
  return payload.products.map(parseProduct);
}

export class WalmartApiCatalogProvider implements CatalogProvider {
  constructor(private readonly config: WalmartApiConfig) {}

  async search(zipCode: string): Promise<GamingDeal[]> {
    if (!this.config.baseUrl) {
      throw new CatalogProviderError(
        "WALMART_API_BASE_URL is required when WALMART_API_KEY is set.",
      );
    }

    let endpoint: URL;
    try {
      const baseUrl = new URL(this.config.baseUrl);
      if (
        (baseUrl.protocol !== "https:" && baseUrl.protocol !== "http:") ||
        baseUrl.username ||
        baseUrl.password ||
        baseUrl.search ||
        baseUrl.hash
      ) {
        throw new Error("Unsupported protocol");
      }
      endpoint = new URL("search", baseUrl.href.endsWith("/") ? baseUrl : `${baseUrl.href}/`);
    } catch (error) {
      throw new CatalogProviderError(
        "WALMART_API_BASE_URL must be a valid HTTP or HTTPS URL.",
        { cause: error },
      );
    }
    endpoint.searchParams.set("zip", zipCode);

    let response: Response;
    try {
      response = await fetch(endpoint, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      });
    } catch (error) {
      throw new CatalogProviderError(
        "The Walmart data provider could not be reached.",
        { cause: error },
      );
    }

    if (!response.ok) {
      throw new CatalogProviderError(
        `The Walmart data provider returned HTTP ${response.status}.`,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      throw new CatalogProviderError(
        "The Walmart data provider returned invalid JSON.",
        { cause: error },
      );
    }

    return parseProducts(payload).filter(
      (product) =>
        (product.price >= 0.5 && product.price <= 5) || product.isClearance,
    );
  }
}
