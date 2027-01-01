import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateIdParam } from "../../middleware/validateIdParam.js";
import { validateBody } from "../../middleware/validateRequest.js";
import * as auditController from "../audits/audit.controller.js";
import * as controller from "./website.controller.js";
import { addWebsiteSchema, updateWebsiteSchema } from "./website.validation.js";

export const websiteRoutes = Router()
  .param("websiteId", validateIdParam)
  .use(authenticate)
  .get("/", controller.listWebsites)
  .post("/", validateBody(addWebsiteSchema), controller.addWebsite)
  .get("/:websiteId", controller.getWebsite)
  .patch(
    "/:websiteId",
    validateBody(updateWebsiteSchema),
    controller.updateWebsite,
  )
  .delete("/:websiteId", controller.deleteWebsite)
  .get("/:websiteId/audits", auditController.listAudits)
  .post("/:websiteId/audits", auditController.requestAudit);
