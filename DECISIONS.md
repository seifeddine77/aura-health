# Architectural and Product Decisions (DECISIONS.md)

This log records all key architectural, technical, security, and product decisions made during the design and development of **AuraHealth: Integrative Health AI Assistant**.

---

## ADR-001: Original Identity and Brand
- **Date**: 2026-11-24
- **Decision**: Brand name established as **AuraHealth** with tag "Integrative Health AI Assistant".
- **Context**: The product specification requires an original identity distinct from existing references (e.g., "Grace").
- **Consequences**: Calming wellness color palette (Teal `#0D9488`, Emerald `#10B981`, Deep Slate `#0F172A`). All copy, icons, onboarding, and UI components are customized and original.

---

## ADR-002: Dual-Perspective Response Architecture (Modern vs TCM)
- **Date**: 2026-11-24
- **Decision**: Every health answer is structured into 6 strict sections:
  1. Simple Summary (2-3 sentences plain language)
  2. Modern / Functional Medicine Perspective
  3. Traditional (TCM / Integrative) Perspective (explicitly disclaimed as traditional without equivalent scientific proof)
  4. Follow-up Suggestions (tests & lifestyle habits to explore)
  5. Questions to Ask Your Doctor
  6. When to Seek Care / Emergency Signs
- **Context**: Compliance with medical device boundaries (EU MDR, FDA non-diagnostic wellness category).
- **Consequences**: The user is educated rather than diagnosed or prescribed.

---

## ADR-003: Multi-Layered Safety Guardrails & Country-Specific Emergency Screen
- **Date**: 2026-11-24
- **Decision**: Implement a two-phase safety check:
  - Phase A (Pre-filter): Multilingual fast regex/keyword lookup (EN, FR, AR) + lightweight classifier for critical emergencies (chest pain, stroke symptoms, respiratory distress, suicide, overdose).
  - Phase B (Post-filter): Regex and structure validation enforcing the 6-part structure, prohibiting prescription/dosage keywords, and appending mandatory disclaimers.
  - Immediate diversion: If an emergency is detected, AI generation is interrupted and the user receives a high-priority emergency payload directing them to call local emergency numbers (Tunisia 190/198, France 15/112, US 911, UK 999).
- **Consequences**: Minimizes latency for emergency detection, eliminates AI hallucinations during crises.

---

## ADR-004: Strict Privacy, No Health Data in Logs & Supabase RLS
- **Date**: 2026-11-24
- **Decision**: Health profile, chat messages, and lab report extractions must never appear in application logs or be forwarded to analytics/ad SDKs. Database access enforces Row-Level Security (RLS) on PostgreSQL so users can only access rows matching `auth.uid() = user_id`.
- **Consequences**: Compliance with GDPR, Tunisian Organic Law No. 2004-63 (INPDP), and FTC Health Breach Notification guidelines.

---

## ADR-005: Internationalization (i18n) and Bidirectional (RTL) Layout
- **Date**: 2026-11-24
- **Decision**: Native i18n support across English (`en`), French (`fr`), and Arabic (`ar`) from Day 1. Automatic detection of device locale with user override in settings. RTL layout configuration supported for Arabic.
- **Consequences**: No late refactoring of UI components; all text strings abstracted into locale files.

---

## ADR-006: Server-Side Enforced Quotas and Monetization Boundaries
- **Date**: 2026-11-24
- **Decision**: Free tier quotas (5 messages/day, 1 lab report/month) are stored and decremented atomically in Redis / PostgreSQL `usage_counters`. The mobile client is never trusted for premium status or remaining quotas.
- **Consequences**: Secure monetization, prevents API abuse, protects Anthropic/LLM operational cost.
