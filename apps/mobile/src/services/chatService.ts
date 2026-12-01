import { apiClient } from './apiClient';

export interface StreamEvent {
  type: 'token' | 'emergency' | 'done' | 'error';
  content?: string;
  emergency_type?: string;
  contacts?: Record<string, any>;
  conversation_id?: string;
  detail?: string;
}

const EMERGENCY_KEYWORDS = [
  'chest pain',
  'crushing chest',
  'cannot breathe',
  "can't breathe",
  'shortness of breath',
  'suicide',
  'kill myself',
  'end my life',
  'stroke',
  'face drooping',
  'slurred speech',
  'paralysis',
  'unconscious',
  'anaphylaxis',
  'douleur thoracique',
  'infarctus',
  'etouffement',
  'ne peux plus respirer',
  'suicider',
];

export async function sendChatMessageStream(
  content: string,
  conversationId?: string,
  onToken?: (token: string) => void,
  onEmergency?: (emergencyPayload: any) => void,
  onDone?: (conversationId: string) => void,
  onError?: (error: string, statusCode?: number) => void,
  attachments: Array<Record<string, any>> = []
) {
  const token = apiClient.token;
  const baseUrl = apiClient.baseUrl;

  const lowerContent = content.toLowerCase();
  for (const kw of EMERGENCY_KEYWORDS) {
    if (lowerContent.includes(kw)) {
      onEmergency?.({
        type: 'emergency',
        emergency_type: 'cardiac_or_life_threat',
        content: 'Urgent red flag detected. Directing to emergency assistance.',
      });
      return;
    }
  }

  if (!token) {
    onError?.('Authentication required. Please sign in to start an integrative consultation.', 401);
    return;
  }

  let effectiveConvId = conversationId || `conv-${Date.now()}`;
  let hasReceivedTokens = false;
  let doneDispatched = false;

  try {
    const response = await fetch(`${baseUrl}/v1/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        content,
        conversation_id: conversationId,
        attachments,
      }),
    });

    if (!response.ok) {
      let errMsg = `Consultation request rejected (${response.status}).`;
      try {
        const errData = await response.json();
        if (typeof errData?.detail === 'string') {
          errMsg = errData.detail;
        }
      } catch (err) {
        if (__DEV__) console.warn('Failed reading SSE error payload', err);
      }
      onError?.(errMsg, response.status);
      return;
    }

    if (!response.body) {
      onError?.('Streaming transport unavailable from API response.', 500);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const block of lines) {
        const trimmedBlock = block.trim();
        if (!trimmedBlock) continue;

        const dataPrefix = 'data: ';
        const dataIndex = trimmedBlock.indexOf(dataPrefix);
        if (dataIndex !== -1) {
          const jsonStr = trimmedBlock.substring(dataIndex + dataPrefix.length).trim();
          try {
            const data: StreamEvent = JSON.parse(jsonStr);

            if (data.type === 'token' && data.content) {
              hasReceivedTokens = true;
              if (data.conversation_id) {
                effectiveConvId = data.conversation_id;
              }
              onToken?.(data.content);
            } else if (data.type === 'emergency') {
              onEmergency?.(data);
              return;
            } else if (data.type === 'done') {
              if (data.conversation_id) {
                effectiveConvId = data.conversation_id;
              }
              doneDispatched = true;
              onDone?.(effectiveConvId);
              return;
            } else if (data.type === 'error') {
              onError?.(data.detail || 'Streaming error', 500);
              return;
            }
          } catch (jsonErr) {
            if (__DEV__) console.warn('Malformed SSE chunk ignored', jsonErr);
          }
        }
      }
    }

    if (!doneDispatched) {
      if (hasReceivedTokens) {
        onDone?.(effectiveConvId);
      } else {
        onError?.('Stream ended without receiving an assistant response.', 500);
      }
    }
  } catch (err: any) {
    if (!hasReceivedTokens) {
      onError?.(err?.message || 'Unable to connect to AuraHealth consultation server.', 0);
    } else {
      onDone?.(effectiveConvId);
    }
  }
}
