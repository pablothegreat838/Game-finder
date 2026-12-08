import { CatalogProviderError } from "@/lib/catalog-provider";
import { searchDeals } from "@/lib/search-service";
import { isProductCategory } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const zipCode = searchParams.get("zip")?.trim() ?? "";

  if (!/^\d{5}$/.test(zipCode)) {
    return Response.json(
      { error: "Enter a valid 5-digit ZIP code." },
      { status: 400 },
    );
  }

  const requestedCategories = searchParams.getAll("category");
  const categories = requestedCategories.filter(isProductCategory);
  if (categories.length !== requestedCategories.length) {
    return Response.json(
      { error: "One or more product categories are invalid." },
      { status: 400 },
    );
  }
  let result: Awaited<ReturnType<typeof searchDeals>>;
  try {
    result = await searchDeals(zipCode, categories.length ? categories : undefined);
  } catch (error) {
    console.error("Catalog search failed.", error);
    return Response.json(
      {
        error:
          error instanceof CatalogProviderError
            ? error.message
            : "The product catalog could not be loaded.",
      },
      { status: 502 },
    );
  }

  return Response.json(
    { zipCode, ...result },
    { headers: { "Cache-Control": "no-store" } },
  );
}
