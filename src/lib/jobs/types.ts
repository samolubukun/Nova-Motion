import type { PlanPreview } from "../job-notices";

export type JobStatus = "pending" | "running" | "completed" | "error";

export type JobSource = "pipeline" | "generation";

export type JobKind =
  | "video"
  | "video-edit"
  | "image"
  | "audio"
  | "cinema"
  | "lipsync"
  | "marketing"
  | "pipeline";

export interface JobOutput {
  url: string;
  key?: string;
  contentType: string;
  width?: number;
  height?: number;
  duration?: number;
}

export interface Job {
  id: string;
  kind: JobKind;
  title: string;
  status: JobStatus;
  step: string;
  progress: number;
  outputs: JobOutput[];
  error?: string;
  warnings?: string[];
  approval?: PlanPreview | null;
  createdAt: number;
  updatedAt?: number;
  source: JobSource;
  mode?: string;
  prompt?: string;
  thumbnailUrl?: string;
  provider?: string;
  model?: string;
  estUsd?: number;
}

export interface JobFilter {
  kind?: JobKind;
  source?: JobSource;
  status?: JobStatus;
}

export interface PollSnapshot {
  status: JobStatus;
  step?: string;
  progress?: number;
  outputs?: JobOutput[];
  error?: string;
  warnings?: string[];
  approval?: PlanPreview | null;
  provider?: string;
  model?: string;
}

/**
 * Where to fetch one output of a job. Studio generations get the stable,
 * prompt-named `/api/generations/:id/file` address; pipeline jobs use the
 * raw output URL.
 */
export function outputHref(job: Job, index = 0, download = false): string {
  const output = job.outputs[index];
  if (!output) return "#";
  if (job.source !== "generation") return output.url;
  return `/api/generations/${encodeURIComponent(job.id)}/file?i=${index}${download ? "&download" : ""}`;
}
