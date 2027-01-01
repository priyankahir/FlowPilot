"use client";

import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatPrice } from "@/lib/format";
import type { Stats } from "./admin.service";
import TrendChart from "./TrendChart";

/** In minor units, so that no step of the axis has decimals. */
const MONEY_UNIT = 100;

const GrowthCard = ({ days, currency }: Pick<Stats, "days" | "currency">) => {
  const dates = days.map(({ date }) => date);
  return (
    <Card className="p-0">
      <Tabs defaultValue="revenue">
        <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-(--border-muted) pr-(--card-padding)">
          <TabsList aria-label="What the chart shows">
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="users">New users</TabsTrigger>
          </TabsList>
          <p className="text-xs text-(--text-secondary) @max-md/main:hidden">
            Last {days.length} days
          </p>
        </div>
        <div className="p-(--card-padding) pt-1">
          <TabsContent value="revenue">
            <TrendChart
              label="Revenue"
              dates={dates}
              values={days.map(({ revenue }) => revenue)}
              unit={MONEY_UNIT}
              format={(amount) => formatPrice(amount, currency)}
            />
          </TabsContent>
          <TabsContent value="users">
            <TrendChart
              label="New users"
              dates={dates}
              values={days.map(({ newUsers }) => newUsers)}
            />
          </TabsContent>
        </div>
      </Tabs>
    </Card>
  );
};

export default GrowthCard;
