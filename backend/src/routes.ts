import { Router } from "express";
import { healthRoutes } from "./modules/health/health.routes.js";

/** Everything here is mounted under /api/v1. */
export const apiRoutes = Router().use("/health", healthRoutes);
