import { expect, getAdmin, register, signIn, signOut, test } from "./fixtures";
import { randomUUID } from "node:crypto";

test("an admin adds another admin, who chooses a password and never pays", async ({
  page,
  browser,
}) => {
  const id = randomUUID().slice(0, 8);
  const account = { email: `${id}@e2e.test`, password: `Secret-${id}1` };

  await page.goto("/admin/users");
  await signIn(page, getAdmin());
  await page.getByRole("button", { name: "Add user" }).click();
  await page.getByLabel("Name").fill(`Admin ${id}`);
  await page.getByLabel("Email").fill(account.email);
  await page.getByRole("radio", { name: /^Admin/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  const link = await page.getByLabel("Invitation link").inputValue();

  const context = await browser.newContext();
  const invited = await context.newPage();
  await invited.goto(link);
  await expect(
    invited.getByRole("heading", { name: "Welcome to FlowPilot" }),
  ).toBeVisible();
  await invited.getByLabel("New password").fill(account.password);
  await invited.getByRole("button", { name: "Save password" }).click();
  await expect(invited).toHaveURL("/login");
  await signIn(invited, account);
  await expect(invited).toHaveURL("/dashboard");

  const navigation = invited.getByRole("navigation", { name: "Main" });
  await expect(navigation.getByText("Users")).toBeVisible();
  await expect(navigation.getByText("Billing")).toHaveCount(0);
  await invited.goto("/dashboard/billing");
  await expect(invited).toHaveURL("/admin/plans");
  await expect(invited.getByText(/Admins .* need no plan/)).toBeVisible();
  await expect(invited.getByText("Times purchased")).toHaveCount(3);
  await context.close();
});

test("a user who signs in after an admin never gets to an admin page", async ({
  page,
}) => {
  const account = await register(page);
  const ownPage = page.getByRole("heading", {
    name: `Welcome, ${account.name}`,
  });
  await signOut(page);

  await page.goto("/admin/websites");
  await signIn(page, getAdmin());
  await expect(
    page.getByRole("heading", { name: "All websites" }),
  ).toBeVisible();
  await signOut(page);
  await signIn(page, account);
  await expect(page).toHaveURL("/dashboard");
  await expect(ownPage).toBeVisible();

  await page.goto("/admin/websites");
  await expect(page).toHaveURL("/dashboard");
  await expect(ownPage).toBeVisible();
  await expect(page.getByText("Only admins can open that page.")).toBeVisible();

  await signOut(page);
  await page.goto("/admin/users");
  await expect(page).toHaveURL("/login?next=%2Fadmin%2Fusers");
  await signIn(page, account);
  await expect(page).toHaveURL("/dashboard");
});

test("an open admin page closes when another tab signs in as a user", async ({
  page,
  context,
}) => {
  const account = await register(page);
  await signOut(page);
  await page.goto("/admin/websites");
  await signIn(page, getAdmin());
  await expect(
    page.getByRole("heading", { name: "All websites" }),
  ).toBeVisible();

  const otherTab = await context.newPage();
  await otherTab.goto("/dashboard");
  await signOut(otherTab);
  await signIn(otherTab, account);
  await expect(otherTab).toHaveURL("/dashboard");

  // Playwright keeps every tab visible, so the browser does not report a return.
  await page.evaluate(() =>
    window.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(page).toHaveURL("/dashboard");
  await expect(
    page.getByRole("heading", { name: `Welcome, ${account.name}` }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Main" }).getByText("All websites"),
  ).toHaveCount(0);
});
