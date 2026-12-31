import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateBody } from "../../middleware/validateRequest.js";
import { getMe, updateMe } from "./user.controller.js";
import { updateProfileSchema } from "./user.validation.js";

export const userRoutes = Router()
  .use(authenticate)
  .get("/me", getMe)
  .patch("/me", validateBody(updateProfileSchema), updateMe);
