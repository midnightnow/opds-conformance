
## Live-target conformance (`npm run test:live`)

Schema tests prove the *spec*; the live runner proves a *deployment*. It runs
the ingest behavior matrix (401 JSON on bad key, 422 with per-field errors,
201 create, duplicate-idempotency on exact replay, 207 mixed-batch outcomes)
against a real consumer endpoint:

```bash
OPDS_TARGET_URL=https://vetsorcery.com/api/v1/opds/ingest \
OPDS_API_KEY=sk_your_key \
  npm run test:live
```

Without `OPDS_API_KEY` only route-liveness is checked (bogus key → 401 JSON).
First live-green: 2026-07-17 against the VetSorcery reference implementation.
