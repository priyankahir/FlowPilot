"use client";

import {
  FormControl,
  FormField,
  FormHint,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Select } from "@/components/ui/select";
import type { Plan } from "@/features/billing/billing.service";
import { formatInterval } from "@/lib/format";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

/** In minutes. The API accepts the same values. */
const AUDIT_INTERVALS = [15, 60, 360, 1440, 10_080];
export const DEFAULT_AUDIT_INTERVAL = 1440;

type AuditIntervalFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  plan: Plan;
};

/** Offers only the intervals of the current plan. */
const AuditIntervalField = <TValues extends FieldValues>({
  control,
  name,
  plan,
}: AuditIntervalFieldProps<TValues>) => {
  const allowed = AUDIT_INTERVALS.filter(
    (minutes) => minutes >= plan.minAuditIntervalMinutes,
  );
  const hasHint = allowed.length < AUDIT_INTERVALS.length;

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>Audit every</FormLabel>
          <FormControl hasHint={hasHint}>
            <Select
              {...field}
              aria-label="Audit every"
              searchPlaceholder="Search intervals"
              options={allowed.map((minutes) => ({
                value: minutes,
                label: formatInterval(minutes),
              }))}
            />
          </FormControl>
          {hasHint && (
            <FormHint>Higher plans allow more frequent audits.</FormHint>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default AuditIntervalField;
