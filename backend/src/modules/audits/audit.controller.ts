import type { RequestHandler } from "express";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import { parsePageQuery } from "../../utils/pagination.js";
import * as auditService from "./audit.service.js";

type WebsiteHandler = RequestHandler<{ websiteId: string }>;

/** 202: the audit itself happens in the worker. */
export const requestAudit: WebsiteHandler = async (req, res) => {
  const run = await auditService.requestAudit(
    getAuth(req).userId,
    req.params.websiteId,
  );
  res.status(202).json(successBody(run, "Audit started"));
};

export const listAudits: WebsiteHandler = async (req, res) => {
  const page = await auditService.listAudits(
    getAuth(req).userId,
    req.params.websiteId,
    parsePageQuery(req.query),
  );
  res.json(successBody(page));
};

export const getAudit: RequestHandler<{ auditId: string }> = async (
  req,
  res,
) => {
  const audit = await auditService.getAudit(
    getAuth(req).userId,
    req.params.auditId,
  );
  res.json(successBody(audit));
};
