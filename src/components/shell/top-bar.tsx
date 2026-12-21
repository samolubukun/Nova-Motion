"use client";

import { ThemeToggle } from "@/components/shell/theme-toggle";
import * as React from "react";
import { usePathname } from "next/navigation";
import { Activity, Cpu, Search } from "lucide-react";

import { useStudio } from "@/lib/studio-store";
import { ALL_NAV_ITEMS } from "@/lib/nav";
import { getModeById } from "@/lib/modes/registry";
import { cn } from "@/lib/utils";

function resolvePageTitle(pathname: string): string {
  if (pathname === "/studio") return "Explore";
  if (pathname.startsWith("/studio/pipelines/")) {
    const id = pathname.split("/")[3];
    const mode = id ? getModeById(id) : undefined;
    return mode?.title ?? "Pipeline";
  }
  const match = [...ALL_NAV_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  if (match) return match.label;
  if (pathname.startsWith("/studio/kit")) return "UI Kit";
  return "Studio";
}

export function TopBar({ onOpenCommand }: { onOpenCommand: () => void }) {
  const pathname = usePathname();
  const { activeTaskCount, setIsDrawerOpen } = useStudio();
  const title = resolvePageTitle(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-md md:px-6">
      <h1 className="font-heading text-sm font-semibold tracking-tight text-foreground truncate md:text-base">
        {title}
      </h1>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenCommand}
          className="inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-xs text-muted-foreground hover:bg-raised hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Search className="size-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-panel px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-label={`Open job queue (${activeTaskCount} active)`}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            activeTaskCount > 0
              ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
              : "border-border bg-card text-muted-foreground hover:bg-raised hover:text-foreground"
          )}
        >
          <Activity className="size-3.5" />
          <span className="hidden sm:inline">Queue</span>
          <span className="font-mono tabular-nums">{activeTaskCount}</span>
        </button>

        <ThemeToggle />

        <div
          title="Provider status"
          className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs text-muted-foreground"
        >
          <Cpu className="size-3.5" />
          <span>Providers</span>
        </div>
      </div>
    </header>
  );
}
