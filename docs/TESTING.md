# Azani — Agent Testing Guide

**Purpose:** One standard way for agents to run, write and report tests on
Azani (SME Management SaaS). **Read with:** `AGENT.md`,
`docs/DEPLOYMENT_RULES.md`, `docs/DEPLOYMENT_AGENT.md`. Where those documents
set a safety rule, that rule wins. **Last reviewed:** 2026-12-31.

## Part 1 — Review of the current workflow

### 1.1 What the existing documents say about testing

| Document | What it says about tests |
|---|---|
| `AGENT.md` | No testing section. |
| `DEPLOYMENT_RULES.md` | Never connect local tests to production databases. |
| `DEPLOYMENT_AGENT.md` | Post-deploy verification only. No pre-deploy test step. |

### 1.2 How tests actually run today (observed)

**Frontend**
- Run from `frontend/`: `npm test -- --run` (Vitest).
- Build check: `npm run build`.
- **Baseline failures (as of 2026-12-31): 6 failed / 28 tests** —
  pre-existing, not caused by recent changes:
  - Login test: react-router-dom mock omits `Link`, which `Login.jsx` requires.
  - Dashboard tests.
- Any new failure beyond this baseline is a regression.

**Backend**
- **CONFIRM**: no backend test suite was observed in recent work. If
  `backend/tests/` exists, run with pytest inside the `api` container:
  `docker compose -f docker-compose.server.yml exec -T api python -m pytest -q`.
- If no backend tests exist, state that clearly in the test report — do not
  invent a pass count.

## Part 2 — Guide: rules and commands agents follow

### 2.1 Pre-deploy gate

```bash
cd frontend
npm install
npm run build          # must pass
npm test -- --run      # must show no NEW failures beyond 6 failed/28

Backend (if tests exist):

bash
docker compose -f docker-compose.server.yml exec -T api python -m pytest -q
2.2 Post-deploy verification
bash
curl -fs https://azani-smartduka.webloomtechkenya.com/auth/me
# must return JSON, not HTML

# login
curl -sS -X POST https://azani-smartduka.webloomtechkenya.com/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"<account>","password":"<pw>"}'
# must return 200 JSON with access_token
2.3 Test account baseline
remingtonherman7@gmail.com — role super_admin, org None

annewaithaka68@gmail.com — role owner, org 1

(Credentials are in the deployment records; do not hardcode in repo.)

2.4 Reporting
Every test run must report:

Command run

Pass/fail counts

New failures vs baseline

Anything not run and why

Part 3 — Known gaps
Backend test suite status: CONFIRM.

No automated E2E tests.

Frontend baseline (6 failed/28) is the acceptance threshold until fixed.