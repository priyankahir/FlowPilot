import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import PublicFooter from "./PublicFooter";
import PublicHeader from "./PublicHeader";

type PublicFrameProps = {
  /** Stands above the content and may use the whole width of the page. */
  hero?: ReactNode;
  accountLinks?: ReactNode;
  children: ReactNode;
};

/** Header, gutters, content width and footer of the pages outside the dashboard. */
const PublicFrame = ({ hero, accountLinks, children }: PublicFrameProps) => (
  <div className="flex min-h-dvh flex-col">
    <PublicHeader accountLinks={accountLinks} />
    <main className="flex flex-1 flex-col px-4 pb-16 sm:px-6 xl:px-8">
      {hero}
      <div
        className={cn(
          "mx-auto flex w-full max-w-6xl flex-1 flex-col",
          hero ? "pt-16 sm:pt-20" : "pt-6 sm:pt-10",
        )}
      >
        {children}
      </div>
    </main>
    <PublicFooter />
  </div>
);

export default PublicFrame;
