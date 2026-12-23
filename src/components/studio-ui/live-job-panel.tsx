"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
} from "lucide-react";

import { useJobs } from "@/lib/jobs/store";
import type { Job } from "@/lib/jobs/types";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { PhaseRail } from "@/components/studio-ui/phase-rail";
import { PlanReview, ReviewToggle } from "@/components/studio-ui/plan-review";

export function LiveJobPanel({ modeId }: { modeId: string }) {
  const allJobs = useJobs({ source: "pipeline" });
  const recent = React.useMemo(() => allJobs.slice(0, 5), [allJobs]);

  return (
    <section
      aria-label="Live pipeline jobs"
      className="rounded-xl border border-border bg-panel p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="size-4 text-primary shrink-0" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground truncate">
            Live Jobs · {modeId}
          </h2>
        </div>
        <Link
          href="/studio/library"
          className="text-[11px] font-medium text-primary hover:underline shrink-0"
        >
          Open Library
        </Link>
      </div>

      <ReviewToggle />

      {recent.length === 0 ? (
        <Empty className="p-5 min-h-0 bg-card/40">
          <EmptyHeader>
            <EmptyMedia className="size-8 mb-0">
              <Activity className="size-4" />
            </EmptyMedia>
            <EmptyTitle className="text-xs">No active renders</EmptyTitle>
            <EmptyDescription className="text-[11px]">
              Submit a prompt to track live server steps and progress here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-2.5" aria-live="polite">
          {recent.map((job) => (
            <JobRow key={job.id} job={job} />
          ))}
        </div>
      )}
    </section>
  );
}

function JobRow({ job }: { job: Job }) {
  const isActive = job.status === "pending" || job.status === "running";
  const output = job.outputs[0];

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2">
      <div className="flex items-center gap-2 min-w-0">
        {isActive ? (
          <Spinner className="size-3.5 text-primary shrink-0" label={job.status} />
        ) : job.status === "completed" ? (
          <CheckCircle2 className="size-3.5 text-primary shrink-0" />
        ) : (
          <AlertCircle className="size-3.5 text-destructive shrink-0" />
        )}
        <p className="text-xs font-medium text-foreground truncate">{job.title}</p>
      </div>

      <p className="text-[11px] text-muted-foreground line-clamp-2">
        {job.error || job.step || job.status}
      </p>

      {job.warnings && job.warnings.length > 0 && (
        <ul className="space-y-0.5 rounded-md border border-border bg-panel p-2 text-[11px] text-muted-foreground">
          {job.warnings.map((warning) => (
            <li key={warning}>⚠ {warning}</li>
          ))}
        </ul>
      )}

      {isActive && job.approval && <PlanReview jobId={job.id} plan={job.approval} />}

      {isActive && (
        <div className="space-y-2">
          <PhaseRail progress={job.progress} status={job.status} />
          <Progress value={job.progress} className="h-1" />
          <p className="font-mono text-[10px] tabular-nums text-muted-foreground text-right">
            {Math.round(job.progress)}%
          </p>
        </div>
      )}

      {job.status === "completed" && output?.url && (
        <div className="flex items-center gap-1.5 pt-0.5">
          <Button variant="outline" size="xs" asChild>
            <a href={output.url} target="_blank" rel="noreferrer">
              <ExternalLink className="size-3" />
              Open
            </a>
          </Button>
          <Button variant="secondary" size="xs" asChild>
            <a href={output.url} download>
              <Download className="size-3" />
              Download
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
