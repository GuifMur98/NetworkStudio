export interface SseStreamMeta {
  provider?: string;
  model?: string;
}

/**
 * Reads an SSE (`text/event-stream`) or JSON fallback AI tutor response,
 * invoking `onDelta` progressively as chunks arrive.
 */
export async function consumeAiTutorResponse(
  res: Response,
  fallbackErrorText: string,
  onDelta: (accumulated: string, meta: SseStreamMeta, isFirstChunk: boolean) => void
): Promise<{ content: string; provider?: string; model?: string; streamed: boolean }> {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/event-stream") && res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let accumulated = "";
    let providerName = "";
    let modelName = "";
    let inserted = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        try {
          const evt = JSON.parse(line.slice(5).trim());
          if (evt.provider) providerName = evt.provider;
          if (evt.model) modelName = evt.model;
          if (evt.delta) {
            accumulated += evt.delta;
            onDelta(
              accumulated,
              {
                provider: providerName || undefined,
                model: modelName || undefined,
              },
              !inserted
            );
            inserted = true;
          }
        } catch {
          // Ignore partial SSE JSON chunk
        }
      }
    }

    return {
      content: accumulated || fallbackErrorText,
      provider: providerName || undefined,
      model: modelName || undefined,
      streamed: inserted,
    };
  }

  const data = await res.json();
  return {
    content: data.reply || fallbackErrorText,
    provider: data.provider,
    model: data.model,
    streamed: false,
  };
}
