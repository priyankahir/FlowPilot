"use client";

import AppForm from "@/components/common/AppForm";
import TextField from "@/components/common/TextField";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import {
  PASSWORD_HINT,
  registerSchema,
  type RegisterValues,
} from "./auth.schemas";
import { useRegister } from "./auth.service";

/** `returnTo` must already be checked, because it can come from the address bar. */
const RegisterForm = ({ returnTo }: { returnTo: string }) => {
  const router = useRouter();
  const register = useRegister();
  const form = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = (values: RegisterValues) =>
    register.mutate(values, {
      onSuccess: () => router.replace(returnTo),
      onError: (error) =>
        showSubmitError(error, form.setError, ["name", "email", "password"]),
    });

  return (
    <AppForm
      fullWidth
      form={form}
      onSubmit={onSubmit}
      submitLabel="Create account"
      isBusy={register.isPending || register.isSuccess}
    >
      <TextField
        control={form.control}
        name="name"
        label="Name"
        autoComplete="name"
        placeholder="Enter your full name"
      />
      <TextField
        control={form.control}
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
      />
      <TextField
        control={form.control}
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        placeholder="Create a password"
        hint={PASSWORD_HINT}
      />
    </AppForm>
  );
};

export default RegisterForm;
