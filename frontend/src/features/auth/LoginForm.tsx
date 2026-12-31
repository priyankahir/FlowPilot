"use client";

import TextField from "@/components/common/TextField";
import TextLink from "@/components/common/TextLink";
import { RoutePaths } from "@/constants/routePaths";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { loginSchema, type LoginValues } from "./auth.schemas";
import { useLogin } from "./auth.service";
import AuthForm from "./AuthForm";

const LoginForm = () => {
  const router = useRouter();
  const login = useLogin();
  const form = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (values: LoginValues) =>
    login.mutate(values, {
      onSuccess: () => router.push(RoutePaths.HOME),
      onError: (error) =>
        showSubmitError(error, form.setError, ["email", "password"]),
    });

  return (
    <AuthForm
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
      />
      <TextField
        control={form.control}
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
      />
      <p className="text-right text-sm">
        <TextLink href={RoutePaths.FORGOT_PASSWORD}>Forgot password?</TextLink>
      </p>
    </AuthForm>
  );
};

export default LoginForm;
