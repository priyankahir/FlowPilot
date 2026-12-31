import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";
import { RefreshCw } from "lucide-react";

type LoadErrorProps = {
  error: Error;
  onRetry: () => unknown;
  isRetrying: boolean;
};

/** Shown in place of content that could not be loaded. */
const LoadError = ({ error, onRetry, isRetrying }: LoadErrorProps) => (
  <div className="flex flex-wrap items-center justify-between gap-4">
    <p role="alert" className="text-sm text-(--rejected-icon)">
      {getApiErrorMessage(error)}
    </p>
    <Button
      variant="outline"
      leftIcon={RefreshCw}
      isLoading={isRetrying}
      onClick={() => void onRetry()}
    >
      Try again
    </Button>
  </div>
);

export default LoadError;
