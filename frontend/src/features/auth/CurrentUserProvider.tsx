"use client";

import FullPageMessage from "@/components/feedback/FullPageMessage";
import { Button } from "@/components/ui/button";
import { RoutePaths } from "@/constants/routePaths";
import { getApiErrorMessage } from "@/lib/apiError";
import { getLoginPath } from "@/lib/loginRedirect";
import { CloudOff, RefreshCw } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useCurrentUser, useLogout, type CurrentUser } from "./auth.service";

export type Session = {
  user: CurrentUser;
  logout: ReturnType<typeof useLogout>;
};

const SessionContext = createContext<Session | null>(null);

type CurrentUserProviderProps = { fallback: ReactNode; children: ReactNode };

export const CurrentUserProvider = ({
  fallback,
  children,
}: CurrentUserProviderProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, error, isFetching, refetch } = useCurrentUser();
  const logout = useLogout();
  const isSignedOut = user === null;
  const hasLeft = logout.isPending || logout.isSuccess;

  useEffect(() => {
    if (!isSignedOut) return;
    // Somebody whose session ran out comes back to this page. After a sign-out
    // the next person may be somebody else, so they start from the beginning.
    router.replace(
      hasLeft
        ? RoutePaths.LOGIN
        : getLoginPath(pathname + window.location.search),
    );
  }, [isSignedOut, hasLeft, pathname, router]);

  if (user) {
    return (
      // The key starts every page afresh when another tab signs in as somebody else.
      <SessionContext key={user.id} value={{ user, logout }}>
        {children}
      </SessionContext>
    );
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

export const useSession = (): Session => {
  const session = useContext(SessionContext);
  if (!session) {
    throw new Error("useSession must be used in CurrentUserProvider");
  }
  return session;
};

export const useSignedInUser = (): CurrentUser => useSession().user;
