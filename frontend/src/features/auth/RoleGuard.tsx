"use client";

import { showToast } from "@/components/feedback/showToast";
import PageSkeleton from "@/components/layout/PageSkeleton";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSignedInUser } from "./CurrentUserProvider";
import { findClosedArea } from "./roleAreas";

type RoleGuardProps = { area: string; children: ReactNode };

/** Leads everybody else to their own pages. The API checks every request by itself. */
const RoleGuard = ({ area, children }: RoleGuardProps) => {
  const router = useRouter();
  const closedArea = findClosedArea(area, useSignedInUser().role);

  useEffect(() => {
    if (!closedArea) return;
    showToast("info", closedArea.reason);
    router.replace(closedArea.otherwise);
  }, [closedArea, router]);

  return closedArea ? <PageSkeleton /> : children;
};

export default RoleGuard;
