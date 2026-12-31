import TextLink from "@/components/common/TextLink";
import { RoutePaths } from "@/constants/routePaths";
import AuthCard from "@/features/auth/AuthCard";
import RegisterForm from "@/features/auth/RegisterForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create account" };

const RegisterPage = () => (
  <AuthCard
    title="Create your account"
    description="Enter your details to get started."
    footer={
      <>
        Already have an account?{" "}
        <TextLink href={RoutePaths.LOGIN}>Sign in</TextLink>
      </>
    }
  >
    <RegisterForm />
  </AuthCard>
);

export default RegisterPage;
