import type { RequestHandler } from "express";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import { parsePageQuery } from "../../utils/pagination.js";
import { listPayments as readPayments } from "../payments/payment.service.js";
import { readWebsites } from "../websites/website.service.js";
import { listActions } from "./admin-action.service.js";
import {
  type ChangePlanInput,
  type ChangeWebsiteInput,
  type InviteUserInput,
  parseActivityFilter,
  parseAuditFilter,
  parsePaymentFilter,
  parseUserFilter,
  parseWebsiteFilter,
  type UpdateUserInput,
} from "./admin.validation.js";
import * as changeUserService from "./change-user.service.js";
import * as invitationService from "./invitation.service.js";
import * as recordsService from "./records.service.js";
import * as statsService from "./stats.service.js";
import * as userAdminService from "./user-admin.service.js";
import * as websiteAdminService from "./website-admin.service.js";

type UserHandler = RequestHandler<{ userId: string }>;
type WebsiteHandler = RequestHandler<{ websiteId: string }>;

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

export const inviteUser: RequestHandler = async (req, res) => {
  const invitation = await invitationService.inviteUser(
    getAuth(req).userId,
    req.body as InviteUserInput,
  );
  res.status(201).json(successBody(invitation, "User created"));
};

export const renewInvitation: UserHandler = async (req, res) => {
  const invitation = await invitationService.renewInvitation(
    getAuth(req).userId,
    req.params.userId,
  );
  res.status(201).json(successBody(invitation, "Invitation created"));
};

export const getUser: UserHandler = async (req, res) => {
  res.json(successBody(await userAdminService.getUser(req.params.userId)));
};

export const updateUser: UserHandler = async (req, res) => {
  const { userId } = req.params;
  await changeUserService.updateUser(
    getAuth(req).userId,
    userId,
    req.body as UpdateUserInput,
  );
  const user = await userAdminService.getUser(userId);
  res.json(successBody(user, "User updated"));
};

export const changePlan: UserHandler = async (req, res) => {
  const { userId } = req.params;
  await changeUserService.changePlan(
    getAuth(req).userId,
    userId,
    req.body as ChangePlanInput,
  );
  const user = await userAdminService.getUser(userId);
  res.json(successBody(user, "Plan changed"));
};

export const signOutUser: UserHandler = async (req, res) => {
  await changeUserService.signOutUser(getAuth(req).userId, req.params.userId);
  res.json(successBody(null, "User signed out"));
};

export const listUserSessions: UserHandler = async (req, res) => {
  res.json(successBody(await userAdminService.listSessions(req.params.userId)));
};

export const listUserWebsites: UserHandler = async (req, res) => {
  const page = await readWebsites(req.params.userId, parsePageQuery(req.query));
  res.json(successBody(page));
};

export const listUserPayments: UserHandler = async (req, res) => {
  const page = await readPayments(req.params.userId, parsePageQuery(req.query));
  res.json(successBody(page));
};

export const listWebsites: RequestHandler = async (req, res) => {
  const page = await websiteAdminService.listAllWebsites(
    parseWebsiteFilter(req.query),
    parsePageQuery(req.query),
  );
  res.json(successBody(page));
};

export const changeWebsite: WebsiteHandler = async (req, res) => {
  const website = await websiteAdminService.changeWebsite(
    getAuth(req).userId,
    req.params.websiteId,
    req.body as ChangeWebsiteInput,
  );
  res.json(successBody(website, "Website updated"));
};

export const auditWebsite: WebsiteHandler = async (req, res) => {
  const run = await websiteAdminService.auditWebsite(
    getAuth(req).userId,
    req.params.websiteId,
  );
  res.status(202).json(successBody(run, "Audit started"));
};

export const listAudits: RequestHandler = async (req, res) => {
  const page = await recordsService.listAllAudits(
    parseAuditFilter(req.query),
    parsePageQuery(req.query),
  );
  res.json(successBody(page));
};

export const listPayments: RequestHandler = async (req, res) => {
  const page = await recordsService.listAllPayments(
    parsePaymentFilter(req.query),
    parsePageQuery(req.query),
  );
  res.json(successBody(page));
};

export const listActivity: RequestHandler = async (req, res) => {
  const page = await listActions(
    parseActivityFilter(req.query),
    parsePageQuery(req.query),
  );
  res.json(successBody(page));
};
