import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { afterEach, expect, it, vi } from "vitest";
import SystemStatusLine from "./SystemStatusLine";

afterEach(() => {
  vi.restoreAllMocks();
});

const health = (database: "up" | "down") => ({
  data: { success: true, data: { database } },
});

it("says what is down, and again what works after a refresh", async () => {
  vi.spyOn(apiClient, "get")
    .mockRejectedValueOnce(new AxiosError("Network Error"))
    .mockResolvedValueOnce(health("down"))
    .mockResolvedValueOnce(health("up"));
  render(
    <QueryProvider>
      <SystemStatusLine />
    </QueryProvider>,
  );
  const refresh = () =>
    userEvent.click(
      screen.getByRole("button", { name: "Refresh system status" }),
    );

  expect(
    await screen.findByText(/couldn't reach the server/),
  ).toBeInTheDocument();

  await refresh();
  expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  expect(screen.getByText("API operational")).toBeInTheDocument();

  await refresh();
  expect(await screen.findByText("Database operational")).toBeInTheDocument();
});
