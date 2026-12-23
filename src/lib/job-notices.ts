/**
 * Per-job context for deep pipeline code, without threading callbacks through
 * every function: report a fallback, or pause until the user approves a plan.
 * The renderer runs each job inside runInJob.
 */
import { AsyncLocalStorage } from "node:async_hooks";

export interface PlanPreview {
  scenes: Array<{ narration: string; visual: string }>;
  narrationWords: number;
  sampleImageUrl?: string;
  sampleAudioUrl?: string;
}

export interface JobContext {
  onNotice: (message: string) => void;
  /**
   * Present when the user asked to review the plan. Resolves on approval; on
   * rejection it never resolves, so no generation code after it can run.
   */
  approve?: (preview: PlanPreview) => Promise<void>;
}

const storage = new AsyncLocalStorage<JobContext>();

export function runInJob<T>(context: JobContext, task: () => Promise<T>): Promise<T> {
  return storage.run(context, task);
}

/** Records a user-facing notice. Outside a job it only logs. */
export function noteFallback(message: string): void {
  console.warn(`[Fallback] ${message}`);
  storage.getStore()?.onNotice(message);
}

export function approvalGate(): JobContext["approve"] {
  return storage.getStore()?.approve;
}
