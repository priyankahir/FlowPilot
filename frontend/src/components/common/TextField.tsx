"use client";

import {
  FormControl,
  FormField,
  FormHint,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { ComponentProps } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

type TextFieldProps<TValues extends FieldValues> = Omit<
  ComponentProps<typeof Input>,
  "name" | "defaultValue" | "value" | "onChange" | "onBlur" | "ref"
> & {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  label: string;
  hint?: string;
};

/** A labelled text input connected to React Hook Form. */
const TextField = <TValues extends FieldValues>({
  control,
  name,
  label,
  hint,
  ...inputProps
}: TextFieldProps<TValues>) => (
  <FormField
    control={control}
    name={name}
    render={({ field }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <FormControl hasHint={Boolean(hint)}>
          <Input {...inputProps} {...field} />
        </FormControl>
        {hint && <FormHint>{hint}</FormHint>}
        <FormMessage />
      </FormItem>
    )}
  />
);

export default TextField;
