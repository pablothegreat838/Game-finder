export const DEAL_CATEGORIES = [
  "Games",
  "Controllers",
  "Headsets",
  "Accessories",
] as const;

export const PRODUCT_CATEGORIES = ["All", ...DEAL_CATEGORIES] as const;

export type ProductCategory = (typeof DEAL_CATEGORIES)[number];

export function isProductCategory(value: unknown): value is ProductCategory {
  return (
    typeof value === "string" &&
    DEAL_CATEGORIES.some((category) => category === value)
  );
}

export type StoreAvailability = {
  storeName: string;
  address: string;
  distance: string;
  status: "In stock" | "Limited stock" | "Out of stock";
};

export type GamingDeal = {
  id: string;
  name: string;
  price: number;
  wasPrice?: number;
  upc: string;
  category: ProductCategory;
  imageUrl: string;
  productUrl: string;
  isClearance: boolean;
  availability: StoreAvailability[];
};

export type DealsResponse = {
  zipCode: string;
  products: GamingDeal[];
  cached: boolean;
};

export type ReportResponse = {
  message: string;
  report: RecentFind;
};

export type RecentFind = {
  id: string;
  name: string;
  price: number;
  upc: string;
  store: string;
  submittedAt: string;
};
