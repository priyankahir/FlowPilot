import type { ClientSession } from "mongoose";
import { deleteConversations } from "../assistant/delete-conversations.js";
import { deleteRecommendations } from "../recommendations/start-recommendations.js";
import { AuditReportModel } from "./audit-report.model.js";
import { AuditRunModel } from "./audit-run.model.js";

/** A worker that is busy with one of these runs finds it gone and saves nothing. */
export async function deleteAudits(
  websiteId: string,
  session: ClientSession,
): Promise<void> {
  await AuditRunModel.deleteMany({ websiteId }, { session });
  await AuditReportModel.deleteMany({ websiteId }, { session });
  await deleteRecommendations(websiteId, session);
  await deleteConversations(websiteId, session);
}
