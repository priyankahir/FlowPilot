import { z } from "zod";

export const MAX_QUESTION_LENGTH = 500;

export const questionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "Write a question")
    .max(MAX_QUESTION_LENGTH, `Use at most ${MAX_QUESTION_LENGTH} characters`),
});

export type QuestionInput = z.infer<typeof questionSchema>;
