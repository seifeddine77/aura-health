import os
import uuid
import zlib
from datetime import date, timedelta, datetime, timezone
import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import (
    create_dev_token,
    get_current_user_id,
    decode_access_token,
    create_password_reset_token,
)
from app.models import (
    User,
    Message,
    LabResult,
    DailyCheckIn,
    UsageCounter,
    SafetyEvent,
)
from app.schemas.profile import HealthProfileCreate
from app.schemas.consent import ConsentCreate
from app.schemas.chat import MessageCreate
from app.schemas.lab import ManualLabReportCreate
from app.routers.auth import (
    register_user,
    login_user,
    social_login,
    get_or_create_dev_token,
    get_my_account,
    update_my_account,
    request_password_reset,
    confirm_password_reset,
    change_my_password,
    RegisterRequest,
    LoginRequest,
    SocialLoginRequest,
    DevTokenRequest,
    UpdateMeRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
)
from app.routers.billing import create_stripe_checkout_session, CheckoutSessionRequest
from app.routers.webhooks import verify_stripe_signature, handle_stripe_webhook
from app.services.storage_service import store_lab_artifact, delete_lab_artifact, is_supabase_storage_configured
from app.ai.clinical_engine import generate_personalized_response
from app.routers.consents import create_consent, get_consent_status
from app.routers.profile import save_health_profile
from app.routers.chat import (
    stream_chat_message,
    generate_chat_sse_events,
    list_conversations,
    get_conversation_detail,
    delete_conversation,
)
from app.routers.reports import (
    upload_lab_report,
    create_manual_report,
    get_biomarker_trends,
    get_report_detail,
)
from app.routers.checkins import upsert_daily_checkin, list_checkins, CheckInCreate
from app.routers.user import (
    export_my_data,
    delete_my_account,
    activate_demo_subscription,
    UpgradeDemoRequest,
)
from app.routers.webhooks import handle_revenuecat_webhook, RevenueCatWebhookPayload, RevenueCatEvent
from app.services.user_service import check_user_quotas, increment_message_usage, record_safety_event


class _SyncUploadFile:
    """Test double matching FastAPI UploadFile interface without requiring an OS event loop."""

    def __init__(self, filename: str, content: bytes):
        self.filename = filename
        self._content = content

    async def read(self) -> bytes:
        return self._content


def _step_coro(coro):
    """Drive an async route/dependency synchronously without spawning event-loop sockets."""
    try:
        coro.send(None)
    except StopIteration as stop:
        return stop.value
    finally:
        coro.close()


def _make_consented_user(db, email_prefix: str = "audit"):
    email = f"{email_prefix}_{uuid.uuid4().hex[:8]}@aurahealth.ai"
    reg = register_user(
        RegisterRequest(email=email, password="StrongPassword123!", full_name="Audit Patient", locale="en"),
        db=db,
    )
    uid = reg.user.id
    create_consent(ConsentCreate(type="disclaimer", version="1.0"), user_id=uid, db=db)
    create_consent(ConsentCreate(type="health_data", version="1.0"), user_id=uid, db=db)
    return uid, email


def test_auth_security_and_demo_disabled_by_default(monkeypatch):
    with SessionLocal() as db:
        uid, email = _make_consented_user(db, "sec")

        with pytest.raises(HTTPException) as exc:
            register_user(RegisterRequest(email=email, password="StrongPassword123!"), db=db)
        assert exc.value.status_code == 409

        with pytest.raises(HTTPException) as exc_dev_default:
            get_or_create_dev_token(DevTokenRequest(), db=db)
        assert exc_dev_default.value.status_code == 403

        with pytest.raises(HTTPException) as exc_soc_default:
            social_login(SocialLoginRequest(provider="google", email=f"new_{uuid.uuid4().hex[:6]}@example.com"), db=db)
        assert exc_soc_default.value.status_code == 403

        with pytest.raises(HTTPException) as exc_upg_default:
            activate_demo_subscription(UpgradeDemoRequest(plan="yearly"), user_id=uid, db=db)
        assert exc_upg_default.value.status_code == 403

        monkeypatch.setattr(settings, "ALLOW_DEMO_AUTH", True)
        with pytest.raises(HTTPException) as exc_takeover:
            social_login(SocialLoginRequest(provider="google", email=email, full_name="Attacker"), db=db)
        assert exc_takeover.value.status_code == 403


