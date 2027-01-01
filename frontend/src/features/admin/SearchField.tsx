"use client";

import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";

const TYPING_PAUSE_MS = 300;

type SearchFieldProps = {
  /** Such as "Search users". */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
};

/** Searches by itself as soon as somebody stops typing. */
const SearchField = ({
  label,
  placeholder,
  value,
  onChange,
}: SearchFieldProps) => {
  const [text, setText] = useState(value);

  const search = useEffectEvent(() => {
    if (text.trim() !== value) onChange(text.trim());
  });
  useEffect(() => {
    const timer = setTimeout(search, TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute inset-y-0 left-3 z-10 my-auto size-4 text-(--text-muted)"
        aria-hidden
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        maxLength={100}
        className="pl-9"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  );
};

export default SearchField;
