# AuraHealth Mobile & Cloud Security Audit Checklist (OWASP MASVS-v2)

This document details the security controls and compliance status for **AuraHealth** across its Expo/React Native clients (Web / iOS / Android) and FastAPI backend, aligned with **OWASP MASVS v2.0**, **GDPR** (Articles 6, 9, 17, 20), and **Tunisia Organic Law No. 2004-63 (INPDP)**.

---

## 1. MASVS-STORAGE: Storage Security

| Control ID | MASVS Requirement | Implementation in AuraHealth | Status |
| :--- | :--- | :--- | :--- |
| **MASVS-STORAGE-1** | System credential storage protects sensitive tokens. | Native iOS/Android builds store authenticated sessions and locale preferences via `expo-secure-store` (iOS Keychain / Android Keystore); Web uses isolated `localStorage` ([secureStorage.ts](apps/mobile/src/services/secureStorage.ts)). | ✅ Implemented |
| **MASVS-STORAGE-2** | No sensitive clinical data written to application logs. | Backend uses `sanitize_log_payload()` ([security.py](services/api/app/core/security.py)) and structured JSON logging without leaking user health payloads or password reset tokens. Frontend debug warnings are gated behind `__DEV__`. | ✅ Implemented |
| **MASVS-STORAGE-3** | Zero health context passed to ad/analytics SDKs. | [adManager.ts](apps/mobile/src/services/adManager.ts) enforces zero ad display on `emergency`, `chat`, `reports/[id]`, `login`, `onboarding`, or for Premium accounts. No external AdMob SDK is bundled by default. | ✅ Policy Guard Implemented |
| **MASVS-STORAGE-4** | Sensitive health records are purged cleanly on erasure. | Uploaded lab binaries stored on local disk or Supabase Storage are deleted during `DELETE /v1/me` via `purge_user_account_and_data()` ([user_service.py](services/api/app/services/user_service.py)). | ✅ Verified |

---

## 2. MASVS-CRYPTO & AUTH: Cryptographic & Identity Controls

| Control ID | MASVS / API Requirement | Implementation in AuraHealth | Status |
| :--- | :--- | :--- | :--- |
| **MASVS-CRYPTO-1** | Strong password hashing and token verification. | Passwords use PBKDF2-HMAC-SHA256 (`120,000` iterations + 16-byte random salt); password reset tokens are short-lived signed JWTs invalidated via `password_fingerprint()`. | ✅ Verified |
| **MASVS-CRYPTO-2** | No production deployment with default dev secrets. | `Settings.validate_runtime_security()` in [config.py](services/api/app/core/config.py) blocks FastAPI startup when `ENVIRONMENT=production` retains default dev JWT/encryption keys. | ✅ Implemented & Tested |
| **MASVS-AUTH-1** | Server-side JWT verification & deleted-account revocation. | `get_current_user_id` ([security.py](services/api/app/core/security.py)) verifies JWT signature/expiry AND checks database `User` existence + `deleted_at IS NULL`, returning HTTP `401` for deleted/revoked sessions. | ✅ Verified |
| **MASVS-AUTH-2** | Multi-tenant isolation & PostgreSQL RLS. | All health models filter strictly by authenticated `user_id`; [supabase_rls.sql](infra/supabase_rls.sql) provides PostgreSQL Row-Level Security policies (`auth.uid() = user_id`). | ✅ Implemented (apply SQL on Supabase) |
| **MASVS-AUTH-3** | Biometric unlock helper on native devices. | [biometricAuth.ts](apps/mobile/src/services/biometricAuth.ts) exposes `expo-local-authentication` checks (FaceID/TouchID/Biometrics) on native Profile verification. | ✅ Implemented |
| **MASVS-AUTH-4** | Mandatory medical disclaimer & Art. 9 consent gate. | Backend `get_user_consent_status()` blocks `/v1/chat/stream` and `/v1/reports` with HTTP `403` until both `disclaimer` and `health_data` consents are recorded. | ✅ Verified |

---

## 3. MASVS-NETWORK & PLATFORM: Transport, Headers & Screen Privacy

| Control ID | MASVS Requirement | Implementation in AuraHealth | Status |
| :--- | :--- | :--- | :--- |
| **MASVS-NETWORK-1** | Secure transport & HTTP security headers. | FastAPI middleware ([main.py](services/api/app/main.py)) sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Cache-Control: no-store` on `/v1/` endpoints. TLS/HTTPS termination is handled by the hosting ingress/reverse proxy. | ✅ Implemented |
| **MASVS-NETWORK-2** | Restricted CORS & webhook authenticity. | Production disables regex localhost CORS in [main.py](services/api/app/main.py). Stripe webhooks validate HMAC-SHA256 + timestamp tolerance (`STRIPE_WEBHOOK_TOLERANCE_SECONDS`); RevenueCat webhooks require `REVENUECAT_WEBHOOK_SECRET` in production ([webhooks.py](services/api/app/routers/webhooks.py)). | ✅ Verified |
| **MASVS-PLATFORM-1** | OAuth redirect & deep-link session handling. | `aurahealth://` scheme ([app.json](apps/mobile/app.json)) and Web redirect hashes are handled via `consumeOAuthCallbackUrl` ([oauthSession.ts](apps/mobile/src/services/oauthSession.ts)) syncing JWT sessions against `/v1/auth/sync`. | ✅ Implemented |
| **MASVS-PLATFORM-2** | Screen-capture shielding on sensitive screens. | Chat, Health Profile, and Lab Detail screens invoke `useScreenPrivacy()` ([useScreenPrivacy.ts](apps/mobile/src/hooks/useScreenPrivacy.ts)) using `expo-screen-capture` on native builds. | ✅ Implemented |

---

## 4. Release & Store Deployment Prerequisites

Before publishing native App Store / Google Play builds via EAS (`apps/mobile/eas.json`):
1. Configure real `EXPO_PUBLIC_API_URL` (HTTPS), `EXPO_PUBLIC_SUPABASE_URL`, and `EXPO_PUBLIC_REVENUECAT_*` keys.
2. Bundle `react-native-purchases` in the native EAS build if using Store IAP rather than Stripe Web Checkout.
3. Supply real secrets on the API host: `SUPABASE_JWT_SECRET`, `ENCRYPTION_SECRET_KEY`, `ANTHROPIC_API_KEY`, `STRIPE_*`, `SMTP_HOST`, and apply [supabase_rls.sql](infra/supabase_rls.sql) after `alembic upgrade head`.

---

## 5. GDPR Compliance Controls (Art. 9, 17, 20)

1. **Portability (Art. 20)**: `GET /v1/me/export` returns a JSON bundle covering profile, consents, check-ins, conversations, messages, and lab results.
2. **Erasure (Art. 17)**: `DELETE /v1/me` cascade-deletes all user records, removes lab storage artifacts, anonymizes `safety_events.user_id = NULL`, and revokes active session access immediately (`401`).
