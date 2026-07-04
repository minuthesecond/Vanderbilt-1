export default function Home() {
  return (
    <main className="wrap">
      <h1>Tapplaud</h1>
      <p className="muted">
        One tap → your customer&apos;s phone opens your Google review page.
      </p>
      <div className="panel">
        <p>
          Got a card? Tap it (or scan the QR) to get started. Already set up?{' '}
          <a href="/dashboard">Open your dashboard</a>.
        </p>
      </div>
    </main>
  );
}
