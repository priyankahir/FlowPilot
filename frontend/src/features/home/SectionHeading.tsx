import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  /** Names the section and is the target of links to it. */
  id: string;
  title: string;
  text: string;
  className?: string;
};

const SectionHeading = ({
  id,
  title,
  text,
  className,
}: SectionHeadingProps) => (
  <div className={cn("text-center", className)}>
    <h2 id={id} className="text-2xl font-semibold sm:text-3xl">
      {title}
    </h2>
    <p className="mt-2 text-md text-(--text-secondary-strong)">{text}</p>
  </div>
);

export default SectionHeading;
