import http from "node:http";
import https from "node:https";
import type { Readable } from "node:stream";
import axios, { type AxiosResponse } from "axios";
import { env } from "../../../config/env.js";
import { AuditError } from "./audit-error.js";
import { assertAllowedUrl, lookupPublicAddress } from "./network-guard.js";

/** The name that website owners use in robots.txt. */
export const BOT_NAME = "FlowPilotBot";

const REQUEST_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 5;

export type Resource = {
  /** Where the redirects ended. */
  url: URL;
  status: number;
  contentType: string;
  body: Buffer;
  /** After decompression. At the limit, the rest was not read. */
  sizeBytes: number;
  /** Until the first byte, including the connection, for the last address. */
  responseTimeMs: number;
};

const client = axios.create({
  httpAgent: new http.Agent({ lookup: lookupPublicAddress }),
  httpsAgent: new https.Agent({ lookup: lookupPublicAddress }),
  // A proxy from the environment would look up the address itself.
  proxy: false,
  // Redirects are followed below, where each destination is checked.
  maxRedirects: 0,
  validateStatus: null,
  responseType: "stream",
  headers: {
    "User-Agent": `${BOT_NAME}/1.0 (+${env.FRONTEND_ORIGIN})`,
    Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
  },
});

async function readUpTo(stream: Readable, maxBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream as AsyncIterable<Buffer>) {
    chunks.push(chunk);
    size += chunk.length;
    // Leaving the loop closes the connection.
    if (size >= maxBytes) break;
  }
  return Buffer.concat(chunks).subarray(0, maxBytes);
}

const TLS_ERROR =
  /^(ERR_TLS_|ERR_SSL_|CERT_|UNABLE_TO_|DEPTH_ZERO|SELF_SIGNED)/;

function toAuditError(error: unknown, hostname: string): AuditError {
  const source = axios.isAxiosError(error) && error.cause ? error.cause : error;
  if (source instanceof AuditError) return source;
  const code = (error as { code?: string }).code ?? "";

  if (code === "ENOTFOUND") {
    return new AuditError(`The address ${hostname} does not exist.`, false);
  }
  if (TLS_ERROR.test(code)) {
    return new AuditError(
      `The security certificate of ${hostname} is not valid.`,
      false,
    );
  }
  if (["ERR_CANCELED", "ETIMEDOUT", "ECONNABORTED"].includes(code)) {
    return new AuditError(`${hostname} took too long to answer.`, true);
  }
  return new AuditError(`${hostname} could not be reached.`, true);
}

/** Loads a public address. Any HTTP status is an answer; only no answer is an error. */
export async function fetchResource(
  address: URL,
  { maxBytes, signal }: { maxBytes: number; signal: AbortSignal },
): Promise<Resource> {
  let url = address;
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    assertAllowedUrl(url);
    try {
      const startedAt = performance.now();
      const response: AxiosResponse<Readable> = await client.get(url.href, {
        signal: AbortSignal.any([
          signal,
          AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        ]),
      });
      const responseTimeMs = Math.round(performance.now() - startedAt);
      const location = response.headers.location as string | undefined;

      if (response.status >= 300 && response.status < 400 && location) {
        response.data.destroy();
        const target = URL.parse(location, url.href);
        if (!target) break;
        url = target;
        continue;
      }

      const body = await readUpTo(response.data, maxBytes);
      return {
        url,
        status: response.status,
        contentType: String(response.headers["content-type"] ?? ""),
        body,
        sizeBytes: body.length,
        responseTimeMs,
      };
    } catch (error) {
      throw toAuditError(error, url.hostname);
    }
  }
  throw new AuditError(
    `${address.hostname} redirects too often or to an address that does not work.`,
    false,
  );
}
