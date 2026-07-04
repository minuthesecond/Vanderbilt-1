'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

let browserClient = null;
function getSupabase() {
  if (browserClient) return browserClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  browserClient = createClient(url, key);
  return browserClient;
}

// Magic-link login + the owner's cards with tap counts. Reads go through
// RLS with the anon key, so owners only ever see their own rows.
export default function Dashboard() {
  const [session, setSession] = useState(null);
  const [cards, setCards] = useState(null);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setSession(s)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    const supabase = getSupabase();
    supabase
      .from('cards')
      .select('code, business_name, status, claimed_at, taps(count)')
      .order('claimed_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        else setCards(data ?? []);
      });
  }, [session]);

  async function sendLink(e) {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) {
      setError('Supabase is not configured.');
      return;
    }
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    setBusy(false);
    if (err) setError(err.message);
    else setSent(true);
  }

  if (!session) {
    return (
      <main className="wrap">
        <h1>Dashboard</h1>
        <p className="muted">Sign in with the email you used at card setup.</p>
        <div className="panel">
          {sent ? (
            <p className="ok">Check your email for the sign-in link.</p>
          ) : (
            <form onSubmit={sendLink}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@business.com"
                autoFocus
              />
              <button disabled={busy || !email.trim()}>
                {busy ? 'Sending…' : 'Email me a sign-in link'}
              </button>
            </form>
          )}
          {error && <p className="error">{error}</p>}
        </div>
      </main>
    );
  }

  return (
    <main className="wrap">
      <h1>Your cards</h1>
      <p className="muted">{session.user.email}</p>
      <div className="panel">
        {cards === null && <p className="muted">Loading…</p>}
        {cards && cards.length === 0 && (
          <p className="muted">
            No cards yet. Cards appear here when you add your email during
            card setup.
          </p>
        )}
        {cards && cards.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Card</th>
                <th>Business</th>
                <th>Taps</th>
              </tr>
            </thead>
            <tbody>
              {cards.map((c) => (
                <tr key={c.code}>
                  <td>{c.code}</td>
                  <td>{c.business_name ?? '—'}</td>
                  <td>{c.taps?.[0]?.count ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {error && <p className="error">{error}</p>}
      </div>
      <button
        className="ghost"
        onClick={() => getSupabase()?.auth.signOut()}
      >
        Sign out
      </button>
    </main>
  );
}
