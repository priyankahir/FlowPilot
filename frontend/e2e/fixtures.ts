import { test as base, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

export { expect };

export type Account = { name: string; email: string; password: string };

/** A failed request is part of some tests. Everything else in the console is a mistake. */
const isExpected = (text: string) =>
  /^Failed to load resource: .* status of 4\d\d/.test(text);

export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error" && !isExpected(message.text())) {
          errors.push(message.text());
        }
      });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export async function register(page: Page): Promise<Account> {
  const id = randomUUID().slice(0, 8);
  const account = {
    name: `Visitor ${id}`,
    email: `${id}@e2e.test`,
    password: `Secret-${id}1`,
  };
  await page.goto("/register");
  await page.getByLabel("Name").fill(account.name);
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/dashboard");
  return account;
}

export async function signIn(
  page: Page,
  { email, password }: Pick<Account, "email" | "password">,
): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: /Account menu/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
}

/** Audits a real website, so it needs the internet. example.com is meant for such use. */
export async function openFirstReport(page: Page): Promise<void> {
  await page.goto("/dashboard/websites/new");
  await page.getByLabel("Address").fill("example.com");
  await page.getByLabel("Name").fill("Example");
  await page.getByRole("button", { name: "Add website" }).click();
  await expect(page.getByRole("heading", { name: "Example" })).toBeVisible();

  const audit = page.getByRole("row").filter({ hasText: /Schedule|You/ });
  await expect(audit).toContainText(/\d{2,3}$/, { timeout: 90_000 });
  await audit.getByRole("link").click();
  await expect(
    page.getByRole("heading", { name: "How the score is made" }),
  ).toBeVisible();
}

export const getAdmin = () => ({
  email: process.env.E2E_ADMIN_EMAIL ?? "",
  password: process.env.E2E_ADMIN_PASSWORD ?? "",
});
