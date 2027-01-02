import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Payment } from "./billing.service";
import PaymentTable from "./PaymentTable";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/feedback/showToast", () => ({ showToast: toast }));

const get = vi.spyOn(apiClient, "get");
const paid: Payment = {
  id: "payment1",
  orderId: "order_1",
  plan: "pro",
  amount: 99900,
  currency: "INR",
  status: "paid",
  createdAt: "2027-01-02T10:00:00.000Z",
};
const open: Payment = { ...paid, id: "payment2", status: "created" };

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:receipt");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.clearAllMocks());

const renderTable = (hasReceipts: boolean) =>
  render(
    <QueryProvider>
      <PaymentTable payments={[paid, open]} hasReceipts={hasReceipts} />
    </QueryProvider>,
  );

it("downloads the receipt of a paid payment only", async () => {
  const names: string[] = [];
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
  get.mockResolvedValueOnce({ data: new Blob(["%PDF-"]) });
  renderTable(true);

  await userEvent.click(
    screen.getByRole("button", {
      name: "Download the receipt of 2 January 2027",
    }),
  );

  await waitFor(() =>
    expect(names).toEqual(["flowpilot-receipt-payment1.pdf"]),
  );
  expect(get).toHaveBeenCalledWith("/payments/payment1/receipt", {
    responseType: "blob",
  });
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:receipt");
  click.mockRestore();
});

it("says when the download fails", async () => {
  get.mockRejectedValueOnce(new AxiosError("Network Error"));
  renderTable(true);

  await userEvent.click(screen.getByRole("button"));

  await waitFor(() =>
    expect(toast).toHaveBeenCalledWith(
      "error",
      expect.stringContaining("couldn't reach the server"),
    ),
  );
});

it("shows no receipts where they are not offered", () => {
  renderTable(false);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
