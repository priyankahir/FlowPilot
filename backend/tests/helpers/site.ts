import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll } from "vitest";

type Answer = {
  status?: number;
  headers?: Record<string, string>;
  body?: string | Buffer;
  delayMs?: number;
};
export type Routes = Record<string, string | Answer>;

/**
 * A small website on this computer. The guard has to be replaced in the same test
 * file, because it refuses such an address, which is its purpose.
 */
export function useSite() {
  let server: Server;
  let routes: Routes = {};
  const requests: string[] = [];

  const answer: RequestListener = (req, res) => {
    const path = req.url ?? "/";
    requests.push(path);
    const route = routes[path];
    const { status, headers, body, delayMs }: Answer =
      route === undefined
        ? { status: 404 }
        : typeof route === "string"
          ? { body: route }
          : route;
    setTimeout(() => {
      res.writeHead(status ?? 200, { "Content-Type": "text/html", ...headers });
      res.end(body);
    }, delayMs ?? 0);
  };

  beforeAll(async () => {
    server = createServer(answer);
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
  });
  afterAll(() => {
    server.closeAllConnections();
    server.close();
  });

  return {
    requests,
    serve: (next: Routes) => {
      routes = next;
      requests.length = 0;
    },
    url: (path = "") =>
      `http://site.test:${(server.address() as AddressInfo).port}${path}`,
  };
}

/** For vi.mock: every name leads to this computer. */
export const openGuard = {
  isPublicAddress: () => true,
  assertAllowedUrl: () => undefined,
  lookupPublicAddress: (
    _hostname: string,
    options: { all?: boolean },
    callback: (error: null, address: unknown, family?: number) => void,
  ) =>
    options.all
      ? callback(null, [{ address: "127.0.0.1", family: 4 }])
      : callback(null, "127.0.0.1", 4),
};
