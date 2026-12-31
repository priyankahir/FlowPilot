"use client";

import TextField from "@/components/common/TextField";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "./auth.schemas";
import { useForgotPassword } from "./auth.service";
import AuthForm from "./AuthForm";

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
      <p
        role="status"
        className="rounded-lg border border-(--success-border) bg-(--success-bg) px-3 py-2.5 text-sm text-(--success-text)"
      >
        {forgotPassword.data}. It works once and expires after 30 minutes.
      </p>
    );
  }

  return (
    <AuthForm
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
      />
    </AuthForm>
  );
};

export default ForgotPasswordForm;
