import TextLink from "@/components/common/TextLink";
import AuthCard from "@/features/auth/AuthCard";
import LoginForm from "@/features/auth/LoginForm";
import { getRegisterPath, getReturnPath } from "@/lib/loginRedirect";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign in" };

const LoginPage = async ({ searchParams }: PageProps<"/login">) => {
  const returnTo = getReturnPath((await searchParams).next);

  return (
    <AuthCard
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
    </AuthCard>
  );
};

export default LoginPage;
