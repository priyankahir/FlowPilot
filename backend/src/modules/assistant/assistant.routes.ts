import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateIdParam } from "../../middleware/validateIdParam.js";
import { validateBody } from "../../middleware/validateRequest.js";
import * as controller from "./assistant.controller.js";
import { questionSchema } from "./assistant.validation.js";

export const assistantRoutes = Router()
  .param("auditId", validateIdParam)
  .use(authenticate)
  .get("/:auditId", controller.getConversation)
  .delete("/:auditId", controller.clearConversation)
  .post(
    "/:auditId/questions",
    validateBody(questionSchema),
    controller.askQuestion,
  );
