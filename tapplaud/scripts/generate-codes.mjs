// Seeds unclaimed cards in Supabase and writes cards.csv for the supplier.
//
//   NEXT_PUBLIC_BASE_URL=https://tapplaud.com \
//   SUPABASE_URL=https://YOURPROJECT.supabase.co \
//   SUPABASE_SERVICE_ROLE_KEY=eyJ... \
//   node scripts/generate-codes.mjs 250

import { createClient } from '@supabase/supabase-js';
import { randomInt } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const COUNT = Number.parseInt(process.argv[2] ?? '250', 10);
// No 0/O/1/l/I so a hand-typed URL from the card back survives.
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
const CODE_LENGTH = 6;

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;
const SUPABASE_URL =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!BASE_URL || !SUPABASE_URL || !SERVICE_KEY || !Number.isInteger(COUNT) || COUNT < 1) {
  console.error(
    'Usage: NEXT_PUBLIC_BASE_URL=... SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/generate-codes.mjs <count>'
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

function newCode() {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

const inserted = [];
while (inserted.length < COUNT) {
  const need = COUNT - inserted.length;
  const batch = new Set();
  while (batch.size < need) batch.add(newCode());

  // ignoreDuplicates skips codes that already exist in the table; only the
  // rows actually inserted come back, so collisions just get regenerated.
  const { data, error } = await supabase
    .from('cards')
    .upsert(
      [...batch].map((code) => ({ code })),
      { onConflict: 'code', ignoreDuplicates: true }
    )
    .select('code');

  if (error) {
    console.error('Insert failed:', error.message);
    process.exit(1);
  }
  inserted.push(...data.map((r) => r.code));
}

const base = BASE_URL.replace(/\/$/, '');
const lines = ['code,nfc_url,qr_url'];
for (const code of inserted) {
  lines.push(`${code},${base}/t/${code},${base}/t/${code}?s=qr`);
}
writeFileSync('cards.csv', lines.join('\n') + '\n');

console.log(`Inserted ${inserted.length} cards. Wrote cards.csv`);
console.log(`Sample: ${base}/t/${inserted[0]}`);
