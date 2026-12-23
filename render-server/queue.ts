import { v4 as uuidv4 } from "uuid";
import { VideoScript, VideoType, JobStatus } from "../shared/video-schema";
import { mirrorPipelineJob } from "./generations/pipeline-mirror";
import type { PlanPreview } from "../src/lib/job-notices";

export interface RenderJob {
  id: string;
  videoType: VideoType;
  script?: VideoScript;
  timeline?: any;
  status: JobStatus;
  progress: number;
  videoUrl?: string;
  error?: string;
  currentStage?: string;
  /** Fallbacks and quality problems the user should know about. */
  warnings?: string[];
  requireApproval?: boolean;
  /** Set while the job waits for the user to approve its plan. */
  approval?: PlanPreview;
  webhookUrl?: string;
  // Async pipeline params (used by TextToVideo/MicroDrama/UGC: the timeline or
  // final video is generated inside the job before rendering)
  pipeline?: {
    prompt?: string;
    topic?: string;
    voice?: string;
    aspectRatio?: string;
    // MicroDrama params
    idea?: string;
    script?: string;
    style?: string;
    requirement?: string;
    // UGC params
    model?: string;
    images?: string[];
    duration?: number;
    resolution?: string;
    mode?: string;
    // Multi-scene UGC params
    multiScene?: boolean;
    targetDurationSec?: number;
    lipSync?: boolean;
    // AgenticVideoGenerator params
    title?: string;
    brief?: string;
    targetAudience?: string;
    durationSeconds?: number;
    language?: string;
    tone?: string;
    keyMessages?: string[];
    callToAction?: string;
    platform?: string;
    characterDescription?: string;
    referenceImages?: string[];
    videoModel?: string;
    videoResolution?: string;
    // Luma (Ray 3.2) params
    useCase?: string;
    targetDurationSeconds?: number;
    sourceVideoUrl?: string;
    sourceVideoFileId?: string;
    explicitOperation?: string;
    videoDuration?: string;
    hdr?: boolean;
    loop?: boolean;
    editStrength?: string;
    multiKeyframes?: boolean;
    generateAudio?: boolean;
    // ComicDrama / Stickman params
    sceneCount?: number;
    // Stickman params
    animation?: string;
    // Whiteboard params (schema field name)
    animationStyle?: string;
    // Vox (paper-collage explainer) params
    theme?: string;
    arc?: string;
    music?: boolean;
  };
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

// In-memory job storage (for production, use Redis or a database)
const jobs = new Map<string, RenderJob>();

// Queue of job IDs waiting to be processed
const pendingQueue: string[] = [];

// Currently rendering job
let currentJob: string | null = null;

// Max concurrent renders (keep at 1 for now to avoid OOM)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const MAX_CONCURRENT = 1; // Reserved for future multi-concurrent render support

// Job cleanup interval (remove completed jobs after 1 hour)
const JOB_TTL_MS = 60 * 60 * 1000;

// Callback for when a job should start rendering
type RenderCallback = (job: RenderJob) => Promise<void>;
let onRenderStart: RenderCallback | null = null;

/**
 * Webhooks are caller-supplied URLs, so refuse anything that isn't plain
 * http(s) to a public host (blocks loopback / private ranges / metadata IPs).
 * Set ALLOW_PRIVATE_WEBHOOKS=true to allow them (local development).
 */
export function isSafeWebhookUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (process.env.ALLOW_PRIVATE_WEBHOOKS === "true") return true;
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) return false;
  if (host === "::1" || host === "::" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) return false;
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(host);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
  }
  return true;
}

export function enqueueExistingJob(job: RenderJob): void {
  if (!jobs.has(job.id)) jobs.set(job.id, job);
  if (!pendingQueue.includes(job.id)) pendingQueue.push(job.id);
  mirrorPipelineJob(job);
  processQueue();
}

/**
 * Register the render callback
 */
export function setRenderCallback(callback: RenderCallback) {
  onRenderStart = callback;
}

/**
 * Create a new render job and add it to the queue
 */
export function createJob(
  videoType: VideoType,
  script?: VideoScript,
  timeline?: any,
  webhookUrl?: string,
  pipeline?: RenderJob["pipeline"]
): RenderJob {
  const job: RenderJob = {
    id: uuidv4(),
    videoType,
    script,
    timeline,
    status: "queued",
    progress: 0,
    webhookUrl,
    pipeline,
    createdAt: new Date(),
    requireApproval: nextJobNeedsApproval,
  };
  nextJobNeedsApproval = false;

  jobs.set(job.id, job);
  pendingQueue.push(job.id);
  mirrorPipelineJob(job);

  // Try to process the queue
  processQueue();

  return job;
}

let nextJobNeedsApproval = false;

/** Set by the HTTP layer just before a (synchronous) handler calls createJob. */
export function setNextJobApproval(value: boolean): void {
  nextJobNeedsApproval = value;
}

