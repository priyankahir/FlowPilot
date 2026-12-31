import TextLink from "@/components/common/TextLink";
import { RoutePaths } from "@/constants/routePaths";
import AuthCard from "@/features/auth/AuthCard";
import ForgotPasswordForm from "@/features/auth/ForgotPasswordForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Forgot password" };

const ForgotPasswordPage = () => (
  <AuthCard
    title="Forgot your password?"
    description="Enter your email address to get a link for choosing a new one."
    footer={<TextLink href={RoutePaths.LOGIN}>Back to sign in</TextLink>}
  >
    <ForgotPasswordForm />
  </AuthCard>
);

export default ForgotPasswordPage;
