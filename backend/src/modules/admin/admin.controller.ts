import type { RequestHandler } from "express";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import { parsePageQuery } from "../../utils/pagination.js";
import { listPayments } from "../payments/payment.service.js";
import { readWebsites } from "../websites/website.service.js";
import { parseUserFilter, type UpdateUserInput } from "./admin.validation.js";
import * as statsService from "./stats.service.js";
import * as userAdminService from "./user-admin.service.js";

type UserHandler = RequestHandler<{ userId: string }>;

export const getStats: RequestHandler = async (_req, res) => {
  res.json(successBody(await statsService.getStats()));
};

export const listUsers: RequestHandler = async (req, res) => {
  const page = await userAdminService.listUsers(
    parseUserFilter(req.query),
    parsePageQuery(req.query),
  );
  res.json(successBody(page));
};

export const getUser: UserHandler = async (req, res) => {
  res.json(successBody(await userAdminService.getUser(req.params.userId)));
};

export const updateUser: UserHandler = async (req, res) => {
  const user = await userAdminService.updateUser(
    getAuth(req).userId,
    req.params.userId,
    req.body as UpdateUserInput,
  );
  res.json(successBody(user, "User updated"));
};

export const listUserWebsites: UserHandler = async (req, res) => {
  const page = await readWebsites(req.params.userId, parsePageQuery(req.query));
  res.json(successBody(page));
};

export const listUserPayments: UserHandler = async (req, res) => {
  const page = await listPayments(req.params.userId, parsePageQuery(req.query));
  res.json(successBody(page));
};
