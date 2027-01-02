import type { Response } from "supertest";
import request from "supertest";
import { expect, it } from "vitest";
import { PaymentModel } from "../src/modules/payments/payment.model.js";
import { app, signUp, signUpWithPlan, useDatabase } from "./helpers/api.js";

useDatabase();

const createPayment = (userId: string, status: "paid" | "created") =>
  PaymentModel.create({
    userId,
    plan: "pro",
    amount: 999_00,
    currency: "INR",
    status,
    gatewayOrderId: `order_${userId}_${status}`,
    ...(status === "paid" && {
      gatewayPaymentId: `pay_${userId}`,
      paidAt: new Date(),
    }),
  });

const pathOf = ({ id }: { id: string }) => `/api/v1/payments/${id}/receipt`;

it("sends the receipt of a paid payment as a PDF", async () => {
  const { client, userId } = await signUpWithPlan();
  const payment = await createPayment(userId, "paid");

  const response: Response = await client.get(pathOf(payment)).buffer();

  expect(response.status).toBe(200);
  expect(response.headers["content-type"]).toBe("application/pdf");
  expect(response.headers["content-disposition"]).toBe(
    `attachment; filename=flowpilot-receipt-${payment.id}.pdf`,
  );
  expect(response.headers["cache-control"]).toBe("private, no-store");
  const file = (response.body as Buffer).toString("latin1");
  expect(file).toMatch(/^%PDF-/);
  expect(file.trimEnd()).toMatch(/%%EOF$/);
});

it("has no receipt for an order that was not paid", async () => {
  const { client, userId } = await signUpWithPlan();
  const payment = await createPayment(userId, "created");
  expect((await client.get(pathOf(payment))).status).toBe(404);
});

it("keeps the receipt from everybody else", async () => {
  const { userId } = await signUpWithPlan();
  const payment = await createPayment(userId, "paid");
  const { client: stranger } = await signUp();

  expect((await stranger.get(pathOf(payment))).status).toBe(404);
  expect((await request(app).get(pathOf(payment))).status).toBe(401);
});

it("answers 404 to an address that is not an id", async () => {
  const { client } = await signUp();
  expect((await client.get(pathOf({ id: "latest" }))).status).toBe(404);
});
