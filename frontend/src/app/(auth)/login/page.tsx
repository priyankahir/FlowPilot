import TextLink from "@/components/common/TextLink";
import AuthSection from "@/features/auth/AuthSection";
import LoginForm from "@/features/auth/LoginForm";
import { getRegisterPath, getReturnPath } from "@/lib/loginRedirect";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to FlowPilot to manage your websites, their audit schedules and your plan.",
};

const LoginPage = async ({ searchParams }: PageProps<"/login">) => {
  const returnTo = getReturnPath((await searchParams).next);

  return (
    <AuthSection
      title="Sign in"
      description="Welcome back. Enter your details to continue."
      footer={
        <>
          New to FlowPilot?{" "}
          <TextLink href={getRegisterPath(returnTo)}>
            Create an account
          </TextLink>
        </>
      }
    >
      <LoginForm returnTo={returnTo} />
    </AuthSection>
  );
};

export default LoginPage;
