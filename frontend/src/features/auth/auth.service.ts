import { apiClient } from "@/lib/apiClient";
import { getApiErrorCode } from "@/lib/apiError";
import type { ApiResponse } from "@/types/api.types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

const CURRENT_USER_KEY = ["current-user"];

/** The signed-in user, or null for a visitor. */
export const useCurrentUser = () =>
  useQuery({
    queryKey: CURRENT_USER_KEY,
    queryFn: async ({ signal }) => {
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
    },
  });

/** Keeps the cached user in step with the cookies the API has just set or cleared. */
const useSetCurrentUser = () => {
  const queryClient = useQueryClient();
  return async (user: CurrentUser | null) => {
    // A slower, older answer must not overwrite this one.
    await queryClient.cancelQueries({ queryKey: CURRENT_USER_KEY });
    const previous = queryClient.getQueryData<CurrentUser>(CURRENT_USER_KEY);
    if (previous?.id !== user?.id) {
      // Nothing loaded for one account may be shown to the next.
      queryClient.removeQueries({
        predicate: ({ queryKey }) => queryKey[0] !== CURRENT_USER_KEY[0],
      });
    }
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
