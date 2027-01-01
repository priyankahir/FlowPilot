import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { getEntitlements } from "../src/modules/subscriptions/entitlement.service.js";
import type { PaidPlanId } from "../src/modules/subscriptions/plans.js";
import { app, post, signUpWithPlan, useDatabase } from "./helpers/api.js";

vi.mock("../src/integrations/payments/webhook-sender.js", () => ({
  sendWebhook: vi.fn(() => Promise.resolve()),
}));

useDatabase();

const downgrade = (
  client: Awaited<ReturnType<typeof signUpWithPlan>>["client"],
  plan: string,
) => post("/subscriptions/me/downgrade", { plan }, client);

describe("plans", () => {
  it("are public and carry the limits of the product", async () => {
    const response = await request(app).get("/api/v1/subscriptions/plans");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      data: {
        plans: [
          {
            id: "free",
            price: 0,
            maxWebsites: 1,
            minAuditIntervalMinutes: 1440,
            hasAiRecommendations: false,
            aiQuestionsPerDay: 0,
            hasPriorityProcessing: false,
          },
          {
            id: "pro",
            maxWebsites: 10,
            minAuditIntervalMinutes: 60,
            hasAiRecommendations: true,
            aiQuestionsPerDay: 20,
            hasPriorityProcessing: false,
          },
          {
            id: "business",
            maxWebsites: null,
            minAuditIntervalMinutes: 15,
            hasAiRecommendations: true,
            aiQuestionsPerDay: 100,
            hasPriorityProcessing: true,
          },
        ],
      },
    });
  });
});

describe("entitlements", () => {
  it("are those of Free without a subscription", async () => {
    const { client } = await signUpWithPlan();
    const response = await client.get("/api/v1/subscriptions/me");
    expect(response.body).toMatchObject({
      data: { plan: { id: "free" }, currentPeriodEnd: null },
    });
  });

  it("follow the paid plan while it runs", async () => {
    const { userId } = await signUpWithPlan("business");
    const { plan, currentPeriodEnd } = await getEntitlements(userId);
    expect(plan.id).toBe("business");
    expect(currentPeriodEnd?.getTime()).toBeGreaterThan(Date.now());
  });

  it("fall back to Free as soon as the period is over", async () => {
    const { userId } = await signUpWithPlan("business", -0.001);
    expect((await getEntitlements(userId)).plan.id).toBe("free");
  });

  it("belong to one user only", async () => {
    await signUpWithPlan("business");
    const other = await signUpWithPlan();
    expect((await getEntitlements(other.userId)).plan.id).toBe("free");
  });

  it("require sign-in", async () => {
    const response = await request(app).get("/api/v1/subscriptions/me");
    expect(response.status).toBe(401);
  });
});

describe("downgrade", () => {
  it("from Business to Pro keeps the paid period", async () => {
    const { client, userId } = await signUpWithPlan("business");
    const before = await getEntitlements(userId);

    const response = await downgrade(client, "pro");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      data: {
        plan: { id: "pro" },
        currentPeriodEnd: before.currentPeriodEnd?.toISOString(),
      },
    });
  });

  it("to Free ends the subscription at once", async () => {
    const { client, userId } = await signUpWithPlan("business");
    expect((await downgrade(client, "free")).status).toBe(200);
    expect((await getEntitlements(userId)).plan.id).toBe("free");
  });

  it.each<[PaidPlanId | undefined, number, string]>([
    [undefined, 10, "pro"],
    ["pro", 10, "pro"],
    ["business", -1, "pro"],
  ])(
    "cannot give a user on %s (%d days left) the %s plan",
    async (current, days, target) => {
      const { client, userId } = await signUpWithPlan(current, days);
      const before = await getEntitlements(userId);

      const response = await downgrade(client, target);

      expect(response.status).toBe(409);
      expect(await getEntitlements(userId)).toEqual(before);
    },
  );

  it("does not accept Business or an unknown plan", async () => {
    const { client } = await signUpWithPlan("pro");
    const responses = await Promise.all([
      downgrade(client, "business"),
      downgrade(client, "enterprise"),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([422, 422]);
  });
});
