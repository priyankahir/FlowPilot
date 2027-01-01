"use client";

import { cn } from "@/lib/utils";
import { CircleAlert } from "lucide-react";
import { Slot } from "radix-ui";
import { createContext, useContext, useId, type ComponentProps } from "react";
import {
  Controller,
  FormProvider,
  useFormContext,
  useFormState,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

const Form = FormProvider;

const FormFieldContext = createContext<{ name: string } | null>(null);
const FormItemContext = createContext<string | null>(null);

const FormField = <
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>(
  props: ControllerProps<TFieldValues, TName>,
) => (
  <FormFieldContext.Provider value={{ name: props.name }}>
    <Controller {...props} />
  </FormFieldContext.Provider>
);

const useFormField = () => {
  const field = useContext(FormFieldContext);
  const id = useContext(FormItemContext);
  if (!field || !id) {
    throw new Error(
      "Form parts must be used within <FormField> and <FormItem>",
    );
  }

  const { getFieldState } = useFormContext();
  const formState = useFormState({ name: field.name });
  const { error } = getFieldState(field.name, formState);

  return {
    error,
    controlId: `${id}-control`,
    hintId: `${id}-hint`,
    messageId: `${id}-message`,
  };
};

const FormItem = (props: ComponentProps<"div">) => (
  <FormItemContext.Provider value={useId()}>
    <div {...props} />
  </FormItemContext.Provider>
);

/** Fields side by side where the form around them is wide enough. */
const FormRow = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn("grid items-start gap-4 @xl:grid-cols-2", className)}
    {...props}
  />
);

const FormLabel = ({
  className,
  required,
  children,
  ...props
}: Omit<ComponentProps<"label">, "htmlFor"> & { required?: boolean }) => {
  const { controlId } = useFormField();
  return (
    <label
      htmlFor={controlId}
      className={cn(
        "mb-1.5 block text-sm font-medium text-(--text-primary)",
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span aria-hidden className="ml-0.5 text-(--danger-icon)">
          *
        </span>
      )}
    </label>
  );
};

const FormControl = ({
  hasHint = false,
  ...props
}: ComponentProps<typeof Slot.Root> & { hasHint?: boolean }) => {
  const { error, controlId, hintId, messageId } = useFormField();
  return (
    <Slot.Root
      id={controlId}
      aria-invalid={Boolean(error)}
      aria-describedby={cn(hasHint && hintId, error && messageId) || undefined}
      {...props}
    />
  );
};

/** Needs `hasHint` on the FormControl, so that screen readers announce it. */
const FormHint = ({ className, ...props }: ComponentProps<"p">) => {
  const { hintId } = useFormField();
  return (
    <p
      id={hintId}
      className={cn("mt-1.5 text-xs text-(--text-secondary)", className)}
      {...props}
    />
  );
};

const FormMessage = ({ className, ...props }: ComponentProps<"p">) => {
  const { error, messageId } = useFormField();
  if (!error?.message) return null;
  return (
    <p
      id={messageId}
      role="alert"
      className={cn(
        "mt-1.5 flex items-start gap-1.5 text-xs font-medium text-(--danger-text)",
        className,
      )}
      {...props}
    >
      <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      {error.message}
    </p>
  );
};

export {
  Form,
  FormControl,
  FormField,
  FormHint,
  FormItem,
  FormLabel,
  FormMessage,
  FormRow,
};
