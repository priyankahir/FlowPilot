import type { HydratedDocument, Model, QueryFilter } from "mongoose";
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

/** The newest first. The id keeps the order the same when two have the same time. */
export async function findPage<T>(
  model: Model<T>,
  filter: QueryFilter<T>,
  query: PageQuery,
): Promise<Page<HydratedDocument<T>>> {
  const [results, total] = await Promise.all([
    model
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    model.countDocuments(filter),
  ]);
  return toPage(results, total, query);
}
