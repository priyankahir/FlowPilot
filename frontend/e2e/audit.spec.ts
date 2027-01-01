import { expect, register, test } from "./fixtures";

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

/** Visits a real website, so it needs the internet. example.com is meant for such use. */
test("a website is added, audited by the worker and deleted", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await register(page);

  await page.goto("/dashboard/websites/new");
  await page.getByLabel("Address").fill("example.com");
  await page.getByLabel("Name").fill("Example");
  await page.getByRole("button", { name: "Add website" }).click();
  await expect(page.getByRole("heading", { name: "Example" })).toBeVisible();

  // The page follows the audit by itself.
  const audit = page.getByRole("row").filter({ hasText: /Schedule|You/ });
  await expect(audit).toContainText(/\d{2,3}$/, { timeout: 90_000 });
  await audit.getByRole("link").click();
  await expect(
    page.getByRole("heading", { name: "How the score is made" }),
  ).toBeVisible();

  await page.goBack();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete website" }).click();
  await expect(page).toHaveURL("/dashboard/websites");
  await expect(page.getByText("No websites yet")).toBeVisible();
});
