import type { RequestHandler } from "express";
import { successBody } from "../../utils/apiResponse.js";
import { getHealthReport } from "./health.service.js";

export const getHealth: RequestHandler = async (_req, res) => {
  const report = await getHealthReport();
  res
    .status(report.status === "ok" ? 200 : 503)
    .set("Cache-Control", "no-store")
    .json(successBody(report));
};
