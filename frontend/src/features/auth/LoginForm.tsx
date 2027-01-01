"use client";

import AppForm from "@/components/common/AppForm";
import TextField from "@/components/common/TextField";
import TextLink from "@/components/common/TextLink";
import { RoutePaths } from "@/constants/routePaths";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { loginSchema, type LoginValues } from "./auth.schemas";
import { useLogin } from "./auth.service";

/** `returnTo` must already be checked, because it can come from the address bar. */
const LoginForm = ({ returnTo }: { returnTo: string }) => {
  const router = useRouter();
  const login = useLogin();
  const form = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (values: LoginValues) =>
    login.mutate(values, {
      onSuccess: () => router.replace(returnTo),
      onError: (error) =>
        showSubmitError(error, form.setError, ["email", "password"]),
    });

  return (
    <AppForm
      fullWidth
      form={form}
      onSubmit={onSubmit}
      submitLabel="Sign in"
      isBusy={login.isPending || login.isSuccess}
    >
      <TextField
        control={form.control}
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
      />
      <div className="relative">
        <TextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
        />
        {/* On the line of the label, but after the field for the keyboard. */}
        <TextLink
          href={RoutePaths.FORGOT_PASSWORD}
          className="absolute -top-2 right-0 py-2"
        >
          Forgot password?
        </TextLink>
      </div>
    </AppForm>
  );
};

export default LoginForm;