def test_token_validation_edge_cases():
    with pytest.raises(HTTPException) as exc_bad:
        decode_access_token("not.a.valid.jwt")
    assert exc_bad.value.status_code == 401

    expired_tok = create_dev_token(user_id=str(uuid.uuid4()), expires_in_hours=-1)
    with pytest.raises(HTTPException) as exc_exp:
        decode_access_token(expired_tok)
    assert exc_exp.value.status_code == 401

    with pytest.raises(HTTPException) as exc_missing:
        _step_coro(get_current_user_id(auth=None))
    assert exc_missing.value.status_code == 401


def test_genuine_tos_and_consent_gating():
    with SessionLocal() as db:
        email = f"consent_{uuid.uuid4().hex[:8]}@aurahealth.ai"
        reg = register_user(RegisterRequest(email=email, password="Password123!"), db=db)
        uid = reg.user.id

        st = get_consent_status(user_id=uid, db=db)
        assert st.disclaimer_accepted is False
        assert st.health_data_accepted is False
        assert st.tos_accepted is False
        assert st.can_access_chat is False

        with pytest.raises(HTTPException) as exc_chat:
            _step_coro(stream_chat_message(MessageCreate(content="Hello"), user_id=uid, db=db))
        assert exc_chat.value.status_code == 403

        create_consent(ConsentCreate(type="tos", version="1.0"), user_id=uid, db=db)
        assert get_consent_status(user_id=uid, db=db).tos_accepted is True


def test_profile_validation_and_checkin_edge_cases():
    with pytest.raises(ValidationError):
        HealthProfileCreate(birth_date=date.today() + timedelta(days=1), sex="female")

    with SessionLocal() as db:
        uid, _ = _make_consented_user(db, "checkin")

        empty_summary = list_checkins(user_id=uid, db=db)
        assert empty_summary.logs == []
        assert empty_summary.streak_days == 0
        assert empty_summary.avg_energy == 0.0

        with pytest.raises(HTTPException) as exc_fut:
            upsert_daily_checkin(
                CheckInCreate(
                    checkin_date=date.today() + timedelta(days=2),
                    energy_score=3,
                    sleep_score=3,
                    digestion_score=3,
                    stress_score=3,
                ),
                user_id=uid,
                db=db,
            )
        assert exc_fut.value.status_code == 422

        upsert_daily_checkin(
            CheckInCreate(energy_score=2, sleep_score=2, digestion_score=3, stress_score=2, symptoms=["Morning fatigue"]),
            user_id=uid,
            db=db,
        )
        upsert_daily_checkin(
            CheckInCreate(energy_score=5, sleep_score=4, digestion_score=4, stress_score=4, symptoms=["Strong vitality"]),
            user_id=uid,
            db=db,
        )
        after = list_checkins(user_id=uid, db=db)
        assert len(after.logs) == 1
        assert after.logs[0].energy_score == 5


