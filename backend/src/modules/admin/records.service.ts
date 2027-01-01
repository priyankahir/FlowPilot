import { type Page, type PageQuery, toPage } from "../../utils/pagination.js";
import { AuditRunModel } from "../audits/audit-run.model.js";
import { type PublicRun, toPublicRun } from "../audits/audit.service.js";
import { PaymentModel } from "../payments/payment.model.js";
import {
  type PublicPayment,
  toPublicPayment,
} from "../payments/payment.service.js";
import { WebsiteModel } from "../websites/website.model.js";
import type { AuditFilter, PaymentFilter } from "./admin.validation.js";
import { findPeople, type Person } from "./find-people.js";

export type AdminAudit = PublicRun & {
  website: { name: string; url: string };
  user: Person;
};
export type AdminPayment = PublicPayment & { user: Person };

/** Audits of everybody, without their reports. */
export async function listAllAudits(
  filter: AuditFilter,
  query: PageQuery,
): Promise<Page<AdminAudit>> {
  const [runs, total] = await Promise.all([
    AuditRunModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    AuditRunModel.countDocuments(filter),
  ]);
  const [personOf, websites] = await Promise.all([
    findPeople(runs.map(({ userId }) => userId)),
    WebsiteModel.find({
      _id: { $in: runs.map(({ websiteId }) => websiteId) },
    }).select("name url"),
  ]);
  const results = runs.map((run) => {
    const website = websites.find(({ _id }) => _id.equals(run.websiteId));
    return {
      ...toPublicRun(run),
      website: {
        name: website?.name ?? "Deleted website",
        url: website?.url ?? "",
      },
      user: personOf(run.userId),
    };
  });
  return toPage(results, total, query);
}

export async function listAllPayments(
  filter: PaymentFilter,
  query: PageQuery,
): Promise<Page<AdminPayment>> {
  const [payments, total] = await Promise.all([
    PaymentModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize),
    PaymentModel.countDocuments(filter),
  ]);
  const personOf = await findPeople(payments.map(({ userId }) => userId));
  const results = payments.map((payment) => ({
    ...toPublicPayment(payment),
    user: personOf(payment.userId),
  }));
  return toPage(results, total, query);
}
