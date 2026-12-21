"use client";

import * as React from "react";
import {
  Copy,
  Check,
  Download,
  FolderOpen,
  LayoutGrid,
  List,
  Search,
  Trash2,
} from "lucide-react";

import { useJobs } from "@/lib/jobs/store";
import { deleteGeneration, hydrateGenerations } from "@/lib/jobs/generations-client";
import { outputHref, type Job, type JobKind, type JobStatus } from "@/lib/jobs/types";
import { ClipPlayer } from "@/components/studio-ui/clip-player";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { JobCard } from "@/components/studio-ui/job-card";
import { cn } from "@/lib/utils";

const KIND_OPTIONS: Array<{ value: JobKind | "all"; label: string }> = [
  { value: "all", label: "All kinds" },
  { value: "pipeline", label: "Pipelines" },
  { value: "video", label: "Video" },
  { value: "video-edit", label: "Edit Video" },
  { value: "image", label: "Image" },
  { value: "audio", label: "Audio" },
  { value: "cinema", label: "Cinema" },
  { value: "lipsync", label: "Lipsync" },
  { value: "marketing", label: "Marketing" },
];

export function LibraryView() {
  const jobs = useJobs();
  const [view, setView] = React.useState<"grid" | "list">("grid");
  const [kindFilter, setKindFilter] = React.useState<JobKind | "all">("all");
  const [statusFilter, setStatusFilter] = React.useState<JobStatus | "all">("all");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<Job | null>(null);
  const [copiedPrompt, setCopiedPrompt] = React.useState(false);

  React.useEffect(() => {
    void hydrateGenerations();
  }, []);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (kindFilter !== "all" && job.kind !== kindFilter) return false;
      if (statusFilter !== "all" && job.status !== statusFilter) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        (job.prompt ?? "").toLowerCase().includes(q) ||
        job.kind.toLowerCase().includes(q) ||
        (job.model ?? "").toLowerCase().includes(q)
      );
    });
  }, [jobs, kindFilter, statusFilter, query]);

  const copyText = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  return (
    <div className="space-y-6 pb-12">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Library
          </h1>
          <p className="text-sm text-muted-foreground">
            Every output from Create tools, guided Studios, and automated Pipelines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search prompts..."
              className="h-9 pl-8 bg-card border-border text-xs"
            />
          </div>

          <Select
            value={kindFilter}
            onValueChange={(v) => setKindFilter(v as JobKind | "all")}
          >
            <SelectTrigger size="sm" className="bg-card border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              {KIND_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as JobStatus | "all")}
          >
            <SelectTrigger size="sm" className="bg-card border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="running">Running</SelectItem>
              <SelectItem value="pending">Queued</SelectItem>
              <SelectItem value="error">Failed</SelectItem>
            </SelectContent>
          </Select>

          <div className="inline-flex rounded-lg border border-border bg-panel p-0.5">
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-label="Grid view"
              className={cn(
                "rounded-md p-1.5 transition-colors",
                view === "grid" ? "bg-raised text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-label="List view"
              className={cn(
                "rounded-md p-1.5 transition-colors",
                view === "list" ? "bg-raised text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="size-3.5" />
            </button>
          </div>
        </div>
      </header>

      {filtered.length === 0 ? (
        <Empty className="min-h-[45dvh]">
          <EmptyHeader>
            <EmptyMedia>
              <FolderOpen />
            </EmptyMedia>
            <EmptyTitle>No items found</EmptyTitle>
            <EmptyDescription>
              Run any studio tool or pipeline to build your library, or clear your filters.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onOpen={setSelected}
              onDelete={(j) => void deleteGeneration(j.id)}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card divide-y divide-border">
          {filtered.map((job) => (
            <div
              key={job.id}
              className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-raised/40 transition-colors"
            >
              <button
                type="button"
                onClick={() => setSelected(job)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="text-sm font-medium text-foreground truncate">{job.title}</p>
                <p className="text-xs text-muted-foreground font-mono truncate">
                  {job.kind} · {job.status} · {job.model || job.source}
                </p>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                {job.outputs[0]?.url && (
                  <Button variant="ghost" size="icon-xs" asChild>
                    <a href={outputHref(job, 0, true)} download aria-label="Download">
                      <Download className="size-3.5" />
                    </a>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => void deleteGeneration(job.id)}
                  aria-label="Delete"
                >
                  <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Sheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <SheetContent side="right" className="overflow-y-auto">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="truncate pr-6">{selected.title}</SheetTitle>
              </SheetHeader>
              <div className="p-5 space-y-5">
                {selected.outputs[0]?.url && (
                  <div className="overflow-hidden rounded-xl border border-border bg-black">
                    {selected.outputs[0].contentType.startsWith("video/") ? (
                      <video
                        src={selected.outputs[0].url}
                        controls
                        className="w-full aspect-video object-contain"
                      />
                    ) : selected.outputs[0].contentType.startsWith("audio/") ? (
                      <div className="p-4 bg-panel">
                        <ClipPlayer src={selected.outputs[0].url} label={selected.title} />
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selected.outputs[0].url}
                        alt={selected.title}
                        className="w-full object-contain"
                      />
                    )}
                  </div>
                )}

                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-border bg-card p-2.5">
                    <dt className="text-muted-foreground">Kind</dt>
                    <dd className="font-mono text-foreground mt-0.5">{selected.kind}</dd>
                  </div>
                  <div className="rounded-lg border border-border bg-card p-2.5">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd className="font-mono text-foreground mt-0.5">{selected.status}</dd>
                  </div>
                  {selected.model && (
                    <div className="rounded-lg border border-border bg-card p-2.5">
                      <dt className="text-muted-foreground">Model</dt>
                      <dd className="font-mono text-foreground mt-0.5 truncate">{selected.model}</dd>
                    </div>
                  )}
                  {selected.provider && (
                    <div className="rounded-lg border border-border bg-card p-2.5">
                      <dt className="text-muted-foreground">Provider</dt>
                      <dd className="font-mono text-foreground mt-0.5">{selected.provider}</dd>
                    </div>
                  )}
                </dl>

                {selected.prompt && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground">Prompt</p>
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => copyText(selected.prompt!)}
                      >
                        {copiedPrompt ? (
                          <Check className="size-3 text-primary" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                        {copiedPrompt ? "Copied" : "Copy"}
                      </Button>
                    </div>
                    <p className="rounded-lg border border-border bg-card p-3 text-xs text-foreground leading-relaxed">
                      {selected.prompt}
                    </p>
                  </div>
                )}

                {selected.outputs[0]?.url && (
                  <Button className="w-full" asChild>
                    <a href={outputHref(selected, 0, true)} download>
                      <Download className="size-4" />
                      Download output
                    </a>
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