def test_lab_pdf_zlib_extraction_validation_and_quotas():
    with SessionLocal() as db:
        uid, _ = _make_consented_user(db, "labquota")

        assert get_biomarker_trends(user_id=uid, db=db)["markers"] == []
        assert list_conversations(user_id=uid, db=db) == []

        with pytest.raises(HTTPException) as exc_empty_manual:
            create_manual_report(
                ManualLabReportCreate(panel_name="Empty", raw_text="just random words", markers=[]),
                user_id=uid,
                db=db,
            )
        assert exc_empty_manual.value.status_code == 422

        today = date.today()
        prev_month_day = today.replace(day=1) - timedelta(days=1)
        db.add(UsageCounter(user_id=uid, day=prev_month_day, messages_count=0, reports_count=3))
        db.commit()
        assert check_user_quotas(db, uid).reports_used_this_month == 0

        earlier_day = today.replace(day=1)
        existing_counter = db.execute(
            select(UsageCounter).where(
                UsageCounter.user_id == uid, UsageCounter.day == earlier_day
            )
        ).scalar_one_or_none()
        if existing_counter:
            existing_counter.reports_count = 1
        else:
            db.add(UsageCounter(user_id=uid, day=earlier_day, messages_count=0, reports_count=1))
        db.commit()

        quotas = check_user_quotas(db, uid)
        assert quotas.reports_used_this_month == 1
        assert quotas.can_upload_report is False

        with pytest.raises(HTTPException) as exc_quota:
            create_manual_report(
                ManualLabReportCreate(panel_name="Blocked Second Panel", raw_text="Ferritin: 40"),
                user_id=uid,
                db=db,
            )
        assert exc_quota.value.status_code == 429

        exp_ms = int((datetime.now(timezone.utc) + timedelta(days=30)).timestamp() * 1000)
        handle_revenuecat_webhook(
            payload=RevenueCatWebhookPayload(
                api_version="1.0",
                event=RevenueCatEvent(
                    id="evt_audit_sub",
                    type="INITIAL_PURCHASE",
                    app_user_id=str(uid),
                    expiration_at_ms=exp_ms,
                ),
            ),
            authorization=None,
            db=db,
        )

        compressed_stream = zlib.compress(b"BT (Ferritin: 42.5 ng/mL) Tj (TSH: 1.9 mIU/L) Tj ET")
        pdf_payload = b"%PDF-1.4\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\n" + compressed_stream + b"\nendstream\n%%EOF"
        real_pdf = _SyncUploadFile(filename="cerballiance_labs.pdf", content=pdf_payload)
        rep = _step_coro(upload_lab_report(file=real_pdf, user_id=uid, db=db))
        assert len(rep.results) == 2
        assert any(r.marker_code == "FERRITIN" and float(r.value) == 42.5 for r in rep.results)

        empty_file = _SyncUploadFile(filename="empty.pdf", content=b"")
        with pytest.raises(HTTPException) as exc_empty_file:
            _step_coro(upload_lab_report(file=empty_file, user_id=uid, db=db))
        assert exc_empty_file.value.status_code == 400

        bad_ext = _SyncUploadFile(filename="script.exe", content=b"MZ90")
        with pytest.raises(HTTPException) as exc_ext:
            _step_coro(upload_lab_report(file=bad_ext, user_id=uid, db=db))
        assert exc_ext.value.status_code == 400

        unreadable_img = _SyncUploadFile(filename="scan.png", content=b"\x89PNG\r\n\x1a\nRAWSCAN")
        with pytest.raises(HTTPException) as exc_img:
            _step_coro(upload_lab_report(file=unreadable_img, user_id=uid, db=db))
        assert exc_img.value.status_code == 422


