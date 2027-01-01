import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateIdParam } from "../../middleware/validateIdParam.js";
import * as controller from "./audit.controller.js";

export const auditRoutes = Router()
  .param("auditId", validateIdParam)
  .use(authenticate)
  .get("/:auditId", controller.getAudit);
