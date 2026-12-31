import FullPageMessage from "@/components/feedback/FullPageMessage";
import { buttonVariants } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

const NotFoundPage = () => (
  <FullPageMessage
    icon={SearchX}
    title="Page not found"
    description="The page may have moved, or the address may be incorrect."
    action={
      <Link href={RoutePaths.HOME} className={buttonVariants()}>
        Go to home page
      </Link>
    }
  />
);

export default NotFoundPage;
