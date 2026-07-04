import { NextResponse } from 'next/server';
import { serviceClient } from '../../../lib/supabase-server';

export const dynamic = 'force-dynamic';

// Activates an unclaimed card: attaches the chosen business and (optionally)
// the owner's email for dashboard access.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { code, place_id, business_name, email } = body;

  if (!code || !place_id || !business_name) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  const supabase = serviceClient();

  const { data: card } = await supabase
    .from('cards')
    .select('id, status')
    .eq('code', code)
    .maybeSingle();

  if (!card) {
    return NextResponse.json({ error: 'Unknown card' }, { status: 404 });
  }
  if (card.status !== 'unclaimed') {
    return NextResponse.json(
      { error: 'This card is already connected to a business' },
      { status: 409 }
    );
  }

  let userId = null;
  if (email && email.trim()) {
    const { data: user, error: userError } = await supabase
      .from('users')
      .upsert(
        { email: email.trim().toLowerCase() },
        { onConflict: 'email', ignoreDuplicates: false }
      )
      .select('id')
      .single();
    if (userError) {
      return NextResponse.json({ error: 'Could not save email' }, { status: 500 });
    }
    userId = user.id;
  }

  const review_url = `https://search.google.com/local/writereview?placeid=${encodeURIComponent(
    place_id
  )}`;

  const { error: updateError } = await supabase
    .from('cards')
    .update({
      place_id,
      business_name,
      review_url,
      user_id: userId,
      status: 'active',
      claimed_at: new Date().toISOString(),
    })
    .eq('id', card.id)
    .eq('status', 'unclaimed');

  if (updateError) {
    return NextResponse.json({ error: 'Could not activate card' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, review_url });
}
