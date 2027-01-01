import { apiClient } from "@/lib/apiClient";
import { getApiErrorCode } from "@/lib/apiError";
import { readEvents } from "@/lib/readEvents";
import type { ApiErrorResponse, ApiResponse } from "@/types/api.types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

export const MAX_QUESTION_LENGTH = 500;

export type Question = {
  id: string;
  question: string;
  answer: string;
  checks: string[];
  followUps: string[];
};

export type Conversation = {
  availability: "available" | "not_in_plan" | "not_configured";
  questionsPerDay: number;
  questionsLeft: number;
  resetsAt: string;
  hasPreviousAudit: boolean;
  questions: Question[];
};

type AnsweredQuestion = { question: Question; questionsLeft: number };

type AnswerEvent =
  | { type: "text"; text: string }
  | ({ type: "done" } & AnsweredQuestion)
  | ({ type: "error" } & ApiErrorResponse);

/** The question that is being answered, until the API has saved it. */
const NEW_ID = "new";

/** These change what the user can do at all, so the panel has to show something else. */
const LIMIT_CODES = ["QUESTION_LIMIT_REACHED", "PLAN_LIMIT_REACHED"];

const getKey = (auditId: string) => ["assistant", auditId];
const getPath = (auditId: string) =>
  `/assistant/${encodeURIComponent(auditId)}`;

export const useConversation = (auditId: string) =>
  useQuery({
    queryKey: getKey(auditId),
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<ApiResponse<Conversation>>(getPath(auditId), {
          signal,
        })
      ).data.data,
    // Loading it again would remove an answer that is still being written.
    staleTime: Infinity,
  });

async function streamAnswer(
  auditId: string,
  question: string,
  onAnswer: (answer: string) => void,
): Promise<AnsweredQuestion> {
  const response = await apiClient.post<ReadableStream<BufferSource>>(
    `${getPath(auditId)}/questions`,
    { question },
    { adapter: "fetch", responseType: "stream" },
  );
  for await (const event of readEvents<AnswerEvent>(response.data)) {
    if (event.type === "done") return event;
    if (event.type === "error") {
      // Like an error with a status, so that it is shown in the same way.
      throw new AxiosError(event.message, event.code, undefined, undefined, {
        ...response,
        data: event,
      });
    }
    onAnswer(event.text);
  }
  throw new Error("The answer broke off");
}

export const useAskQuestion = (auditId: string) => {
  const queryClient = useQueryClient();
  const queryKey = getKey(auditId);

  const update = (change: (data: Conversation) => Partial<Conversation>) =>
    queryClient.setQueryData<Conversation>(
      queryKey,
      (data) => data && { ...data, ...change(data) },
    );
  const replaceNew = (questions: Question[], change: Partial<Question>) =>
    questions.map((entry) =>
      entry.id === NEW_ID ? { ...entry, ...change } : entry,
    );

  return useMutation({
    mutationFn: (question: string) =>
      streamAnswer(auditId, question, (answer) =>
        update(({ questions }) => ({
          questions: replaceNew(questions, { answer }),
        })),
      ),
    onMutate: (question) => {
      const entry = { question, answer: "", checks: [], followUps: [] };
      update(({ questions }) => ({
        questions: [
          ...questions.filter(({ id }) => id !== NEW_ID),
          { id: NEW_ID, ...entry },
        ],
      }));
    },
    onSuccess: ({ question, questionsLeft }) => {
      update(({ questions }) => ({
        questionsLeft,
        questions: replaceNew(questions, question),
      }));
    },
    onError: (error) => {
      if (LIMIT_CODES.includes(getApiErrorCode(error) ?? "")) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
};

export const useClearConversation = (auditId: string) => {
  const queryClient = useQueryClient();
  const queryKey = getKey(auditId);
  return useMutation({
    mutationFn: () => apiClient.delete(getPath(auditId)),
    onSuccess: () =>
      queryClient.setQueryData<Conversation>(
        queryKey,
        (data) => data && { ...data, questions: [] },
      ),
  });
};
