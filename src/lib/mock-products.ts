import type { GamingDeal, ProductCategory } from "@/lib/types";

type MockProduct = Omit<GamingDeal, "availability">;

const products: MockProduct[] = [
  {
    id: "wireless-controller",
    name: "PowerA Enhanced Wired Controller",
    price: 4.88,
    wasPrice: 19.88,
    upc: "617885024819",
    category: "Controllers",
    imageUrl:
      "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=PowerA+gaming+controller",
    isClearance: true,
  },
  {
    id: "arcade-racers",
    name: "Arcade Racers: Turbo Edition — Nintendo Switch",
    price: 4.96,
    wasPrice: 29.96,
    upc: "045496597386",
    category: "Games",
    imageUrl:
      "https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=Switch+racing+video+game",
    isClearance: true,
  },
  {
    id: "stereo-headset",
    name: "Onn. Gaming Stereo Headset",
    price: 4.48,
    wasPrice: 12.88,
    upc: "681131295469",
    category: "Headsets",
    imageUrl:
      "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=onn+gaming+headset",
    isClearance: true,
  },
  {
    id: "usb-c-cable",
    name: "6 ft. Braided USB-C Charging Cable",
    price: 1.24,
    wasPrice: 5.88,
    upc: "681131442757",
    category: "Accessories",
    imageUrl:
      "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=braided+USB-C+cable+6+ft",
    isClearance: true,
  },
  {
    id: "controller-grips",
    name: "Nintendo Switch Joy-Con Comfort Grips",
    price: 2.96,
    wasPrice: 8.96,
    upc: "045496590004",
    category: "Accessories",
    imageUrl:
      "https://images.unsplash.com/photo-1614294149010-950b698f72c0?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=Joy-Con+comfort+grips",
    isClearance: true,
  },
  {
    id: "puzzle-quest",
    name: "Puzzle Quest: Crystal Challenge — Xbox",
    price: 3.00,
    wasPrice: 19.96,
    upc: "884095211745",
    category: "Games",
    imageUrl:
      "https://images.unsplash.com/photo-1603481546238-487240415921?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=Xbox+puzzle+video+game",
    isClearance: true,
  },
  {
    id: "headset-splitter",
    name: "3.5 mm Headset Audio Splitter",
    price: 0.98,
    wasPrice: 4.88,
    upc: "681131337589",
    category: "Headsets",
    imageUrl:
      "https://images.unsplash.com/photo-1599669454699-248893623440?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=3.5mm+headset+splitter",
    isClearance: true,
  },
  {
    id: "controller-skins",
    name: "Dual Controller Silicone Grip Covers",
    price: 2.48,
    wasPrice: 7.88,
    upc: "681131487902",
    category: "Accessories",
    imageUrl:
      "https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=controller+silicone+grip+covers",
    isClearance: true,
  },
  {
    id: "hdmi-cable",
    name: "4K Ultra HD HDMI Cable, 6 ft.",
    price: 3.88,
    wasPrice: 8.88,
    upc: "681131311633",
    category: "Accessories",
    imageUrl:
      "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=4k+HDMI+cable+6+ft",
    isClearance: false,
  },
  {
    id: "indie-adventure",
    name: "Lost Planet: Pocket Adventure — Nintendo Switch",
    price: 5.48,
    wasPrice: 24.96,
    upc: "045496598741",
    category: "Games",
    imageUrl:
      "https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=Switch+adventure+video+game",
    isClearance: true,
  },
  {
    id: "controller-battery",
    name: "Rechargeable Controller Battery Pack",
    price: 4.96,
    wasPrice: 14.88,
    upc: "681131398436",
    category: "Controllers",
    imageUrl:
      "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=gaming+controller+battery+pack",
    isClearance: true,
  },
  {
    id: "console-case",
    name: "Compact Console Travel Case",
    price: 4.24,
    wasPrice: 16.88,
    upc: "681131498631",
    category: "Accessories",
    imageUrl:
      "https://images.unsplash.com/photo-1614294149010-950b698f72c0?w=720&auto=format&fit=crop&q=80",
    productUrl: "https://www.walmart.com/search?q=compact+console+travel+case",
    isClearance: true,
  },
];

export function getMockProducts(
  zipCode: string,
  categories?: ProductCategory[],
): GamingDeal[] {
  const zipSeed = Number(zipCode.slice(-2)) || 0;
  const storeName = `Walmart Supercenter near ${zipCode}`;

  return products
    .filter(
      (product) =>
        (product.price >= 0.5 && product.price <= 5) || product.isClearance,
    )
    .filter((product) => !categories || categories.includes(product.category))
    .map((product, index) => {
      const stock = (index + zipSeed) % 5;

      return {
        ...product,
        availability: [
          {
            storeName,
            address: `Nearby store · ${zipCode} area`,
            distance: `${(1.2 + ((index + zipSeed) % 38) / 10).toFixed(1)} mi`,
            status:
              stock === 0
                ? "Limited stock"
                : stock === 1
                  ? "Out of stock"
                  : "In stock",
          },
        ],
      };
    });
}
