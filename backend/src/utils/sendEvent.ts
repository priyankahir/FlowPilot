import type { Response } from "express";

/**
 * Sends one server-sent event. The first one starts the answer. If the browser is gone,
 * the event is dropped and the work behind it goes on.
 */
export function sendEvent(res: Response, event: object): void {
  if (!res.headersSent) {
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      // Next.js would compress the answer otherwise, and hold it back until it is complete.
      "Cache-Control": "no-cache, no-transform",
      // The same for nginx, which many hosts use.
      "X-Accel-Buffering": "no",
    });
  }
  if (!res.destroyed) res.write(`data: ${JSON.stringify(event)}\n\n`);
}
