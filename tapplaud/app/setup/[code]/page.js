'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';

// First-tap flow: search your business → confirm → connect the card.
export default function SetupPage() {
  const { code } = useParams();

  const [step, setStep] = useState('search'); // search | confirm | done
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function search(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Search failed');
      setResults(data.results);
      if (data.results.length === 0) {
        setError('No businesses found — try adding the city to your search.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function claim() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          place_id: selected.place_id,
          business_name: selected.name,
          email,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not connect the card');
      setStep('done');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap">
      <h1>Set up your card</h1>

      {step === 'search' && (
        <>
          <p className="muted">
            Find your business so this card can send customers straight to
            your Google review page.
          </p>
          <div className="panel">
            <form onSubmit={search}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Business name and city"
                autoFocus
              />
              <button disabled={busy || !query.trim()}>
                {busy ? 'Searching…' : 'Search'}
              </button>
            </form>
            {error && <p className="error">{error}</p>}
          </div>
          {results.map((r) => (
            <button
              key={r.place_id}
              className="ghost result"
              onClick={() => {
                setSelected(r);
                setStep('confirm');
                setError('');
              }}
            >
              <div>{r.name}</div>
              <div className="addr">{r.address}</div>
            </button>
          ))}
        </>
      )}

      {step === 'confirm' && selected && (
        <>
          <p className="muted">Connect this card to:</p>
          <div className="panel">
            <p>
              <strong>{selected.name}</strong>
            </p>
            <p className="addr" style={{ color: 'var(--muted)', marginBottom: '1rem' }}>
              {selected.address}
            </p>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (optional — for your tap dashboard)"
            />
            <button onClick={claim} disabled={busy}>
              {busy ? 'Connecting…' : 'Connect card'}
            </button>
            <button
              className="ghost"
              style={{ marginTop: '0.5rem' }}
              onClick={() => setStep('search')}
              disabled={busy}
            >
              Back
            </button>
            {error && <p className="error">{error}</p>}
          </div>
        </>
      )}

      {step === 'done' && (
        <div className="panel">
          <p className="ok">
            <strong>Card connected.</strong>
          </p>
          <p style={{ marginTop: '0.5rem' }}>
            From now on, every tap of this card opens the Google review page
            for {selected?.name}. Tap it now to try it.
          </p>
          {email && (
            <p className="muted" style={{ marginTop: '0.5rem' }}>
              Track taps anytime at <a href="/dashboard">the dashboard</a> —
              sign in with {email}.
            </p>
          )}
        </div>
      )}
    </main>
  );
}
