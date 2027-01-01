import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import Breadcrumb from "./Breadcrumb";

const usePathname = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname }));

it("shows only the name of a main page", () => {
  usePathname.mockReturnValue("/dashboard/websites");
  render(<Breadcrumb />);

  expect(screen.getByText("Websites")).toHaveAttribute("aria-current", "page");
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

it("leads from a user back to the list of users", () => {
  usePathname.mockReturnValue("/admin/users/6b36c0c2");
  render(<Breadcrumb />);

  expect(screen.getByText("User details")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute(
    "href",
    "/admin/users",
  );
});

it.each([
  ["/dashboard/websites/new", "Add website", "Websites"],
  ["/dashboard/websites/6b36c0c2", "Website details", "Websites"],
  ["/dashboard/websites/6b36c0c2/audits/7c1d", "Audit report", "Websites"],
  ["/dashboard/billing/checkout", "Checkout", "Billing"],
])("leads from %s back to its section", (pathname, name, section) => {
  usePathname.mockReturnValue(pathname);
  render(<Breadcrumb />);

  expect(screen.getByText(name)).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: section })).toHaveAttribute(
    "href",
    `/dashboard/${section.toLowerCase()}`,
  );
});
