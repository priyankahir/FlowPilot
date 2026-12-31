import TextLink from "@/components/common/TextLink";
import { RoutePaths } from "@/constants/routePaths";
import AuthCard from "@/features/auth/AuthCard";
import LoginForm from "@/features/auth/LoginForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign in" };

const LoginPage = () => (
  <AuthCard
    title="Sign in"
    description="Welcome back. Enter your details to continue."
    footer={
      <>
        New to FlowPilot?{" "}
        <TextLink href={RoutePaths.REGISTER}>Create an account</TextLink>
      </>
    }
  >
    <LoginForm />
  </AuthCard>
);

export default LoginPage;
