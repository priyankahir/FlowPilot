import { z } from "zod";

export const markSchema = z.object({ isDone: z.boolean() });

export type MarkInput = z.infer<typeof markSchema>;
