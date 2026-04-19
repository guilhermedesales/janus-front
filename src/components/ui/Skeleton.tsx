import type { HTMLAttributes } from "react";

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export default function Skeleton({ className = "", ...props }: SkeletonProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-md bg-slate-200/80 dark:bg-slate-700/70 ${className}`}
      aria-hidden="true"
      {...props}
    >
      <span className="pointer-events-none absolute inset-y-0 left-[-35%] w-[40%] animate-janus-shimmer bg-linear-to-r from-transparent via-white/70 to-transparent dark:via-slate-100/15" />
    </div>
  );
}