def test_chat_whitespace_quota_cross_tenant_and_gdpr_cascade_purge():
    with SessionLocal() as db:
        uid_a, _ = _make_consented_user(db, "tenant_a")
        uid_b, _ = _make_consented_user(db, "tenant_b")

        with pytest.raises(HTTPException) as exc_blank:
            _step_coro(stream_chat_message(MessageCreate(content="   \n\t  "), user_id=uid_a, db=db))
        assert exc_blank.value.status_code == 422

        save_health_profile(
            HealthProfileCreate(birth_date=date(1990, 5, 5), sex="female", lifestyle={"tcm_constitution": "Spleen Qi"}),
            user_id=uid_a,
            db=db,
        )
        upsert_daily_checkin(
            CheckInCreate(energy_score=3, sleep_score=4, digestion_score=4, stress_score=3, symptoms=["Morning fatigue"]),
            user_id=uid_a,
            db=db,
        )
        upload = _SyncUploadFile(filename="tenant_a_labs.txt", content=b"Ferritin: 28.0\nTSH: 2.4")
        uploaded_rep = _step_coro(upload_lab_report(file=upload, user_id=uid_a, db=db))
        stored_path = uploaded_rep.file_path
        assert os.path.exists(stored_path)

        resp = _step_coro(
            stream_chat_message(
                MessageCreate(
                    content="Explain my ferritin 28 and TSH 2.4",
                    attachments=[{"report_id": str(uploaded_rep.id), "title": "Labs"}],
                ),
                user_id=uid_a,
                db=db,
            )
        )
        assert resp.media_type == "text/event-stream"

        user_a_convs = list_conversations(user_id=uid_a, db=db)
        assert len(user_a_convs) == 1
        conv_id = user_a_convs[0].id

        sse_text = "".join(
            generate_chat_sse_events(
                conversation_id=conv_id,
                user_id=uid_a,
                locale="en",
                system_prompt="Preferred Language / Locale: en\n[LAB BIOMARKER CONTEXT]\n- Ferritin: 28.0 ng/mL [normal]\n[END LAB BIOMARKER CONTEXT]",
                llm_messages=[{"role": "user", "content": "Explain my ferritin 28 and TSH 2.4"}],
            )
        )
        assert '"type": "done"' in sse_text
        assert "5'-deiodinase" in sse_text or "deiodinase" in sse_text or "ferritin" in sse_text.lower()

        with pytest.raises(HTTPException) as exc_other_rep:
            get_report_detail(report_id=uploaded_rep.id, user_id=uid_b, db=db)
        assert exc_other_rep.value.status_code == 404

        with pytest.raises(HTTPException) as exc_other_conv:
            get_conversation_detail(conv_id=conv_id, user_id=uid_b, db=db)
        assert exc_other_conv.value.status_code == 404

        with pytest.raises(HTTPException) as exc_del_other:
            delete_conversation(conv_id=conv_id, user_id=uid_b, db=db)
        assert exc_del_other.value.status_code == 404

        export = export_my_data(user_id=uid_a, db=db)
        assert len(export.daily_checkins) == 1
        assert len(export.lab_reports) == 1
        assert len(export.conversations) == 1

        record_safety_event(db, "audit_safety_check", user_id=uid_a)

        for _ in range(4):
            increment_message_usage(db, uid_a)
        with pytest.raises(HTTPException) as exc_chat_limit:
            _step_coro(stream_chat_message(MessageCreate(content="One too many"), user_id=uid_a, db=db))
        assert exc_chat_limit.value.status_code == 429

        delete_my_account(user_id=uid_a, db=db)
        assert not os.path.exists(stored_path)
        assert db.execute(select(Message).where(Message.conversation_id == conv_id)).first() is None
        assert db.execute(select(LabResult).where(LabResult.report_id == uploaded_rep.id)).first() is None
        assert db.execute(select(DailyCheckIn).where(DailyCheckIn.user_id == uid_a)).first() is None
        assert db.execute(select(SafetyEvent).where(SafetyEvent.user_id == uid_a)).first() is None

        with pytest.raises(HTTPException) as exc_me:
            get_my_account(user_id=uid_a, db=db)
        assert exc_me.value.status_code == 404


