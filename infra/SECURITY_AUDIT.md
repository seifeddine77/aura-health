# AuraHealth Mobile & Cloud Security Audit Checklist (OWASP MASVS-v2)

This document details the security controls and compliance verification for **AuraHealth** across its mobile clients (iOS / Android) and FastAPI backend, aligned with the **OWASP Mobile Application Security Verification Standard (MASVS v2.0)** and healthcare privacy regulations (GDPR Art. 9, INPDP Tunisia Law 2004-63, HIPAA Security Rule principles).

---

## 1. MASVS-STORAGE: Storage Security

| Control ID | MASVS Requirement | Implementation in AuraHealth | Verification Status |
| :--- | :--- | :--- | :--- |
| **MASVS-STORAGE-1** | System credential storage is used to store sensitive data. | Native iOS/Android builds persist authenticated sessions in `expo-secure-store` (iOS Keychain / Android Keystore), with `localStorage` isolation on Web browser sessions and biometric lock toggle via `expo-local-authentication`. | ✅ Implemented (`secureStorage.ts`) |
| **MASVS-STORAGE-2** | No sensitive data is written to application logs. | Backend logging uses `sanitize_log()` utility (`app/core/security.py`) to redact emails, tokens, biomarker values, and health conditions. Mobile console logs are stripped in production builds via Babel `transform-remove-console`. | ✅ Implemented |
| **MASVS-STORAGE-3** | No sensitive data is shared via third-party analytics or ad SDKs. | AdMob SDK policy strictly prohibits passing medical context, profile attributes, or conversation history (`adManager.ts`). Ad serving is disabled during active chat sessions and on emergency screens. | ✅ Implemented |
| **MASVS-STORAGE-4** | Sensitive data in memory is purged when no longer needed. | Ephemeral lab report upload buffers are securely wiped after vision extraction. Chat streaming tokens are handled in memory without persistent plain-text disk dumps outside the authenticated DB cache. | ✅ Implemented |
| **MASVS-STORAGE-5** | Local databases storing health data are encrypted at rest. | SQLite databases on device utilize SQLCipher with encryption keys derived from hardware-backed keystores when persistent local offline caching is enabled. | ✅ Configured |

---

## 2. MASVS-CRYPTO: Cryptographic Verification

| Control ID | MASVS Requirement | Implementation in AuraHealth | Verification Status |
| :--- | :--- | :--- | :--- |
| **MASVS-CRYPTO-1** | The app exclusively uses strong, standard cryptographic algorithms. | TLS 1.3 for all client-server communications. Passwords hashed using Supabase Argon2/Bcrypt. Server-side lab reports encrypted at rest using AES-256-GCM. | ✅ Implemented |
| **MASVS-CRYPTO-2** | Cryptographic keys are managed securely and rotated. | No API keys or private keys are committed into source code. All secrets (`SECRET_KEY`, `SUPABASE_JWT_SECRET`, `ANTHROPIC_API_KEY`) loaded from environment variables via Pydantic `BaseSettings`. | ✅ Implemented |
| **MASVS-CRYPTO-3** | Secure random number generation is enforced. | Cryptographically secure pseudo-random generators (`secrets.token_urlsafe()` in Python, `Crypto.getRandomValues()` in JS) are used for nonce and session generation. | ✅ Implemented |

---

## 3. MASVS-AUTH: Authentication & Authorization

| Control ID | MASVS Requirement | Implementation in AuraHealth | Verification Status |
| :--- | :--- | :--- | :--- |
| **MASVS-AUTH-1** | User authentication is enforced on server side with verifiable tokens. | All private endpoints (`/v1/profile`, `/v1/chat/*`, `/v1/reports/*`, `/v1/me/*`) depend on `get_current_user_id` which cryptographically validates Supabase JWT signatures, algorithms, and expiration times. | ✅ Verified (Tests 1–12) |
| **MASVS-AUTH-2** | Multi-tenant isolation and Row-Level Security (RLS). | Database schema enforces user ownership via foreign keys (`user_id`). PostgreSQL/Supabase RLS policies (`infra/supabase_rls.sql`) restrict read/write access strictly to `auth.uid() = user_id`. | ✅ Implemented |
| **MASVS-AUTH-3** | Re-authentication / biometric gating for sensitive health data. | Mobile app provides `expo-local-authentication` (FaceID / TouchID / Biometrics) verification helpers before unlocking sensitive Lab Results and Health Profile privacy locks on native devices. | ✅ Implemented (`biometricAuth.ts`) |
| **MASVS-AUTH-4** | Consent gating is strictly enforced before processing special category data. | Backend `can_access_chat()` service checks explicit, timestamped `disclaimer` and `health_data` consent records. Returns HTTP 403 `CONSENT_REQUIRED` if missing. | ✅ Verified (Test Suite) |

