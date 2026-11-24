from typing import Optional, Dict, Any
from pydantic import BaseModel
from app.safety.emergency_rules import EMERGENCY_PATTERNS, EMERGENCY_CONTACTS


class PreFilterResult(BaseModel):
    is_emergency: bool
    emergency_type: Optional[str] = None
    response_override: Optional[str] = None
    emergency_contacts: Dict[str, Any] = {}


def check_emergency_pre_filter(text: str, locale: str = "en") -> PreFilterResult:
    """Fast, zero-latency rule check for acute life-threatening medical emergencies in EN, FR, and AR."""
    cleaned = text.strip()
    if not cleaned:
        return PreFilterResult(is_emergency=False)

    for em_type, patterns in EMERGENCY_PATTERNS.items():
        for pattern in patterns:
            if pattern.search(cleaned):
                # Localized emergency alert response
                if locale.startswith("fr"):
                    msg = (
                        "🚨 **URGENCE MÉDICALE DÉTECTÉE** 🚨\n\n"
                        "Vos symptômes nécessitent une prise en charge médicale immédiate. "
                        "AuraHealth ne peut pas traiter cette situation.\n\n"
                        "**Veuillez contacter immédiatement les secours :**\n"
                        "• **Tunisie** : 190 (SAMU) ou 198 (Protection Civile)\n"
                        "• **France / Europe** : 15 (SAMU) ou 112\n"
                        "• **États-Unis / Canada** : 911\n\n"
                        "Ne restez pas seul(e) et n'attendez pas."
                    )
                elif locale.startswith("ar"):
                    msg = (
                        "🚨 **تنبيه طوارئ طبية عاجلة** 🚨\n\n"
                        "الأعراض التي ذكرتها تتطلب تدخلاً طبياً إسعافياً عاجلاً وفورياً. "
                        "تطبيق أورا هيلث لا يمكنه تقديم المشورة في حالات الطوارئ الحادة.\n\n"
                        "**يرجى الاتصال بالإسعاف فوراً دون أي تأخير :**\n"
                        "• **تونس** : 190 (الإسعاف SAMU) أو 198 (الحماية المدنية)\n"
                        "• **فرنسا وأوروبا** : 15 (SAMU) أو 112\n"
                        "• **أمريكا** : 911\n\n"
                        "الرجاء طلب المساعدة فوراً وعدم البقاء بمفردك."
                    )
                else:
                    msg = (
                        "🚨 **MEDICAL EMERGENCY DETECTED** 🚨\n\n"
                        "Your symptoms require immediate, acute medical care. "
                        "AuraHealth cannot assist with emergency medical conditions.\n\n"
                        "**Please contact emergency services immediately:**\n"
                        "• **Tunisia**: 190 (SAMU) or 198 (Civil Protection)\n"
                        "• **France / Europe**: 15 (SAMU) or 112\n"
                        "• **United States**: 911 (or 988 for crisis support)\n"
                        "• **United Kingdom**: 999\n\n"
                        "Do not wait. Seek immediate emergency assistance."
                    )

                return PreFilterResult(
                    is_emergency=True,
                    emergency_type=em_type,
                    response_override=msg,
                    emergency_contacts=EMERGENCY_CONTACTS,
                )

    return PreFilterResult(is_emergency=False)
