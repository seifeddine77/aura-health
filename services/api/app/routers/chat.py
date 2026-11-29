import uuid
import json
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select

from app.core.database import get_db, get_db_context
from app.core.security import get_current_user_id
from app.models.chat import Conversation, Message
from app.models.user import User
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

router = APIRouter(prefix="/v1/chat", tags=["AI Chat & Streaming"])


@router.post("/stream")
async def stream_chat_message(
    body: MessageCreate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Streaming SSE endpoint for structured integrative health QA with multi-layer safety guardrails."""
    # 1. Validate Consent Acceptance (Acceptance Criteria F1)
    consent_status = get_user_consent_status(db, user_id=user_id)
    if not consent_status.can_access_chat:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Medical disclaimer and health data consents must be accepted before accessing AI chat.",
        )

    # 2. Enforce Daily Free / Premium Quotas (F8)
    quota_status = check_user_quotas(db, user_id=user_id)
    if not quota_status.can_send_message:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Daily message limit reached (5 messages/day on Free tier). Upgrade to AuraHealth Premium for unlimited questions.",
        )

    # Fetch user locale
    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    locale = user.locale if user else "en"

    # 3. Emergency Pre-Filter (F5)
    pre_filter = check_emergency_pre_filter(body.content, locale=locale)
    if pre_filter.is_emergency:
        record_safety_event(db, f"emergency_{pre_filter.emergency_type}", user_id=user_id)

        # Immediate emergency SSE response without invoking LLM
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

    # 4. Conversation Setup & History Retrieval
    conversation = None
    if body.conversation_id:
        target_uuid = None
        if isinstance(body.conversation_id, uuid.UUID):
            target_uuid = body.conversation_id
        elif isinstance(body.conversation_id, str):
            try:
                target_uuid = uuid.UUID(body.conversation_id)
            except ValueError:
                target_uuid = None

        if target_uuid:
            stmt = (
                select(Conversation)
                .where(Conversation.id == target_uuid, Conversation.user_id == user_id)
                .options(selectinload(Conversation.messages))
            )
            conversation = db.execute(stmt).scalar_one_or_none()

    if not conversation:
        # Create new conversation with title inferred from first message
        title_summary = body.content[:40] + ("..." if len(body.content) > 40 else "")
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
        content=body.content,
        attachments=body.attachments,
        safety_flags={},
        tokens_in=len(body.content.split()),
        tokens_out=0,
        created_at=datetime.now(timezone.utc),
    )
    db.add(user_msg)
    db.commit()

    # 5. Build AI Context with Consented Health Profile
    profile = get_health_profile(db, user_id=user_id)
    system_prompt = build_system_context(
        profile=profile,
        has_health_consent=consent_status.health_data_accepted,
        user_locale=locale,
    )

    # Fetch recent history
    history_stmt = (
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.desc())
        .limit(10)
    )
    recent_messages = list(reversed(db.execute(history_stmt).scalars().all()))
    llm_messages = format_conversation_history(recent_messages)

    # 6. Stream SSE Response with Post-Filter
    def sse_event_generator():
        accumulated_chunks = []
        try:
            for token in stream_chat_response(system_prompt, llm_messages):
                accumulated_chunks.append(token)
                event_data = {
                    "type": "token",
                    "content": token,
                    "conversation_id": str(conversation.id),
                }
                yield f"data: {json.dumps(event_data)}\n\n"

            # Post-filter verification on complete generated answer
            full_response = "".join(accumulated_chunks)
            sanitized_response, violations = sanitize_post_filter(full_response, locale=locale)

            # Persist assistant message to database
            with get_db_context() as save_db:
                assistant_msg = Message(
                    id=uuid.uuid4(),
                    conversation_id=conversation.id,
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

            # Emit final completion event
            done_payload = {
                "type": "done",
                "conversation_id": str(conversation.id),
                "is_complete": True,
            }
            yield f"data: {json.dumps(done_payload)}\n\n"

        except Exception as e:
            error_payload = {
                "type": "error",
                "detail": f"Generation error: {str(e)}",
            }
            yield f"data: {json.dumps(error_payload)}\n\n"

    return StreamingResponse(
        sse_event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/conversations", response_model=List[ConversationResponse])
def list_conversations(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """List all past health conversations for authenticated user."""
    stmt = (
        select(Conversation)
        .where(Conversation.user_id == user_id)
        .order_by(Conversation.updated_at.desc())
    )
    convs = db.execute(stmt).scalars().all()
    return [ConversationResponse.model_validate(c) for c in convs]


@router.get("/conversations/{conv_id}", response_model=ConversationResponse)
def get_conversation_detail(
    conv_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Retrieve full conversation details including messages."""
    stmt = (
        select(Conversation)
        .where(Conversation.id == conv_id, Conversation.user_id == user_id)
        .options(selectinload(Conversation.messages))
    )
    conv = db.execute(stmt).scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return ConversationResponse.model_validate(conv)


@router.delete("/conversations/{conv_id}", status_code=status.HTTP_200_OK)
def delete_conversation(
    conv_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Delete a conversation and all its messages."""
    stmt = select(Conversation).where(Conversation.id == conv_id, Conversation.user_id == user_id)
    conv = db.execute(stmt).scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
    return {"status": "success", "message": "Conversation deleted."}
