"use client";

import * as React from "react";
import { AlertCircle, Download, Expand, Trash2 } from "lucide-react";
import { outputHref, type Job } from "@/lib/jobs/types";
import { ClipPlayer } from "@/components/studio-ui/clip-player";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export function JobCard({
  job,
  onOpen,
  onDelete,
  className,
}: {
  job: Job;
  onOpen?: (job: Job) => void;
  onDelete?: (job: Job) => void;
  className?: string;
}) {
  const output = job.outputs[0];
  const isActive = job.status === "pending" || job.status === "running";

  return (
    <article
      className={cn(
        "rounded-xl border border-border bg-card overflow-hidden flex flex-col",
        className
      )}
    >
      {/* Media / Status area */}
      <div className="relative bg-panel min-h-[160px] flex items-center justify-center">
        {isActive && (
          <div className="flex flex-col items-center gap-3 p-6 text-center w-full" aria-live="polite">
            <Spinner className="size-5 text-primary" label={job.step} />
            <p className="text-xs font-medium text-foreground">{job.step || "Working…"}</p>
            <Progress value={job.progress} className="h-1.5 max-w-[180px]" />
          </div>
        )}

        {job.status === "error" && (
          <div className="flex flex-col items-center gap-2 p-6 text-center" role="alert">
            <AlertCircle className="size-5 text-destructive" />
            <p className="text-xs font-medium text-destructive">Generation failed</p>
            <p className="text-[11px] text-muted-foreground max-w-xs leading-relaxed">
              {job.error || "Unknown error"}
            </p>
          </div>
        )}

        {job.status === "completed" && output && (
          output.contentType.startsWith("video/") ? (
            <video
              src={output.url}
              controls
              preload="metadata"
              className="w-full aspect-video object-contain bg-black"
            />
          ) : output.contentType.startsWith("audio/") ? (
            <div className="w-full p-5 space-y-2">
              <ClipPlayer src={output.url} label={job.title} />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpen?.(job)}
              className="group relative w-full aspect-square overflow-hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={output.url}
                alt={job.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              {job.outputs.length > 1 && (
                <span className="absolute top-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {job.outputs.length}
                </span>
              )}
            </button>
          )
        )}
      </div>

      {/* Footer metadata */}
      <div className="flex items-center justify-between gap-2 border-t border-border p-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-foreground truncate">{job.title}</p>
          <p className="text-[11px] text-muted-foreground font-mono truncate">
            {job.model || job.kind}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {job.status === "completed" && output && (
            <>
              {onOpen && !output.contentType.startsWith("audio/") && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onOpen(job)}
                  aria-label="Inspect output"
                >
                  <Expand className="size-3.5" />
                </Button>
              )}
              <Button variant="ghost" size="icon-xs" asChild>
                <a href={outputHref(job, 0, true)} download aria-label="Download output">
                  <Download className="size-3.5" />
                </a>
              </Button>
            </>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onDelete(job)}
              aria-label={`Delete ${job.title}`}
            >
              <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
