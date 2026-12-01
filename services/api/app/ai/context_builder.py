from datetime import date
from typing import Optional, List, Dict, Any
from app.models.health_profile import HealthProfile
from app.models.chat import Message
from app.ai.system_prompt import load_system_prompt


def calculate_age(birth_date: date) -> int:
    today = date.today()
    return today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))


def build_system_context(
    profile: Optional[HealthProfile],
    has_health_consent: bool,
    user_locale: str = "en",
    lab_reports: Optional[List[Any]] = None,
    latest_checkin: Optional[Any] = None,
) -> str:
    """Build complete system instructions including consented health profile, lab panels, and daily check-in."""
    base_prompt = load_system_prompt()
    locale_instruction = f"\n\nPreferred Language / Locale: {user_locale}. Respond in this language."

    if not has_health_consent:
        return base_prompt + locale_instruction

    context_blocks: List[str] = []

    if profile:
        age = calculate_age(profile.birth_date)
        profile_lines = [
            "\n\n[USER HEALTH PROFILE CONTEXT - Treat with strict confidentiality]",
            f"- Age: {age} years old (DOB: {profile.birth_date})",
            f"- Biological Sex: {profile.sex}",
            f"- Pregnant: {'Yes' if profile.pregnant else 'No'}",
        ]

        if profile.height_cm and profile.weight_kg:
            bmi = round(float(profile.weight_kg) / ((float(profile.height_cm) / 100) ** 2), 1)
            profile_lines.append(f"- Height: {profile.height_cm} cm, Weight: {profile.weight_kg} kg (BMI: {bmi})")

        if profile.conditions:
            profile_lines.append(f"- Known Conditions: {', '.join(profile.conditions)}")

        if profile.allergies:
            profile_lines.append(f"- Known Allergies: {', '.join(profile.allergies)}")

        if profile.medications:
            med_strings = []
            for m in profile.medications:
                name = m.get("name", "")
                dose = m.get("dose", "")
                freq = m.get("frequency", "")
                med_strings.append(f"{name} ({dose} {freq})".strip())
            profile_lines.append(f"- Current Medications / Supplements: {', '.join(med_strings)}")

        if profile.lifestyle:
            if profile.lifestyle.get("tcm_constitution"):
                profile_lines.append(f"- TCM Constitution: {profile.lifestyle.get('tcm_constitution')}")
            profile_lines.append(f"- Lifestyle Notes: {profile.lifestyle}")

        if profile.goals:
            profile_lines.append(f"- Health Goals: {', '.join(profile.goals)}")

        profile_lines.append("[END HEALTH PROFILE CONTEXT]")
        context_blocks.append("\n".join(profile_lines))

    # Inject latest lab biomarkers if available
    if lab_reports:
        lab_lines = ["\n[LAB BIOMARKER CONTEXT]"]
        for rep in lab_reports[:2]:
            rep_date = getattr(rep, "report_date", None) or (rep.get("report_date") if isinstance(rep, dict) else "recent")
            results = getattr(rep, "results", None) or (rep.get("results", []) if isinstance(rep, dict) else [])
            lab_lines.append(f"Panel Date: {rep_date}")
            for r in results[:10]:
                m_name = getattr(r, "marker_name", None) or r.get("marker_name", "")
                val = getattr(r, "value", None) if not isinstance(r, dict) else r.get("value")
                unit = getattr(r, "unit", "") if not isinstance(r, dict) else r.get("unit", "")
                status = getattr(r, "status", "normal") if not isinstance(r, dict) else r.get("status", "normal")
                lab_lines.append(f"- {m_name}: {val} {unit} [{status}]")
        lab_lines.append("[END LAB BIOMARKER CONTEXT]")
        context_blocks.append("\n".join(lab_lines))

    # Inject latest daily check-in if available
    if latest_checkin:
        syms = ", ".join(latest_checkin.symptoms) if getattr(latest_checkin, "symptoms", None) else "none"
        context_blocks.append(
            f"\n[LATEST CHECK-IN ({latest_checkin.checkin_date})]: Energy {latest_checkin.energy_score}/5, "
            f"Sleep {latest_checkin.sleep_score}/5, Digestion {latest_checkin.digestion_score}/5, "
            f"Stress Calm {latest_checkin.stress_score}/5, Symptoms: {syms}"
        )

    return base_prompt + locale_instruction + "".join(context_blocks)


def format_conversation_history(messages: List[Message]) -> List[Dict[str, str]]:
    """Format past messages into Claude Anthropic message array (user/assistant)."""
    formatted = []
    for msg in messages:
        if msg.role in ("user", "assistant"):
            formatted.append({
                "role": msg.role,
                "content": msg.content,
            })
    return formatted
