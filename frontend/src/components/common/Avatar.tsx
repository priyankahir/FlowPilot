import { cn } from "@/lib/utils";

/** Of the first and the last word: "Asha Mehta" becomes "AM". */
const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter((_, index, words) => index === 0 || index === words.length - 1)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

const SIZES = {
  sm: "size-7 text-xs",
  md: "size-9 text-xs",
  lg: "size-14 text-lg",
};

type AvatarProps = { name: string; size?: keyof typeof SIZES };

/** The name itself stands next to it, so it is not read aloud twice. */
const Avatar = ({ name, size = "sm" }: AvatarProps) => (
  <span
    aria-hidden
    className={cn(
      "flex shrink-0 items-center justify-center rounded-full border border-(--color-primary-border) bg-(--color-primary-subtle) font-semibold text-(--text-link)",
      SIZES[size],
    )}
  >
    {getInitials(name)}
  </span>
);

export default Avatar;
