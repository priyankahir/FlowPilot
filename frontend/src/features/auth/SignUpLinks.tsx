import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import Link from "next/link";

const SignUpLinks = () => (
  <div className="flex flex-wrap justify-center gap-2">
    <Link href={RoutePaths.REGISTER} className={buttonVariants({ size: "lg" })}>
      Create account
    </Link>
    <Link
      href={RoutePaths.LOGIN}
      className={buttonVariants({ variant: "outline", size: "lg" })}
    >
      Sign in
    </Link>
  </div>
);

export default SignUpLinks;
