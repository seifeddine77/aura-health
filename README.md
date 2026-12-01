# AuraHealth: Integrative Health AI Assistant

[![CI](https://github.com/seifeddine77/aura-health/actions/workflows/ci.yml/badge.svg)](https://github.com/seifeddine77/aura-health/actions/workflows/ci.yml)
[![CD](https://github.com/seifeddine77/aura-health/actions/workflows/cd.yml/badge.svg)](https://github.com/seifeddine77/aura-health/actions/workflows/cd.yml)
[![License](https://img.shields.io/badge/License-Proprietary-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.12%2B-blue)](services/api)
[![React Native](https://img.shields.io/badge/React%20Native-Expo%2051%2B-green)](apps/mobile)

> **Important Disclaimer**: AuraHealth is an educational and wellness information assistant. **It does not diagnose, prescribe, or replace professional medical consultations.** In medical emergencies, users are directed to contact local emergency services immediately.

---

## 1. Project Overview

AuraHealth is a cross-platform mobile application (iOS & Android) and backend system delivering:
1. **Evidence-based Health QA**: Dual-perspective answers contrasting modern functional medicine with Traditional Chinese Medicine (TCM).
2. **Lab Report Analysis**: Secure camera/PDF upload with biomarker normalization and plain-language interpretations.
3. **Multi-tier Safety Guardrails**: Real-time pre-filter emergency detection (with country-specific dialing for Tunisia, France, USA, UK, etc.) and post-filter enforcement against diagnostic claims.
4. **Multilingual & RTL**: Fully localized in English, French, and Arabic.
5. **GDPR / Privacy Compliance**: Zero health data in server logs, Supabase Row-Level Security (RLS), full data export and deletion.

---

## 2. Monorepo Structure

```
aura-health/
├── apps/
│   └── mobile/              # Expo React Native App (TypeScript)
│       ├── app/             # Expo Router file-based screens
│       ├── src/             # Features, i18n, store, components, theme
│       └── __tests__/       # Mobile tests
├── services/
│   └── api/                 # FastAPI Application (Python 3.12+)
│       ├── app/             # Routers, schemas, models, safety, ai, services
│       ├── alembic/         # DB migrations
│       └── tests/           # Pytest test suite
├── packages/
│   └── prompts/             # Versioned system prompts & Promptfoo safety evals
├── infra/                   # Dockerfile, docker-compose.yml
├── .github/workflows/       # Continuous Integration workflows
├── DECISIONS.md             # Architecture Decision Records (ADR)
├── CHANGELOG.md             # Version history
└── README.md                # Project documentation
```

---

## 3. Quick Start

### Prerequisites
- Node.js >= 20
- Python >= 3.12
- Docker & Docker Compose

### 3.1 Backend Setup (FastAPI)
```bash
# Navigate to API directory
cd services/api

# Create & activate virtual environment
python -m venv .venv
source .venv/bin/activate  # Or on Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment variables
cp ../../.env.example .env

# Run database migrations
alembic upgrade head

# Start API server
uvicorn app.main:app --reload --port 8000
```

### 3.2 Mobile Setup (Expo)
```bash
# Navigate to mobile directory
cd apps/mobile

# Install packages
npm install

# Start Expo dev client
npx expo start
```

### 3.3 Infrastructure via Docker Compose
```bash
docker compose -f infra/docker-compose.yml up -d
```

---

## 4. Testing & Quality Verification

```bash
# Run backend tests
cd services/api
pytest tests/ -v

# Run linting and typecheck
ruff check .
mypy app/

# Run prompt safety evaluations
npx promptfoo eval -c packages/prompts/promptfooconfig.yaml
```

---

## 5. Security & Privacy Guarantees
- **Row-Level Security (RLS)**: Enforced on all tables in Supabase PostgreSQL.
- **Data Minimization**: Health data, prompt transcripts, and reports are excluded from logs.
- **Emergency Protection**: Critical queries redirect immediately to emergency services without LLM latency.

---

## 6. Free CI/CD Pipeline (GitHub Actions + GHCR + Pages)

AuraHealth includes two zero-cost GitHub Actions workflows inside `.github/workflows/`:

1. **Continuous Integration ([ci.yml](.github/workflows/ci.yml))** — runs on every `push` and `pull_request` (`main`, `master`, `develop`):
   - **Hygiene & Secret Guard**: fails if `.env`, SQLite `.db`, keys, or runtime upload files are committed.
   - **Backend Quality (`services/api`)**: runs `ruff check .`, verifies `alembic upgrade head` against a live `postgres:16-alpine` service container, and executes `pytest tests/ -v`.
   - **Mobile & Web Quality (`apps/mobile`)**: runs `npm ci`, `npx tsc --noEmit`, `npm test -- --ci` (including EN/FR/AR i18n key parity), and `npx expo export --platform web`.
   - **Container Verification**: dry-run builds `infra/Dockerfile` with GitHub Actions layer cache.
   - **Promptfoo Safety Evals**: runs automatically if `ANTHROPIC_API_KEY` secret is configured.

2. **Continuous Delivery ([cd.yml](.github/workflows/cd.yml))** — runs automatically on `main`/`master` after CI succeeds (or via `workflow_dispatch`):
   - **GitHub Container Registry (`ghcr.io`)**: builds and pushes `ghcr.io/<owner>/<repo>-api:latest` & `sha-<commit>` using the free built-in `GITHUB_TOKEN`.
   - **Expo Web Artifact**: builds `apps/mobile/dist` and uploads the `aurahealth-web-dist` build artifact.
   - **Optional Free Live Hosts** (activate via GitHub *Settings → Secrets and variables → Actions*):
     - Variable `ENABLE_GITHUB_PAGES=true`: deploys the Expo Web app directly to **GitHub Pages**.
     - Variable `EXPO_PUBLIC_API_URL`: injects your production API URL into the Expo Web export.
     - Secret `RENDER_DEPLOY_HOOK_URL`: triggers automatic Render / Koyeb / Railway backend redeployment.
     - Secret `EXPO_TOKEN`: publishes Expo EAS OTA updates automatically.
