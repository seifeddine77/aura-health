# Changelog

All notable changes to the **AuraHealth** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0-rc.1] - 2026-11-24

### Added
- **Monorepo Architecture**:
  - Expo React Native mobile client (`apps/mobile`) with TypeScript and Expo Router.
  - FastAPI backend service (`services/api`) with Python 3.13 and SQLAlchemy 2.
  - Versioned AI prompts package (`packages/prompts`) and Promptfoo clinical eval suite.
  - Local infrastructure with Docker Compose (`infra/docker-compose.yml`) for PostgreSQL 16, Redis 7, and API.
  - GitHub Actions CI pipeline (`.github/workflows/ci.yml`) covering linting, typechecking, pytest, and safety evals.

- **Data Models & Schema**:
  - PostgreSQL schema and Alembic migrations (`001_initial_schema.py`) covering `users`, `consents`, `health_profiles`, `conversations`, `messages`, `lab_reports`, `lab_results`, `usage_counters`, and `safety_events`.
  - Supabase Row-Level Security policies (`infra/supabase_rls.sql`) enforcing strict tenant isolation (`auth.uid() = user_id`).

- **Clinical Safety Pipeline**:
  - Multilingual emergency pre-filter (`app/safety/pre_filter.py`) detecting acute red flags in English, French, and Arabic with zero LLM latency.
  - Emergency contact directory (`app/safety/emergency_rules.py`) covering Tunisia (190 SAMU, 198 Protection Civile), France (15 SAMU, 112), US (911), and UK (999).
  - Post-filter sanitization (`app/safety/post_filter.py`) stripping diagnosis assertions, dosage directives, and stopping physician treatments, with mandatory localized disclaimers.
  - Dedicated Emergency Dialer screen (`apps/mobile/app/emergency.tsx`) with strict ad suppression.

- **AI Orchestration & Chat**:
  - Structured 6-part response architecture: *Summary*, *Conventional Context*, *Integrative Perspectives*, *Biomarker & Diet Insights*, *Questions for Your Doctor*, and *Important Medical Disclaimer*.
  - Explicit consent gating: Chat blocked (`403 FORBIDDEN / CONSENT_REQUIRED`) until both medical disclaimer and health data processing consents are recorded.
  - Server-Sent Events (SSE) streaming endpoint (`POST /v1/chat/stream`) and mobile streaming card UI with collapsible sections and badges.

- **Lab Report & Biomarker Analysis**:
  - Multipart upload (`POST /v1/reports`) supporting PDF and high-res image lab documents up to 10MB.
  - Automated biomarker normalization and reference interval engine (`app/services/biomarker_service.py`) categorizing values into Normal, High, or Low.
  - Mobile interactive lab results screen (`apps/mobile/app/reports/[id].tsx`) with color-coded badges (Green, Amber, Red), drill-down explanations, and user manual correction modal (`PATCH /v1/reports/{id}/results/{result_id}`).

- **Monetization & Ad Policy**:
  - RevenueCat webhook integration (`POST /v1/webhooks/revenuecat`) handling `INITIAL_PURCHASE`, `RENEWAL`, `CANCELLATION`, and `EXPIRATION` events.
  - Mobile paywall UI (`apps/mobile/app/paywall.tsx`) with Monthly, Annual, and Lifetime subscription plans.
  - Daily free tier usage limiter (3 chat queries and 1 lab upload per day).
  - AdMob policy manager (`adManager.ts`): Strictly prohibits ad display during active AI streaming or on emergency triage screens.

- **Compliance, Privacy & Security (Phase 5)**:
  - GDPR & INPDP Tunisia compliance: Full data export bundle (`GET /v1/me/export`) and immediate cascade erasure (`DELETE /v1/me`).
  - Legal terms and privacy policy screens (`apps/mobile/app/legal/privacy.tsx`, `terms.tsx`).
  - OWASP MASVS-v2 Security Audit checklist (`infra/SECURITY_AUDIT.md`) detailing storage encryption, log redaction, TLS 1.3, RLS policies, and screen capture prevention.
  - Maestro E2E test flows (`apps/mobile/e2e/onboarding_chat_flow.yaml`, `emergency_safety_flow.yaml`).

- **App Store & Google Play Readiness (Phase 6)**:
  - Google Play Data Safety declaration and Health Apps Policy responses (`infra/store/google_play_data_safety.md`).
  - Apple App Store Privacy Nutrition Labels and Guideline 1.4.1 compliance (`infra/store/app_store_privacy_labels.md`).
  - Localized store listing copy, keywords, titles, and descriptions in English, French, and Arabic (`infra/store/store_listings.md`).
  - EAS Build and Submit configuration (`apps/mobile/eas.json`) supporting internal, preview, and production tracks.
