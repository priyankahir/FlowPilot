import axios, { type AxiosError } from "axios";
import { z } from "zod";

const API_URL = "https://api.brevo.com/v3";
const TIMEOUT_MS = 10_000;
const SENDER_NAME = "FlowPilot";

export type Email = { to: string; subject: string; html: string };
export type SendEmail = (email: Email) => Promise<void>;

class EmailError extends Error {
  override name = "EmailError";
}

const errorSchema = z.object({ code: z.string(), message: z.string() });

/** Leaves the request out of the error, because it contains the key and the link. */
function toEmailError({ response, code }: AxiosError): EmailError {
  const details = errorSchema.safeParse(response?.data).data;
  return new EmailError(
    response
      ? `Status ${response.status}: ${details ? `${details.code}, ${details.message}` : "no details"}`
      : `No answer: ${code ?? "unknown"}`,
  );
}

/** Uses HTTPS, because free hosts often block the ports of SMTP. */
export const createBrevoSender =
  (apiKey: string, from: string, apiUrl = API_URL): SendEmail =>
  async ({ to, subject, html }) => {
    await axios
      .post(
        `${apiUrl}/smtp/email`,
        {
          sender: { name: SENDER_NAME, email: from },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        },
        { headers: { "api-key": apiKey }, timeout: TIMEOUT_MS },
      )
      .catch((error: AxiosError) => {
        throw toEmailError(error);
      });
  };
