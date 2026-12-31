import TextLink from "@/components/common/TextLink";
import { RoutePaths } from "@/constants/routePaths";
import AuthCard from "@/features/auth/AuthCard";
import ResetPasswordForm from "@/features/auth/ResetPasswordForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reset password" };

const ResetPasswordPage = async ({
  searchParams,
}: PageProps<"/reset-password">) => {
  const { token } = await searchParams;
  const newLink = (
    <TextLink href={RoutePaths.FORGOT_PASSWORD}>Request a new link</TextLink>
  );

  if (typeof token !== "string" || !token) {
    return (
      <AuthCard
        title="This link is incomplete"
        description="Open the full link from your email, or request a new one."
        footer={newLink}
      />
    );
  }

  return (
    <AuthCard
      title="Choose a new password"
      description="You will be signed out on every device."
      footer={<>Link expired? {newLink}</>}
    >
      <ResetPasswordForm token={token} />
    </AuthCard>
  );
};

export default ResetPasswordPage;
