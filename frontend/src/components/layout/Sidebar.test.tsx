import { TooltipProvider } from "@/components/ui/tooltip";
import { RESTORE_SIDEBAR_SCRIPT } from "@/hooks/useSidebar";
import { apiClient } from "@/lib/apiClient";
import QueryProvider from "@/providers/QueryProvider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Sidebar from "./Sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));

const get = vi.spyOn(apiClient, "get");
const page = document.documentElement;

beforeEach(() => {
  get.mockResolvedValue({ data: { data: { role: "user" } } });
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  delete page.dataset.sidebar;
});

const renderSidebar = () =>
  render(
    <QueryProvider>
      <TooltipProvider>
        <Sidebar plan={null} />
      </TooltipProvider>
    </QueryProvider>,
  );

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const loadPageAgain = () => {
  delete page.dataset.sidebar;
  new Function(RESTORE_SIDEBAR_SCRIPT)();
};

it("is still collapsed when the page is loaded again", async () => {
  renderSidebar();
  await press("Collapse sidebar");
  loadPageAgain();

  expect(page.dataset.sidebar).toBe("collapsed");
  expect(
    await screen.findByRole("button", { name: "Expand sidebar" }),
  ).toBeInTheDocument();
});

it("is still expanded when it was opened again", async () => {
  renderSidebar();
  await press("Collapse sidebar");
  await screen.findByRole("button", { name: "Expand sidebar" });
  await press("Expand sidebar");
  loadPageAgain();

  expect(page.dataset.sidebar).toBeUndefined();
  expect(
    await screen.findByRole("button", { name: "Collapse sidebar" }),
  ).toBeInTheDocument();
});

it("works without a memory when the browser blocks storage", async () => {
  const refuse = () => {
    throw new DOMException("Blocked", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
  loadPageAgain();
  renderSidebar();
  await press("Collapse sidebar");

  expect(
    await screen.findByRole("button", { name: "Expand sidebar" }),
  ).toBeInTheDocument();
});

it("follows a change that was made in another tab", async () => {
  renderSidebar();
  await press("Collapse sidebar");
  const [key] = Object.keys(localStorage);
  window.dispatchEvent(
    new StorageEvent("storage", { key, newValue: "expanded" }),
  );

  expect(
    await screen.findByRole("button", { name: "Collapse sidebar" }),
  ).toBeInTheDocument();
});

it("names the icons with tooltips while it is collapsed", async () => {
  renderSidebar();
  const link = screen.getByRole("link", { name: "Websites" });
  await press("Collapse sidebar");
  await screen.findByRole("button", { name: "Expand sidebar" });
  await userEvent.hover(link);

  expect(await screen.findByRole("tooltip")).toHaveTextContent("Websites");
  expect(link).toHaveAccessibleName("Websites");
});
