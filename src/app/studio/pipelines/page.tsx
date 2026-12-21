"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Search } from "lucide-react";

import {
  MODE_CATEGORIES,
  MODES,
  type ModeCategory,
} from "@/lib/modes/registry";
import { Input } from "@/components/ui/input";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";

export default function PipelinesHubPage() {
  const [activeCategory, setActiveCategory] = React.useState<
    ModeCategory | "All"
  >("All");
  const [query, setQuery] = React.useState("");

  const filteredModes = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODES.filter((mode) => {
      if (activeCategory !== "All" && mode.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        mode.title.toLowerCase().includes(q) ||
        mode.tagline.toLowerCase().includes(q) ||
        mode.category.toLowerCase().includes(q) ||
        mode.id.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, query]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Creation <span className="text-accent-ink">Pipelines</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Choose from {MODES.length} automated one-prompt video pipelines.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pipelines..."
            aria-label="Search pipelines"
            className="pl-9 bg-card border-border"
          />
        </div>
      </div>

      {/* Category filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-border">
        {(["All", ...MODE_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              activeCategory === cat
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground border border-border hover:bg-raised hover:text-foreground"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Mode cards */}
      {filteredModes.length === 0 ? (
        <Empty className="min-h-[40dvh]">
          <EmptyHeader>
            <EmptyMedia>
              <Search />
            </EmptyMedia>
            <EmptyTitle>No pipelines match</EmptyTitle>
            <EmptyDescription>
              Try clearing your search query or switching to All categories.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredModes.map((mode) => (
            <Link
              key={mode.id}
              href={`/studio/pipelines/${mode.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card hover:bg-raised/60 hover:border-primary/40 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-panel">
                <Image
                  src={mode.thumbnail}
                  alt={mode.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
                <span className="absolute top-3 left-3 rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
                  {mode.badge}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                <div className="space-y-1.5">
                  <h2 className="font-heading text-base font-semibold tracking-tight text-foreground group-hover:text-primary transition-colors">
                    {mode.title}
                  </h2>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {mode.tagline}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-border text-xs">
                  <span className="text-muted-foreground truncate">
                    {mode.category}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-primary shrink-0">
                    Launch
                    <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
