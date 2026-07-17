/**
 * Live-target conformance — runs the ingest behavior matrix against a REAL
 * OPDS consumer endpoint (schema validation alone can't prove a deployment).
 *
 * The reference implementation (VetSorcery) serves:
 *   https://vetsorcery.com/api/v1/opds/ingest      (single)
 *   https://vetsorcery.com/api/v1/opds/ingest/batch (batch)
 *
 * Usage:
 *   OPDS_TARGET_URL=https://vetsorcery.com/api/v1/opds/ingest \
 *   OPDS_API_KEY=sk_... \
 *     npm run test:live
 *
 * Without OPDS_API_KEY only the unauthenticated contract is checked
 * (bogus key → HTTP 401 JSON, proving the route exists and executes).
 *
 * Matrix (mirrors the checks a certified consumer must pass):
 *   1. bogus key            → 401, JSON error body (never HTML/404)
 *   2. invalid envelope     → 422 with per-field validation errors
 *   3. valid event          → 201 { accepted: true, duplicate: false }
 *   4. exact replay         → 200 { accepted: true, duplicate: true }  (idempotency)
 *   5. mixed batch (1 good, 1 bad) → 207 with per-event outcomes
 *
 * First live-green: 2026-07-17 against vetsorcery.com.
 */
import { randomUUID } from 'node:crypto';

const TARGET = process.env.OPDS_TARGET_URL || 'https://vetsorcery.com/api/v1/opds/ingest';
const KEY = process.env.OPDS_API_KEY || '';

let failures = 0;
function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}${ok ? '' : ` — ${detail}`}`);
  if (!ok) failures++;
}

async function post(url: string, key: string, body: unknown) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* non-JSON is itself a finding */ }
  return { status: r.status, json, text };
}

// 1. Unauthenticated contract — always runs.
{
  const r = await post(TARGET, 'opds-conformance-bogus-key', {});
  check(
    'bogus key → 401 JSON',
    r.status === 401 && r.json !== null,
    `HTTP ${r.status}: ${r.text.slice(0, 100)}`
  );
}

if (!KEY) {
  console.log('\nOPDS_API_KEY not set — authenticated matrix skipped (route-liveness only).');
  process.exit(failures ? 1 : 0);
}

// 2. Invalid envelope
{
  const r = await post(TARGET, KEY, { event_type: 'opds.vitals.weight.v1' });
  check(
    'invalid envelope → 422 with errors[]',
    r.status === 422 && Array.isArray(r.json?.errors) && r.json.errors.length > 0,
    `HTTP ${r.status}: ${r.text.slice(0, 120)}`
  );
}

// 3 + 4. Valid event, then exact replay (idempotency)
const event = {
  event_id: randomUUID(),
  event_type: 'opds.vitals.weight.v1',
  opds_version: '0.1.0',
  subject: `opds-conformance-${Date.now()}`,
  event_time: new Date().toISOString(),
  source: { connector: 'opds-conformance', device_id: 'conformance-001' },
  data: { value: 12.3, unit: 'kg' },
};
{
  const r = await post(TARGET, KEY, event);
  check(
    'valid event → 201 accepted',
    r.status === 201 && r.json?.accepted === true && r.json?.duplicate === false,
    `HTTP ${r.status}: ${r.text.slice(0, 120)}`
  );
  const replay = await post(TARGET, KEY, event);
  check(
    'exact replay → duplicate:true (idempotency)',
    replay.status === 200 && replay.json?.duplicate === true,
    `HTTP ${replay.status}: ${replay.text.slice(0, 120)}`
  );
}

// 5. Mixed batch
{
  const good = { ...event, event_id: randomUUID() };
  const r = await post(`${TARGET}/batch`, KEY, { events: [good, { event_type: 'not.a.real.type' }] });
  check(
    'mixed batch → 207 per-event outcomes',
    r.status === 207 && r.json?.accepted === 1 && r.json?.rejected === 1,
    `HTTP ${r.status}: ${r.text.slice(0, 140)}`
  );
}

console.log(failures ? `\n${failures} live-conformance failure(s) ✗` : '\nLIVE CONFORMANCE PASS ✓');
process.exit(failures ? 1 : 0);
