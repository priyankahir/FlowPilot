import { findPage, type Page, type PageQuery } from "../../utils/pagination.js";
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
type AdminPayment = PublicPayment & { user: Person };

export async function listAllAudits(
  filter: AuditFilter,
  query: PageQuery,
): Promise<Page<AdminAudit>> {
  const page = await findPage(AuditRunModel, filter, query);
  const [personOf, websites] = await Promise.all([
    findPeople(page.results.map(({ userId }) => userId)),
    WebsiteModel.find({
      _id: { $in: page.results.map(({ websiteId }) => websiteId) },
    }).select("name url"),
  ]);
  const results = page.results.map((run) => {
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
  return { ...page, results };
}

export async function listAllPayments(
  filter: PaymentFilter,
  query: PageQuery,
): Promise<Page<AdminPayment>> {
  const page = await findPage(PaymentModel, filter, query);
  const personOf = await findPeople(page.results.map(({ userId }) => userId));
  const results = page.results.map((payment) => ({
    ...toPublicPayment(payment),
    user: personOf(payment.userId),
  }));
  return { ...page, results };
}
