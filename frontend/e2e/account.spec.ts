import { expect, register, signIn, test } from "./fixtures";

test("somebody signs up, signs out and returns to the page they wanted", async ({
  page,
}) => {
  const account = await register(page);

  // The public pages name the user too.
  await page.goto("/");
  await expect(
    page.getByRole("banner").getByText(account.name, { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();

  await page.getByRole("button", { name: /Account menu/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/dashboard/settings");
  await expect(page).toHaveURL("/login?next=%2Fdashboard%2Fsettings");
  await signIn(page, { ...account, password: "Wrong-password1" });
  await expect(page.getByText("Incorrect email or password")).toBeVisible();

  await signIn(page, account);
  await expect(page).toHaveURL("/dashboard/settings");
  await expect(page.getByLabel("Name")).toHaveValue(account.name);
});

test("the tokens of a session are out of reach for scripts", async ({
  page,
  context,
}) => {
  await register(page);

  expect(await page.evaluate(() => document.cookie)).toBe("");
  const cookies = await context.cookies();
  expect(cookies.length).toBeGreaterThan(0);
  expect(cookies.every((cookie) => cookie.httpOnly)).toBe(true);
});
