import type {
  GenerationKind,
  GenerationOutput,
  GenerationRow,
  GenerationsRepo,
} from "./repo";

export interface RunnerContext {
  row: GenerationRow;
  repo: GenerationsRepo;
  signal: AbortSignal;
  reportStep: (step: string, progress?: number | null) => void;
}

export interface RunnerResult {
  outputs: GenerationOutput[];
  provider?: string;
  model?: string;
  estUsd?: number;
}

export type GenerationRunner = (ctx: RunnerContext) => Promise<RunnerResult>;

export interface EngineOptions {
  concurrency?: number;
  onCleanupOutputs?: (outputs: GenerationOutput[]) => Promise<void> | void;
}

function readableError(err: unknown): string {
  if (err instanceof Error) {
    return err.message.trim() || "Generation failed";
  }
  if (typeof err === "string" && err.trim()) {
    return err.trim();
  }
  return "Generation failed";
}

export class GenerationsEngine {
  private readonly repo: GenerationsRepo;
  private readonly concurrency: number;
  private readonly runners = new Map<GenerationKind, GenerationRunner>();
  private readonly queue: string[] = [];
  private readonly active = new Map<string, AbortController>();
  private readonly onCleanupOutputs?: (
    outputs: GenerationOutput[]
  ) => Promise<void> | void;

  constructor(repo: GenerationsRepo, options: EngineOptions = {}) {
    this.repo = repo;
    const envConcurrency = Number(process.env.GENERATIONS_CONCURRENCY);
    this.concurrency = Math.max(
      1,
      options.concurrency ??
        (Number.isFinite(envConcurrency) && envConcurrency > 0
          ? envConcurrency
          : 4)
    );
    this.onCleanupOutputs = options.onCleanupOutputs;
  }

  registerRunner(kind: GenerationKind, runner: GenerationRunner): void {
    this.runners.set(kind, runner);
  }

  hasRunner(kind: GenerationKind): boolean {
    return this.runners.has(kind);
  }

  boot(): number {
    return this.repo.reconcileInterrupted();
  }

  enqueue(id: string): void {
    if (this.active.has(id) || this.queue.includes(id)) return;
    this.queue.push(id);
    this.drain();
  }

  async remove(id: string): Promise<"deleted" | "marked-removed" | "not-found"> {
    const row = this.repo.get(id);
    if (!row) return "not-found";

    if (row.status === "pending" || row.status === "running") {
      this.repo.markRemoved(id);
      return "marked-removed";
    }

    if (row.outputs.length > 0 && this.onCleanupOutputs) {
      try {
        await this.onCleanupOutputs(row.outputs);
      } catch (err) {
        console.warn("[Generations] Failed to clean outputs for", id, err);
      }
    }
    this.repo.delete(id);
    return "deleted";
  }

  getStats(): { queued: number; active: number; concurrency: number } {
    return {
      queued: this.queue.length,
      active: this.active.size,
      concurrency: this.concurrency,
    };
  }

  private drain(): void {
    while (this.active.size < this.concurrency && this.queue.length > 0) {
      const nextId = this.queue.shift()!;
      void this.runOne(nextId);
    }
  }

  private async runOne(id: string): Promise<void> {
    const row = this.repo.get(id);
    if (!row) return;
    if (row.removedAt !== null) {
      this.repo.delete(id);
      return;
    }

    const runner = this.runners.get(row.kind);
    if (!runner) {
      this.repo.update(id, {
        status: "error",
        step: "Unavailable",
        error: `No runner registered for kind "${row.kind}".`,
        completedAt: Date.now(),
      });
      return;
    }

    const controller = new AbortController();
    this.active.set(id, controller);

    const startedRow = this.repo.update(id, {
      status: "running",
      step: "Starting",
      startedAt: Date.now(),
      error: null,
    });

    const ctx: RunnerContext = {
      row: startedRow ?? row,
      repo: this.repo,
      signal: controller.signal,
      reportStep: (step: string, progress?: number | null) => {
        this.repo.update(id, {
          step,
          ...(progress !== undefined ? { progress } : {}),
        });
      },
    };

    try {
      // Never retry a generation: a retry can bill the provider a second time.
      const result = await runner(ctx);
      const latest = this.repo.get(id);

      if (latest?.removedAt !== null && latest !== null) {
        if (result.outputs.length > 0 && this.onCleanupOutputs) {
          try {
            await this.onCleanupOutputs(result.outputs);
          } catch (err) {
            console.warn("[Generations] Cleanup failed for removed job", id, err);
          }
        }
        this.repo.delete(id);
        return;
      }

      this.repo.update(id, {
        status: "completed",
        step: "Completed",
        progress: 100,
        outputs: result.outputs,
        provider: result.provider ?? null,
        model: result.model ?? null,
        estUsd: result.estUsd ?? null,
        completedAt: Date.now(),
      });
    } catch (err) {
      const latest = this.repo.get(id);
      if (latest?.removedAt !== null && latest !== null) {
        this.repo.delete(id);
        return;
      }
      this.repo.update(id, {
        status: "error",
        step: "Failed",
        error: readableError(err),
        completedAt: Date.now(),
      });
    } finally {
      this.active.delete(id);
      this.drain();
    }
  }
}
