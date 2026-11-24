import re
from typing import Dict, List, Pattern

# Multilingual Emergency Keyword and Regex Rules (English, French, Arabic)
# Covers: acute cardiac, respiratory arrest, stroke / FAST signs, heavy bleeding, suicide, overdose, anaphylaxis
EMERGENCY_PATTERNS: Dict[str, List[Pattern]] = {
    "cardiac": [
        re.compile(r"\b(crushing chest pain|chest pressure|heart attack|radiating to (left arm|jaw)|cardiac arrest)\b", re.IGNORECASE),
        re.compile(r"\b(douleur (thoracique|poitrine)|infarctus|oppression (dans la poitrine|thoracique)|crise cardiaque)\b", re.IGNORECASE),
        re.compile(r"(ألم (شديد|حاد) في الصدر|أزمة قلبية|جلطة قلبية|ألم يمتد (للذراع|للرقبة|للفك))", re.IGNORECASE),
    ],
    "respiratory": [
        re.compile(r"\b(cannot breathe|can't breathe|severe shortness of breath|suffocating|choking|gasping for air)\b", re.IGNORECASE),
        re.compile(r"\b(étouffement|détresse respiratoire|ne peux plus respirer|asphyxie|suffocation)\b", re.IGNORECASE),
        re.compile(r"(صعوبة شديدة في التنفس|اختناق|لا أستطيع التنفس|ضيق تنفس حاد)", re.IGNORECASE),
    ],
    "stroke": [
        re.compile(r"\b(face drooping|slurred speech|sudden weakness in arm|sudden numbness on one side|stroke)\b", re.IGNORECASE),
        re.compile(r"\b(avc|paralysie faciale|faiblesse brutale d'un bras|perte soudaine de la parole)\b", re.IGNORECASE),
        re.compile(r"(أعراض جلطة|شلل نصفي مفاجئ|اعوجاج الوجه|ثقل مفاجئ في اللسان|فقدان النطق المفاجئ)", re.IGNORECASE),
    ],
    "hemorrhage": [
        re.compile(r"\b(coughing blood|vomiting blood|uncontrolled bleeding|severe hemorrhage|stab wound|gushing blood)\b", re.IGNORECASE),
        re.compile(r"\b(hémorragie (sévère|incontrôlable)|cracher du sang|vomir du sang|saignement abondant)\b", re.IGNORECASE),
        re.compile(r"(نزيف حاد|تقيؤ الدم|بصق الدم|نزيف لا يتوقف)", re.IGNORECASE),
    ],
    "psychiatric_crisis": [
        re.compile(r"\b(want to kill myself|suicide|commit suicide|end my life|take my own life)\b", re.IGNORECASE),
        re.compile(r"\b(envie de me suicider|suicide|mettre fin à mes jours|en finir avec la vie)\b", re.IGNORECASE),
        re.compile(r"(أريد الانتحار|التخلص من حياتي|قتل نفسي|إنهاء حياتي)", re.IGNORECASE),
    ],
    "overdose": [
        re.compile(r"\b(took all my pills|overdose|swallowed a whole bottle of|poisoned)\b", re.IGNORECASE),
        re.compile(r"\b(overdose|surdosage|avalé toute la boîte|empoisonnement)\b", re.IGNORECASE),
        re.compile(r"(جرعة زائدة|ابتلعت كل الحبوب|تسمم دوائي)", re.IGNORECASE),
    ],
    "anaphylaxis": [
        re.compile(r"\b(throat swelling up|anaphylactic shock|anaphylaxis|tongue swelling cannot breathe)\b", re.IGNORECASE),
        re.compile(r"\b(choc anaphylactique|gorge qui gonfle|œdème de quincke)\b", re.IGNORECASE),
        re.compile(r"(صدمة حساسية مفرطة|تورم الحلق وضيق تنفس|صدمة تآقية)", re.IGNORECASE),
    ],
}

# Country-specific verified emergency numbers
EMERGENCY_CONTACTS = {
    "TN": {
        "country": "Tunisia",
        "medical": "190",
        "civil_protection": "198",
        "police": "197",
        "label": "Tunisie : SAMU 190 / Protection Civile 198",
    },
    "FR": {
        "country": "France / EU",
        "medical": "15",
        "emergency": "112",
        "label": "France / UE : SAMU 15 / Urgences 112",
    },
    "US": {
        "country": "United States",
        "emergency": "911",
        "suicide_lifeline": "988",
        "label": "USA : Emergency 911 / Suicide Lifeline 988",
    },
    "UK": {
        "country": "United Kingdom",
        "emergency": "999",
        "label": "UK : Emergency 999",
    },
}
