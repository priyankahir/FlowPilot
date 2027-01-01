import AuditDetails from "@/features/audits/AuditDetails";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Audit report" };

const AuditPage = async ({
  params,
}: PageProps<"/dashboard/websites/[websiteId]/audits/[auditId]">) => (
  <AuditDetails auditId={(await params).auditId} />
);

export default AuditPage;
