import { test as base, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

export { expect };

export type Account = { name: string; email: string; password: string };

/** A failed request is part of some tests. Everything else in the console is a mistake. */
const isExpected = (text: string) =>
  /^Failed to load resource: .* status of 4\d\d/.test(text);

/** Fails when the browser reports an error, which includes everything that the policy blocks. */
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

/** Ends on the dashboard. The address is used only once, so tests do not meet each other. */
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

export const getAdmin = () => ({
  email: process.env.E2E_ADMIN_EMAIL ?? "",
  password: process.env.E2E_ADMIN_PASSWORD ?? "",
});
