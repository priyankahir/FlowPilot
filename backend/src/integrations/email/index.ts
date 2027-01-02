import { env } from "../../config/env.js";
import { createBrevoSender, type SendEmail } from "./brevo-sender.js";

const { BREVO_API_KEY: apiKey, EMAIL_FROM: from } = env;

/** Undefined without a provider. Then no email is sent. */
export const sendEmail: SendEmail | undefined =
  apiKey && from ? createBrevoSender(apiKey, from) : undefined;
