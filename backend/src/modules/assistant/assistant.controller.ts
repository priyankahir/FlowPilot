import type { RequestHandler } from "express";
import { getAuth } from "../../middleware/authenticate.js";
import { failureBody, successBody } from "../../utils/apiResponse.js";
import { AppError } from "../../utils/AppError.js";
import { sendEvent } from "../../utils/sendEvent.js";
import * as assistantService from "./assistant.service.js";
import type { QuestionInput } from "./assistant.validation.js";

type AuditHandler<Body = unknown> = RequestHandler<
  { auditId: string },
  unknown,
  Body
>;

export const getConversation: AuditHandler = async (req, res) => {
  const conversation = await assistantService.getConversation(
    getAuth(req).userId,
    req.params.auditId,
  );
  res.json(successBody(conversation));
};

export const clearConversation: AuditHandler = async (req, res) => {
  await assistantService.clearConversation(
    getAuth(req).userId,
    req.params.auditId,
  );
  res.json(successBody(null, "Conversation cleared"));
};

/** Sends the answer while it is being written, as events of the types text, done and error. */
export const askQuestion: AuditHandler<QuestionInput> = async (req, res) => {
  try {
    const answered = await assistantService.askQuestion(
      getAuth(req).userId,
      req.params.auditId,
      req.body.question,
      (text) => sendEvent(res, { type: "text", text }),
    );
    sendEvent(res, { type: "done", ...answered });
  } catch (error) {
    // Before the first text, an error can still have a status of its own.
    if (!res.headersSent || !(error instanceof AppError)) throw error;
    sendEvent(res, {
      type: "error",
      ...failureBody(error.code, error.message),
    });
  }
  res.end();
};
