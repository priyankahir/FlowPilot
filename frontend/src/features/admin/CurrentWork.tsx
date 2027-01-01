import { Detail, DetailList } from "@/components/common/DetailList";
import { Card, CardHeader } from "@/components/ui/card";
import type { Stats } from "./admin.service";

const CurrentWork = ({
  queue,
  websites,
}: Pick<Stats, "queue" | "websites">) => (
  <Card className="space-y-4">
    <CardHeader title="Right now" />
    <DetailList>
      <Detail label="Audits running">{queue.running}</Detail>
      <Detail label="Audits waiting">{queue.waiting}</Detail>
      <Detail label="Active websites">
        {websites.active} of {websites.total}
      </Detail>
    </DetailList>
  </Card>
);

export default CurrentWork;
