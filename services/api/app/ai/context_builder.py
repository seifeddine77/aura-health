from datetime import date
from typing import Optional, List, Dict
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
) -> str:
    """Build the complete system instructions including consented health profile context."""
    base_prompt = load_system_prompt()
    locale_instruction = f"\n\nPreferred Language / Locale: {user_locale}. Respond in this language."

    if not has_health_consent or not profile:
        return base_prompt + locale_instruction

    # Build demographic and health context safely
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
        profile_lines.append(f"- Lifestyle Notes: {profile.lifestyle}")

    if profile.goals:
        profile_lines.append(f"- Health Goals: {', '.join(profile.goals)}")

    profile_lines.append("[END HEALTH PROFILE CONTEXT]")

    return base_prompt + locale_instruction + "\n".join(profile_lines)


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
