import { Card, CardHeader } from "@/components/ui/card";
import PagedList, { type PagedListProps } from "./PagedList";

type PagedCardProps<TItem> = PagedListProps<TItem> & { title: string };

const PagedCard = <TItem,>({ title, ...list }: PagedCardProps<TItem>) => (
  <Card className="overflow-hidden p-0">
    <CardHeader title={title} className="p-(--card-padding) pb-4" />
    <PagedList {...list} />
  </Card>
);

export default PagedCard;
