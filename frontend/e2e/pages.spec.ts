import { expect, register, test } from "./fixtures";

const PUBLIC_PAGES = [
  "/",
  "/pricing",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password?token=unknown",
];
const PRIVATE_PAGES = [
  "/dashboard",
  "/dashboard/websites",
  "/dashboard/websites/new",
  "/dashboard/billing",
  "/dashboard/settings",
];

const pageWidths = () => ({
  content: document.documentElement.scrollWidth,
  window: document.documentElement.clientWidth,
});

for (const path of PUBLIC_PAGES) {
  test(`${path} works under the policy and fits the screen`, async ({
    page,
  }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { content, window } = await page.evaluate(pageWidths);
    expect(content).toBeLessThanOrEqual(window);
  });
}

test("the pages behind the sign-in work under the policy and fit the screen", async ({
  page,
}) => {
  await register(page);
  for (const path of PRIVATE_PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { content, window } = await page.evaluate(pageWidths);
    expect(content, path).toBeLessThanOrEqual(window);
  }
});

test("an unknown address is answered with 404", async ({ page }) => {
  const response = await page.goto("/unknown");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("a script that was injected into a page does not run", async ({
  page,
  consoleErrors,
}) => {
  await page.goto("/");
  const hasRun = await page.evaluate(async () => {
    const image = document.createElement("div");
    image.innerHTML = `<img src="data:," onerror="window.injected = true">`;
    document.body.append(image);
    await new Promise((resolve) => setTimeout(resolve, 500));
    return "injected" in window;
  });

  expect(hasRun).toBe(false);
  expect(consoleErrors.join()).toContain("Content Security Policy");
  consoleErrors.length = 0;
});
