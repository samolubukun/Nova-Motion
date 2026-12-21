"use client";

import { toast } from "sonner";
import { addJob, removeJob, startPolling, updateJob } from "./store";
import type { Job, JobKind, JobOutput, JobStatus, PollSnapshot } from "./types";

interface ServerGenerationRow {
  id: string;
  kind: JobKind;
  settings: Record<string, unknown>;
  status: JobStatus;
  step: string;
  progress: number | null;
  outputs: JobOutput[];
  error: string | null;
  provider: string | null;
  model: string | null;
  estUsd: number | null;
  createdAt: number;
}

function rowToJob(row: ServerGenerationRow): Job {
  const prompt =
    typeof row.settings?.prompt === "string" ? row.settings.prompt : undefined;
  const title = prompt
    ? prompt.slice(0, 60)
    : `${row.kind.replace("-", " ")} generation`;

  return {
    id: row.id,
    kind: row.kind,
    source: row.kind === "pipeline" ? "pipeline" : "generation",
    title,
    prompt,
    status: row.status,
    step: row.step || row.status,
    progress: row.progress ?? (row.status === "completed" ? 100 : 0),
    outputs: row.outputs ?? [],
    error: row.error ?? undefined,
    provider: row.provider ?? undefined,
    model: row.model ?? undefined,
    estUsd: row.estUsd ?? undefined,
    createdAt: row.createdAt,
  };
}

async function fetchGenerationSnapshot(id: string): Promise<PollSnapshot> {
  const res = await fetch(`/api/generations/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 404) {
      return { status: "error", step: "Not found", error: "Generation not found." };
    }
    throw new Error(body?.error || `Server returned ${res.status}`);
  }
  const data = (await res.json()) as { job?: ServerGenerationRow };
  const row = data.job;
  if (!row) throw new Error("Malformed response from server");

  return {
    status: row.status,
    step: row.step,
    progress: row.progress ?? (row.status === "completed" ? 100 : undefined),
    outputs: row.outputs,
    error: row.error ?? undefined,
    provider: row.provider ?? undefined,
    model: row.model ?? undefined,
  };
}

export async function submitGeneration(
  settings: Record<string, unknown> & { kind: JobKind }
): Promise<Job> {
  const res = await fetch("/api/generations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });

  const data = (await res.json().catch(() => ({}))) as {
    job?: ServerGenerationRow;
    error?: string;
    details?: Array<{ path: string; message: string }>;
  };

  if (!res.ok || !data.job) {
    const detail = data.details?.[0]?.message;
    const message = detail || data.error || `Request failed (${res.status})`;
    toast.error(message);
    throw new Error(message);
  }

  const job = rowToJob(data.job);
  addJob(job);

  startPolling(job.id, fetchGenerationSnapshot, {
    onComplete: (done) => {
      toast.success(`${done.kind} ready`);
    },
    onError: (failed) => {
      toast.error(failed.error || "Generation failed");
    },
  });

  return job;
}

export async function hydrateGenerations(kind?: JobKind): Promise<void> {
  try {
    const query = kind ? `?kind=${encodeURIComponent(kind)}&limit=50` : "?limit=50";
    const res = await fetch(`/api/generations${query}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { jobs?: ServerGenerationRow[] };
    if (!Array.isArray(data.jobs)) return;
    for (const row of data.jobs) {
      const job = rowToJob(row);
      addJob(job);
      if (job.status === "pending" || job.status === "running") {
        startPolling(job.id, fetchGenerationSnapshot);
      }
    }
  } catch {
    // Non-blocking: local cache still displays until server comes back
  }
}

export async function deleteGeneration(id: string): Promise<void> {
  removeJob(id);
  try {
    const res = await fetch(`/api/generations/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok && res.status !== 404) {
      const data = await res.json().catch(() => ({}));
      toast.error(data?.error || "Failed to remove from server");
    }
  } catch {
    toast.error("Lost connection while deleting generation");
  }
}

export { updateJob };
