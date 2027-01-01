import Logo from "@/components/common/Logo";
import {
  navItemVariants,
  DASHBOARD_SECTIONS,
} from "@/components/layout/navigation";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import { ScoreBadge } from "@/components/ui/score";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RoutePaths } from "@/constants/routePaths";
import { Check, Plus } from "lucide-react";

const WEBSITES = [
  {
    name: "Online shop",
    address: "shop.example.com",
    interval: "hour",
    score: 94,
  },
  {
    name: "Company website",
    address: "www.example.com",
    interval: "6 hours",
    score: 78,
  },
  {
    name: "Help centre",
    address: "help.example.com",
    interval: "24 hours",
    score: 91,
  },
  {
    name: "Spring campaign",
    address: "spring.example.com",
    interval: "24 hours",
    score: 46,
    isPaused: true,
  },
  {
    name: "Blog",
    address: "blog.example.com",
    interval: "7 days",
    score: 83,
  },
];

const INTERVALS = ["hour", "6 hours", "24 hours", "7 days"];

const PreviewSidebar = () => (
  <div className="hidden w-52 shrink-0 flex-col border-r border-(--border-default) bg-(--bg-sidebar) md:flex">
    <div className="flex h-(--header-height) items-center border-b border-(--border-default) px-5">
      <Logo />
    </div>
    <ul className="space-y-1 p-3">
      {DASHBOARD_SECTIONS.map(({ label, href, icon: Icon }) => (
        <li
          key={href}
          className={navItemVariants({
            isActive: href === RoutePaths.WEBSITES,
          })}
        >
          <Icon className="size-5 shrink-0" />
          {label}
        </li>
      ))}
    </ul>
  </div>
);

const PreviewTable = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Website</TableHead>
        <TableHead className="w-[20%]">Status</TableHead>
        <TableHead className="w-[14%]">Score</TableHead>
        <TableHead className="w-[24%]">Audit interval</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {WEBSITES.map(({ name, address, interval, score, isPaused }) => (
        <TableRow key={name}>
          <TableCell className="@max-xl:row-span-2">
            <p className="font-medium">{name}</p>
            <p className="text-xs text-(--text-secondary)">{address}</p>
          </TableCell>
          <TableCell className="@max-xl:justify-self-end">
            <Badge variant={isPaused ? "neutral" : "success"} hasDot>
              {isPaused ? "Paused" : "Active"}
            </Badge>
          </TableCell>
          <TableCell className="@max-xl:mt-1 @max-xl:justify-self-end">
            <ScoreBadge score={score} />
          </TableCell>
          <TableCell className="text-(--text-secondary) @max-xl:hidden">
            Every {interval}
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

/** The list in which the interval of a website is chosen. */
const PreviewIntervals = () => (
  <div className="glass-panel absolute bottom-6 -left-5 hidden w-52 rounded-xl p-1.5 lg:block xl:-left-10">
    <p className="px-2.5 py-2 text-xs font-medium text-(--text-secondary-strong)">
      Audit every
    </p>
    <ul>
      {INTERVALS.map((interval, index) => (
        <li
          key={interval}
          className={
            index === 1
              ? "flex h-9 items-center justify-between rounded-md bg-(--color-primary-subtle) px-2.5 text-(--text-link)"
              : "flex h-9 items-center rounded-md px-2.5"
          }
        >
          {interval}
          {index === 1 && <Check className="size-4" />}
        </li>
      ))}
    </ul>
  </div>
);

/** The websites page, made of the same parts as the real one. Nothing in it can be used. */
const ProductPreview = () => (
  <figure>
    <div className="relative" inert>
      <div className="flex overflow-hidden rounded-xl border border-(--border-default) bg-(--bg-app) shadow-(--shadow-float)">
        <PreviewSidebar />
        <div className="min-w-0 flex-1">
          <div className="flex h-(--header-height) items-center justify-between border-b border-(--border-default) bg-(--bg-surface) px-4 sm:px-6">
            <p className="font-medium">Websites</p>
            <span className="flex size-7 items-center justify-center rounded-full border border-(--color-primary-border) bg-(--color-primary-subtle) text-xs font-semibold text-(--text-link)">
              AM
            </span>
          </div>
          <div className="p-4 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <p className="text-2xl font-semibold">Websites</p>
              <span className={buttonVariants()}>
                <Plus className="size-4" />
                Add website
              </span>
            </div>
            <Card className="overflow-hidden p-0">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 p-(--card-padding)">
                <p className="font-medium">5 of 10 on the Pro plan.</p>
                <Meter
                  label="Websites used"
                  value={5}
                  max={10}
                  className="w-full sm:w-64"
                />
              </div>
              <PreviewTable />
            </Card>
          </div>
        </div>
      </div>
      <PreviewIntervals />
    </div>
    <figcaption className="mt-4 text-center text-xs text-(--text-secondary-strong)">
      The list of your websites, shown with example data.
    </figcaption>
  </figure>
);

export default ProductPreview;
