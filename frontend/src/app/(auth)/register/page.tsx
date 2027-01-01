import TextLink from "@/components/common/TextLink";
import AuthSection from "@/features/auth/AuthSection";
import RegisterForm from "@/features/auth/RegisterForm";
import { getLoginPath, getReturnPath } from "@/lib/loginRedirect";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create account",
  description:
    "Create a free FlowPilot account and save your first website with its audit schedule. No card details needed.",
};

const RegisterPage = async ({ searchParams }: PageProps<"/register">) => {
  const returnTo = getReturnPath((await searchParams).next);

  return (
    <AuthSection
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
    </AuthSection>
  );
};

export default RegisterPage;
