import { DealFinder } from "@/components/deal-finder";
import { CatalogProviderError } from "@/lib/catalog-provider";
import { searchDeals } from "@/lib/search-service";
import type { GamingDeal } from "@/lib/types";
import { connection } from "next/server";

const DEMO_ZIP_CODE = "10001";

export default async function Home() {
  await connection();
  let products: GamingDeal[] = [];
  let initialError: string | undefined;

  try {
    ({ products } = await searchDeals(DEMO_ZIP_CODE));
  } catch (error) {
    if (!(error instanceof CatalogProviderError)) {
      throw error;
    }
    console.error("Initial catalog search failed.", error);
    initialError = error.message;
  }

  return (
    <DealFinder
      initialError={initialError}
      initialZipCode={DEMO_ZIP_CODE}
      initialProducts={products}
    />
  );
}
