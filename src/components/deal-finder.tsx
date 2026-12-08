"use client";

import { useMemo, useState, type FormEvent } from "react";
import { DealCard } from "@/components/deal-card";
import {
  PRODUCT_CATEGORIES,
  type DealsResponse,
  type GamingDeal,
  type ProductCategory,
  type ReportResponse,
} from "@/lib/types";

type DealFinderProps = {
  initialError?: string;
  initialZipCode: string;
  initialProducts: GamingDeal[];
};

export function DealFinder({
  initialError,
  initialZipCode,
  initialProducts,
}: DealFinderProps) {
  const [zipCode, setZipCode] = useState(initialZipCode);
  const [searchedZip, setSearchedZip] = useState(initialZipCode);
  const [products, setProducts] = useState(initialProducts);
  const [selectedCategory, setSelectedCategory] = useState<
    ProductCategory | "All"
  >("All");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(initialError ?? "");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportMessage, setReportMessage] = useState("");

  const visibleProducts = useMemo(
    () =>
      selectedCategory === "All"
        ? products
        : products.filter((product) => product.category === selectedCategory),
    [products, selectedCategory],
  );

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedZip = zipCode.trim();

    if (!/^\d{5}$/.test(trimmedZip)) {
      setSearchError("Enter a valid 5-digit ZIP code.");
      return;
    }

    setSearchError("");
    setIsSearching(true);

    try {
      const response = await fetch(
        `/api/deals?zip=${encodeURIComponent(trimmedZip)}`,
      );
      const payload: DealsResponse & { error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Could not load deals right now.");
      }

      if (!Array.isArray(payload.products)) {
        throw new Error("The deals response was incomplete. Please try again.");
      }

      setProducts(payload.products);
      setSearchedZip(trimmedZip);
      setSelectedCategory("All");
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : "Could not load deals right now. Please try again.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  async function handleReportSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setIsSubmittingReport(true);
    setReportError("");
    setReportMessage("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        body: new FormData(form),
      });
      const payload: ReportResponse & { error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Could not submit your find.");
      }

      setReportMessage(payload.message);
      form.reset();
    } catch (error) {
      setReportError(
        error instanceof Error
          ? error.message
          : "Could not submit your find. Please try again.",
      );
    } finally {
      setIsSubmittingReport(false);
    }
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#" aria-label="Lowkey Loot home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span>lowkey<span className="brand-accent">loot</span></span>
        </a>
        <nav className="header-nav" aria-label="Main navigation">
          <a href="#deals">Browse deals</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <button
          className="header-report"
          type="button"
          onClick={() => {
            document.getElementById("report")?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <span aria-hidden="true">＋</span> Report a find
        </button>
      </header>

      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow"><span /> THE HUNT IS ON</div>
          <h1>
            Big game energy.
            <br />
            <span>Tiny price tags.</span>
          </h1>
          <p>
            Find gaming clearance and under-$5 deals at Walmart stores near
            you. Your next favorite find is closer than you think.
          </p>

          <form className="search-form" onSubmit={handleSearch} noValidate>
            <label className="zip-field">
              <span className="zip-icon" aria-hidden="true">⌖</span>
              <span className="sr-only">ZIP code</span>
              <input
                autoComplete="postal-code"
                inputMode="numeric"
                maxLength={5}
                name="zip"
                onChange={(event) => setZipCode(event.target.value)}
                placeholder="Enter ZIP code"
                value={zipCode}
              />
            </label>
            <button type="submit" disabled={isSearching}>
              {isSearching ? "Searching…" : "Find deals"}
              {!isSearching && <span aria-hidden="true">→</span>}
            </button>
          </form>
          {searchError && <p className="form-error" role="alert">{searchError}</p>}
          <div className="search-note">
            <span aria-hidden="true">✦</span> Try the demo with any 5-digit ZIP
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="art-glow" />
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-console">⌁</div>
          <div className="art-controller">✣</div>
          <div className="art-spark spark-one">✦</div>
          <div className="art-spark spark-two">✦</div>
          <div className="art-price">$5<span>max</span></div>
          <div className="art-caption">THE GOOD STUFF<br />FOR LESS</div>
        </div>

        <div className="hero-bottom">
          <span><i className="live-dot" /> Fresh finds, local stores</span>
          <span>Priced $0.50–$5 or marked clearance</span>
        </div>
      </section>

      <section className="deals-section" id="deals">
        <div className="section-heading">
          <div>
            <div className="section-kicker">THE LOCAL LOWDOWN</div>
            <h2>Deals near <span>{searchedZip}</span></h2>
            <p>Gaming finds worth checking out at your nearby Walmart.</p>
          </div>
          <div className="result-count">
            <strong>{products.length}</strong>
            <span>finds<br />in this area</span>
          </div>
        </div>

        <div className="filter-row" aria-label="Filter deals by category">
          <div className="category-filters">
            {PRODUCT_CATEGORIES.map((category) => (
              <button
                aria-pressed={selectedCategory === category}
                className={`filter-chip${selectedCategory === category ? " active" : ""}`}
                key={category}
                onClick={() => setSelectedCategory(category)}
                type="button"
              >
                {category === "All" && <span aria-hidden="true">✳</span>}
                {category}
              </button>
            ))}
          </div>
          <span className="demo-label"><span /> DEMO INVENTORY</span>
        </div>

        {isSearching ? (
          <div className="deal-grid" aria-label="Loading deals" aria-busy="true">
            {Array.from({ length: 6 }, (_, index) => (
              <div className="deal-skeleton" key={index}>
                <div className="skeleton-image" />
                <div className="skeleton-line short" />
                <div className="skeleton-line" />
                <div className="skeleton-line tiny" />
              </div>
            ))}
          </div>
        ) : visibleProducts.length > 0 ? (
          <div className="deal-grid">
            {visibleProducts.map((deal) => <DealCard deal={deal} key={deal.id} />)}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">⌕</div>
            <h3>No finds in this category just yet</h3>
            <p>Try another category or check back later — new deals pop up all the time.</p>
            <button type="button" onClick={() => setSelectedCategory("All")}>
              Show all finds
            </button>
          </div>
        )}

        <div className="inventory-note">
          <span aria-hidden="true">ⓘ</span>
          Demo prices and availability are illustrative and aren’t live Walmart inventory.
          Always confirm details with the store.
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-intro">
          <div className="section-kicker">THE SHORT VERSION</div>
          <h2>Good finds.<br /><span>No rabbit holes.</span></h2>
          <p>A few taps between you and your next gaming setup upgrade.</p>
        </div>
        <div className="how-step">
          <span className="step-number">01</span>
          <span className="step-icon" aria-hidden="true">⌖</span>
          <h3>Drop your ZIP</h3>
          <p>We’ll look for gaming deals around your local stores.</p>
        </div>
        <div className="how-step">
          <span className="step-number">02</span>
          <span className="step-icon" aria-hidden="true">⌕</span>
          <h3>Spot a steal</h3>
          <p>Browse low-price games, gear, accessories, and more.</p>
        </div>
        <div className="how-step">
          <span className="step-number">03</span>
          <span className="step-icon" aria-hidden="true">↗</span>
          <h3>Share the loot</h3>
          <p>Found something in store? Let the community know.</p>
        </div>
      </section>

      <section className="report-section" id="report">
        <div className="report-copy">
          <div className="section-kicker">FOUND IT FIRST?</div>
          <h2>Good deals are<br />better <span>shared.</span></h2>
          <p>Spot a gaming deal in store? Help another player find their next favorite thing.</p>
          <div className="community-note"><span aria-hidden="true">✦</span> No account needed. Just good karma.</div>
        </div>
        <form className="report-form" onSubmit={handleReportSubmit}>
          <div className="report-form-heading">
            <div>
              <h3>Report a find</h3>
              <p>All fields are required unless marked optional.</p>
            </div>
            <span className="report-spark" aria-hidden="true">✦</span>
          </div>
          <label>
            Product name
            <input name="name" minLength={2} maxLength={120} placeholder="What did you find?" required />
          </label>
          <div className="report-fields">
            <label>
              Price
              <div className="price-input">
                <span>$</span>
                <input
                  inputMode="decimal"
                  max="500"
                  min="0.01"
                  name="price"
                  placeholder="0.00"
                  required
                  step="0.01"
                  type="number"
                />
              </div>
            </label>
            <label>
              UPC / barcode
              <input
                inputMode="numeric"
                maxLength={14}
                minLength={8}
                name="upc"
                pattern="[0-9]{8,14}"
                placeholder="12-digit UPC"
                required
              />
            </label>
          </div>
          <label>
            Walmart store
            <input name="store" minLength={2} maxLength={120} placeholder="Store name or ZIP code" required />
          </label>
          <label className="photo-field">
            Photo <span>(optional, up to 3 MB)</span>
            <input accept="image/*" name="photo" type="file" />
          </label>
          {reportError && <p className="form-error" role="alert">{reportError}</p>}
          {reportMessage && <p className="form-success" role="status">{reportMessage}</p>}
          <button className="submit-report" disabled={isSubmittingReport} type="submit">
            {isSubmittingReport ? "Sending…" : "Share this find"}
            {!isSubmittingReport && <span aria-hidden="true">→</span>}
          </button>
          <p className="privacy-note">Submissions are anonymous and stored temporarily in this demo.</p>
        </form>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#" aria-label="Lowkey Loot home">
          <span className="brand-mark" aria-hidden="true">
            <span /><span /><span /><span />
          </span>
          <span>lowkey<span className="brand-accent">loot</span></span>
        </a>
        <p>Made for players who love a good deal.</p>
        <span className="footer-disclaimer">Independent demo · Not affiliated with Walmart</span>
      </footer>
    </main>
  );
}
