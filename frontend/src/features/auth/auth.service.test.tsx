import { apiClient } from "@/lib/apiClient";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useLogin, useUpdateProfile } from "./auth.service";

it("forgets loaded data when another account signs in, but not on other changes", async () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["current-user"], { id: "1", name: "First" });
  queryClient.setQueryData(["subscription"], "data of the first account");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => ({ login: useLogin(), updateProfile: useUpdateProfile() }),
    { wrapper },
  );

  vi.spyOn(apiClient, "patch").mockResolvedValue({
    data: { data: { id: "1", name: "Renamed" } },
  });
  await act(() =>
    result.current.updateProfile.mutateAsync({ name: "Renamed" }),
  );
  expect(queryClient.getQueryData(["subscription"])).toBeDefined();

  vi.spyOn(apiClient, "post").mockResolvedValue({
    data: { data: { id: "2", name: "Second" } },
  });
  await act(() =>
    result.current.login.mutateAsync({ email: "b@example.com", password: "x" }),
  );
  expect(queryClient.getQueryData(["subscription"])).toBeUndefined();
});
