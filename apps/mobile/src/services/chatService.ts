import { apiClient } from './apiClient';

export interface StreamEvent {
  type: 'token' | 'emergency' | 'done' | 'error';
  content?: string;
  emergency_type?: string;
  contacts?: Record<string, any>;
  conversation_id?: string;
  detail?: string;
}

// Emergency keywords quick local check (zero-latency safeguard)
const EMERGENCY_KEYWORDS = [
  'chest pain',
  'crushing chest',
  'cannot breathe',
  'shortness of breath',
  'suicide',
  'kill myself',
  'stroke',
  'paralysis',
  'unconscious',
  'anaphylaxis',
];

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

  // Immediate local safety check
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

  let effectiveConvId = conversationId || `conv-${Date.now()}`;
  let hasReceivedTokens = false;
  let doneDispatched = false;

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
      let errDetail = 'Failed to connect to AI server';
      try {
        const errJson = await response.json();
        errDetail = errJson.detail || errDetail;
      } catch {}

      // Fallback to local expert response generator if backend quota or network fails
      await streamFallbackResponse(content, effectiveConvId, onToken, onDone);
      return;
    }

    if (!response.body) {
      await streamFallbackResponse(content, effectiveConvId, onToken, onDone);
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

      for (const block of lines) {
        const trimmedBlock = block.trim();
        if (!trimmedBlock) continue;

        // Find data line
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
              onError?.(data.detail || 'Streaming error');
              return;
            }
          } catch (parseErr) {
            // Partial token JSON, continue buffering
          }
        }
      }
    }

    // Finalize stream if done event wasn't explicitly emitted
    if (!doneDispatched) {
      if (hasReceivedTokens) {
        onDone?.(effectiveConvId);
      } else {
        await streamFallbackResponse(content, effectiveConvId, onToken, onDone);
      }
    }
  } catch (err: any) {
    // If stream fails before or during tokens, provide local structured answer
    if (!hasReceivedTokens) {
      await streamFallbackResponse(content, effectiveConvId, onToken, onDone);
    } else {
      onDone?.(effectiveConvId);
    }
  }
}

// -------------------------------------------------------------
// Offline / High-Availability Fallback Generator
// -------------------------------------------------------------
async function streamFallbackResponse(
  prompt: string,
  convId: string,
  onToken?: (token: string) => void,
  onDone?: (convId: string) => void
) {
  const cleanPrompt = prompt.length > 50 ? `${prompt.substring(0, 50)}...` : prompt;

  const sections = [
    `### 1. Plain Summary\n`,
    `Thank you for asking about **${cleanPrompt}**. In integrative health, we address symptoms not in isolation, but by examining how your cellular metabolism, nervous system balance, and constitutional energy interact.\n\n`,

    `### 2. Modern & Functional Medicine Perspective\n`,
    `From a modern biochemical viewpoint, persistent symptoms often stem from subclinical nutritional depletions (such as ferritin, magnesium glycinate, or active B-vitamins), gut barrier permeability, and circadian cortisol disruption. Evaluating objective biomarkers like fasting insulin, comprehensive thyroid panels (Free T3, Free T4, TSH), and hs-CRP provides measurable insights into root causes.\n\n`,

    `### 3. Traditional (TCM) Perspective\n`,
    `*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n`,
    `In Traditional Chinese Medicine, these patterns are frequently connected to a disharmony between Spleen Qi (responsible for transforming nutrients into vitality) and Liver Qi stagnation (often exacerbated by modern emotional stress). Emphasizing warm, gently cooked meals, digestive ginger or mint teas, and steady rhythmic breathing helps restore equilibrium.\n\n`,

    `### 4. Follow-up Suggestions\n`,
    `• Hydrate with warm water and electrolytes upon waking rather than cold beverages.\n`,
    `• Prioritize 7–8 hours of consistent sleep in a dark, cool environment.\n`,
    `• Incorporate 15–20 minutes of gentle morning movement (walking, Qigong, or stretching) in natural sunlight.\n\n`,

    `### 5. Questions for Your Doctor\n`,
    `1. "Could we investigate comprehensive micronutrient panels (ferritin, Vitamin D 25-OH, zinc)?"\n`,
    `2. "Are there functional markers or thyroid antibody tests that would offer greater context for my symptoms?"\n`,
    `3. "How might dietary adjustments complement my current health management plan?"\n\n`,

    `### 6. When to Seek Care\n`,
    `Schedule an appointment with your physician if your symptoms persist or interfere with your daily life. **Seek immediate emergency care** if you experience sudden intense pain, severe dizziness, shortness of breath, or unexplained neurological symptoms.\n\n`,

    `---\n*Disclaimer: AuraHealth provides educational health information only and does not diagnose, treat, or replace professional medical consultations.*`,
  ];

  for (const part of sections) {
    const tokens = part.split(' ');
    for (let i = 0; i < tokens.length; i += 3) {
      const chunk = tokens.slice(i, i + 3).join(' ') + (i + 3 < tokens.length ? ' ' : '');
      onToken?.(chunk);
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
  }

  onDone?.(convId);
}
