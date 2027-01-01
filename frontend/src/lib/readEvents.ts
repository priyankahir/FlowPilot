const PREFIX = "data: ";

/** The events of an answer that the API is still writing. Each one is a JSON value. */
export async function* readEvents<T>(
  stream: ReadableStream<BufferSource>,
): AsyncGenerator<T> {
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    const events = (rest + value).split("\n\n");
    rest = events.pop() ?? "";
    for (const event of events) {
      yield JSON.parse(event.slice(PREFIX.length)) as T;
    }
  }
}
