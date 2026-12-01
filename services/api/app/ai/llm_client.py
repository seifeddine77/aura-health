import json
import logging
from typing import Generator, List, Dict
import httpx
from app.core.config import settings
from app.ai.clinical_engine import generate_personalized_response

logger = logging.getLogger("aurahealth.ai")


def stream_chat_response(
    system_prompt: str,
    messages: List[Dict[str, str]],
    model: str = settings.ANTHROPIC_CHAT_MODEL,
) -> Generator[str, None, None]:
    """Yield response tokens from Anthropic Claude Messages SSE API or personalized clinical rule engine."""
    if (
        settings.ANTHROPIC_API_KEY
        and settings.ANTHROPIC_API_KEY.startswith("sk-ant")
        and not settings.ANTHROPIC_API_KEY.startswith("sk-ant-api-your-key")
    ):
        try:
            with httpx.stream(
                "POST",
                f"{settings.ANTHROPIC_API_BASE_URL.rstrip('/')}/v1/messages",
                headers={
                    "x-api-key": settings.ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": model,
                    "max_tokens": settings.ANTHROPIC_MAX_TOKENS,
                    "temperature": settings.ANTHROPIC_TEMPERATURE,
                    "system": system_prompt,
                    "messages": messages,
                    "stream": True,
                },
                timeout=60.0,
            ) as resp:
                resp.raise_for_status()
                for line in resp.iter_lines():
                    if not line or not line.startswith("data: "):
                        continue
                    data_str = line[6:].strip()
                    if data_str == "[DONE]":
                        break
                    try:
                        evt = json.loads(data_str)
                        if evt.get("type") == "content_block_delta":
                            delta_txt = evt.get("delta", {}).get("text")
                            if delta_txt:
                                yield delta_txt
                    except json.JSONDecodeError:
                        continue
            return
        except Exception as e:
            logger.error(
                f"Anthropic streaming API error: {type(e).__name__}: {str(e)}. "
                "Falling back to deterministic integrative clinical engine."
            )

    # Topic-aware personalized integrative clinical synthesizer
    sections = generate_personalized_response(system_prompt, messages)
    for section in sections:
        words = section.split(" ")
        for i in range(0, len(words), 4):
            chunk = " ".join(words[i : i + 4])
            if i + 4 < len(words):
                chunk += " "
            yield chunk
