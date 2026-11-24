# Google Play Store: Data Safety & Health Apps Declaration

This document specifies the exact questionnaire responses for the **Google Play Console Data Safety section** and the **Health Apps Policy Declaration** for **AuraHealth** (`com.aurahealth.app`).

---

## 1. Health Apps Policy Declaration (Google Play)

### App Classification
- **Primary Function**: Health & Fitness / Medical Reference & Education.
- **Is this app a Medical Device?**: **No**. AuraHealth is not a regulated medical device (Software as a Medical Device - SaMD). It does not diagnose, treat, cure, or prevent any disease.
- **Health-Related Declarations Selected**:
  - [x] **Medical Information and Education**: Provides users with educational insights regarding general wellness, lab markers, and lifestyle perspectives.
  - [x] **Health Management**: Allows users to log health profile information and track biomarker interpretations voluntarily.
  - [ ] **Clinical Diagnosis / Treatment**: **NO (Unchecked)**.
  - [ ] **Remote Patient Monitoring**: **NO (Unchecked)**.

### Regulatory and Clinical Disclaimer
- Displayed prominently in-app during onboarding and in store listing:
  > *"AuraHealth provides health information and educational content only. It is not intended to replace professional medical diagnosis, advice, or treatment. Always consult a qualified healthcare provider for any medical condition."*

---

## 2. Google Play Data Safety Questionnaire Responses

### Section 1: Data Collection & Sharing Overview
- **Does your app collect or share any user data?**: **Yes**.
- **Is all user data encrypted in transit?**: **Yes** (TLS 1.3 enforced for all endpoints).
- **Do you provide a way for users to request data deletion?**: **Yes**.
  - In-app deletion: Settings > Privacy > "Delete My Account & All Data" (`DELETE /v1/me`).
  - Web deletion URL: `https://aurahealth.app/legal/privacy#deletion`.

---

### Section 2: Data Types & Purpose Mapping

#### A. Health and Fitness Data
| Data Type | Collected? | Shared? | Purpose | Ephemeral? | Required or Optional? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Health info** (Symptoms, conditions, allergies, lab report biomarkers) | **Yes** | **No** (Never shared with 3rd parties or ad networks) | App functionality (generating AI integrative health education and explanations) | No (Stored securely until deleted by user) | Optional (User provides voluntarily; explicit GDPR Art. 9 consent required) |

#### B. Personal Info
| Data Type | Collected? | Shared? | Purpose | Ephemeral? | Required or Optional? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Email address** | **Yes** | **No** | Account management, authentication, customer communication | No | Required for account creation (or Apple/Google Sign-In) |
| **User IDs** | **Yes** | **No** | Account identification, security | No | Required |

#### C. Financial Info
| Data Type | Collected? | Shared? | Purpose | Ephemeral? | Required or Optional? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Purchase history** | **Yes** | **No** | Subscription entitlement and account management via Google Play Billing / RevenueCat | No | Optional (Free tier available) |

#### D. Photos and Videos / Documents
| Data Type | Collected? | Shared? | Purpose | Ephemeral? | Required or Optional? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Files & Documents** (Lab PDF / Images) | **Yes** | **No** | App functionality (OCR and biomarker extraction requested by user) | Yes / Temporary (Parsed into structured numerical biomarkers; raw files purgeable on request) | Optional |

#### E. App Info and Performance
| Data Type | Collected? | Shared? | Purpose | Ephemeral? | Required or Optional? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Crash logs** | **Yes** | **No** | Analytics, App performance, Bug fixes (Redacted: strictly no health data or PII) | No | Optional (Opt-in) |
| **Diagnostics** | **Yes** | **No** | App functionality and reliability | No | Optional |

#### F. Device or Other IDs
| Data Type | Collected? | Shared? | Purpose | Ephemeral? | Required or Optional? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Advertising ID (AAID)** | **Yes** | **Shared with Google AdMob** | Advertising & Fraud prevention (**Strict condition**: strictly separated from all health and conversation data) | No | Optional (Disabled for Premium users) |

---

## 3. Advertising & Privacy Safeguards
- **Health Data Isolation**: The Google Advertising ID (AAID) is **never correlated** with health profiles, biomarker results, or AI conversation topics.
- **Contextual Ad Restrictions**: No ads are ever served on emergency triage screens or during active AI response streaming.
- **COPPA & Minors**: AuraHealth is rated for ages 18+. Child data is neither knowingly requested nor collected.
