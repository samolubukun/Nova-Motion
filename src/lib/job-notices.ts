/**
 * Per-job context for deep pipeline code, without threading callbacks through
 * every function: report a fallback to the user.
 * The renderer runs each job inside runInJob.
 */
import { AsyncLocalStorage } from "node:async_hooks";

export interface JobContext {
  onNotice: (message: string) => void;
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
