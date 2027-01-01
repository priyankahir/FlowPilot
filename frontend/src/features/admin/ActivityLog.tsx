import PageHeading from "@/components/common/PageHeading";
import { Card } from "@/components/ui/card";
import ActivityList from "./ActivityList";

const ActivityLog = () => (
  <>
    <PageHeading
      title="Activity log"
      description="Who changed what, and when. Entries cannot be edited or deleted here."
    />
    <Card className="overflow-hidden p-0">
      <ActivityList />
    </Card>
  </>
);

export default ActivityLog;
