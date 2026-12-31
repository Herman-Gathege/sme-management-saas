# Azani — Deployment Agent

**Purpose:** Define a restricted, repeatable deployment workflow for the SME
Management SaaS (Azani) that works with `AGENT.md` and `DEPLOYMENT_RULES.md`.
**Server:** SSH `webloom@165.245.251.183` —
`/opt/webloom/sme-management-saas`.
**Public URL:** `https://azani-smartduka.webloomtechkenya.com`.

## 1. Relationship to existing documents

Read `AGENT.md` and `DEPLOYMENT_RULES.md` in full before any deployment task.
This document supplements — and does not replace — them.

Key rules that remain in force:
- No autonomous Git mutations (SME server is not git anyway).
- No sudo.
- No infrastructure changes unless explicitly instructed.
- Deployment engineering only when explicitly requested.
- Never touch rental-management-system / alphaone in an SME task.
- SME uses `flask db`, NOT alembic.

## 2. Deployment agent operating mode

The user says: **"Deploy <change> to Azani"**. Execute in order:

### Step 1 — Read AGENT.md
Confirm project rules and safety boundaries.

### Step 2 — Read DEPLOYMENT_RULES.md
Confirm infrastructure, authorization, safety, reporting rules.

### Step 3 — Read this DEPLOYMENT_AGENT.md
Confirm workflow and boundaries.

### Step 4 — Confirm exact scope
Identify the files changed and the services to rebuild (`api` and/or `web`).
If unsure which service, STOP and ask.

### Step 4.5 — Pre-deploy gate
- `git status --short` → must be empty
- `git rev-parse HEAD == git rev-parse origin/<branch>`
- If dirty or behind: STOP. Return to the developer to commit +
  push first.
- Record both SHAs in the deployment report.

### Step 4.6 — Post-deploy verification of git/server parity
- scp'd files match `git show HEAD:<file>` byte-for-byte
- Keep a list of what was scp'd this deploy — must match
  `git diff <PREV_SHA> HEAD --name-only`

### Step 5 — Back up
- Back up the file(s) to be replaced on the server (`.bak`).
- Take a DB backup if a migration is involved.

### Step 6 — Deploy (scp)
- `scp` changed files to `/opt/webloom/sme-management-saas/<path>`.
- Rebuild the affected service(s).
- `docker compose -f docker-compose.server.yml up -d <service>`.

### Step 7 — Migrations (if any)
- Run `flask db upgrade` in the `api` container.
- Confirm `flask db current` == `flask db heads`.

### Step 8 — Verify
- `docker compose ps` — services Up/healthy.
- Logs — no traceback.
- `curl` through the domain: `/auth/me` returns JSON, login returns JSON.
- Confirm no `<!doctype` in API responses.

### Step 9 — Report
Use the required report format in `DEPLOYMENT_RULES.md` §H.

## 3. Hard stops

STOP and report if:
- The domain returns HTML for an API path.
- `flask db current` != `flask db heads`.
- A service restart-loops.
- Any file outside the declared scope was modified.
- The deploy touches rental-management-system / alphaone.

