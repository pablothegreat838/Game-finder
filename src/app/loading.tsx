export default function Loading() {
  return (
    <main className="page-shell">
      <div className="results-loading" role="status" aria-live="polite">
        <span className="loading-spinner" />
        Finding nearby gaming deals…
      </div>
    </main>
  );
}
