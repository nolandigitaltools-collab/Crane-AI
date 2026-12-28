# Crane AI

*Intelligence, made closer.* A multi-model AI chat service: Next.js, FastAPI and PostgreSQL.

## Run it on Windows 11

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/), restart, and open it.
2. Unzip the project, open PowerShell inside the `crane-ai` folder, then:

```powershell
Copy-Item .env.example .env
notepad .env        # set POSTGRES_PASSWORD, at least one AI key, and PAYMENTS_SANDBOX_SECRET
docker compose up -d --build
```

3. Open http://localhost:3000 and create your account.
4. Make yourself administrator, then reload the page:

```powershell
docker compose exec api python -m app.cli make-admin you@example.com
```

Stop with `docker compose down` (data is kept). Read errors with `docker compose logs api`.

## AI providers

| Provider | Key variable | Where to get it |
|---|---|---|
| Groq | `GROQ_API_KEY` | console.groq.com |
| Google Gemini | `GEMINI_API_KEY` | aistudio.google.com |
| OpenAI | `OPENAI_API_KEY` | platform.openai.com |

After editing `.env` run `docker compose up -d` again.

- Default model IDs are in `backend/app/seed.py`. Providers retire models often, so check them in **Admin > Models**.
- No OpenAI model is preloaded: add one in Admin > Models.
- **Credit rates are placeholders.** Before selling anything, enter each model's real USD price and set credit rates so every plan makes a margin.
- Other OpenAI-compatible services (including future local-language models) are added in Admin > Providers. Their key variable must end in `_API_KEY`. A model in the `african` category turns on African Intelligence.
- A new API style needs one function in `backend/app/providers.py`.

## How it fits together

```
Browser -> Next.js (pages; forwards /api) -> FastAPI -> PostgreSQL
                                                \-> AI providers (keys stay here)
```

| Path | Contents |
|---|---|
| `backend/app/gateway.py` | Model choice, credit reservation, streaming, settlement |
| `backend/app/credits.py` | Atomic, idempotent credit ledger and renewal |
| `backend/app/providers.py` | Provider adapters |
| `backend/app/payments.py` | Payment gateway interface and sandbox |
| `backend/app/api.py`, `admin.py` | REST routes |
| `frontend/app`, `frontend/components` | Website, workspace, admin |

Each request reserves credits before calling the provider and refunds the unused part afterwards.
Renewal is applied when a user is next active: after 30 days they get a fresh Free allowance,
and paid plans need a new payment. Schema: `docs/schema.md`.

## Tests

Requires a PostgreSQL database named `crane_test` (its tables are wiped on every run).

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest
cd ../frontend && npm ci && npm run typecheck && npm run build
```

After changing `models.py`: `alembic revision --autogenerate -m "what changed"`.

## Payments

Only a **sandbox** gateway exists. Checkout creates a PENDING payment; mark it in Admin > Payments.
A real MTN, Airtel or card gateway implements `configured()` and `verify()` in `payments.py`,
posts to `/api/payments/webhook/<name>`, and needs a checkout call that starts the charge.
You need a merchant account first (a payment aggregator can cover all three methods).
Activate plans only after verifying the callback or querying the gateway.

## Production

1. Use a Linux server with Docker and point your domain at it.
2. In `.env` set `DOMAIN`, a strong `POSTGRES_PASSWORD` and `NEXT_PUBLIC_CONTACT_EMAIL`.
3. `docker compose -f compose.yaml -f compose.prod.yaml up -d --build` (HTTPS is automatic).
4. Migrations run each time the API starts.

**Backups** (schedule daily, copy off the server, and practise a restore):

```bash
docker compose exec db pg_dump -U crane -Fc -f /tmp/crane.dump crane
docker compose cp db:/tmp/crane.dump ./crane-$(date +%F).dump
# restore: copy a dump into the container, then
docker compose exec db pg_restore -U crane -d crane --clean /tmp/crane.dump
```

**Monitoring:** point an uptime service at `https://your-domain/api/health`, watch Admin > Providers
for errors, and read `docker compose logs`. There is no error-tracking service yet.

## Not built yet (needed or worth doing before launch)

- Email verification and password reset (needs an email service).
- Real payment gateways.
- Legal review of the privacy and terms drafts; registration with Uganda's Personal Data Protection Office.
- PDF and Word attachments, and object storage (text files are stored in PostgreSQL).
- Web browsing with citations, image generation, and shared workspaces (tables exist, no screens).
- Redis-backed Tavily search-result caching is enabled when `REDIS_URL` is configured. Search results are cached for 15 minutes; if Redis is unavailable, searches continue without caching. Set `REDIS_URL` to a managed Redis URL (for example, an Upstash Redis TLS URL) in Render. The local Docker Compose stack starts Redis automatically. AI-generated replies are deliberately not shared between users or cached, so personal conversation context and credit accounting remain correct.
- Rate limits are still held in memory; use a shared rate-limit store before scaling to multiple API instances.
- A content security policy.

## Choices that differ from the original brief

- Sign-in is built in (Argon2 password hashing, revocable server sessions, HttpOnly cookies) instead of Supabase.
- UI components are a small hand-written set in the shadcn style, not the shadcn/ui package.
- Deleting an account also deletes its payment rows. Decide how long financial records must be kept before launch.