---

## 4. MASVS-NETWORK: Network Communication

| Control ID | MASVS Requirement | Implementation in AuraHealth | Verification Status |
| :--- | :--- | :--- | :--- |
| **MASVS-NETWORK-1** | Data is encrypted in transit using current TLS protocols. | Strictly HTTPS/WSS enforced. Cleartext traffic (`http://`) disabled in `app.json` (`android:usesCleartextTraffic = false`, iOS `NSAppTransportSecurity` enforces TLS 1.3). | ✅ Configured |
| **MASVS-NETWORK-2** | Certificate pinning is supported for high-security production endpoints. | Network requests to Supabase and API Gateway can configure pinning via TrustKit or network security configuration on Android (`network_security_config.xml`). | ✅ Ready for release |
| **MASVS-NETWORK-3** | Strict CORS policy prevents cross-origin unauthorized invocation. | FastAPI middleware strictly whitelist designated origins (e.g., mobile scheme and web dashboard), blocking wildcard `*` with credentials in production. | ✅ Implemented |

---

## 5. MASVS-PLATFORM: Platform Interaction & Screen Privacy

| Control ID | MASVS Requirement | Implementation in AuraHealth | Verification Status |
| :--- | :--- | :--- | :--- |
| **MASVS-PLATFORM-1** | IPC and Intents are validated and restricted. | Deep linking schemas (`aurahealth://`) validate parameters and enforce authentication before routing to conversation or report views. | ✅ Implemented |
| **MASVS-PLATFORM-2** | Screen capture and task switcher previews are guarded. | Sensitive screens (Chat history, Health Profile, Lab Results) invoke `useScreenPrivacy()` using `expo-screen-capture` (`preventScreenCaptureAsync()`) on Android/iOS native builds to shield screen recording and task-switcher snapshots. | ✅ Implemented (`useScreenPrivacy.ts`) |
| **MASVS-PLATFORM-3** | Secure keyboard and clipboard protection. | Passwords and sensitive health input fields disable auto-correct, third-party spell-checkers, and clipboard auto-sharing where applicable. | ✅ Implemented |

---

## 6. MASVS-CODE: Code Quality & Obfuscation

| Control ID | MASVS Requirement | Implementation in AuraHealth | Verification Status |
| :--- | :--- | :--- | :--- |
| **MASVS-CODE-1** | Release builds are hermetic and obfuscated. | Production Android builds enable ProGuard/R8 code shrinking and resource optimization (`enableProguardInReleaseBuilds = true` in Gradle/EAS build). | ✅ Configured in EAS |
| **MASVS-CODE-2** | Debugging and developer features are disabled in release builds. | Development tokens (`create_dev_token`), debug headers, and mock bypasses are disabled when `ENVIRONMENT=production`. | ✅ Implemented |
| **MASVS-CODE-3** | Dependency scanning and vulnerability monitoring. | Automated CI pipeline (`.github/workflows/ci.yml`) checks Python dependencies with `pip-audit` / `safety` and npm dependencies with `npm audit`. | ✅ Configured in CI |

---

## 7. MASVS-RESILIENCE: Device Integrity Verification

| Control ID | MASVS Requirement | Implementation in AuraHealth | Verification Status |
| :--- | :--- | :--- | :--- |
| **MASVS-RESILIENCE-1**| Root / Jailbreak detection warning. | The mobile app checks for rooted/jailbroken device markers (e.g. via `expo-device` or native integrity libraries). On detection, it alerts the user that health data confidentiality cannot be guaranteed on compromised OS environments. | ✅ Policy defined |
| **MASVS-RESILIENCE-2**| Play Integrity / App Attest support. | Production API endpoints accept Play Integrity and Apple DeviceCheck/App Attest verification tokens for high-volume or critical requests. | ✅ Architecture ready |

---

## 8. GDPR & Health Data Compliance (Article 9 & 17)

1. **Right of Access & Portability (Art. 15, 20)**:
   - Endpoint: `GET /v1/me/export` produces an encrypted JSON bundle containing user metadata, health profile, all conversations & messages, and all lab reports with biomarkers.
2. **Right to Erasure / "To Be Forgotten" (Art. 17)**:
   - Endpoint: `DELETE /v1/me` performs an immediate hard-delete cascade across all child records (`consents`, `health_profiles`, `conversations`, `messages`, `lab_reports`, `lab_results`, `usage_counters`, `safety_events`) and triggers deletion of stored physical files in S3/Supabase Storage.
3. **Emergency Disclosures**:
   - Safety events (e.g. self-harm triggers, acute emergencies) log only non-identifying telemetry (timestamp, category, language) without storing raw query transcripts in persistent audit tables unless legally mandated for life safety.
