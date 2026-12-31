import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { afterEach, expect, it, vi } from "vitest";
import SystemStatusCard from "./SystemStatusCard";

afterEach(() => {
  vi.restoreAllMocks();
});

const renderCard = () =>
  render(
    <QueryProvider>
      <SystemStatusCard />
    </QueryProvider>,
  );

const health = (database: "up" | "down") => ({
  data: { success: true, data: { database } },
});

it("shows a database outage while the API is up", async () => {
  vi.spyOn(apiClient, "get").mockResolvedValue(health("down"));
  renderCard();
  expect(await screen.findByText("Unavailable")).toBeInTheDocument();
  expect(screen.getByText("Operational")).toBeInTheDocument();
});

it("explains an unreachable API and recovers on refresh", async () => {
  vi.spyOn(apiClient, "get")
    .mockRejectedValueOnce(new AxiosError("Network Error"))
    .mockResolvedValueOnce(health("up"));
  renderCard();
  expect(
    await screen.findByText(/couldn't reach the server/),
  ).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Refresh" }));

  expect(await screen.findAllByText("Operational")).toHaveLength(2);
});
