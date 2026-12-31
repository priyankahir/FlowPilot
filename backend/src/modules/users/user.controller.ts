import type { RequestHandler } from "express";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import { getCurrentUser, updateProfile } from "./user.service.js";
import type { UpdateProfileInput } from "./user.validation.js";

export const getMe: RequestHandler = async (req, res) => {
  res.json(successBody(await getCurrentUser(getAuth(req).userId)));
};

export const updateMe: RequestHandler = async (req, res) => {
  const user = await updateProfile(
    getAuth(req).userId,
    req.body as UpdateProfileInput,
  );
  res.json(successBody(user, "Profile updated"));
};
