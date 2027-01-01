import { Router } from "express";
import { authenticate, requireAdmin } from "../../middleware/authenticate.js";
import { validateIdParam } from "../../middleware/validateIdParam.js";
import { validateBody } from "../../middleware/validateRequest.js";
import * as controller from "./admin.controller.js";
import {
  changePlanSchema,
  changeWebsiteSchema,
  inviteUserSchema,
  updateUserSchema,
} from "./admin.validation.js";

export const adminRoutes = Router()
  .param("userId", validateIdParam)
  .param("websiteId", validateIdParam)
  .use(authenticate, requireAdmin)
  .get("/stats", controller.getStats)
  .get("/users", controller.listUsers)
  .post("/users", validateBody(inviteUserSchema), controller.inviteUser)
  .get("/users/:userId", controller.getUser)
  .patch(
    "/users/:userId",
    validateBody(updateUserSchema),
    controller.updateUser,
  )
  .get("/users/:userId/websites", controller.listUserWebsites)
  .get("/users/:userId/payments", controller.listUserPayments)
  .get("/users/:userId/sessions", controller.listUserSessions)
  .put(
    "/users/:userId/plan",
    validateBody(changePlanSchema),
    controller.changePlan,
  )
  .post("/users/:userId/invitation", controller.renewInvitation)
  .post("/users/:userId/sign-out", controller.signOutUser)
  .get("/websites", controller.listWebsites)
  .patch(
    "/websites/:websiteId",
    validateBody(changeWebsiteSchema),
    controller.changeWebsite,
  )
  .post("/websites/:websiteId/audits", controller.auditWebsite)
  .get("/audits", controller.listAudits)
  .get("/payments", controller.listPayments)
  .get("/activity", controller.listActivity);
