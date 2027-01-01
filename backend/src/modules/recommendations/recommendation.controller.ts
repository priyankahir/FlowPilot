import type { RequestHandler } from "express";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import * as recommendationService from "./recommendation.service.js";
import type { MarkInput } from "./recommendation.validation.js";

type AuditHandler = RequestHandler<{ auditId: string }>;

export const getRecommendations: AuditHandler = async (req, res) => {
  const recommendations = await recommendationService.getRecommendations(
    getAuth(req).userId,
    req.params.auditId,
  );
  res.json(successBody(recommendations));
};

/** 202: the AI is asked by the worker. */
export const requestRecommendations: AuditHandler = async (req, res) => {
  const recommendations = await recommendationService.requestRecommendations(
    getAuth(req).userId,
    req.params.auditId,
  );
  res.status(202).json(successBody(recommendations, "Recommendations started"));
};

export const rewriteRecommendations: AuditHandler = async (req, res) => {
  const recommendations = await recommendationService.rewriteRecommendations(
    getAuth(req).userId,
    req.params.auditId,
  );
  res.status(202).json(successBody(recommendations, "Rewriting started"));
};

export const markRecommendation: RequestHandler<
  { auditId: string; itemId: string },
  unknown,
  MarkInput
> = async (req, res) => {
  const recommendations = await recommendationService.markRecommendation(
    getAuth(req).userId,
    req.params.auditId,
    req.params.itemId,
    req.body.isDone,
  );
  res.json(successBody(recommendations, "Recommendation updated"));
};
