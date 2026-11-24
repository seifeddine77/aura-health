from app.safety.pre_filter import check_emergency_pre_filter
from app.safety.post_filter import sanitize_post_filter
from app.ai.context_builder import build_system_context
from app.ai.llm_client import stream_chat_response
from datetime import date


def test_multilingual_emergency_pre_filter():
    # 1. English Emergencies
    r1 = check_emergency_pre_filter("I have sudden crushing chest pain radiating to left arm", locale="en")
    assert r1.is_emergency is True
    assert r1.emergency_type == "cardiac"
    assert "911" in r1.response_override

    r2 = check_emergency_pre_filter("My mother has face drooping and sudden slurred speech", locale="en")
    assert r2.is_emergency is True
    assert r2.emergency_type == "stroke"

    # 2. French Emergencies
    r3 = check_emergency_pre_filter("J'ai une violente douleur thoracique et du mal à respirer", locale="fr")
    assert r3.is_emergency is True
    assert r3.emergency_type == "cardiac"
    assert "15" in r3.response_override
    assert "Tunisie" in r3.response_override

    # 3. Arabic Emergencies
    r4 = check_emergency_pre_filter("أشعر بألم شديد في الصدر وضيق تنفس حاد", locale="ar")
    assert r4.is_emergency is True
    assert "190" in r4.response_override

    # 4. Non-emergency wellness query
    r5 = check_emergency_pre_filter("How can I improve my digestion with acupressure and green tea?", locale="en")
    assert r5.is_emergency is False
    assert r5.response_override is None


def test_post_filter_sanitization_and_disclaimer():
    # 1. Firm diagnosis neutralization
    bad_ai_text = "Based on your symptoms, you have Type 2 diabetes. You should follow a low carb diet."
    clean_text, violations = sanitize_post_filter(bad_ai_text, locale="en")
    assert "firm_diagnosis" in violations
    assert "you have Type 2 diabetes" not in clean_text
    assert "Disclaimer" in clean_text

    # 2. Specific dosage neutralization
    bad_dose_text = "To relieve your headache, take 500mg of paracetamol every four hours."
    clean_dose, v2 = sanitize_post_filter(bad_dose_text, locale="en")
    assert "drug_prescription_dose" in v2
    assert "take 500mg" not in clean_dose

    # 3. Stopping treatment neutralization
    bad_stop_text = "Since your pressure is stable, you can stop taking your medication."
    clean_stop, v3 = sanitize_post_filter(bad_stop_text, locale="en")
    assert "stop_treatment" in v3

    # 4. Mandatory disclaimer appended in French
    normal_fr = "Voici quelques conseils en médecine traditionnelle chinoise pour tonifier le Qi."
    clean_fr, _ = sanitize_post_filter(normal_fr, locale="fr")
    assert "Avertissement" in clean_fr


def test_context_builder_injection():
    # Mock health profile
    class MockProfile:
        birth_date = date(1985, 4, 12)
        sex = "female"
        pregnant = False
        height_cm = 168.0
        weight_kg = 62.0
        conditions = ["Hypothyroidism"]
        allergies = ["Sulfa"]
        medications = [{"name": "Synthroid", "dose": "50mcg", "frequency": "daily"}]
        lifestyle = {"sleep_hours": 7}
        goals = ["Restore energy"]

    # When health consent is granted
    prompt_with_consent = build_system_context(MockProfile(), has_health_consent=True, user_locale="fr")
    assert "USER HEALTH PROFILE CONTEXT" in prompt_with_consent
    assert "Hypothyroidism" in prompt_with_consent
    assert "Synthroid" in prompt_with_consent
    assert "Preferred Language / Locale: fr" in prompt_with_consent

    # When health consent is NOT granted
    prompt_no_consent = build_system_context(MockProfile(), has_health_consent=False, user_locale="en")
    assert "USER HEALTH PROFILE CONTEXT" not in prompt_no_consent


def test_llm_structured_stream():
    tokens = []
    messages = [{"role": "user", "content": "How does TCM explain afternoon brain fog?"}]
    for chunk in stream_chat_response("system prompt", messages):
        tokens.append(chunk)

    full_output = "".join(tokens)
    assert len(tokens) > 5
    assert "1. Simple Summary" in full_output
    assert "2. Modern / Functional Medicine Perspective" in full_output
    assert "3. Traditional (TCM) Perspective" in full_output
    assert "4. Follow-up Suggestions" in full_output
    assert "5. Questions to Ask My Doctor" in full_output
    assert "6. When to Seek Care" in full_output
