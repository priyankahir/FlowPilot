import { cookies } from "next/headers";

export const SESSION_COOKIE = "fp_access";

/** Whether there is a session worth asking the API about. Only the API knows if it is valid. */
export const hasSession = async (): Promise<boolean> =>
  (await cookies()).has(SESSION_COOKIE);
