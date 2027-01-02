import { expect, getAdmin, register, signIn, test } from "./fixtures";

test("a declined payment changes nothing, and a paid one starts the plan", async ({
  page,
}) => {
  await register(page);

  await page.goto("/dashboard/billing/checkout?plan=pro");
  await page
    .getByRole("button", { name: "Simulate a declined payment" })
    .click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(page.getByText("Free plan")).toBeVisible();

  await page.getByRole("button", { name: /^Pay .* \(simulated\)$/ }).click();
  await expect(page.getByText("You are on the Pro plan")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Pro plan 0 of 10/ }),
  ).toBeVisible();

  await page.goto("/dashboard/billing");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /^Download the receipt of/ }).click();
  expect((await download).suggestedFilename()).toMatch(
    /^flowpilot-receipt-\w+\.pdf$/,
  );
});

test("only an admin finds a user and gives them a plan", async ({
  page,
  browser,
}) => {
  const account = await register(page);
  const adminContext = await browser.newContext();
  const admin = await adminContext.newPage();
  await admin.goto(`/admin/users?search=${account.email}`);
  await signIn(admin, getAdmin());
  await admin
    .getByRole("button", { name: `Actions for ${account.name}` })
    .click();
  await admin.getByRole("menuitem", { name: "Change plan" }).click();
  await admin.getByRole("dialog").getByText("Business").click();
  await admin.getByRole("button", { name: "Save plan" }).click();
  await expect(
    admin.getByText(`${account.name} is on Business now`),
  ).toBeVisible();
  await adminContext.close();

  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: /Business plan/ })).toBeVisible();
});
