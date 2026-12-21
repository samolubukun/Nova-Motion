import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { v4 as uuidv4 } from "uuid";

export type GenerationKind =
  | "video"
  | "video-edit"
  | "image"
  | "audio"
  | "cinema"
  | "lipsync"
  | "marketing"
  | "pipeline";

export type GenerationStatus = "pending" | "running" | "completed" | "error";

export interface GenerationOutput {
  url: string;
  key?: string;
  contentType: string;
  width?: number;
  height?: number;
  duration?: number;
}

export interface GenerationRow {
  id: string;
  kind: GenerationKind;
  settings: Record<string, unknown>;
  status: GenerationStatus;
  step: string;
  progress: number | null;
  outputs: GenerationOutput[];
  error: string | null;
  provider: string | null;
  model: string | null;
  estUsd: number | null;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  removedAt: number | null;
}

export interface CreateGenerationInput {
  id?: string;
  kind: GenerationKind;
  settings: Record<string, unknown>;
  status?: GenerationStatus;
  step?: string;
  progress?: number | null;
  outputs?: GenerationOutput[];
  error?: string | null;
  provider?: string | null;
  model?: string | null;
  estUsd?: number | null;
  createdAt?: number;
}

export interface UpdateGenerationPatch {
  status?: GenerationStatus;
  step?: string;
  progress?: number | null;
  outputs?: GenerationOutput[];
  error?: string | null;
  provider?: string | null;
  model?: string | null;
  estUsd?: number | null;
  startedAt?: number | null;
  completedAt?: number | null;
  removedAt?: number | null;
  settings?: Record<string, unknown>;
}

export interface ListGenerationsOptions {
  kind?: GenerationKind;
  limit?: number;
  cursor?: number; // createdAt upper bound (exclusive)
  includeRemoved?: boolean;
}

export interface GenerationsRepo {
  create(input: CreateGenerationInput): GenerationRow;
  get(id: string): GenerationRow | null;
  list(options?: ListGenerationsOptions): GenerationRow[];
  update(id: string, patch: UpdateGenerationPatch): GenerationRow | null;
  markRemoved(id: string): GenerationRow | null;
  delete(id: string): boolean;
  reconcileInterrupted(): number;
  close(): void;
}

interface SqliteStatement {
  run(...params: unknown[]): { changes: number };
  get(...params: unknown[]): Record<string, unknown> | undefined;
  all(...params: unknown[]): Record<string, unknown>[];
}

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
  close(): void;
}

