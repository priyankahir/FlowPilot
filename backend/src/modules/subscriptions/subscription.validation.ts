import { z } from "zod";

export const downgradeSchema = z.object({ plan: z.enum(["free", "pro"]) });

export type DowngradeInput = z.infer<typeof downgradeSchema>;
