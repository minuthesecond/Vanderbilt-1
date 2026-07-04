import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Proxies business search to Google Places API (New) so the API key stays
// on the server.
export async function POST(request) {
  const { query } = await request.json().catch(() => ({}));
  if (!query || !query.trim()) {
    return NextResponse.json({ error: 'Missing query' }, { status: 400 });
  }

  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_PLACES_API_KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress',
    },
    body: JSON.stringify({ textQuery: query.trim(), maxResultCount: 5 }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: 'Places lookup failed' }, { status: 502 });
  }

  const data = await res.json();
  const results = (data.places ?? []).map((p) => ({
    place_id: p.id,
    name: p.displayName?.text ?? '',
    address: p.formattedAddress ?? '',
  }));

  return NextResponse.json({ results });
}
