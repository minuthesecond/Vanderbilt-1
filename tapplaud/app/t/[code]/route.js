import { NextResponse, after } from 'next/server';
import { serviceClient } from '../../../lib/supabase-server';

export const dynamic = 'force-dynamic';

// The product: a card tap lands here. Active card → log the tap and 302 to
// the Google review page. Unclaimed card → send the owner to setup.
export async function GET(request, { params }) {
  const { code } = await params;
  const supabase = serviceClient();

  const { data: card } = await supabase
    .from('cards')
    .select('id, status, review_url')
    .eq('code', code)
    .maybeSingle();

  const base = process.env.NEXT_PUBLIC_BASE_URL || request.nextUrl.origin;

  if (!card || card.status === 'disabled') {
    return NextResponse.redirect(new URL('/', base), 302);
  }

  if (card.status !== 'active' || !card.review_url) {
    return NextResponse.redirect(new URL(`/setup/${code}`, base), 302);
  }

  // Log after the response is sent so the customer never waits on the insert.
  after(async () => {
    await supabase.from('taps').insert({
      card_id: card.id,
      source: request.nextUrl.searchParams.get('s') === 'qr' ? 'qr' : 'nfc',
      user_agent: request.headers.get('user-agent') ?? '',
    });
  });

  return NextResponse.redirect(card.review_url, 302);
}
