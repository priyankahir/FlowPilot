import { expect, openFirstReport, register, test } from "./fixtures";

test("an address that does not exist is refused before it is saved", async ({
  page,
}) => {
  await register(page);

  await page.goto("/dashboard/websites/new");
  const address = page.getByLabel("Address");
  await address.fill("no-such-website.invalid");
  await page.getByRole("button", { name: "Add website" }).click();

  await expect(address).toHaveAccessibleDescription(/does not exist/);
  await page.goto("/dashboard/websites");
  await expect(page.getByText("No websites yet")).toBeVisible();
});

test("a website is added, audited by the worker and deleted", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await register(page);
  await openFirstReport(page);

  await page.goBack();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete website" }).click();
  await expect(page).toHaveURL("/dashboard/websites");
  await expect(page.getByText("No websites yet")).toBeVisible();
});

test("the AI answers a question about the report, word by word", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await register(page);
  await openFirstReport(page);

  await page.getByRole("button", { name: "Ask AI", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Ask AI" });
  await expect(
    panel.getByRole("link", { name: "Compare plans" }),
  ).toBeVisible();

  const reportUrl = page.url();
  await page.goto("/dashboard/billing/checkout?plan=pro");
  await page.getByRole("button", { name: /^Pay .* \(simulated\)$/ }).click();
  await expect(page.getByText("You are on the Pro plan")).toBeVisible();

  await page.goto(reportUrl);
  await page.getByRole("button", { name: "Ask AI", exact: true }).click();
  await panel.getByLabel("Your question").fill("What should I fix first?");
  await page.keyboard.press("Enter");
  // The first half arrives while the second one is still being written.
  const conversation = panel.getByRole("log");
  await expect(conversation).toContainText("Start with the description");
  await expect(conversation).toHaveAttribute("aria-busy", "true");
  await expect(conversation).not.toContainText("of the home page.");
  await expect(conversation).toContainText("of the home page.");
  await expect(panel.getByText("19 of 20 left today")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Ask AI", exact: true }).click();
  await expect(panel.getByText("What should I fix first?")).toBeVisible();
  await expect(
    panel.getByRole("button", { name: "What is a description?" }),
  ).toBeVisible();
});
