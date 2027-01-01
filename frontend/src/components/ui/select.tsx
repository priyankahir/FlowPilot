"use client";

import { cn } from "@/lib/utils";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { MultiSelect } from "react-multiselect-ui";

export type SelectOption<TValue> = { value: TValue; label: string };

type SelectProps<TValue> = {
  ref?: Ref<HTMLButtonElement | null>;
  options: SelectOption<TValue>[];
  value: TValue;
  onChange: (value: TValue) => void;
  /** Names the field for screen readers, usually the text of its label. */
  "aria-label": string;
  searchPlaceholder: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** One choice from a list with a search field. Each label must be unique. */
const Select = <TValue extends string | number>({
  ref,
  options,
  value,
  onChange,
  className,
  id,
  "aria-invalid": isInvalid = false,
  "aria-describedby": describedBy,
  ...props
}: SelectProps<TValue>) => {
  const button = useRef<HTMLButtonElement>(null);
  useImperativeHandle<HTMLButtonElement | null, HTMLButtonElement | null>(
    ref,
    () => button.current,
  );

  // The package accepts none of these, but a label and an error need them.
  useEffect(() => {
    if (!button.current) return;
    button.current.id = id ?? "";
    button.current.ariaInvalid = String(isInvalid);
    button.current.setAttribute("aria-describedby", describedBy ?? "");
  }, [id, isInvalid, describedBy]);

  const selected = options.find((option) => option.value === value);

  return (
    <MultiSelect
      ref={button}
      mode="single"
      clearable={false}
      // Its search looks at values, so it has to be given the labels.
      options={options.map(({ label }) => ({ value: label, label }))}
      value={selected ? [selected.label] : []}
      onValueChange={([label]) => {
        // Empty when the current choice is clicked again.
        const next = options.find((option) => option.label === label);
        if (next) onChange(next.value);
      }}
      className={cn("select-trigger", className)}
      contentClassName="select-content glass-panel animate-float-in"
      {...props}
    />
  );
};

export { Select };
