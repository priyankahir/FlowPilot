"use client";

import { Detail, DetailList } from "@/components/common/DetailList";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { useSystemHealth } from "@/features/system-status/system-status.service";
import type { Stats } from "./admin.service";

const ServiceHealth = ({ queue, websites }: Stats) => {
  const { data, error } = useSystemHealth();
  const isUp = data?.database === "up";

  return (
    <Card className="space-y-4">
      <CardHeader
        title="Service"
        action={
          (data || error) && (
            <Badge variant={isUp ? "success" : "danger"} hasDot>
              {isUp ? "All systems working" : "Problem found"}
            </Badge>
          )
        }
      />
      <DetailList>
        <Detail label="Audits running">{queue.running}</Detail>
        <Detail label="Audits waiting">{queue.waiting}</Detail>
        <Detail label="Active websites">
          {websites.active} of {websites.total}
        </Detail>
      </DetailList>
    </Card>
  );
};

export default ServiceHealth;
