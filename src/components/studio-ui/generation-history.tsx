"use client";

import * as React from "react";
import { Clapperboard, type LucideIcon } from "lucide-react";
import { useJobs } from "@/lib/jobs/store";
import { deleteGeneration, hydrateGenerations } from "@/lib/jobs/generations-client";
import { outputHref, type Job, type JobKind } from "@/lib/jobs/types";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { JobCard } from "./job-card";
import { MediaViewer } from "./media-viewer";
import { cn } from "@/lib/utils";

export function GenerationHistory({
  kind,
  emptyTitle = "No generations yet",
  emptyDescription = "Write a prompt below to create your first output.",
  columnsClass = "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  icon: EmptyIcon = Clapperboard,
  starters,
  onPickStarter,
}: {
  kind: JobKind;
  emptyTitle?: string;
  emptyDescription?: string;
  columnsClass?: string;
  /** Icon for the empty state; each tool passes its own. */
  icon?: LucideIcon;
  /** Example prompts shown as one-click chips while there is no history. */
  starters?: readonly string[];
  onPickStarter?: (starter: string) => void;
}) {
  const jobs = useJobs({ kind });
  const [viewerJob, setViewerJob] = React.useState<Job | null>(null);

  React.useEffect(() => {
    void hydrateGenerations(kind);
  }, [kind]);

  if (jobs.length === 0) {
    return (
      <Empty className="min-h-[340px]">
        <EmptyHeader>
          <EmptyMedia>
            <EmptyIcon />
          </EmptyMedia>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          <EmptyDescription>{emptyDescription}</EmptyDescription>
        </EmptyHeader>
        {starters && onPickStarter && (
          <div className="mt-5 flex w-full max-w-xl flex-col gap-2" aria-label="Starter prompts">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Try one
            </p>
            {starters.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => onPickStarter(starter)}
                className="rounded-xl border border-border bg-panel px-3.5 py-2.5 text-left text-xs leading-relaxed text-foreground/90 transition-colors hover:border-primary/50 hover:bg-raised focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {starter}
              </button>
            ))}
          </div>
        )}
      </Empty>
    );
  }

  return (
    <>
      <div className={cn("grid gap-4", columnsClass)}>
        {jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            onOpen={setViewerJob}
            onDelete={(j) => void deleteGeneration(j.id)}
          />
        ))}
      </div>

      {viewerJob && viewerJob.outputs[0] && (
        <MediaViewer
          open={true}
          onOpenChange={(open) => {
            if (!open) setViewerJob(null);
          }}
          title={viewerJob.title}
          url={viewerJob.outputs[0].url}
          contentType={viewerJob.outputs[0].contentType}
          prompt={viewerJob.prompt}
          downloadHref={outputHref(viewerJob, 0, true)}
        />
      )}
    </>
  );
}
