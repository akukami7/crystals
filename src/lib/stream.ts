/**
 * Server-side helpers for turning an async iterable of string chunks (e.g. the
 * tokens produced by OpenAI's streaming chat completions) into a Web
 * `ReadableStream<Uint8Array>` that Next.js can return directly from a route
 * handler.
 */
export function createTextStream(
  source: AsyncIterable<string>,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of source) {
          if (chunk.length === 0) continue;
          controller.enqueue(encoder.encode(chunk));
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
}
