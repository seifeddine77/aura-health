import uuid
from datetime import datetime, timezone, timedelta
from app.routers.webhooks import handle_revenuecat_webhook, RevenueCatWebhookPayload, RevenueCatEvent
from app.core.database import SessionLocal
from app.models.user import User
from app.services.user_service import check_user_quotas


def test_revenuecat_subscription_lifecycle():
    with SessionLocal() as db:
        test_uid = uuid.uuid4()
        user = User(
            id=test_uid,
            email="subscriber@aurahealth.ai",
            locale="en",
            created_at=datetime.now(timezone.utc),
            premium_until=None,
        )
        db.add(user)
        db.commit()

        # 1. Initial status: Free tier
        q_free = check_user_quotas(db, test_uid)
        assert q_free.is_premium is False
        assert q_free.messages_limit_today == 5

        # 2. Simulate Webhook: INITIAL_PURCHASE for 1 year
        exp_timestamp_ms = int((datetime.now(timezone.utc) + timedelta(days=365)).timestamp() * 1000)
        payload = RevenueCatWebhookPayload(
            api_version="1.0",
            event=RevenueCatEvent(
                id="evt_test_123",
                type="INITIAL_PURCHASE",
                app_user_id=str(test_uid),
                expiration_at_ms=exp_timestamp_ms,
                product_id="aurahealth_premium_annual",
            ),
        )

        resp = handle_revenuecat_webhook(payload=payload, authorization=None, db=db)
        assert resp["status"] == "success"
        assert resp["event"] == "INITIAL_PURCHASE"

        # Verify user is now Premium with unlimited quotas
        db.refresh(user)
        assert user.is_premium is True
        q_prem = check_user_quotas(db, test_uid)
        assert q_prem.is_premium is True
        assert q_prem.messages_limit_today > 10000
        assert q_prem.reports_limit_this_month > 10000

        # 3. Simulate Webhook: EXPIRATION
        exp_payload = RevenueCatWebhookPayload(
            api_version="1.0",
            event=RevenueCatEvent(
                id="evt_test_exp_456",
                type="EXPIRATION",
                app_user_id=str(test_uid),
            ),
        )
        resp_exp = handle_revenuecat_webhook(payload=exp_payload, authorization=None, db=db)
        assert resp_exp["status"] == "success"

        # Verify reverted to free tier
        db.refresh(user)
        assert user.is_premium is False
