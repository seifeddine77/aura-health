import { Platform } from 'react-native';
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
  'ألم حاد في الصدر',
  'أزمة قلبية',
  'جلطة قلبية',
  'لا أستطيع التنفس',
  'ضيق تنفس حاد',
  'اختناق',
  'أريد الانتحار',
  'نزيف حاد',
];

function processSseBlocks(
  blocks: string[],
  state: { effectiveConvId: string; hasReceivedTokens: boolean; doneDispatched: boolean; terminal: boolean },
  callbacks: {
    onToken?: (token: string) => void;
    onEmergency?: (payload: any) => void;
    onDone?: (conversationId: string) => void;
    onError?: (error: string, statusCode?: number) => void;
  }
) {
  for (const block of blocks) {
    if (state.terminal) return;
    const trimmedBlock = block.trim();
    if (!trimmedBlock) continue;

    const dataPrefix = 'data: ';
    const dataIndex = trimmedBlock.indexOf(dataPrefix);
    if (dataIndex === -1) continue;

    const jsonStr = trimmedBlock.substring(dataIndex + dataPrefix.length).trim();
    try {
      const data: StreamEvent = JSON.parse(jsonStr);
      if (data.type === 'token' && data.content) {
        state.hasReceivedTokens = true;
        if (data.conversation_id) {
          state.effectiveConvId = data.conversation_id;
        }
        callbacks.onToken?.(data.content);
      } else if (data.type === 'emergency') {
        state.terminal = true;
        callbacks.onEmergency?.(data);
        return;
      } else if (data.type === 'done') {
        if (data.conversation_id) {
          state.effectiveConvId = data.conversation_id;
        }
        state.doneDispatched = true;
        state.terminal = true;
        callbacks.onDone?.(state.effectiveConvId);
        return;
      } else if (data.type === 'error') {
        state.terminal = true;
        callbacks.onError?.(data.detail || 'Streaming error', 500);
        return;
      }
    } catch (jsonErr) {
      if (__DEV__) console.warn('Malformed SSE chunk ignored', jsonErr);
    }
  }
}

function streamViaXmlHttpRequest(
  url: string,
  token: string,
  payloadJson: string,
  state: { effectiveConvId: string; hasReceivedTokens: boolean; doneDispatched: boolean; terminal: boolean },
  callbacks: {
    onToken?: (token: string) => void;
    onEmergency?: (payload: any) => void;
    onDone?: (conversationId: string) => void;
    onError?: (error: string, statusCode?: number) => void;
  }
): Promise<void> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    let seenChars = 0;
    let buffer = '';

    const consumeIncremental = (isFinal: boolean) => {
      if (state.terminal) return;
      const text = xhr.responseText || '';
      if (text.length > seenChars) {
        buffer += text.slice(seenChars);
        seenChars = text.length;
        const blocks = buffer.split('\n\n');
        buffer = isFinal ? '' : blocks.pop() || '';
        processSseBlocks(blocks, state, callbacks);
      } else if (isFinal && buffer.trim()) {
        const blocks = buffer.split('\n\n');
        buffer = '';
        processSseBlocks(blocks, state, callbacks);
      }
    };

    xhr.open('POST', url, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Accept', 'text/event-stream');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = 60000;

    xhr.onprogress = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        consumeIncremental(false);
      }
    };

    xhr.onload = () => {
      if (state.terminal) {
        resolve();
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        let errMsg = `Consultation request rejected (${xhr.status}).`;
        try {
          const parsed = JSON.parse(xhr.responseText || '{}');
          if (typeof parsed?.detail === 'string') {
            errMsg = parsed.detail;
          }
        } catch {
          // Keep generic HTTP error text
        }
        if (xhr.status === 401) {
          apiClient.triggerUnauthorized();
        }
        callbacks.onError?.(errMsg, xhr.status);
        resolve();
        return;
      }

      consumeIncremental(true);
      if (!state.terminal && !state.doneDispatched) {
        if (state.hasReceivedTokens) {
          callbacks.onDone?.(state.effectiveConvId);
        } else {
          callbacks.onError?.('Stream ended without receiving an assistant response.', 500);
        }
      }
      resolve();
    };

    xhr.onerror = () => {
      if (state.terminal) {
        resolve();
        return;
      }
      if (!state.hasReceivedTokens) {
        callbacks.onError?.('Unable to connect to AuraHealth consultation server.', 0);
      } else {
        callbacks.onDone?.(state.effectiveConvId);
      }
      resolve();
    };

    xhr.ontimeout = () => {
      if (state.terminal) {
        resolve();
        return;
      }
      if (!state.hasReceivedTokens) {
        callbacks.onError?.('Consultation request timed out. Please retry.', 408);
      } else {
        callbacks.onDone?.(state.effectiveConvId);
      }
      resolve();
    };

    xhr.send(payloadJson);
  });
}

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

  const state = {
    effectiveConvId: conversationId || `conv-${Date.now()}`,
    hasReceivedTokens: false,
    doneDispatched: false,
    terminal: false,
  };
  const callbacks = { onToken, onEmergency, onDone, onError };
  const payloadJson = JSON.stringify({
    content,
    conversation_id: conversationId,
    attachments,
  });

  // React Native native runtimes (Hermes) lack fetch ReadableStream support; XHR streams incrementally across iOS, Android, and fallback browsers.
  const canUseFetchStream = Platform.OS === 'web' && typeof ReadableStream !== 'undefined';
  if (!canUseFetchStream && typeof XMLHttpRequest !== 'undefined') {
    await streamViaXmlHttpRequest(`${baseUrl}/v1/chat/stream`, token, payloadJson, state, callbacks);
    return;
  }

  try {
    const response = await fetch(`${baseUrl}/v1/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${token}`,
      },
      body: payloadJson,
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
      if (response.status === 401) {
        apiClient.triggerUnauthorized();
      }
      onError?.(errMsg, response.status);
      return;
    }

    if (!response.body || typeof response.body.getReader !== 'function') {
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
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() || '';
      processSseBlocks(blocks, state, callbacks);
      if (state.terminal) return;
    }

    if (buffer.trim() && !state.terminal) {
      processSseBlocks(buffer.split('\n\n'), state, callbacks);
    }

    if (!state.doneDispatched && !state.terminal) {
      if (state.hasReceivedTokens) {
        onDone?.(state.effectiveConvId);
      } else {
        onError?.('Stream ended without receiving an assistant response.', 500);
      }
    }
  } catch (err: any) {
    if (!state.hasReceivedTokens && !state.terminal) {
      onError?.(err?.message || 'Unable to connect to AuraHealth consultation server.', 0);
    } else if (!state.doneDispatched && !state.terminal) {
      onDone?.(state.effectiveConvId);
    }
  }
}
