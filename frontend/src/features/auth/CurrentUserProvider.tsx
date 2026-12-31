"use client";

import FullPageMessage from "@/components/feedback/FullPageMessage";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";
import { getLoginPath } from "@/lib/loginRedirect";
import { CloudOff, RefreshCw } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useCurrentUser, type CurrentUser } from "./auth.service";

const CurrentUserContext = createContext<CurrentUser | null>(null);

type CurrentUserProviderProps = { fallback: ReactNode; children: ReactNode };

/** Renders its children only for a signed-in user, and leaves when the session ends. */
export const CurrentUserProvider = ({
  fallback,
  children,
}: CurrentUserProviderProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, error, isFetching, refetch } = useCurrentUser();
  const isSignedOut = user === null;

  useEffect(() => {
    if (isSignedOut) router.replace(getLoginPath(pathname));
  }, [isSignedOut, pathname, router]);

  if (user) {
    return <CurrentUserContext value={user}>{children}</CurrentUserContext>;
  }
  if (error) {
    return (
      <FullPageMessage
        icon={CloudOff}
        title="We couldn't load your account"
        description={getApiErrorMessage(error)}
        action={
          <Button
            leftIcon={RefreshCw}
            isLoading={isFetching}
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        }
      />
    );
  }
  return fallback;
};

/** The signed-in user. Use only inside CurrentUserProvider. */
export const useSignedInUser = (): CurrentUser => {
  const user = useContext(CurrentUserContext);
  if (!user) {
    throw new Error("useSignedInUser must be used in CurrentUserProvider");
  }
  return user;
};