const APPROVAL_TIMEOUT_MS = 60 * 60 * 1000;
const approvals = new Map<string, { resolve: () => void; timer: NodeJS.Timeout }>();
const approvedWaiting: Array<{ jobId: string; resolve: () => void }> = [];

/** Pauses a job for review and frees the render slot for the next one. */
export function waitForApproval(jobId: string, preview: PlanPreview): Promise<void> {
  const job = jobs.get(jobId);
  if (!job) return Promise.resolve();
  job.approval = preview;
  job.currentStage = "Waiting for your approval";
  mirrorPipelineJob(job);
  return new Promise<void>((resolve) => {
    const timer = setTimeout(() => decideApproval(jobId, false), APPROVAL_TIMEOUT_MS);
    timer.unref?.();
    approvals.set(jobId, { resolve, timer });
    if (currentJob === jobId) currentJob = null;
    processQueue();
  });
}

export function decideApproval(jobId: string, approved: boolean): boolean {
  const waiting = approvals.get(jobId);
  const job = jobs.get(jobId);
  if (!waiting || !job) return false;
  approvals.delete(jobId);
  clearTimeout(waiting.timer);
  job.approval = undefined;
  if (approved) {
    job.currentStage = "Approved";
    mirrorPipelineJob(job);
    approvedWaiting.push({ jobId, resolve: waiting.resolve });
    processQueue();
  } else {
    // The waiting promise is deliberately left unresolved.
    updateJobStatus(jobId, { status: "failed", error: "Plan rejected.", completedAt: new Date() });
  }
  return true;
}

export function addJobWarning(jobId: string, message: string): void {
  const job = jobs.get(jobId);
  if (!job) return;
  const warnings = job.warnings ?? [];
  if (warnings.includes(message)) return;
  job.warnings = [...warnings, message];
  mirrorPipelineJob(job);
}

/**
 * Get a job by ID
 */
export function getJob(jobId: string): RenderJob | undefined {
  return jobs.get(jobId);
}

/**
 * Update job status
 */
export function updateJobStatus(
  jobId: string,
  updates: Partial<Pick<RenderJob, "status" | "progress" | "videoUrl" | "error" | "currentStage" | "startedAt" | "completedAt">>
) {
  const job = jobs.get(jobId);
  if (!job) return;

  Object.assign(job, updates);
  mirrorPipelineJob(job);

  // If job is done (completed or failed), clear current job, send webhook, and process next
  if (updates.status === "completed" || updates.status === "failed") {
    if (job.webhookUrl) {
      console.log(`[Webhook] Triggering callback for job ${job.id} to ${job.webhookUrl}`);
      if (!isSafeWebhookUrl(job.webhookUrl)) {
        console.warn(`[Webhook] Refusing to call non-public webhook URL for job ${job.id}.`);
      } else fetch(job.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        redirect: "error",
        body: JSON.stringify({
          jobId: job.id,
          status: job.status,
          progress: job.progress,
          videoUrl: job.videoUrl,
          error: job.error,
          createdAt: job.createdAt,
          completedAt: job.completedAt,
        }),
      }).catch((webhookErr) => {
        console.warn(`[Webhook] Failed triggering callback for job ${job.id}:`, webhookErr.message);
      });
    }

    if (currentJob === jobId) {
      currentJob = null;
    }
    processQueue();
  }
}

/**
 * Process the queue - start rendering if there's capacity
 */
async function processQueue() {
  // Check if we can start a new render
  if (currentJob !== null) return;
  const resumed = approvedWaiting.shift();
  if (resumed) {
    currentJob = resumed.jobId;
    resumed.resolve();
    return;
  }
  if (pendingQueue.length === 0) return;
  if (!onRenderStart) return;

  // Get next job from queue
  const nextJobId = pendingQueue.shift();
  if (!nextJobId) return;

  const job = jobs.get(nextJobId);
  if (!job) {
    // Job was deleted, try next
    processQueue();
    return;
  }

  // Start rendering
  currentJob = nextJobId;
  job.status = "rendering";
  job.startedAt = new Date();
  mirrorPipelineJob(job);

  try {
    await onRenderStart(job);
  } catch (err) {
    // Error is handled in the renderer
    console.error(`Queue: Render failed for job ${nextJobId}:`, err);
  }
}

/**
 * Get queue statistics
 */
export function getQueueStats() {
  return {
    pending: pendingQueue.length,
    rendering: currentJob ? 1 : 0,
    total: jobs.size,
  };
}

/**
 * Clean up old completed/failed jobs
 */
export function cleanupOldJobs() {
  const now = Date.now();

  for (const [jobId, job] of jobs.entries()) {
    if (job.status === "completed" || job.status === "failed") {
      const age = now - job.createdAt.getTime();
      if (age > JOB_TTL_MS) {
        jobs.delete(jobId);
      }
    }
  }
}

// Run cleanup every 10 minutes
setInterval(cleanupOldJobs, 10 * 60 * 1000);
