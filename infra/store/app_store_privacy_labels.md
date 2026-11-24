# Apple App Store: Privacy Nutrition Labels & Guideline 1.4.1 Compliance

This document outlines the **App Privacy details** for App Store Connect and compliance justification under **Apple App Review Guideline 1.4.1 (Medical Apps)** for **AuraHealth** (Bundle ID: `com.aurahealth.app`).

---

## 1. App Store Privacy Nutrition Labels

### Overview Summary
- **Data Used to Track You**: **None**. AuraHealth does not track users across apps and websites owned by other companies. No IDFA is shared with brokers or cross-site tracking systems.
- **Data Linked to You**: Handled strictly under explicit user account context.
- **Data Not Linked to You**: Anonymized crash logs and diagnostics.

---

### Detailed Privacy Nutrition Label Form

```
┌────────────────────────────────────────────────────────┐
│               Data Linked to You                       │
├──────────────────────────┬─────────────────────────────┤
│ Health & Fitness         │ • Clinical/Health Data      │
│                          │   (Symptoms, Biomarkers)    │
│                          │   - Purpose: App Functionality│
├──────────────────────────┼─────────────────────────────┤
│ Contact Info             │ • Email Address             │
│                          │   - Purpose: App Account,   │
│                          │     Developer Support       │
├──────────────────────────┼─────────────────────────────┤
│ User Content             │ • Customer Support Data     │
│                          │ • Health Questions/Prompts  │
│                          │   - Purpose: App Functionality│
├──────────────────────────┼─────────────────────────────┤
│ Purchases                │ • Purchase History          │
│                          │   - Purpose: Subscriptions  │
├──────────────────────────┼─────────────────────────────┤
│ Identifiers              │ • User ID                   │
│                          │   - Purpose: App Account    │
└──────────────────────────┴─────────────────────────────┘

┌────────────────────────────────────────────────────────┐
│             Data Not Linked to You                     │
├──────────────────────────┬─────────────────────────────┤
│ Diagnostics              │ • Crash Data                │
│                          │ • Performance Metrics       │
│                          │   - Purpose: App Stability  │
└──────────────────────────┴─────────────────────────────┘
```

---

## 2. Apple App Review Guideline 1.4.1 (Medical Apps) Compliance

Apple's Guideline 1.4.1 sets strict rules for apps providing medical information:
> *"Medical apps that could provide inaccurate data or information, or that could be used for diagnosing or treating patients may be reviewed with greater scrutiny. If your medical app is approved by the FDA or a similar authority, provide a link to that documentation."*

### Compliance Justification & Defenses:
1. **Clear Wellness & Educational Scope**:
   - AuraHealth is **not** a regulated medical device (SaMD).
   - The app clearly states in the UI, onboarding, and description that it provides **wellness guidance and educational information only**.
2. **Prominent Medical Disclaimer**:
   - Before accessing chat or lab features, users **must read and explicitly accept** the medical disclaimer:
     > *"This app does not provide medical diagnosis, clinical advice, or prescriptions. Always seek the advice of a physician or other qualified health provider."*
   - Every single AI-generated response ends with a persistent disclaimer banner reminding the user that the insights are educational.
3. **Structured Non-Diagnostic Format**:
   - Rather than providing unstructured answers that could be mistaken for diagnoses, the app breaks down responses into:
     - *Conventional Context* (General physiological background)
     - *Integrative Perspectives* (Evidence-based lifestyle & TCM traditional framing)
     - *Questions for Your Doctor* (Pre-consultation talking points)
4. **Clinical Safety Tripwires & Emergency Redirection**:
   - Red-flag keywords (e.g. chest pain, anaphylaxis, stroke symptoms) immediately halt response generation and redirect users to emergency numbers (190, 15, 911, 112).
5. **Data Privacy (HIPAA / GDPR / Apple Health)**:
   - Health data is never transmitted to advertisers or sold. All health records are encrypted at rest with AES-256 and in transit with TLS 1.3.
