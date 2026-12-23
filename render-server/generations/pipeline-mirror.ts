import {
  getGenerationsRepo,
  type GenerationStatus,
} from "./repo";
import type { RenderJob } from "../queue";

function mapQueueStatus(status: RenderJob["status"]): GenerationStatus {
  switch (status) {
    case "queued":
      return "pending";
    case "rendering":
      return "running";
    case "completed":
      return "completed";
    case "failed":
      return "error";
    default:
      return "running";
  }
}

export function mirrorPipelineJob(job: RenderJob): void {
  try {
    const repo = getGenerationsRepo();
    const existing = repo.get(job.id);
    const status = mapQueueStatus(job.status);
    const step =
      job.currentStage ||
      (status === "completed"
        ? "Completed"
        : status === "error"
          ? "Failed"
          : status === "running"
            ? "Rendering"
            : "Queued");

    const outputs = job.videoUrl
      ? [{ url: job.videoUrl, contentType: "video/mp4" }]
      : [];

    const settings: Record<string, unknown> = {
      videoType: job.videoType,
      ...(job.pipeline ? job.pipeline : {}),
      ...(job.warnings ? { warnings: job.warnings } : {}),
    };

    if (!existing) {
      repo.create({
        id: job.id,
        kind: "pipeline",
        settings,
        status,
        step,
        progress: job.progress,
        outputs,
        error: job.error ?? null,
        createdAt: job.createdAt.getTime(),
      });
      return;
    }

    repo.update(job.id, {
      status,
      step,
      progress: job.progress,
      ...(job.warnings ? { settings } : {}),
      ...(job.videoUrl ? { outputs } : {}),
      error: job.error ?? null,
      ...(job.startedAt ? { startedAt: job.startedAt.getTime() } : {}),
      ...(job.completedAt ? { completedAt: job.completedAt.getTime() } : {}),
    });
  } catch (err) {
    console.warn("[PipelineMirror] Failed to mirror job", job.id, err);
  }
}
