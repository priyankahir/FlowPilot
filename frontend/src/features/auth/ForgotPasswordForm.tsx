"use client";

import AppForm from "@/components/common/AppForm";
import TextField from "@/components/common/TextField";
import { Notice } from "@/components/ui/notice";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "./auth.schemas";
import { useForgotPassword } from "./auth.service";

const ForgotPasswordForm = () => {
  const forgotPassword = useForgotPassword();
  const form = useForm({
    resolver: yupResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = (values: ForgotPasswordValues) =>
    forgotPassword.mutate(values, {
      onError: (error) => showSubmitError(error, form.setError, ["email"]),
    });

  if (forgotPassword.isSuccess) {
    return (
      <div role="status">
        <Notice icon={MailCheck}>
          {forgotPassword.data}. It works once and expires after 30 minutes.
        </Notice>
      </div>
    );
  }

  return (
    <AppForm
      fullWidth
      form={form}
      onSubmit={onSubmit}
      submitLabel="Send reset link"
      isBusy={forgotPassword.isPending}
    >
      <TextField
        control={form.control}
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
      />
    </AppForm>
  );
};

export default ForgotPasswordForm;
