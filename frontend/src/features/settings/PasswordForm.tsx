"use client";

import AppForm from "@/components/common/AppForm";
import TextField from "@/components/common/TextField";
import { showToast } from "@/components/feedback/showToast";
import {
  changePasswordSchema,
  PASSWORD_HINT,
  type ChangePasswordValues,
} from "@/features/auth/auth.schemas";
import { useChangePassword } from "@/features/auth/auth.service";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";

const PasswordForm = () => {
  const changePassword = useChangePassword();
  const form = useForm({
    resolver: yupResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  const onSubmit = (values: ChangePasswordValues) =>
    changePassword.mutate(values, {
      onSuccess: () => {
        form.reset();
        showToast("success", "Password changed");
      },
      onError: (error) =>
        showSubmitError(error, form.setError, [
          "currentPassword",
          "newPassword",
        ]),
    });

  return (
    <AppForm
      form={form}
      onSubmit={onSubmit}
      submitLabel="Change password"
      isBusy={changePassword.isPending}
    >
      <TextField
        control={form.control}
        name="currentPassword"
        label="Current password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your current password"
      />
      <TextField
        control={form.control}
        name="newPassword"
        label="New password"
        type="password"
        autoComplete="new-password"
        placeholder="Enter a new password"
        hint={PASSWORD_HINT}
      />
    </AppForm>
  );
};

export default PasswordForm;
