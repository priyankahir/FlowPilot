"use client";

import AppForm from "@/components/common/AppForm";
import TextField from "@/components/common/TextField";
import { showToast } from "@/components/feedback/showToast";
import { RoutePaths } from "@/constants/routePaths";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import {
  PASSWORD_HINT,
  resetPasswordSchema,
  type ResetPasswordValues,
} from "./auth.schemas";
import { useResetPassword } from "./auth.service";

const ResetPasswordForm = ({ token }: { token: string }) => {
  const router = useRouter();
  const resetPassword = useResetPassword();
  const form = useForm({
    resolver: yupResolver(resetPasswordSchema),
    defaultValues: { password: "" },
  });

  const onSubmit = ({ password }: ResetPasswordValues) =>
    resetPassword.mutate(
      { token, password },
      {
        onSuccess: (message) => {
          showToast("success", message);
          // Replaced, so that "back" does not return to a used link.
          router.replace(RoutePaths.LOGIN);
        },
        onError: (error) => showSubmitError(error, form.setError, ["password"]),
      },
    );

  return (
    <AppForm
      fullWidth
      form={form}
      onSubmit={onSubmit}
      submitLabel="Change password"
      isBusy={resetPassword.isPending || resetPassword.isSuccess}
    >
      <TextField
        control={form.control}
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        placeholder="Enter a new password"
        hint={PASSWORD_HINT}
      />
    </AppForm>
  );
};

export default ResetPasswordForm;
