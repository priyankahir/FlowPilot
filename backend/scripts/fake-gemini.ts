import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

const FIRST_HALF = '{"answer":"Start with the **description** ';
const SECOND_HALF =
  'of the home page.","checks":["meta-description"],"followUps":["What is a description?"]}';
/** Long enough to see in the browser that the first half is there already. */
const PAUSE_MS = 2_000;

const toEvent = (text: string, finishReason?: "STOP") =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason }] })}\r\n\r\n`;

/**
 * Stands in for Gemini in the browser tests, so that they need no key and always get the
 * same answer, in two halves. Returns its address.
 */
export async function startFakeGemini(): Promise<string> {
  const server = createServer((req, res) => {
    if (!req.url?.includes(":streamGenerateContent")) {
      res.writeHead(400).end();
      return;
    }
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.write(toEvent(FIRST_HALF));
    setTimeout(() => res.end(toEvent(SECOND_HALF, "STOP")), PAUSE_MS);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
