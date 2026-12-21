"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Composer({
  className,
  children,
  onSubmit,
}: {
  className?: string;
  children: React.ReactNode;
  onSubmit?: () => void;
}) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && onSubmit) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className={cn(
        "rounded-2xl border border-border bg-card p-4 shadow-[var(--composer-shadow)] space-y-3 transition-[border-color,box-shadow] focus-within:border-primary/50 focus-within:ring-[3px] focus-within:ring-primary/15",
        className
      )}
    >
      {children}
    </div>
  );
}

export function ComposerPrompt({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full min-h-[96px] resize-none bg-transparent px-1.5 py-1 text-[15px] md:text-sm text-foreground placeholder:text-muted-foreground outline-none leading-relaxed",
        className
      )}
      {...props}
    />
  );
}

export function ComposerBar({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-border",
        className
      )}
    >
      {children}
    </div>
  );
}

export function ComposerPill({
  className,
  children,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-panel px-2.5 text-xs font-medium text-muted-foreground hover:bg-raised hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
