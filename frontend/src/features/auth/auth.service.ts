import { CURRENT_USER_KEY } from "@/constants/queryKeys";
import { apiClient } from "@/lib/apiClient";
import { getApiErrorCode } from "@/lib/apiError";
import type { ApiResponse } from "@/types/api.types";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type {
  ChangePasswordValues,
  ForgotPasswordValues,
  LoginValues,
  ProfileValues,
  RegisterValues,
  ResetPasswordValues,
} from "./auth.schemas";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
};

/** Nothing loaded for one account may be shown to the next. */
function forgetPreviousAccount(
  queryClient: QueryClient,
  user: CurrentUser | null,
): void {
  const previous = queryClient.getQueryData<CurrentUser>(CURRENT_USER_KEY);
  if (!previous || previous.id === user?.id) return;
  queryClient.removeQueries({
    predicate: ({ queryKey }) => queryKey[0] !== CURRENT_USER_KEY[0],
  });
}

async function loadCurrentUser(
  signal: AbortSignal,
): Promise<CurrentUser | null> {
  try {
    const { data } = await apiClient.get<ApiResponse<CurrentUser>>(
      "/users/me",
      { signal },
    );
    return data.data;
  } catch (error) {
    if (getApiErrorCode(error) === "UNAUTHENTICATED") return null;
    throw error;
  }
}

export const useCurrentUser = () =>
  useQuery({
    queryKey: CURRENT_USER_KEY,
    queryFn: async ({ client, signal }) => {
      const user = await loadCurrentUser(signal);
      forgetPreviousAccount(client, user);
      return user;
    },
    // Another tab can sign out or sign in as somebody else.
    refetchOnWindowFocus: true,
  });

const useSetCurrentUser = () => {
  const queryClient = useQueryClient();
  return async (user: CurrentUser | null) => {
    // A slower, older answer must not overwrite this one.
    await queryClient.cancelQueries({ queryKey: CURRENT_USER_KEY });
    forgetPreviousAccount(queryClient, user);
    queryClient.setQueryData(CURRENT_USER_KEY, user);
  };
};

export const useLogin = () => {
  const setCurrentUser = useSetCurrentUser();
  return useMutation({
    mutationFn: async (values: LoginValues) =>
      (await apiClient.post<ApiResponse<CurrentUser>>("/auth/login", values))
        .data.data,
    onSuccess: setCurrentUser,
  });
};

export const useRegister = () => {
  const setCurrentUser = useSetCurrentUser();
  return useMutation({
    mutationFn: async (values: RegisterValues) =>
      (await apiClient.post<ApiResponse<CurrentUser>>("/auth/register", values))
        .data.data,
    onSuccess: setCurrentUser,
  });
};

export const useLogout = () => {
  const setCurrentUser = useSetCurrentUser();
  return useMutation({
    mutationFn: () => apiClient.post("/auth/logout"),
    onSuccess: () => setCurrentUser(null),
  });
};

export const useForgotPassword = () =>
  useMutation({
    mutationFn: async (values: ForgotPasswordValues) =>
      (await apiClient.post<ApiResponse<null>>("/auth/forgot-password", values))
        .data.message,
  });

export const useResetPassword = () => {
  const setCurrentUser = useSetCurrentUser();
  return useMutation({
    mutationFn: async (values: ResetPasswordValues & { token: string }) =>
      (await apiClient.post<ApiResponse<null>>("/auth/reset-password", values))
        .data.message,
    onSuccess: () => setCurrentUser(null),
  });
};

export const useUpdateProfile = () => {
  const setCurrentUser = useSetCurrentUser();
  return useMutation({
    mutationFn: async (values: ProfileValues) =>
      (await apiClient.patch<ApiResponse<CurrentUser>>("/users/me", values))
        .data.data,
    onSuccess: setCurrentUser,
  });
};

export const useChangePassword = () =>
  useMutation({
    mutationFn: (values: ChangePasswordValues) =>
      apiClient.post("/auth/change-password", values),
  });
