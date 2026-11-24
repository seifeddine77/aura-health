import uuid
from datetime import date
from sqlalchemy import select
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
from app.models.user import User


def setup_module():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)


def test_health_check():
    with SessionLocal() as db:
        res = health_check(db)
        assert res["status"] == "healthy"
        assert res["database"] == "healthy"


def test_auth_sync_and_gated_consents():
    with SessionLocal() as db:
        test_uid = uuid.uuid4()
        sync_req = SyncUserRequest(email="sarah@aurahealth.ai", locale="en")
        auth_status = sync_authenticated_user(body=sync_req, user_id=test_uid, db=db)
        assert auth_status.user.email == "sarah@aurahealth.ai"
        assert auth_status.consents.can_access_chat is False

        # Accept disclaimer
        create_consent(ConsentCreate(type="disclaimer", version="1.0"), user_id=test_uid, db=db)
        status2 = get_consent_status(user_id=test_uid, db=db)
        assert status2.disclaimer_accepted is True
        assert status2.health_data_accepted is False
        assert status2.can_access_chat is False

        # Accept health data
        create_consent(ConsentCreate(type="health_data", version="1.0"), user_id=test_uid, db=db)
        status3 = get_consent_status(user_id=test_uid, db=db)
        assert status3.can_access_chat is True


def test_health_profile_lifecycle():
    with SessionLocal() as db:
        test_uid = uuid.uuid4()
        sync_authenticated_user(SyncUserRequest(email="karim@aurahealth.ai", locale="fr"), user_id=test_uid, db=db)

        profile_in = HealthProfileCreate(
            first_name="Karim",
            birth_date=date(1991, 3, 10),
            sex="male",
            height_cm=180.0,
            weight_kg=78.5,
            conditions=["Mild hypertension"],
            allergies=[],
            medications=[{"name": "Amlodipine", "dose": "5mg", "frequency": "daily"}],
            goals=["Cardiovascular health"],
        )
        saved = save_health_profile(body=profile_in, user_id=test_uid, db=db)
        assert saved.first_name == "Karim"
        assert saved.sex == "male"

        fetched = get_my_health_profile(user_id=test_uid, db=db)
        assert fetched.first_name == "Karim"

        patched = patch_health_profile(HealthProfileUpdate(weight_kg=77.0), user_id=test_uid, db=db)
        assert float(patched.weight_kg) == 77.0
        assert patched.first_name == "Karim"


def test_quotas_and_gdpr():
    with SessionLocal() as db:
        test_uid = uuid.uuid4()
        sync_authenticated_user(SyncUserRequest(email="gdpr@aurahealth.ai", locale="ar"), user_id=test_uid, db=db)
        create_consent(ConsentCreate(type="disclaimer", version="1.0"), user_id=test_uid, db=db)
        create_consent(ConsentCreate(type="health_data", version="1.0"), user_id=test_uid, db=db)

        # Quotas
        q = get_my_quotas(user_id=test_uid, db=db)
        assert q.can_send_message is True
        for _ in range(5):
            increment_message_usage(db, test_uid)
        q_limit = get_my_quotas(user_id=test_uid, db=db)
        assert q_limit.can_send_message is False

        # Safety event
        record_safety_event(db, "emergency_redirect_190", user_id=test_uid)
        ev = db.execute(select(SafetyEvent).where(SafetyEvent.type == "emergency_redirect_190")).scalars().first()
        assert ev is not None

        # GDPR Export
        export = export_my_data(user_id=test_uid, db=db)
        assert export.email == "gdpr@aurahealth.ai"
        assert len(export.consents) == 2

        # GDPR Delete
        delete_my_account(user_id=test_uid, db=db)
        user_check = db.execute(select(User).where(User.id == test_uid)).scalar_one_or_none()
        assert user_check is None
