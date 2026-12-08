import type { GamingDeal } from "@/lib/types";

export interface CatalogProvider {
  search(zipCode: string): Promise<GamingDeal[]>;
}

export class CatalogProviderError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "CatalogProviderError";
  }
}
