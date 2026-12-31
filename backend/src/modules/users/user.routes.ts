import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { getMe } from "./user.controller.js";

export const userRoutes = Router().get("/me", authenticate, getMe);
