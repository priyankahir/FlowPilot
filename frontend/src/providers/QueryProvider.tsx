"use client";

import { CURRENT_USER_KEY } from "@/constants/queryKeys";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

const isRefused = (error: Error): boolean =>
  "status" in error && (error.status === 401 || error.status === 403);

function createQueryClient(): QueryClient {
  // A session can end and a role can change while a page is open. Loading the
  // user again is enough: the pages follow the answer.
  const onError = (error: Error) => {
    if (!isRefused(error)) return;
    void queryClient.invalidateQueries({ queryKey: CURRENT_USER_KEY });
  };
  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { refetchOnWindowFocus: false, retry: false },
    },
  });
  return queryClient;
}

export default function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