function openSqliteDatabase(dbPath: string): SqliteDatabase {
  const req = createRequire(import.meta.url);
  const sqlite = req("node:sqlite") as {
    DatabaseSync: new (filePath: string) => SqliteDatabase;
  };
  return new sqlite.DatabaseSync(dbPath);
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapDbRow(row: Record<string, unknown>): GenerationRow {
  return {
    id: String(row.id),
    kind: row.kind as GenerationKind,
    settings: parseJson<Record<string, unknown>>(row.settings, {}),
    status: row.status as GenerationStatus,
    step: typeof row.step === "string" ? row.step : "",
    progress: typeof row.progress === "number" ? row.progress : null,
    outputs: parseJson<GenerationOutput[]>(row.outputs, []),
    error: typeof row.error === "string" ? row.error : null,
    provider: typeof row.provider === "string" ? row.provider : null,
    model: typeof row.model === "string" ? row.model : null,
    estUsd: typeof row.est_usd === "number" ? row.est_usd : null,
    createdAt: Number(row.created_at),
    startedAt: typeof row.started_at === "number" ? row.started_at : null,
    completedAt: typeof row.completed_at === "number" ? row.completed_at : null,
    removedAt: typeof row.removed_at === "number" ? row.removed_at : null,
  };
}

export class SqliteGenerationsRepo implements GenerationsRepo {
  private readonly db: SqliteDatabase;

  constructor(dbPath?: string) {
    const resolvedPath =
      dbPath ??
      path.join(
        process.env.DATA_DIR || path.join(process.cwd(), "data"),
        "novamotion.db"
      );
    const dir = path.dirname(resolvedPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = openSqliteDatabase(resolvedPath);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA busy_timeout = 5000;");
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_version (
        version INTEGER PRIMARY KEY,
        applied_at INTEGER NOT NULL
      );
    `);

    const current = this.db
      .prepare("SELECT MAX(version) AS v FROM schema_version")
      .get();
    const version = typeof current?.v === "number" ? current.v : 0;

    if (version < 1) {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS generations (
          id TEXT PRIMARY KEY,
          kind TEXT NOT NULL,
          settings TEXT NOT NULL,
          status TEXT NOT NULL,
          step TEXT NOT NULL DEFAULT '',
          progress INTEGER,
          outputs TEXT NOT NULL DEFAULT '[]',
          error TEXT,
          provider TEXT,
          model TEXT,
          est_usd REAL,
          created_at INTEGER NOT NULL,
          started_at INTEGER,
          completed_at INTEGER,
          removed_at INTEGER
        );
        CREATE INDEX IF NOT EXISTS idx_generations_created_at
          ON generations (created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_generations_kind_created_at
          ON generations (kind, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_generations_status
          ON generations (status);
      `);
      this.db
        .prepare("INSERT INTO schema_version (version, applied_at) VALUES (?, ?)")
        .run(1, Date.now());
    }
  }

  create(input: CreateGenerationInput): GenerationRow {
    const id = input.id ?? uuidv4();
    const createdAt = input.createdAt ?? Date.now();
    const status = input.status ?? "pending";
    const step = input.step ?? (status === "pending" ? "Queued" : "");
    const outputs = input.outputs ?? [];

    this.db
      .prepare(
        `INSERT INTO generations (
          id, kind, settings, status, step, progress, outputs, error,
          provider, model, est_usd, created_at, started_at, completed_at, removed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL)`
      )
      .run(
        id,
        input.kind,
        JSON.stringify(input.settings),
        status,
        step,
        input.progress ?? null,
        JSON.stringify(outputs),
        input.error ?? null,
        input.provider ?? null,
        input.model ?? null,
        input.estUsd ?? null,
        createdAt
      );

    return this.get(id)!;
  }

  get(id: string): GenerationRow | null {
    const row = this.db
      .prepare("SELECT * FROM generations WHERE id = ?")
      .get(id);
    return row ? mapDbRow(row) : null;
  }

  list(options: ListGenerationsOptions = {}): GenerationRow[] {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (!options.includeRemoved) {
      clauses.push("removed_at IS NULL");
    }
    if (options.kind) {
      clauses.push("kind = ?");
      params.push(options.kind);
    }
    if (typeof options.cursor === "number") {
      clauses.push("created_at < ?");
      params.push(options.cursor);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const limit = Math.max(1, Math.min(200, options.limit ?? 50));
    params.push(limit);

    const rows = this.db
      .prepare(
        `SELECT * FROM generations ${where} ORDER BY created_at DESC LIMIT ?`
      )
      .all(...params);
    return rows.map(mapDbRow);
  }

  update(id: string, patch: UpdateGenerationPatch): GenerationRow | null {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (patch.status !== undefined) {
      sets.push("status = ?");
      params.push(patch.status);
    }
    if (patch.step !== undefined) {
      sets.push("step = ?");
      params.push(patch.step);
    }
    if (patch.progress !== undefined) {
      sets.push("progress = ?");
      params.push(patch.progress);
    }
    if (patch.outputs !== undefined) {
      sets.push("outputs = ?");
      params.push(JSON.stringify(patch.outputs));
    }
    if (patch.error !== undefined) {
      sets.push("error = ?");
      params.push(patch.error);
    }
    if (patch.provider !== undefined) {
      sets.push("provider = ?");
      params.push(patch.provider);
    }
    if (patch.model !== undefined) {
      sets.push("model = ?");
      params.push(patch.model);
    }
    if (patch.estUsd !== undefined) {
      sets.push("est_usd = ?");
      params.push(patch.estUsd);
    }
    if (patch.startedAt !== undefined) {
      sets.push("started_at = ?");
      params.push(patch.startedAt);
    }
    if (patch.completedAt !== undefined) {
      sets.push("completed_at = ?");
      params.push(patch.completedAt);
    }
    if (patch.removedAt !== undefined) {
      sets.push("removed_at = ?");
      params.push(patch.removedAt);
    }
    if (patch.settings !== undefined) {
      sets.push("settings = ?");
      params.push(JSON.stringify(patch.settings));
    }

    if (sets.length === 0) return this.get(id);

    params.push(id);
    this.db
      .prepare(`UPDATE generations SET ${sets.join(", ")} WHERE id = ?`)
      .run(...params);

    return this.get(id);
  }

  markRemoved(id: string): GenerationRow | null {
    return this.update(id, { removedAt: Date.now() });
  }

  delete(id: string): boolean {
    const result = this.db
      .prepare("DELETE FROM generations WHERE id = ?")
      .run(id);
    return result.changes > 0;
  }

  reconcileInterrupted(): number {
    const now = Date.now();
    const message =
      "Interrupted by a server restart. The provider may still have billed this run.";
    const result = this.db
      .prepare(
        `UPDATE generations
         SET status = 'error', step = 'Interrupted', error = ?, completed_at = ?
         WHERE status IN ('pending', 'running') AND kind != 'pipeline'`
      )
      .run(message, now);
    return result.changes;
  }

  close(): void {
    this.db.close();
  }
}

let sharedRepo: GenerationsRepo | null = null;

export function getGenerationsRepo(): GenerationsRepo {
  if (!sharedRepo) {
    sharedRepo = new SqliteGenerationsRepo();
  }
  return sharedRepo;
}