def test_password_reset_change_and_multilingual_insights():
    with SessionLocal() as db:
        email = f"pwd_{uuid.uuid4().hex[:8]}@example.com"
        reg = register_user(
            RegisterRequest(email=email, password="InitialPass!123", full_name="Multilingual Tester", locale="en"),
            db=db,
        )
        uid = reg.user.id
        user_obj = db.execute(select(User).where(User.id == uid)).scalar_one()

        # Non-enumerating forgot-password response even for unknown email
        unknown_res = request_password_reset(ForgotPasswordRequest(email="nobody_missing@example.com"), db=db)
        assert unknown_res["status"] == "accepted" and unknown_res["email_dispatched"] is False

        # Single-use reset token invalidates after password change
        reset_tok = create_password_reset_token(str(uid), email, user_obj.password_hash)
        reset_res = confirm_password_reset(ResetPasswordRequest(token=reset_tok, new_password="ResetPass!456"), db=db)
        assert reset_res["status"] == "success"

        with pytest.raises(HTTPException) as exc_reused:
            confirm_password_reset(ResetPasswordRequest(token=reset_tok, new_password="AnotherPass!789"), db=db)
        assert exc_reused.value.status_code == 400

        with pytest.raises(HTTPException) as exc_bad_cur:
            change_my_password(ChangePasswordRequest(current_password="WrongCurrent", new_password="NextPass!111"), user_id=uid, db=db)
        assert exc_bad_cur.value.status_code == 401

        change_my_password(ChangePasswordRequest(current_password="ResetPass!456", new_password="FinalPass!999"), user_id=uid, db=db)
        login_ok = login_user(LoginRequest(email=email, password="FinalPass!999"), db=db)
        assert login_ok.user.id == uid

        # Switch locale to French & Arabic and verify localized check-in & clinical chat synthesis
        upd_fr = update_my_account(UpdateMeRequest(locale="fr"), user_id=uid, db=db)
        assert upd_fr.locale == "fr"
        ci_fr = upsert_daily_checkin(
            CheckInCreate(energy_score=2, sleep_score=2, digestion_score=4, stress_score=3, symptoms=["fatigue"]),
            user_id=uid,
            db=db,
        )
        assert "médecine" in ci_fr.tcm_insight.lower() or "ferritine" in ci_fr.tcm_insight.lower() or "cortisol" in ci_fr.tcm_insight.lower()

        fr_chat = "".join(
            generate_personalized_response(
                "Preferred Language / Locale: fr",
                [{"role": "user", "content": "Pourquoi ma ferritine est basse ?"}],
            )
        )
        assert "Résumé simple" in fr_chat and "MTC" in fr_chat

        upd_ar = update_my_account(UpdateMeRequest(locale="ar"), user_id=uid, db=db)
        assert upd_ar.locale == "ar"
        ar_chat = "".join(
            generate_personalized_response(
                "Preferred Language / Locale: ar",
                [{"role": "user", "content": "لماذا أشعر بالإرهاق؟"}],
            )
        )
        assert "الملخص المبسط" in ar_chat and "تشي" in ar_chat

        from app.services.biomarker_service import create_manual_lab_extraction

        fr_lab = create_manual_lab_extraction(
            markers=[],
            raw_text="Ferritin: 18 ng/mL",
            user_sex="female",
            panel_name="Bilan Martial",
            locale="fr",
        )
        assert "biomarqueur" in fr_lab.summary_plain_language.lower()
        assert "médecine fonctionnelle" in fr_lab.modern_perspective.lower()
        ar_lab = create_manual_lab_extraction(
            markers=[],
            raw_text="Ferritin: 65 ng/mL",
            user_sex="female",
            panel_name="فحص الحديد",
            locale="ar",
        )
        assert "الطب الوظيفي" in ar_lab.modern_perspective


def test_stripe_checkout_webhook_hmac_and_storage_abstraction():
    import hashlib
    import hmac
    import json
    import time

    with SessionLocal() as db:
        uid, _ = _make_consented_user(db, "billing")

        # Without STRIPE_SECRET_KEY / Price ID, checkout session refuses cleanly (503) instead of faking
        with pytest.raises(HTTPException) as exc_unconf:
            create_stripe_checkout_session(CheckoutSessionRequest(plan="yearly"), user_id=uid, db=db)
        assert exc_unconf.value.status_code == 503

        # HMAC-SHA256 Stripe signature verification + replay / tamper rejection
        secret = "whsec_test_secret_aurahealth"
        payload = json.dumps({
            "type": "checkout.session.completed",
            "data": {"object": {"client_reference_id": str(uid), "metadata": {"plan": "yearly", "user_id": str(uid)}}},
        }).encode("utf-8")
        ts = int(time.time())
        sig = hmac.new(secret.encode("utf-8"), f"{ts}.{payload.decode('utf-8')}".encode("utf-8"), hashlib.sha256).hexdigest()
        header_ok = f"t={ts},v1={sig}"
        assert verify_stripe_signature(payload, header_ok, secret) is True
        assert verify_stripe_signature(payload + b" ", header_ok, secret) is False
        assert verify_stripe_signature(payload, f"t={ts - 1000},v1={sig}", secret) is False

        # Mock URL must NOT treat Supabase Storage as active; local store + delete lifecycle works
        assert is_supabase_storage_configured() is False
        fid = uuid.uuid4()
        path = store_lab_artifact(uid, fid, "sample_report.txt", b"Ferritin: 40 ng/mL", "text/plain")
        assert os.path.exists(path)
        delete_lab_artifact(path)
        assert not os.path.exists(path)

        # Ensure handle_stripe_webhook refuses with 503 when STRIPE_WEBHOOK_SECRET is unset
        class _DummyReq:
            def __init__(self, body_bytes: bytes):
                self._b = body_bytes

            async def body(self):
                return self._b

        with pytest.raises(HTTPException) as exc_wh:
            _step_coro(handle_stripe_webhook(_DummyReq(payload), stripe_signature=header_ok, db=db))
        assert exc_wh.value.status_code == 503


