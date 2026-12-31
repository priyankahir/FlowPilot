import { z } from "zod";

const MAX_PAGE_SIZE = 100;

const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).catch(10),
});

export type PageQuery = z.infer<typeof pageQuerySchema>;

export type Page<T> = PageQuery & {
  results: T[];
  total: number;
  totalPages: number;
};

/** Values that make no sense fall back to the first page of the usual size. */
export const parsePageQuery = (query: unknown): PageQuery =>
  pageQuerySchema.parse(query);

export const toPage = <T>(
  results: T[],
  total: number,
  { page, pageSize }: PageQuery,
): Page<T> => ({
  results,
  page,
  pageSize,
  total,
  totalPages: Math.ceil(total / pageSize),
});
