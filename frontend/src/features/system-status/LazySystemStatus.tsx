"use client";

import { Skeleton } from "@/components/ui/skeleton";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const Placeholder = () => <Skeleton className="h-5 w-72 max-w-full" />;

const SystemStatusLine = dynamic(() => import("./SystemStatusLine"), {
  ssr: false,
  loading: Placeholder,
});

/** Loads its code and asks the API only when the reader comes close to the end of the page. */
const LazySystemStatus = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setIsNear(true);
        observer.disconnect();
      },
      { rootMargin: "200px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="flex min-h-(--control-height) items-center">
      {isNear ? <SystemStatusLine /> : <Placeholder />}
    </div>
  );
};

export default LazySystemStatus;
