import type { ForwardRefExoticComponent, RefAttributes } from "react";

// Version 2.1.0 is published with an empty type file.
declare module "react-multiselect-ui" {
  export type MultiSelectOption = {
    value: string;
    label: string;
    disabled?: boolean;
  };

  export type MultiSelectProps = {
    options: MultiSelectOption[];
    value?: string[];
    onValueChange?: (value: string[]) => void;
    mode?: "single" | "multi";
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    disabled?: boolean;
    clearable?: boolean;
    className?: string;
    contentClassName?: string;
    "aria-label"?: string;
  };

  export const MultiSelect: ForwardRefExoticComponent<
    MultiSelectProps & RefAttributes<HTMLButtonElement>
  >;
}
