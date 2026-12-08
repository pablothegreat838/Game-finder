import { DealFinder } from "@/components/deal-finder";
import { getMockProducts } from "@/lib/mock-products";

const DEMO_ZIP_CODE = "10001";

export default function Home() {
  return (
    <DealFinder
      initialZipCode={DEMO_ZIP_CODE}
      initialProducts={getMockProducts(DEMO_ZIP_CODE)}
      initialRecentFinds={[]}
    />
  );
}
