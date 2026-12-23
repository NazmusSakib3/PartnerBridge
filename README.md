# PartnerBridge

Multi-tenant partner-facing ERP portal — internal ops console + external partner portal for orders, inventory, and invoices.

**Stack:** Django · Django REST Framework · Celery · Redis · PostgreSQL · Next.js · TypeScript · Docker

## Live Demo

- **Web App (Ops Console + Partner Portal):** [https://partnerbridge-nine.vercel.app](https://partnerbridge-nine.vercel.app)
- **API Swagger Docs (OpenAPI):** [https://partnerbridge-api.vercel.app/api/docs/](https://partnerbridge-api.vercel.app/api/docs/)
- **API Health:** [https://partnerbridge-api.vercel.app/api/health/](https://partnerbridge-api.vercel.app/api/health/)

## Live architecture

```mermaid
flowchart LR
  ui["Next.js frontend (Vercel)"] --> api["Django API (Vercel)"]
  api --> db[("Neon Postgres")]
```

## Why this project

Built as a portfolio piece aligned with ERP / partner-portal full-stack roles: Django backend, Celery background jobs, Next.js frontend, JWT/RBAC, and org-scoped multi-tenancy.

## Architecture

```
Next.js (internal + partner UI)
        │
        ▼
Django REST API  ──►  PostgreSQL
        │
        ▼
Redis ◄── Celery worker / beat
        │
        ▼
PDF invoices · email notifications · stock reconciliation
```

## Observability (live API)

Set `SENTRY_DSN` on the **Django API** Vercel project to enable [Sentry](https://sentry.io) error reporting (optional `SENTRY_ENVIRONMENT`, `SENTRY_TRACES_SAMPLE_RATE`). Unhandled exceptions in production include stack traces when a DSN is present.

## CI

GitHub Actions runs on every push/PR to `main`:

- **Backend:** Django check, migrations, seed, `manage.py test` (SQLite; includes billing invoice totals + partner scoping)
- **Frontend:** `npm ci`, lint, `npm run test` (Vitest component tests), production build

Setup: copy [`docs/ci-workflow.yml`](docs/ci-workflow.yml) to `.github/workflows/ci.yml` before the first push.

## Code quality

SonarCloud (commit before push): hardening for **A** security rating — non-temp `MEDIA_ROOT`, pinned Python deps, safer CI/Docker installs, deduplicated invoice UI. Re-scan after you push to confirm the gate on `main`.

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=NazmusSakib3_PartnerBridge&metric=alert_status)](https://sonarcloud.io/project/overview?id=NazmusSakib3_PartnerBridge)

## Quick start

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:3001  
- API: http://localhost:8000/api/  
- Swagger: http://localhost:8000/api/docs/  
- Django admin: http://localhost:8000/admin/

### Demo logins

Authentication is stubbed with these demo accounts for demonstration purposes.

| User | Password | Role |
|------|----------|------|
| `admin` | `Passw0rd!` | Admin (internal) |
| `staff` | `Passw0rd!` | Staff (internal) |
| `partner` | `Passw0rd!` | Partner portal |

## API map

| Area | Prefix |
|------|--------|
| Auth (JWT) | `/api/auth/token/` |
| Me / orgs / users | `/api/accounts/` |
| Products & stock | `/api/catalog/` |
| Orders | `/api/orders/` |
| Invoices | `/api/billing/` |
| Partner dashboard | `/api/partners/dashboard/` |

### Order lifecycle

`draft` → `confirmed` → `fulfilled` → `invoiced`

- `POST /api/orders/{id}/confirm/` reserves stock  
- `POST /api/orders/{id}/fulfill/` depletes stock  
- `POST /api/billing/from-order/{order_id}/` queues Celery PDF + email

## Local development (without Docker frontend)

```bash
# infra
docker compose up db redis -d

# backend (inside container or venv with Python 3.12)
docker compose up backend worker beat

# frontend
cd frontend && npm install && npm run dev
```

## Project layout

```
PartnerBridge/
  backend/           # Django project
    apps/
      accounts/      # User, Organization, RBAC
      catalog/       # Products, stock, Celery reconciliation
      orders/        # Order lifecycle + status emails
      billing/       # Invoices + PDF generation
      partners/      # Partner dashboard API
  frontend/          # Next.js App Router UI
  docker-compose.yml
```

## License

MIT — portfolio / demo use.
