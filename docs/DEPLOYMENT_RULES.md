
## 2. `docs/DEPLOYMENT_RULES.md` (SME)

```markdown
# Azani Deployment Engineering Rules

Deployment preparation and deployment engineering are performed ONLY when
explicitly requested by the user. Read this file in full before any
deployment-related task. These rules govern local development and production
operations for the SME Management SaaS (Azani). They supplement, and do not
replace, the project development rules in AGENT.md.

## A. Actual Azani infrastructure

- **Production server**: SSH `webloom@165.245.251.183`
- **Application checkout**: `/opt/webloom/sme-management-saas`
- **Database backups**: `/opt/webloom/backups`
- **Compose file**: `docker-compose.server.yml`
- **Compose project**: `sme-management-saas`
- **Services**: `api` (Flask), `web` (nginx), `postgres`, `redis`, plus one more (CONFIRM)
- **Shared reverse proxy**: Caddy (`rental_caddy`) fronts
  `azani-smartduka.webloomtechkenya.com` and proxies `/api/*` + `/auth/*`
  to `sme_api:8000`
- **Public URL**: `https://azani-smartduka.webloomtechkenya.com`

**SME is NOT rental-management-system / alphaone.** Never touch
`/opt/webloom/rental-management-system` in an SME task. Never use Alembic
for SME — SME uses `flask db upgrade`.

## B. Deployment method — scp, not git

The SME server checkout is **NOT a git repository**. There is no `git pull`,
`git reset`, or bundle-based deployment for SME.

Deployment steps:
1. Edit files locally.
2. `scp` changed files to `/opt/webloom/sme-management-saas/<path>`.
3. Rebuild the affected container: `docker compose -f docker-compose.server.yml build <service>`.
4. `docker compose -f docker-compose.server.yml up -d <service>`.

**Back up** the file(s) being replaced before scp (`cp file file.bak` on server)
so rollback is possible.

## B2. Pre-deploy gate (mandatory)

Before ANY scp deploy to `/opt/webloom/sme-management-saas`:

1. Working tree MUST be clean:
   `git status --short` → empty
2. Local HEAD MUST equal origin/deploy (or the working branch):
   `git rev-parse HEAD == git rev-parse origin/deploy`
3. If either check fails:
   STOP. Commit the change, push to origin, THEN scp.
4. The scp'd files are always from a committed state — the server
   is a mirror of git origin at deploy time.
5. If rollback is needed, revert via git (checkout the prior
   commit, scp the reverted files), not from server-side `.bak`
   files alone. `.bak` files are a safety net, not the primary
   rollback path.

Rationale: git is the source of truth. A dirty-tree deploy leaves
the server in a state that cannot be reconstructed from history.

## C. Deployment authorization

- Local code changes do not authorize production deployment.
- Require explicit user approval for production mutations.
- Never assume permission to modify production environment variables.
- Never make unrelated infrastructure changes.
- Never connect local tests to production databases.

## D. Database and migration safety (flask db, NOT alembic)

- Never point production to localhost.
- Generate migrations against a local development database.
- Review every generated migration before deploy.
- Inspect `flask db current` and `flask db heads` — confirm they match before
  and after.
- Ensure the complete migration chain is in the release.
- Take and verify a fresh production backup before migrations:
  `docker compose exec -T postgres pg_dump -U $POSTGRES_USER -Fc $POSTGRES_DB > /opt/webloom/backups/pre-<name>-<ts>.dump`
- Verify the dump with `pg_restore --list` (non-empty, table entries).
- Never restore or delete production data without explicit approval.

## E. Release management

- Build from the exact approved state.
- Preserve the production Compose config and `.env`.
- Validate Compose config before deploy.
- Build/restart only the service that changed (`api` or `web`).
- Do not restart Caddy unless explicitly instructed.

## F. Environment configuration

- Never overwrite production `.env`.
- Never expose credentials in output.
- Back up any `.env.bak`-type file to `/opt/webloom/backups/env/` — do not
  leave stray untracked files in the checkout.

## G. Verification and rollback

After deploy, verify:
- `docker compose -f docker-compose.server.yml ps` — expected services Up/healthy
- `docker compose logs <service> --tail 30` — no traceback
- `flask db current` == `flask db heads`
- `curl -fs https://azani-smartduka.webloomtechkenya.com/auth/me` returns JSON
  (not HTML)
- Login through the domain returns 200 JSON for both test accounts

Rollback: restore the `.bak` file(s), rebuild the affected container,
`up -d`. DB rollback is separate and requires explicit authorization.

## H. Required deployment report

Every deployment must end with:
1. Files changed
2. Deploy commands run
3. Verification results (ps, logs, db current/heads, curl)
4. Anything not done / gaps
5. Rollback status
6. `git status` output BEFORE deploy (must be empty)
7. `git rev-parse HEAD` and `origin/deploy` (must match)

