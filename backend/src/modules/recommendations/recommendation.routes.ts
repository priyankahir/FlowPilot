import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateIdParam } from "../../middleware/validateIdParam.js";
import { validateBody } from "../../middleware/validateRequest.js";
import * as controller from "./recommendation.controller.js";
import { markSchema } from "./recommendation.validation.js";

export const recommendationRoutes = Router()
  .param("auditId", validateIdParam)
  .param("itemId", validateIdParam)
  .use(authenticate)
  .get("/:auditId", controller.getRecommendations)
  .post("/:auditId", controller.requestRecommendations)
  .post("/:auditId/rewrite", controller.rewriteRecommendations)
  .patch(
    "/:auditId/items/:itemId",
    validateBody(markSchema),
    controller.markRecommendation,
  );
