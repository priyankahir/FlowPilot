import type { RequestHandler } from "express";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import { getCurrentUser } from "./user.service.js";

export const getMe: RequestHandler = async (req, res) => {
  res.json(successBody(await getCurrentUser(getAuth(req).userId)));
};
