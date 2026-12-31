"use client";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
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
  isBusy: boolean;
  fullWidth?: boolean;
  children: ReactNode;
};

/** Frame shared by forms that save to the API: error message, fields and submit button. */
const AppForm = <TValues extends FieldValues>({
  form,
  onSubmit,
  submitLabel,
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
        className="space-y-4"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        {formError && (
          <p
            role="alert"
            className="rounded-lg border border-(--rejected-border) bg-(--rejected-bg) px-3 py-2.5 text-sm text-(--rejected-text)"
          >
            {formError}
          </p>
        )}
        {children}
        <Button
          type="submit"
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
