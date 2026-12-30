import React from "react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  className?: string;
  lines?: number;
}

export function LoadingState({ className, lines = 3 }: LoadingStateProps) {
  return (
    <div
      className={cn("animate-pulse space-y-3 rounded-2xl border border-border bg-card p-6", className)}
      role="status"
      aria-label="Loading"
    >
      <div className="h-4 w-1/3 rounded bg-muted" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={cn("h-3 rounded bg-muted", idx === lines - 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}
