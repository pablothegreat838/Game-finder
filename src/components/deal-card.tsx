import Image from "next/image";
import type { GamingDeal } from "@/lib/types";

type DealCardProps = {
  deal: GamingDeal;
};

export function DealCard({ deal }: DealCardProps) {
  const store = deal.availability[0];

  return (
    <article className="deal-card">
      <a
        className="deal-image-link"
        href={deal.productUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`View ${deal.name} on Walmart`}
      >
        <div className="deal-image-wrap">
          <Image
            src={deal.imageUrl}
            alt={deal.name}
            fill
            unoptimized
            sizes="(max-width: 700px) 100vw, (max-width: 1050px) 50vw, 33vw"
            className="deal-image"
          />
          {deal.isClearance && <span className="clearance-label">Clearance</span>}
          {store && (
            <span className={`stock-label ${store.status.toLowerCase().replaceAll(" ", "-")}`}>
              {store.status}
            </span>
          )}
        </div>
      </a>

      <div className="deal-info">
        <div className="deal-category">{deal.category}</div>
        <h3>{deal.name}</h3>
        <div className="price-line">
          <strong>${deal.price.toFixed(2)}</strong>
          {deal.wasPrice && <span className="was-price">Was ${deal.wasPrice.toFixed(2)}</span>}
        </div>
        <div className="deal-meta">
          <span>UPC</span>
          <code>{deal.upc}</code>
        </div>
        <div className="store-meta">
          <span className="store-pin" aria-hidden="true">⌖</span>
          <div>
            {store ? (
              <>
                <strong>{store.storeName}</strong>
                <span>{store.distance} · {store.address}</span>
              </>
            ) : (
              <>
                <strong>Availability unavailable</strong>
                <span>Check with your local store</span>
              </>
            )}
          </div>
        </div>
        <a
          className="product-link"
          href={deal.productUrl}
          target="_blank"
          rel="noreferrer"
        >
          View at Walmart <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  );
}
