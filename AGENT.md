# Azani — Agent Instructions

This document describes the SME Management SaaS (Azani) as it exists in the
repository today. It is a reference for any agent working on this codebase.
Do not add roadmaps, speculative features, or invented context. Document only
what is verifiable in the code.

## 1. Stack and Architecture

- **Backend**: Flask (Python 3.11+), SQLAlchemy, Flask-Migrate
- **Frontend**: React + Vite, served via Nginx in production
- **Database**: PostgreSQL 15
- **Cache/Queue**: Redis (token storage / background tasks)
- **Reverse Proxy**: Caddy (TLS termination, routes to frontend/backend)
- **Orchestration**: Docker Compose (`docker-compose.server.yml` on the server)
- **Migration Tool**: Flask-Migrate (`flask db upgrade`, NOT Alembic)
- **Auth**: JWT access + refresh tokens; roles `super_admin`, `owner`, `staff`
- **Public domain**: `azani-smartduka.webloomtechkenya.com`

## 2. Repository Layout

sme-management-saas/
├── backend/
│ ├── app/
│ │ ├── auth/routes.py # /auth/login, /auth/refresh, /auth/me
│ │ ├── super_admin/routes.py # /api/super-admin/organizations
│ │ ├── modules/ # feature blueprints (stock, sales, customers…)
│ │ ├── models/
│ │ ├── utils/decorators.py # role guards (super_admin_required etc.)
│ │ └── init.py # app factory + blueprint registration
│ ├── Dockerfile
│ └── requirements.txt
├── frontend/
│ ├── src/
│ │ ├── api/client.js # fetch wrapper + JSON guard + refresh
│ │ ├── api/auth.js
│ │ ├── context/AuthContext.jsx
│ │ ├── features/auth/ # Login.jsx, DashboardDecision.jsx
│ │ ├── components/ # Navbar, shared UI
│ │ └── utils/jwt.js # decodeJwt, getTokenMeta, isTokenExpired
│ ├── nginx.conf # proxies /api/ and /auth/ → api:8000
│ └── package.json
├── docker-compose.server.yml
└── AGENT.md # this file

text

**CONFIRM** the exact paths above against the repo — the layout mirrors the
rental-management-system structure but has not been verified file-by-file.

## 3. Local Setup and Run Commands

**Prerequisites:** Docker and Docker Compose. No local Python/Node/Postgres needed.

**Start (local):**
```bash
docker compose up --build
On startup: Postgres boots → API waits for DB → flask db upgrade runs →
API starts on 8000 (internal) → web nginx serves the SPA and proxies /api/
and /auth/ to api:8000.

Access points (local): frontend http://localhost, API http://localhost:8000.

Stop / reset:

bash
docker compose down
docker compose down -v        # full DB reset
4. Environment Variables
All configuration flows through the backend app config (Flask). Known variables:

DATABASE_URL — PostgreSQL connection string

SECRET_KEY — JWT signing key

ACCESS_TOKEN_EXPIRE_MINUTES — access token TTL

VITE_API_URL — frontend build arg. Deployed value is empty string (relative URLs, same origin, proxied by nginx). Do not set it to 127.0.0.1:5000.

POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB — compose DB service

CONFIRM the complete list against backend/.env.example / compose env.

5. Auth Flow (post-rework)
Login: POST /auth/login → returns access_token + refresh_token.

The access JWT carries role and organization_id claims.

Frontend decodes the JWT (frontend/src/utils/jwt.js) to know the role
immediately — no /auth/me round-trip before routing.

AuthContext clears stale/expired tokens on boot; sets user from JWT;
enriches with /auth/me; clears session only on 401/403.

apiFetch (frontend/src/api/client.js) guards against non-JSON responses
and auto-refreshes on 401 with a single retry.

Routing: super_admin → /super-admin/dashboard; owner → /owner/dashboard.

## 5b. Auth flow — do not break

Login sequence (mandatory):
  1. Login.jsx POSTs /auth/login → access_token + refresh_token
  2. Writes token/refresh/role/org to localStorage
  3. **MUST call await refreshAuth() from useAuth() before navigate()**
     — sets user from JWT synchronously + fires /auth/me in background.
     Without this, ProtectedRoute redirects back to /login because
     AuthContext's mount useEffect only runs once.
  4. navigate("/dashboard") — user is non-null → dashboard renders

Client (frontend/src/api/client.js):
  - apiFetch retries on 401 ONLY (never 403)
  - Single-flight guard — concurrent 401s share one /auth/refresh
  - Does NOT refresh on /auth/login or /auth/refresh URLs
  - Refresh rotates the refresh token — client saves new
    refresh_token from response

Logout:
  - Best-effort POST /auth/logout before clearing localStorage
  - Server clears user.refresh_token → old refresh invalid on next use

6. Branching and Deployment Workflow
Working branch: day-to-day work on main (or feature branch).

Deployment: the server checkout at /opt/webloom/sme-management-saas is
NOT a git repository. Deployment is scp-based (copy changed files,
rebuild the affected container).

Deployments always follow: commit → push → scp. Never scp from a
dirty working tree. Server files must match git origin at deploy
time. See DEPLOYMENT_RULES.md §B2.

No git pull / git reset on the server for SME.

Deploy target: docker-compose.server.yml, services api and web.

NEVER reference rental-management-system / alphaone paths in SME work.

7. Known Current-State Limitations
No staff-to-org endpoint. POST /api/super-admin/organizations creates
an org + owner user. Adding a STAFF user to an existing org has no HTTP
endpoint — onboarding new orgs works; adding staff requires a new endpoint.

No dedicated invite/register route for owner-initiated user creation.

Frontend test baseline: 6 failed / 28 tests are pre-existing (Login
react-router mock omits Link; Dashboard tests). They are not caused by
recent changes.

The web nginx must proxy /api/ and /auth/ to api:8000; if that block
is missing, API calls fall through to index.html and the frontend throws
Unexpected token '<'.

8. Key Files for Orientation
Area	File
Backend app factory	backend/app/__init__.py
Auth routes	backend/app/auth/routes.py
Role guards	backend/app/utils/decorators.py
Super-admin org creation	backend/app/super_admin/routes.py
Frontend API wrapper	frontend/src/api/client.js
Auth context	frontend/src/context/AuthContext.jsx
JWT decode util	frontend/src/utils/jwt.js
Login page	frontend/src/features/auth/Login.jsx
Role routing	frontend/src/features/auth/DashboardDecision.jsx
Nginx config	frontend/nginx.conf
Compose (server)	docker-compose.server.yml
## AntiGravity / agent clones

Agents MUST work in the canonical repo:
~/Projects/2026-projects/webloomTech/Fullstack-Projects/sme-management-saas
Do NOT clone to a different location. If an agent's environment
forces a different path, it must report that up front and the
changes must be cherry-picked / re-applied to the canonical clone
before deploy. Deploys are always from the canonical clone.

End of AGENT.md — reflects the repository state as of 2026-12-31.


