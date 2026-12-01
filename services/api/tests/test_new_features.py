import uuid
from datetime import date, datetime, timedelta, timezone
import pytest
from fastapi import HTTPException
from app.core.database import SessionLocal
from app.routers.auth import register_user, login_user, RegisterRequest, LoginRequest
from app.routers.consents import create_consent
from app.routers.checkins import upsert_daily_checkin, list_checkins, CheckInCreate
from app.routers.reports import create_manual_report, get_biomarker_trends
from app.routers.user import get_my_quotas
from app.routers.webhooks import handle_revenuecat_webhook, RevenueCatWebhookPayload, RevenueCatEvent
from app.schemas.consent import ConsentCreate
from app.schemas.lab import ManualLabReportCreate
from app.ai.clinical_engine import generate_personalized_response


def test_register_login_checkins_and_manual_labs():
    unique_email = f"patient_{uuid.uuid4().hex[:8]}@aurahealth.ai"

    with SessionLocal() as db:
        # 1. Register user
        reg_resp = register_user(
            RegisterRequest(
                email=unique_email,
                password="StrongPassword123!",
                full_name="Nadia Ben Ali",
                locale="en",
            ),
            db=db,
        )
        assert reg_resp.access_token
        assert reg_resp.user.email == unique_email
        assert reg_resp.consents.can_access_chat is False
        uid = reg_resp.user.id

        # 2. Wrong password rejects
        with pytest.raises(HTTPException) as exc:
            login_user(LoginRequest(email=unique_email, password="WrongPassword"), db=db)
        assert exc.value.status_code == 401

        # 3. Valid login succeeds
        login_resp = login_user(
            LoginRequest(email=unique_email, password="StrongPassword123!"),
            db=db,
        )
        assert login_resp.access_token

        # 4. Accept consents
        create_consent(ConsentCreate(type="disclaimer", version="1.0"), user_id=uid, db=db)
        create_consent(ConsentCreate(type="health_data", version="1.0"), user_id=uid, db=db)

        # 5. Daily check-in + insight generation
        ci = upsert_daily_checkin(
            CheckInCreate(
                checkin_date=date.today(),
                energy_score=2,
                sleep_score=2,
                digestion_score=3,
                stress_score=2,
                symptoms=["Morning Fatigue", "3am Awakening"],
                notes="Woke around 2:45am",
            ),
            user_id=uid,
            db=db,
        )
        assert "Liver" in (ci.tcm_insight or "")
        summary = list_checkins(user_id=uid, db=db)
        assert summary.streak_days >= 1
        assert len(summary.logs) == 1

        # 6. Manual pasted lab parsing & functional optimal bounds
        rep = create_manual_report(
            ManualLabReportCreate(
                panel_name="Thyroid & Iron Panel",
                raw_text="Ferritin: 16.0, TSH: 3.9, Vitamin D: 24",
            ),
            user_id=uid,
            db=db,
        )
        assert len(rep.results) == 3
        fer = next(r for r in rep.results if r.marker_code == "FERRITIN")
        assert float(fer.value) == 16.0
        assert fer.status == "low"
        assert fer.functional_low == 50.0

        trends = get_biomarker_trends(user_id=uid, db=db)
        assert len(trends["markers"]) >= 3

        # 7. Verified RevenueCat purchase event unlocks unlimited tier
        q_before = get_my_quotas(user_id=uid, db=db)
        assert q_before.is_premium is False
        exp_ms = int((datetime.now(timezone.utc) + timedelta(days=365)).timestamp() * 1000)
        handle_revenuecat_webhook(
            payload=RevenueCatWebhookPayload(
                api_version="1.0",
                event=RevenueCatEvent(
                    id=f"evt_{uuid.uuid4().hex[:8]}",
                    type="INITIAL_PURCHASE",
                    app_user_id=str(uid),
                    expiration_at_ms=exp_ms,
                    product_id="aurahealth_premium_annual",
                ),
            ),
            authorization=None,
            db=db,
        )
        q_after = get_my_quotas(user_id=uid, db=db)
        assert q_after.is_premium is True
        assert q_after.messages_limit_today > 10000


def test_topic_specific_clinical_engine():
    thyroid_sections = generate_personalized_response(
        "system\n- Known Conditions: Subclinical Hypothyroidism",
        [{"role": "user", "content": "How does low ferritin impact T3 thyroid conversion?"}],
    )
    thyroid_text = "".join(thyroid_sections)
    assert "5'-deiodinase" in thyroid_text or "deiodinase" in thyroid_text

    sleep_sections = generate_personalized_response(
        "system",
        [{"role": "user", "content": "Why do I wake up at 3am with racing thoughts?"}],
    )
    sleep_text = "".join(sleep_sections)
    assert "Liver Meridian" in sleep_text
    assert "Magnesium" in sleep_text or "magnesium" in sleep_text
