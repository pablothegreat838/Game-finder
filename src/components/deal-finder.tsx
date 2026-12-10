"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import { DealCard } from "@/components/deal-card";
import {
  PRODUCT_CATEGORIES,
  type DealsResponse,
  type GamingDeal,
  type ProductCategory,
  type RecentFind,
  type ReportResponse,
} from "@/lib/types";

type DealFinderProps = {
  initialError?: string;
  initialZipCode: string;
  initialProducts: GamingDeal[];
  initialRecentFinds: RecentFind[];
  reportsError?: string;
};

export function DealFinder({
  initialError,
  initialZipCode,
  initialProducts,
  initialRecentFinds,
  reportsError,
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
  const [recentFinds, setRecentFinds] = useState(initialRecentFinds);
  const [currentReportsError, setCurrentReportsError] = useState(reportsError ?? "");
  const [isReportOpen, setIsReportOpen] = useState(false);
  const reportDialogRef = useRef<HTMLDialogElement>(null);
  const reportTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const dialog = reportDialogRef.current;
    if (!dialog) {
      return;
    }

    if (isReportOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      dialog.querySelector<HTMLInputElement>("[name='name']")?.focus();
    } else {
      if (dialog.open) {
        dialog.close();
      }
      reportTriggerRef.current?.focus();
      reportTriggerRef.current = null;
    }
  }, [isReportOpen]);

  function openReport(event: MouseEvent<HTMLButtonElement>) {
    reportTriggerRef.current = event.currentTarget;
    setReportError("");
    setReportMessage("");
    setIsReportOpen(true);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecentFinds() {
      try {
        const response = await fetch("/api/reports", {
          signal: controller.signal,
        });
        const payload: { reports?: RecentFind[]; error?: string } =
          await response.json();

        if (!response.ok) {
          throw new Error(payload.error ?? "Recent finds could not be loaded.");
        }
        if (!Array.isArray(payload.reports)) {
          throw new Error("The recent finds response was incomplete.");
        }

        setRecentFinds(payload.reports);
        setCurrentReportsError("");
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setCurrentReportsError(
          error instanceof Error
            ? error.message
            : "Recent finds could not be loaded.",
        );
      }
    }

    void loadRecentFinds();
    return () => controller.abort();
  }, []);

  const visibleProducts = useMemo(
    () =>
      selectedCategory === "All"
        ? products
        : products.filter((product) => product.category === selectedCategory),
    [products, selectedCategory],
  );
  const categoryCounts = useMemo(
    () =>
      products.reduce(
        (counts, product) => {
          counts[product.category] += 1;
          return counts;
        },
        {
          Games: 0,
          Controllers: 0,
          Headsets: 0,
          Accessories: 0,
        },
      ),
    [products],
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
      if (!payload.report || !payload.message) {
        throw new Error("The report was saved, but the response was incomplete.");
      }

      setReportMessage(payload.message);
      setCurrentReportsError("");
      setRecentFinds((current) =>
        [
          payload.report,
          ...current.filter((find) => find.id !== payload.report.id),
        ].slice(0, 6),
      );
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
          onClick={openReport}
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
          <div className="result-count" aria-live="polite">
            <strong>{visibleProducts.length}</strong>
            <span>
              {selectedCategory === "All"
                ? <>finds<br />in this area</>
                : <>{selectedCategory}<br />finds</>}
            </span>
          </div>
        </div>

        <div className="filter-row">
          <div
            aria-label="Filter deals by category"
            className="category-filters"
            role="group"
          >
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
                <span className="filter-count" aria-hidden="true">
                  {category === "All" ? products.length : categoryCounts[category]}
                </span>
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

      <section className="recent-section" aria-labelledby="recent-heading">
        <div className="section-heading">
          <div>
            <div className="section-kicker">FROM THE COMMUNITY</div>
            <h2 id="recent-heading">Recently reported finds</h2>
            <p>Fresh tips from players shopping at their local stores.</p>
          </div>
          <button className="recent-report-button" type="button" onClick={openReport}>
            Report a find <span aria-hidden="true">→</span>
          </button>
        </div>
        {currentReportsError ? (
          <p className="recent-message" role="status">{currentReportsError}</p>
        ) : recentFinds.length ? (
          <div className="recent-grid" aria-live="polite">
            {recentFinds.map((find) => (
              <article className="recent-card" key={find.id}>
                <div className="recent-card-top">
                  <span className="recent-badge">COMMUNITY FIND</span>
                  <strong>${find.price.toFixed(2)}</strong>
                </div>
                <h3>{find.name}</h3>
                <p className="recent-store">
                  <span aria-hidden="true">⌖</span> {find.store}
                </p>
                <div className="recent-card-bottom">
                  <code>UPC {find.upc}</code>
                  <time dateTime={find.submittedAt}>
                    {find.submittedAt.slice(0, 10)}
                  </time>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="recent-empty">
            <span aria-hidden="true">✦</span>
            <p>No community finds yet. Be the first to share a deal from your store.</p>
            <button type="button" onClick={openReport}>Share a find</button>
          </div>
        )}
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
          <button className="report-open-button" type="button" onClick={openReport}>
            Report a find <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>

      <dialog
        aria-labelledby="report-dialog-title"
        className="report-dialog"
        onCancel={(event) => {
          event.preventDefault();
          setIsReportOpen(false);
        }}
        onClose={() => setIsReportOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setIsReportOpen(false);
          }
        }}
        ref={reportDialogRef}
      >
        <form className="report-form" onSubmit={handleReportSubmit}>
          <div className="report-form-heading">
            <div>
              <div className="section-kicker">HELP THE COMMUNITY</div>
              <h2 id="report-dialog-title">Report a find</h2>
              <p>Share the details so other players can check it out.</p>
            </div>
            <button
              aria-label="Close report form"
              className="report-close"
              onClick={() => setIsReportOpen(false)}
              type="button"
            >
              ×
            </button>
          </div>
          <label>
            Product name
            <input
              autoComplete="off"
              maxLength={120}
              minLength={2}
              name="name"
              placeholder="What did you find?"
              required
            />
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
                autoComplete="off"
                inputMode="numeric"
                maxLength={14}
                minLength={8}
                name="upc"
                pattern="[0-9]{8,14}"
                placeholder="8–14 digits"
                required
                title="Enter an 8–14 digit UPC."
              />
            </label>
          </div>
          <label>
            Walmart store
            <input
              autoComplete="organization"
              maxLength={120}
              minLength={2}
              name="store"
              placeholder="Store name or ZIP code"
              required
            />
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
          <p className="privacy-note">
            Anonymous submissions are stored in Cloudflare D1 and optional photos in R2.
          </p>
        </form>
      </dialog>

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
