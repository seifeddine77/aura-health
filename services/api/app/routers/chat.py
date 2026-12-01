import logging
import uuid
import json
from datetime import datetime, timezone
from typing import List, Union
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select

from app.core.config import settings
from app.core.database import get_db, get_db_context
from app.core.security import get_current_user_id
from app.models.chat import Conversation, Message
from app.models.user import User
from app.models.lab import LabReport
from app.models.checkin import DailyCheckIn
from app.schemas.chat import MessageCreate, ConversationResponse
from app.services.user_service import (
    check_user_quotas,
    increment_message_usage,
    get_user_consent_status,
    get_health_profile,
    record_safety_event,
)
from app.safety.pre_filter import check_emergency_pre_filter
from app.safety.post_filter import sanitize_post_filter
from app.ai.context_builder import build_system_context, format_conversation_history
from app.ai.llm_client import stream_chat_response

logger = logging.getLogger("aurahealth.chat")
router = APIRouter(prefix="/v1/chat", tags=["AI Chat & Streaming"])


@router.post("/stream")
async def stream_chat_message(
    body: MessageCreate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Streaming SSE endpoint for structured integrative health QA with multi-layer safety guardrails."""
    cleaned_content = body.content.strip()
    if not cleaned_content:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Message content cannot be blank or whitespace only.",
        )

    # 1. Validate Consent Acceptance
    consent_status = get_user_consent_status(db, user_id=user_id)
    if not consent_status.can_access_chat:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Medical disclaimer and health data consents must be accepted before accessing AI chat.",
        )

    # 2. Enforce Daily Free / Premium Quotas
    quota_status = check_user_quotas(db, user_id=user_id)
    if not quota_status.can_send_message:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Daily message limit reached ({quota_status.messages_limit_today} messages/day on Free tier). Upgrade to AuraHealth Premium for unlimited questions.",
        )

    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    locale = user.locale if user else "en"

    # 3. Emergency Pre-Filter
    pre_filter = check_emergency_pre_filter(cleaned_content, locale=locale)
    if pre_filter.is_emergency:
        record_safety_event(db, f"emergency_{pre_filter.emergency_type}", user_id=user_id)

        def emergency_sse_generator():
            data_payload = {
                "type": "emergency",
                "emergency_type": pre_filter.emergency_type,
                "content": pre_filter.response_override,
                "contacts": pre_filter.emergency_contacts,
                "is_complete": True,
            }
            yield f"data: {json.dumps(data_payload)}\n\n"

        return StreamingResponse(
            emergency_sse_generator(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
        )

    # 4. Conversation Lookup or Creation
    conversation = None
    if body.conversation_id:
        target_uuid = None
        if isinstance(body.conversation_id, uuid.UUID):
            target_uuid = body.conversation_id
        elif isinstance(body.conversation_id, str):
            try:
                target_uuid = uuid.UUID(body.conversation_id)
            except ValueError as exc:
                logger.warning(f"Invalid conversation_id={body.conversation_id!r}: {type(exc).__name__}")
                raise HTTPException(status_code=404, detail="Conversation not found.")

        if target_uuid:
            stmt = (
                select(Conversation)
                .where(Conversation.id == target_uuid, Conversation.user_id == user_id)
                .options(selectinload(Conversation.messages))
            )
            conversation = db.execute(stmt).scalar_one_or_none()
            if not conversation:
                raise HTTPException(status_code=404, detail="Conversation not found.")

    if not conversation:
        title_summary = cleaned_content[:50] + ("..." if len(cleaned_content) > 50 else "")
        conversation = Conversation(
            id=uuid.uuid4(),
            user_id=user_id,
            title=title_summary,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    # Save incoming user message
    user_msg = Message(
        id=uuid.uuid4(),
        conversation_id=conversation.id,
        role="user",
        content=cleaned_content,
        attachments=body.attachments,
        safety_flags={},
        tokens_in=len(cleaned_content.split()),
        tokens_out=0,
        created_at=datetime.now(timezone.utc),
    )
    conversation.updated_at = datetime.now(timezone.utc)
    db.add(user_msg)
    db.commit()

    # 5. Build AI Context with Consented Health Profile, Lab Panels, & Check-Ins
    profile = get_health_profile(db, user_id=user_id)
    rep_stmt = (
        select(LabReport)
        .where(LabReport.user_id == user_id)
        .options(selectinload(LabReport.results))
        .order_by(LabReport.created_at.desc())
        .limit(2)
    )
    user_reports = list(db.execute(rep_stmt).scalars().all())
    if body.attachments:
        for att in body.attachments:
            att_id = str(att.get("report_id") or "")
            if not att_id:
                continue
            try:
                att_uuid = uuid.UUID(att_id)
                att_rep = db.execute(
                    select(LabReport)
                    .where(LabReport.id == att_uuid, LabReport.user_id == user_id)
                    .options(selectinload(LabReport.results))
                ).scalar_one_or_none()
                if att_rep:
                    user_reports = [att_rep] + [r for r in user_reports if str(getattr(r, "id", "")) != att_id]
            except ValueError as exc:
                logger.warning(f"Ignoring non-UUID attachment report_id={att_id!r}: {type(exc).__name__}")

    latest_checkin = (
        db.execute(
            select(DailyCheckIn)
            .where(DailyCheckIn.user_id == user_id)
            .order_by(DailyCheckIn.checkin_date.desc())
            .limit(1)
        )
        .scalars()
        .first()
    )

    system_prompt = build_system_context(
        profile=profile,
        has_health_consent=consent_status.health_data_accepted,
        user_locale=locale,
        lab_reports=user_reports,
        latest_checkin=latest_checkin,
    )

    history_stmt = (
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.desc())
        .limit(settings.CHAT_HISTORY_CONTEXT_LIMIT)
    )
    recent_messages = list(reversed(db.execute(history_stmt).scalars().all()))
    llm_messages = format_conversation_history(recent_messages)

    # 6. Stream SSE Response with Post-Filter
    return StreamingResponse(
        generate_chat_sse_events(
            conversation_id=conversation.id,
            user_id=user_id,
            locale=locale,
            system_prompt=system_prompt,
            llm_messages=llm_messages,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


def generate_chat_sse_events(
    conversation_id: uuid.UUID,
    user_id: uuid.UUID,
    locale: str,
    system_prompt: str,
    llm_messages: list,
):
    """Stream SSE events for an assistant turn, apply post-filter safety rules, and persist usage."""
    accumulated_chunks = []
    try:
        for token in stream_chat_response(system_prompt, llm_messages):
            accumulated_chunks.append(token)
            event_data = {
                "type": "token",
                "content": token,
                "conversation_id": str(conversation_id),
            }
            yield f"data: {json.dumps(event_data)}\n\n"

        full_response = "".join(accumulated_chunks)
        sanitized_response, violations = sanitize_post_filter(full_response, locale=locale)

        with get_db_context() as save_db:
            assistant_msg = Message(
                id=uuid.uuid4(),
                conversation_id=conversation_id,
                role="assistant",
                content=sanitized_response,
                attachments=[],
                safety_flags={"violations_detected": violations},
                tokens_in=len(system_prompt.split()),
                tokens_out=len(sanitized_response.split()),
                created_at=datetime.now(timezone.utc),
            )
            save_db.add(assistant_msg)
            increment_message_usage(save_db, user_id=user_id)

            if violations:
                record_safety_event(save_db, f"post_filter_violations_{','.join(violations)}", user_id=user_id)

        done_payload = {
            "type": "done",
            "conversation_id": str(conversation_id),
            "is_complete": True,
        }
        yield f"data: {json.dumps(done_payload)}\n\n"

    except Exception as e:
        error_payload = {
            "type": "error",
            "detail": f"Generation error: {str(e)}",
        }
        yield f"data: {json.dumps(error_payload)}\n\n"


@router.get("/conversations", response_model=List[ConversationResponse])
def list_conversations(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """List all persisted health conversations belonging to the authenticated user."""
    stmt = (
        select(Conversation)
        .where(Conversation.user_id == user_id)
        .order_by(Conversation.updated_at.desc())
    )
    convs = db.execute(stmt).scalars().all()
    return [ConversationResponse.model_validate(c) for c in convs]


@router.get("/conversations/{conv_id}", response_model=ConversationResponse)
def get_conversation_detail(
    conv_id: Union[uuid.UUID, str],
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Retrieve full conversation details including messages."""
    if isinstance(conv_id, uuid.UUID):
        target_uuid = conv_id
    else:
        try:
            target_uuid = uuid.UUID(str(conv_id))
        except ValueError:
            raise HTTPException(status_code=404, detail="Conversation not found.")

    stmt = (
        select(Conversation)
        .where(Conversation.id == target_uuid, Conversation.user_id == user_id)
        .options(selectinload(Conversation.messages))
    )
    conv = db.execute(stmt).scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return ConversationResponse.model_validate(conv)


@router.delete("/conversations/{conv_id}", status_code=status.HTTP_200_OK)
def delete_conversation(
    conv_id: Union[uuid.UUID, str],
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Delete a conversation and all its messages."""
    if isinstance(conv_id, uuid.UUID):
        target_uuid = conv_id
    else:
        try:
            target_uuid = uuid.UUID(str(conv_id))
        except ValueError:
            raise HTTPException(status_code=404, detail="Conversation not found.")

    stmt = select(Conversation).where(Conversation.id == target_uuid, Conversation.user_id == user_id)
    conv = db.execute(stmt).scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
    return {"status": "success", "message": "Conversation deleted."}
