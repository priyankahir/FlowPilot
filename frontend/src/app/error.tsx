"use client";

import FullPageMessage from "@/components/feedback/FullPageMessage";
import { Button } from "@/components/ui/button";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

const ErrorPage = ({ error, reset }: ErrorPageProps) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <FullPageMessage
      icon={TriangleAlert}
      title="Something went wrong"
      description={
        error.digest
          ? `Please try again. If it keeps happening, quote reference ${error.digest}.`
          : "Please try again."
      }
      action={
        <Button leftIcon={RefreshCw} onClick={reset}>
          Try again
        </Button>
      }
    />
  );
};

export default ErrorPage;
