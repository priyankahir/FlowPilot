import { Router } from "express";
import { authenticate, requireAdmin } from "../../middleware/authenticate.js";
import { validateIdParam } from "../../middleware/validateIdParam.js";
import { validateBody } from "../../middleware/validateRequest.js";
import * as controller from "./admin.controller.js";
import { updateUserSchema } from "./admin.validation.js";

export const adminRoutes = Router()
  .param("userId", validateIdParam)
  .use(authenticate, requireAdmin)
  .get("/stats", controller.getStats)
  .get("/users", controller.listUsers)
  .get("/users/:userId", controller.getUser)
  .patch(
    "/users/:userId",
    validateBody(updateUserSchema),
    controller.updateUser,
  )
  .get("/users/:userId/websites", controller.listUserWebsites)
  .get("/users/:userId/payments", controller.listUserPayments);
