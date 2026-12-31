import { randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { createGlobalRateLimiter } from "./middleware/rateLimiter.js";
import { verifyOrigin } from "./middleware/verifyOrigin.js";
import { paymentWebhookRoutes } from "./modules/payments/payment.routes.js";
import { apiRoutes } from "./routes.js";

export function createApp(): Express {
  const app = express();

  app.set("trust proxy", env.TRUST_PROXY_HOPS);

  // No CORS headers: browsers reach the API same-origin through the Next.js rewrite.
  app.use(helmet());
  app.use(
    pinoHttp({
      logger,
      genReqId: (_req, res) => {
        const id = randomUUID();
        res.setHeader("X-Request-Id", id);
        return id;
      },
      // Headers and query strings are left out because they can carry credentials.
      serializers: {
        req: (req: { id: string; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          path: req.url.split("?")[0],
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use("/api", createGlobalRateLimiter());
  app.use("/api/v1/payments/webhook", paymentWebhookRoutes);
  app.use("/api", verifyOrigin);
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.use("/api/v1", apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
