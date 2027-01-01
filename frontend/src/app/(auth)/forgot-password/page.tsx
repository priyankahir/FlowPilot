import TextLink from "@/components/common/TextLink";
import { RoutePaths } from "@/constants/routePaths";
import AuthSection from "@/features/auth/AuthSection";
import ForgotPasswordForm from "@/features/auth/ForgotPasswordForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot password",
  robots: { index: false },
};

const ForgotPasswordPage = () => (
  <AuthSection
    title="Forgot your password?"
    description="Enter your email address to get a link for choosing a new one."
    footer={<TextLink href={RoutePaths.LOGIN}>Back to sign in</TextLink>}
  >
    <ForgotPasswordForm />
  </AuthSection>
);

export default ForgotPasswordPage;