def test_deleted_account_jwt_revocation_and_prod_security_guards():
    from fastapi.security import HTTPAuthorizationCredentials
    from app.core.config import Settings
    from app.routers.auth import sync_authenticated_user, SyncUserRequest
    from app.routers.user import delete_my_account
    from app.routers.webhooks import handle_revenuecat_webhook, RevenueCatWebhookPayload, RevenueCatEvent

    with SessionLocal() as db:
        uid, user_email = _make_consented_user(db, "revoked")
        tok = create_dev_token(user_id=str(uid), email=user_email)
        creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=tok)

        # Active user resolves cleanly
        resolved = _step_coro(get_current_user_id(auth=creds, db=db))
        assert resolved == uid

        # Delete account via GDPR Art. 17 endpoint, then immediately verify JWT is rejected with 401
        delete_my_account(user_id=uid, db=db)
        with pytest.raises(HTTPException) as exc_deleted:
            _step_coro(get_current_user_id(auth=creds, db=db))
        assert exc_deleted.value.status_code == 401

        # OAuth /v1/auth/sync resolves email cleanly from JWT claims when omitted from body
        oauth_uid = uuid.uuid4()
        oauth_tok = create_dev_token(user_id=str(oauth_uid), email="oauth.claim@aurahealth.ai")
        oauth_creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=oauth_tok)
        synced = sync_authenticated_user(
            body=SyncUserRequest(email=None, locale="fr"),
            user_id=oauth_uid,
            db=db,
            auth=oauth_creds,
        )
        assert synced.user.email == "oauth.claim@aurahealth.ai"
        assert synced.user.locale == "fr"

    # Production runtime guard blocks default development secrets
    unsafe_prod = Settings(ENVIRONMENT="production")
    with pytest.raises(RuntimeError):
        unsafe_prod.validate_runtime_security()

    safe_prod = Settings(
        ENVIRONMENT="production",
        SUPABASE_JWT_SECRET="prod-jwt-secret-key-at-least-32-characters-long",
        ENCRYPTION_SECRET_KEY="prod-encryption-key-at-least-32-characters",
    )
    safe_prod.validate_runtime_security()

    # RevenueCat webhook requires REVENUECAT_WEBHOOK_SECRET in production
    orig_env = settings.ENVIRONMENT
    orig_rc = settings.REVENUECAT_WEBHOOK_SECRET
    settings.ENVIRONMENT = "production"
    settings.REVENUECAT_WEBHOOK_SECRET = None
    try:
        with SessionLocal() as db:
            rc_payload = RevenueCatWebhookPayload(
                event=RevenueCatEvent(id="evt_prod", type="INITIAL_PURCHASE", app_user_id=str(uuid.uuid4()))
            )
            with pytest.raises(HTTPException) as exc_rc:
                handle_revenuecat_webhook(rc_payload, authorization=None, db=db)
            assert exc_rc.value.status_code == 503
    finally:
        settings.ENVIRONMENT = orig_env
        settings.REVENUECAT_WEBHOOK_SECRET = orig_rc
