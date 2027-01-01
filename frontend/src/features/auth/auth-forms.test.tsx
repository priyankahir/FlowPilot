import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import type { ReactElement } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AccountActions from "./AccountActions";
import HeaderAccount from "./HeaderAccount";
import ForgotPasswordForm from "./ForgotPasswordForm";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";
import ResetPasswordForm from "./ResetPasswordForm";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const post = vi.spyOn(apiClient, "post");
const get = vi.spyOn(apiClient, "get");

beforeEach(() => {
  post.mockResolvedValue({ data: { success: true, message: "OK", data: {} } });
});

afterEach(() => {
  vi.resetAllMocks();
});

const renderInApp = (ui: ReactElement) =>
  render(<QueryProvider>{ui}</QueryProvider>);

const apiFailure = (
  code: string,
  message: string,
  error?: Record<string, string[]>,
) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    status: 400,
    data: { success: false, code, message, error },
  } as AxiosResponse);

const submit = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

it("signs in and continues where the visitor was going", async () => {
  renderInApp(<LoginForm returnTo="/dashboard/settings" />);
  await userEvent.type(screen.getByLabelText("Email"), " demo@example.com ");
  await userEvent.type(screen.getByLabelText("Password"), "Password1");
  await submit("Sign in");

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith("/dashboard/settings"),
  );
  expect(post).toHaveBeenCalledWith("/auth/login", {
    email: "demo@example.com",
    password: "Password1",
  });
});

it.each([
  ["user", "/admin/websites", "/dashboard"],
  ["admin", "/admin/websites", "/admin/websites"],
  ["admin", "/dashboard/billing/checkout?plan=pro", "/admin/plans"],
])(
  "leads a person with the role %s who asked for %s to %s",
  async (role, returnTo, target) => {
    post.mockResolvedValue({ data: { data: { id: "1", role } } });
    renderInApp(<LoginForm returnTo={returnTo} />);
    await userEvent.type(screen.getByLabelText("Email"), "demo@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "Password1");
    await submit("Sign in");

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(target));
  },
);

it("shows a rejected sign-in above the form and stays on the page", async () => {
  post.mockRejectedValue(
    apiFailure("INVALID_CREDENTIALS", "Incorrect email or password"),
  );
  renderInApp(<LoginForm returnTo="/dashboard/settings" />);
  await userEvent.type(screen.getByLabelText("Email"), "demo@example.com");
  await userEvent.type(screen.getByLabelText("Password"), "wrong");
  await submit("Sign in");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Incorrect email or password",
  );
  expect(router.replace).not.toHaveBeenCalled();
});

it("checks registration before sending it", async () => {
  renderInApp(<RegisterForm returnTo="/dashboard" />);
  await userEvent.type(screen.getByLabelText("Password"), "password1");
  await submit("Create account");

  expect(await screen.findByText("Enter your name")).toBeInTheDocument();
  expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
    "Enter your email address",
  );
  expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
    /At least 8 characters.*Include an uppercase letter/,
  );
  expect(post).not.toHaveBeenCalled();
});

it("shows an email that is already registered on its field", async () => {
  const message = "An account with this email already exists";
  post.mockRejectedValue(
    apiFailure("EMAIL_TAKEN", message, { email: [message] }),
  );
  renderInApp(<RegisterForm returnTo="/dashboard" />);
  await userEvent.type(screen.getByLabelText("Name"), "Demo");
  await userEvent.type(screen.getByLabelText("Email"), "demo@example.com");
  await userEvent.type(screen.getByLabelText("Password"), "Password1");
  await submit("Create account");

  await waitFor(() =>
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(message),
  );
  expect(screen.getAllByRole("alert")).toHaveLength(1);
});

it("replaces the forgot-password form with the API's answer", async () => {
  post.mockResolvedValue({
    data: { success: true, message: "A link is on its way", data: null },
  });
  renderInApp(<ForgotPasswordForm />);
  await userEvent.type(screen.getByLabelText("Email"), "demo@example.com");
  await submit("Send reset link");

  expect(await screen.findByRole("status")).toHaveTextContent(
    "A link is on its way",
  );
  expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
});

it("sends the token from the link with the new password", async () => {
  renderInApp(<ResetPasswordForm token="abc" />);
  await userEvent.type(screen.getByLabelText("New password"), "Password2");
  await submit("Save password");

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
  expect(post).toHaveBeenCalledWith("/auth/reset-password", {
    token: "abc",
    password: "Password2",
  });
});

it("explains a used or expired reset link", async () => {
  post.mockRejectedValue(
    apiFailure("INVALID_RESET_TOKEN", "This reset link is invalid"),
  );
  renderInApp(<ResetPasswordForm token="used" />);
  await userEvent.type(screen.getByLabelText("New password"), "Password2");
  await submit("Save password");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "This reset link is invalid",
  );
});

it("leads a signed-in user to the dashboard", async () => {
  get.mockResolvedValue({ data: { data: { name: "Demo User" } } });
  renderInApp(<AccountActions />);
  expect(await screen.findByText("Demo User")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open dashboard" })).toHaveAttribute(
    "href",
    "/dashboard",
  );
});

it("names the signed-in user in the header, who can sign out there", async () => {
  get.mockResolvedValue({ data: { data: { name: "Demo User" } } });
  renderInApp(<HeaderAccount />);

  await userEvent.click(
    await screen.findByRole("button", { name: "Account menu for Demo User" }),
  );
  await userEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));

  expect(post).toHaveBeenCalledWith("/auth/logout");
  expect(
    await screen.findByRole("link", { name: "Create account" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("Demo User")).not.toBeInTheDocument();
});

it("offers sign-in to visitors", async () => {
  get.mockRejectedValue(apiFailure("UNAUTHENTICATED", "Please sign in"));
  renderInApp(<AccountActions />);
  expect(
    await screen.findByRole("link", { name: "Create account" }),
  ).toBeInTheDocument();
});
