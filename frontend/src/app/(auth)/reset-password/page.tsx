import TextLink from "@/components/common/TextLink";
import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import AuthSection from "@/features/auth/AuthSection";
import ResetPasswordForm from "@/features/auth/ResetPasswordForm";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false },
};

const ResetPasswordPage = async ({
  searchParams,
}: PageProps<"/reset-password">) => {
  const { token } = await searchParams;

  if (typeof token !== "string" || !token) {
    return (
      <AuthSection
        title="This link is incomplete"
        description="Open the full link from your email, or request a new one."
        footer={<TextLink href={RoutePaths.LOGIN}>Back to sign in</TextLink>}
      >
        <Link
          href={RoutePaths.FORGOT_PASSWORD}
          className={buttonVariants({ size: "lg", fullWidth: true })}
        >
          Request a new link
        </Link>
      </AuthSection>
    );
  }

  return (
    <AuthSection
      title="Choose a new password"
      description="You will be signed out on every device."
      footer={
        <>
          Link expired?{" "}
          <TextLink href={RoutePaths.FORGOT_PASSWORD}>
            Request a new link
          </TextLink>
        </>
      }
    >
      <ResetPasswordForm token={token} />
    </AuthSection>
  );
};

export default ResetPasswordPage;
