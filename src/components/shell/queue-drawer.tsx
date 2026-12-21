"use client";

import * as React from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Trash2,
} from "lucide-react";

import { removeJob, useJobs } from "@/lib/jobs/store";
import type { Job } from "@/lib/jobs/types";
import { useStudio } from "@/lib/studio-store";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";

function formatElapsed(createdAt: number, now: number, finishedAt?: number): string {
  const end = finishedAt ?? now;
  const seconds = Math.max(0, Math.floor((end - createdAt) / 1000));
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs.toString().padStart(2, "0")}s`;
}

export function QueueDrawer() {
  const { isDrawerOpen, setIsDrawerOpen, clearCompleted } = useStudio();
  const jobs = useJobs();
  const [now, setNow] = React.useState(() => Date.now());

  const activeCount = jobs.filter(
    (j) => j.status === "pending" || j.status === "running"
  ).length;
  const hasFinished = jobs.some(
    (j) => j.status === "completed" || j.status === "error"
  );

  React.useEffect(() => {
    if (!isDrawerOpen || activeCount === 0) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isDrawerOpen, activeCount]);

  return (
    <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
      <SheetContent side="right" className="gap-0 p-0">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Activity className="size-4 text-primary" />
            <span>Job Queue</span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              ({activeCount} active)
            </span>
          </SheetTitle>
          <SheetDescription>
            Live status from the render server and studio generations engine.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-4 space-y-3" aria-live="polite">
          {jobs.length === 0 ? (
            <Empty className="my-8 border-border bg-card/40">
              <EmptyHeader>
                <EmptyMedia>
                  <Activity />
                </EmptyMedia>
                <EmptyTitle>No jobs in queue</EmptyTitle>
                <EmptyDescription>
                  Start a pipeline or studio generation to track live progress here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            jobs.map((job) => (
              <QueueJobItem key={job.id} job={job} now={now} />
            ))
          )}
        </div>

        {hasFinished && (
          <div className="border-t border-border p-4 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={clearCompleted}
            >
              Clear finished jobs
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function QueueJobItem({ job, now }: { job: Job; now: number }) {
  const isFinished = job.status === "completed" || job.status === "error";
  const primaryOutput = job.outputs[0];

  return (
    <div className="rounded-xl border border-border bg-card p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <StatusIcon status={job.status} />
            <p className="text-sm font-medium text-foreground truncate">
              {job.title}
            </p>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {job.error || job.step || job.status}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={() => removeJob(job.id)}
          aria-label={`Remove ${job.title}`}
        >
          <Trash2 className="size-3.5 text-muted-foreground" />
        </Button>
      </div>

      {(job.status === "pending" || job.status === "running") && (
        <div className="space-y-1">
          <Progress value={job.progress} className="h-1.5" />
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-muted-foreground">
            <span>{Math.round(job.progress)}%</span>
            <span>{formatElapsed(job.createdAt, now)}</span>
          </div>
        </div>
      )}

      {isFinished && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
            {formatElapsed(job.createdAt, now, job.updatedAt)}
          </span>
          {job.status === "completed" && primaryOutput?.url && (
            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="xs" asChild>
                <a
                  href={primaryOutput.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink className="size-3" />
                  Open
                </a>
              </Button>
              <Button variant="secondary" size="xs" asChild>
                <a href={primaryOutput.url} download>
                  <Download className="size-3" />
                  Download
                </a>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatusIcon({ status }: { status: Job["status"] }) {
  switch (status) {
    case "pending":
    case "running":
      return <Spinner className="size-3.5 text-primary" label={status} />;
    case "completed":
      return <CheckCircle2 className="size-3.5 shrink-0 text-primary" />;
    case "error":
      return <AlertCircle className="size-3.5 shrink-0 text-destructive" />;
  }
}
