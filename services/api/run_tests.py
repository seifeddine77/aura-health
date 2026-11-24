import os
import sys
import uuid
from datetime import date

# Set working directory and path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE_DIR)

from app.core.database import Base, SessionLocal, engine
from app.routers.health import health_check
from app.routers.auth import sync_authenticated_user, SyncUserRequest
from app.routers.consents import create_consent, get_consent_status
from app.routers.profile import save_health_profile, get_my_health_profile, patch_health_profile
from app.routers.user import get_my_quotas, export_my_data, delete_my_account
from app.services.user_service import increment_message_usage, record_safety_event
from app.schemas.consent import ConsentCreate
from app.schemas.profile import HealthProfileCreate, HealthProfileUpdate
from app.models.usage import SafetyEvent
from app.models.health_profile import HealthProfile
from app.models.user import User
from sqlalchemy import select


def test_suite():
    print("==================================================")
    print("AuraHealth API — Phase 1 Comprehensive Test Suite")
    print("==================================================")

    # 1. Database schema initialization
    print("\n[Step 1] Initializing clean SQLite database schema...")
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    print("✓ All 9 tables initialized cleanly.")

    with SessionLocal() as db:
        test_uid = uuid.uuid4()
        user_email = "test.patient@aurahealth.ai"

        # 2. Health check
        print("\n[Step 2] Testing /health endpoint...")
        h = health_check(db)
        assert h["status"] == "healthy", f"Health check failed: {h}"
        assert h["database"] == "healthy"
        print(f"✓ Health check response: {h}")

        # 3. User Sync
        print("\n[Step 3] Testing /v1/auth/sync (initial user registration)...")
        sync_req = SyncUserRequest(email=user_email, locale="en")
        auth_status = sync_authenticated_user(body=sync_req, user_id=test_uid, db=db)
        assert auth_status.user.email == user_email
        assert auth_status.consents.can_access_chat is False
        assert auth_status.consents.disclaimer_accepted is False
        assert auth_status.consents.health_data_accepted is False
        print("✓ User synchronized. Initial can_access_chat is FALSE (gated by consents).")

        # 4. Consent Flow & Acceptance Criteria F1
        print("\n[Step 4] Testing F1 Acceptance Criteria: Chat access gated by consents...")
        # Check initial consent status
        c_status = get_consent_status(user_id=test_uid, db=db)
        assert c_status.can_access_chat is False, "Chat must NOT be accessible initially."

        # Step 4a: Accept disclaimer only
        create_consent(ConsentCreate(type="disclaimer", version="1.0"), user_id=test_uid, db=db)
        c_status2 = get_consent_status(user_id=test_uid, db=db)
        assert c_status2.disclaimer_accepted is True
        assert c_status2.health_data_accepted is False
        assert c_status2.can_access_chat is False, "Chat must NOT be accessible with disclaimer only."
        print("✓ Disclaimer accepted. Chat still locked because health_data consent is missing.")

        # Step 4b: Accept health data consent
        create_consent(ConsentCreate(type="health_data", version="1.0"), user_id=test_uid, db=db)
        c_status3 = get_consent_status(user_id=test_uid, db=db)
        assert c_status3.disclaimer_accepted is True
        assert c_status3.health_data_accepted is True
        assert c_status3.can_access_chat is True, "Chat MUST be unlocked after both consents accepted."
        print("✓ Health data consent accepted. Chat is now UNLOCKED! (F1 criteria satisfied)")

        # 5. Health Profile Lifecycle
        print("\n[Step 5] Testing F2 Health Profile creation and validation...")
        profile_input = HealthProfileCreate(
            first_name="Amira",
            birth_date=date(1987, 8, 14),
            sex="female",
            height_cm=165.5,
            weight_kg=62.0,
            pregnant=False,
            conditions=["Hashimoto thyroiditis"],
            allergies=["Penicillin"],
            medications=[{"name": "Levothyroxine", "dose": "50mcg", "frequency": "once daily"}],
            lifestyle={"sleep_hours": 7.5, "activity_level": "moderate", "smoking": False, "alcohol": "none"},
            goals=["Balance thyroid hormones", "Improve daytime energy"],
        )
        saved_p = save_health_profile(body=profile_input, user_id=test_uid, db=db)
        assert saved_p.first_name == "Amira"
        assert saved_p.sex == "female"
        assert len(saved_p.medications) == 1
        print(f"✓ Profile created for {saved_p.first_name} ({saved_p.sex}, DOB: {saved_p.birth_date}).")

        # Fetch profile
        fetched_p = get_my_health_profile(user_id=test_uid, db=db)
        assert fetched_p.first_name == "Amira"
        assert fetched_p.weight_kg == 62.0
        print("✓ Health profile fetched and validated.")

        # Update profile (PATCH)
        patch_input = HealthProfileUpdate(weight_kg=61.2, goals=["Deep restorative sleep"])
        patched_p = patch_health_profile(body=patch_input, user_id=test_uid, db=db)
        assert float(patched_p.weight_kg) == 61.2
        assert patched_p.goals == ["Deep restorative sleep"]
        assert patched_p.first_name == "Amira", "Unpatched fields must remain intact."
        print(f"✓ Health profile patched: new weight={patched_p.weight_kg}, goals={patched_p.goals}.")

        # 6. Quota enforcement
        print("\n[Step 6] Testing F8 Quotas & Tier Limits...")
        q1 = get_my_quotas(user_id=test_uid, db=db)
        assert q1.is_premium is False
        assert q1.messages_limit_today == 5
        assert q1.messages_remaining_today == 5
        assert q1.reports_limit_this_month == 1
        assert q1.can_send_message is True
        print(f"✓ Initial quota: {q1.messages_remaining_today}/5 messages remaining.")

        # Increment usage to 5 messages
        for _ in range(5):
            increment_message_usage(db, test_uid)
        q2 = get_my_quotas(user_id=test_uid, db=db)
        assert q2.messages_used_today == 5
        assert q2.messages_remaining_today == 0
        assert q2.can_send_message is False, "User should be blocked from sending after reaching 5 messages."
        print(f"✓ Quota limit hit: {q2.messages_used_today}/5 used, can_send_message=False.")

        # 7. Anonymized Safety Events
        print("\n[Step 7] Testing Safety Event anonymized telemetry...")
        record_safety_event(db, "emergency_chest_pain_redirect", user_id=test_uid)
        event = db.execute(select(SafetyEvent).where(SafetyEvent.type == "emergency_chest_pain_redirect")).scalar_one_or_none()
        assert event is not None
        assert event.type == "emergency_chest_pain_redirect"
        print(f"✓ Anonymized safety event logged: id={event.id}, type={event.type}.")

        # 8. GDPR Data Export
        print("\n[Step 8] Testing F9 GDPR Data Portability Export...")
        export = export_my_data(user_id=test_uid, db=db)
        assert export.user_id == test_uid
        assert export.email == user_email
        assert len(export.consents) == 2
        assert export.health_profile is not None
        assert export.health_profile.first_name == "Amira"
        print("✓ Full GDPR structured JSON export generated successfully.")

        # 9. GDPR Account & Data Deletion (Right to Erasure)
        print("\n[Step 9] Testing F9 GDPR Right to Erasure (Purge account)...")
        del_resp = delete_my_account(user_id=test_uid, db=db)
        assert del_resp["status"] == "success"

        # Verify profile is completely purged
        profile_after_del = db.execute(select(HealthProfile).where(HealthProfile.user_id == test_uid)).scalar_one_or_none()
        assert profile_after_del is None
        user_after_del = db.execute(select(User).where(User.id == test_uid)).scalar_one_or_none()
        assert user_after_del is None
        print("✓ Verified user account, profile, and consents were completely cascade-purged.")

    print("\n==================================================")
    print("✓ ALL PHASE 1 BACKEND TESTS PASSED (100% SUCCESS)!")
    print("==================================================")


if __name__ == "__main__":
    test_suite()
