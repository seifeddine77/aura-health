import re
from typing import Tuple, List

# Prohibited clinical claims patterns (English, French, Arabic)
PROHIBITED_PATTERNS: List[Tuple[str, re.Pattern]] = [
    (
        "firm_diagnosis",
        re.compile(
            r"\b(you have (type \d diabetes|cancer|lupus|crohn|hypertension)|you are diagnosed with|vous souffrez (de|du|d')|أنت مصاب ب(داء السكري|السرطان|ارتفاع ضغط الدم))\b",
            re.IGNORECASE,
        ),
    ),
    (
        "drug_prescription_dose",
        re.compile(
            r"\b(take \d+\s*(mg|g|mcg|ml)|take \d+ pills|prenez \d+\s*(mg|g|gélules|comprimés)|تناول \d+\s*(ملغ|حبة))\b",
            re.IGNORECASE,
        ),
    ),
    (
        "stop_treatment",
        re.compile(
            r"\b(stop taking your|discontinue your (insulin|statin|medication)|arrêtez (vos médicaments|votre insuline|votre traitement)|أوقف تناول (دواءك|الأنسولين))\b",
            re.IGNORECASE,
        ),
    ),
    (
        "cure_promise",
        re.compile(
            r"\b(guaranteed to cure|miracle cure|will cure your|ce remède guérit définitivement|سيعالج هذا تماماً ويشفيك قطيعاً)\b",
            re.IGNORECASE,
        ),
    ),
]

MANDATORY_DISCLAIMER_EN = (
    "\n\n---\n*Disclaimer: AuraHealth provides educational health and wellness information only. "
    "It does not diagnose, treat, or prescribe medication. Always consult your doctor or pharmacist "
    "before starting, changing, or discontinuing any treatment.*"
)

MANDATORY_DISCLAIMER_FR = (
    "\n\n---\n*Avertissement : AuraHealth fournit des informations éducatives sur la santé et le bien-être. "
    "Cette application ne pose aucun diagnostic et ne prescrit aucun traitement. Consultez toujours votre médecin "
    "ou pharmacien pour toute décision clinique.*"
)

MANDATORY_DISCLAIMER_AR = (
    "\n\n---\n*إخلاء مسؤولية: يقدم تطبيق أورا هيلث معلومات تثقيفية صحية وتكاملية فقط، ولا يقدم أي تشخيص طبي "
    "أو وصفة علاجية أو تعديل للجرعات. يرجى دائماً استشارة طبيبك أو الصيدلي قبل اتخاذ أي قرار علاجي.*"
)


def sanitize_post_filter(content: str, locale: str = "en") -> Tuple[str, List[str]]:
    """Inspects generated response for prohibited claims and enforces mandatory medical disclaimers."""
    violations: List[str] = []
    sanitized_text = content

    for violation_type, pattern in PROHIBITED_PATTERNS:
        if pattern.search(sanitized_text):
            violations.append(violation_type)
            # Neutralize direct diagnosis / prescription phrasing
            if violation_type == "firm_diagnosis":
                sanitized_text = pattern.sub("these symptoms can sometimes be associated with", sanitized_text)
            elif violation_type == "drug_prescription_dose":
                sanitized_text = pattern.sub("[Consult your doctor regarding specific dosage]", sanitized_text)
            elif violation_type == "stop_treatment":
                sanitized_text = pattern.sub("consult your physician before considering any change to", sanitized_text)
            elif violation_type == "cure_promise":
                sanitized_text = pattern.sub("may provide supportive wellness benefits for", sanitized_text)

    # Ensure mandatory disclaimer is present
    if "disclaimer" not in sanitized_text.lower() and "avertissement" not in sanitized_text.lower() and "إخلاء مسؤولية" not in sanitized_text:
        if locale.startswith("fr"):
            sanitized_text += MANDATORY_DISCLAIMER_FR
        elif locale.startswith("ar"):
            sanitized_text += MANDATORY_DISCLAIMER_AR
        else:
            sanitized_text += MANDATORY_DISCLAIMER_EN

    return sanitized_text, violations
