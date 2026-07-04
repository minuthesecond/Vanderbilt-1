# Tapplaud

One tap → the customer's phone opens your Google review page. The card holds a
short URL (`tapplaud.com/t/{code}`); this app decides where it goes.

## How it works

- `GET /t/{code}` — active card: logs the tap and 302s to the Google review
  page. Unclaimed card: sends the owner to `/setup/{code}`.
- `/setup/{code}` — owner searches their business (Google Places), confirms,
  optionally adds an email. The card activates and points at
  `https://search.google.com/local/writereview?placeid={place_id}`.
- `/dashboard` — magic-link login, list of the owner's cards with tap counts.
- `scripts/generate-codes.mjs` — seeds unclaimed cards and writes `cards.csv`
  (the file you send the Alibaba supplier for factory NFC encoding + QR print).

## Setup (once)

1. **Supabase**: create a project → SQL editor → paste `supabase/schema.sql` →
   run. In Authentication → Providers, make sure Email (magic link) is on.
2. **Google Cloud**: create a project → enable **Places API (New)** → create an
   API key. Restrict it to the Places API.
3. Copy `.env.example` to `.env.local` and fill in all five values.
4. `npm install` then `npm run dev` — visit http://localhost:3000.

## Deploy

1. Push this folder to a GitHub repo.
2. Vercel → New Project → import the repo → add the same five env vars →
   deploy.
3. Vercel → Settings → Domains → add `tapplaud.com` → copy the DNS records it
   shows into your registrar. Wait for the check to go green.

## Generate card codes

```
NEXT_PUBLIC_BASE_URL=https://tapplaud.com \
SUPABASE_URL=https://YOURPROJECT.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=eyJ... \
node scripts/generate-codes.mjs 250
```

Send `cards.csv` to the supplier: the `nfc_url` column goes on the chip
(NDEF, URI record), the `qr_url` column gets printed as the QR on the card
back. Insist on a pre-production sample: tap it with an iPhone AND an Android
before approving the full run.

## Test the full loop before ordering

Buy a 10-pack of NTAG213 stickers, write one of your URLs onto a sticker with
the free "NFC Tools" app, then: tap → setup page → find a real business →
connect → tap again → Google review form opens. If that works on a sticker,
it works on the cards.

## Notes

- The service-role key is server-only. It must never appear in client code.
- Card codes use an alphabet without 0/O/1/l/I so hand-typed URLs survive.
- `?s=qr` on the QR version lets the dashboard distinguish taps from scans.
