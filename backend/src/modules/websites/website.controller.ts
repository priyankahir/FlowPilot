import type { RequestHandler } from "express";
import { getAuth } from "../../middleware/authenticate.js";
import { successBody } from "../../utils/apiResponse.js";
import { parsePageQuery } from "../../utils/pagination.js";
import * as websiteService from "./website.service.js";
import type {
  AddWebsiteInput,
  UpdateWebsiteInput,
} from "./website.validation.js";

type WebsiteHandler = RequestHandler<{ websiteId: string }>;

export const listWebsites: RequestHandler = async (req, res) => {
  const page = await websiteService.listWebsites(
    getAuth(req).userId,
    parsePageQuery(req.query),
  );
  res.json(successBody(page));
};

export const addWebsite: RequestHandler = async (req, res) => {
  const website = await websiteService.addWebsite(
    getAuth(req).userId,
    req.body as AddWebsiteInput,
  );
  res.status(201).json(successBody(website, "Website added"));
};

export const getWebsite: WebsiteHandler = async (req, res) => {
  const website = await websiteService.getWebsite(
    getAuth(req).userId,
    req.params.websiteId,
  );
  res.json(successBody(website));
};

export const updateWebsite: WebsiteHandler = async (req, res) => {
  const website = await websiteService.updateWebsite(
    getAuth(req).userId,
    req.params.websiteId,
    req.body as UpdateWebsiteInput,
  );
  res.json(successBody(website, "Website updated"));
};

export const deleteWebsite: WebsiteHandler = async (req, res) => {
  await websiteService.deleteWebsite(getAuth(req).userId, req.params.websiteId);
  res.json(successBody(null, "Website deleted"));
};
