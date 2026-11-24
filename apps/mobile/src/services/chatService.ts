import { apiClient } from './apiClient';

export interface StreamEvent {
  type: 'token' | 'emergency' | 'done' | 'error';
  content?: string;
  emergency_type?: string;
  contacts?: Record<string, any>;
  conversation_id?: string;
  detail?: string;
}

export async function sendChatMessageStream(
  content: string,
  conversationId?: string,
  onToken?: (token: string) => void,
  onEmergency?: (emergencyPayload: any) => void,
  onDone?: (conversationId: string) => void,
  onError?: (error: string) => void
) {
  const token = (apiClient as any).token;
  const baseUrl = (apiClient as any).baseUrl;

  try {
    const response = await fetch(`${baseUrl}/v1/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        content,
        conversation_id: conversationId,
      }),
    });

    if (!response.ok) {
      let errDetail = 'Failed to send message';
      try {
        const errJson = await response.json();
        errDetail = errJson.detail || errDetail;
      } catch {}
      onError?.(errDetail);
      return;
    }

    if (!response.body) {
      onError?.('No response stream available');
      return;
    }

    // Read SSE stream
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data: StreamEvent = JSON.parse(line.replace('data: ', '').trim());
            if (data.type === 'token' && data.content) {
              onToken?.(data.content);
            } else if (data.type === 'emergency') {
              onEmergency?.(data);
            } else if (data.type === 'done' && data.conversation_id) {
              onDone?.(data.conversation_id);
            } else if (data.type === 'error') {
              onError?.(data.detail || 'Streaming error');
            }
          } catch {}
        }
      }
    }
  } catch (err: any) {
    onError?.(err.message || 'Stream interrupted');
  }
}
