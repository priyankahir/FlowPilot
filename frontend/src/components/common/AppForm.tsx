"use client";

import { Button, type ButtonProps } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Notice } from "@/components/ui/notice";
import type { ReactNode } from "react";
import type {
  FieldValues,
  SubmitHandler,
  UseFormReturn,
} from "react-hook-form";

type AppFormProps<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>;
  onSubmit: SubmitHandler<TValues>;
  submitLabel: string;
  /** "outline" on a page whose main action is another one. */
  submitVariant?: ButtonProps["variant"];
  isBusy: boolean;
  fullWidth?: boolean;
  children: ReactNode;
};

/** Frame shared by forms that save to the API: error message, fields and submit button. */
const AppForm = <TValues extends FieldValues>({
  form,
  onSubmit,
  submitLabel,
  submitVariant,
  isBusy,
  fullWidth,
  children,
}: AppFormProps<TValues>) => {
  const formError = form.formState.errors.root?.message;

  return (
    <Form {...form}>
      {/* Without "post", a submit before the page is ready would put the password in the address bar. */}
      <form
        method="post"
        noValidate
        className="@container space-y-5"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        {formError && (
          <Notice variant="danger" role="alert">
            {formError}
          </Notice>
        )}
        <div className="space-y-4">{children}</div>
        <Button
          type="submit"
          variant={submitVariant}
          size={fullWidth ? "lg" : "md"}
          fullWidth={fullWidth}
          isLoading={isBusy}
        >
          {submitLabel}
        </Button>
      </form>
    </Form>
  );
};

export default AppForm;
