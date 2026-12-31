import { z } from "zod";

/** Business is missing because nothing is above it to move down from. */
export const downgradeSchema = z.object({ plan: z.enum(["free", "pro"]) });

export type DowngradeInput = z.infer<typeof downgradeSchema>;
