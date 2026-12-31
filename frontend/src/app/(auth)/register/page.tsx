import TextLink from "@/components/common/TextLink";
import AuthCard from "@/features/auth/AuthCard";
import RegisterForm from "@/features/auth/RegisterForm";
import { getLoginPath, getReturnPath } from "@/lib/loginRedirect";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create account" };

const RegisterPage = async ({ searchParams }: PageProps<"/register">) => {
  const returnTo = getReturnPath((await searchParams).next);

  return (
    <AuthCard
      title="Create your account"
      description="Enter your details to get started."
      footer={
        <>
          Already have an account?{" "}
          <TextLink href={getLoginPath(returnTo)}>Sign in</TextLink>
        </>
      }
    >
      <RegisterForm returnTo={returnTo} />
    </AuthCard>
  );
};

export default RegisterPage;
