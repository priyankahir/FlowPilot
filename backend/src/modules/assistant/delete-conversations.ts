import type { ClientSession } from "mongoose";
import { AssistantQuestionModel } from "./assistant-question.model.js";

export async function deleteConversations(
  websiteId: string,
  session: ClientSession,
): Promise<void> {
  await AssistantQuestionModel.deleteMany({ websiteId }, { session });
}
