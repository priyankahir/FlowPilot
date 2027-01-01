import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";
import { CircleAlert, RefreshCw } from "lucide-react";

type LoadErrorProps = {
  error: Error;
  onRetry: () => unknown;
  isRetrying: boolean;
};

/** Shown in place of content that could not be loaded. */
const LoadError = ({ error, onRetry, isRetrying }: LoadErrorProps) => (
  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
    <div className="flex items-start gap-2.5">
      <CircleAlert
        className="mt-0.5 size-4 shrink-0 text-(--danger-icon)"
        aria-hidden
      />
      <p role="alert">{getApiErrorMessage(error)}</p>
    </div>
    <Button
      variant="outline"
      size="sm"
      leftIcon={RefreshCw}
      isLoading={isRetrying}
      onClick={() => void onRetry()}
    >
      Try again
    </Button>
  </div>
);

export default LoadError;
