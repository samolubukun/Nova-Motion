import { Router, type Request, type Response } from "express";
import { GenerationSettingsSchema } from "../../shared/generation-schema";
import type { GenerationKind, GenerationsRepo } from "./repo";
import type { GenerationsEngine } from "./engine";

const VALID_KINDS = new Set<GenerationKind>([
  "video",
  "video-edit",
  "image",
  "audio",
  "cinema",
  "lipsync",
  "marketing",
  "pipeline",
]);

export function createGenerationsRouter(
  repo: GenerationsRepo,
  engine: GenerationsEngine
): Router {
  const router = Router();

  // POST /generations — create a new studio generation job
  router.post("/", (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const kind = body?.kind;
      if (typeof kind !== "string" || !VALID_KINDS.has(kind as GenerationKind)) {
        return res.status(400).json({
          error: `Invalid or missing kind. Expected one of: ${Array.from(VALID_KINDS).join(", ")}.`,
        });
      }
      if (kind === "pipeline") {
        return res.status(400).json({
          error: "Pipeline jobs must be submitted via /render endpoints.",
        });
      }

      const candidate =
        body && typeof body.settings === "object" && body.settings !== null
          ? { ...(body.settings as Record<string, unknown>), kind }
          : { ...body, kind };

      const parsed = GenerationSettingsSchema.safeParse(candidate);
      if (!parsed.success) {
        return res.status(400).json({
          error: "Invalid generation settings",
          details: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        });
      }

      const row = repo.create({
        kind: parsed.data.kind,
        settings: parsed.data as unknown as Record<string, unknown>,
        status: "pending",
        step: "Queued",
      });

      engine.enqueue(row.id);

      return res.status(201).json({ job: row });
    } catch (err) {
      console.error("[Generations] Create error:", err);
      return res.status(500).json({
        error: err instanceof Error ? err.message : "Internal server error",
      });
    }
  });

  // GET /generations?kind=&limit=&cursor=
  router.get("/", (req: Request, res: Response) => {
    try {
      const kindParam = typeof req.query.kind === "string" ? req.query.kind : undefined;
      if (kindParam && !VALID_KINDS.has(kindParam as GenerationKind)) {
        return res.status(400).json({ error: `Invalid kind filter: ${kindParam}` });
      }

      const limitRaw = typeof req.query.limit === "string" ? Number(req.query.limit) : undefined;
      const cursorRaw = typeof req.query.cursor === "string" ? Number(req.query.cursor) : undefined;

      const jobs = repo.list({
        kind: kindParam as GenerationKind | undefined,
        limit: Number.isFinite(limitRaw) ? limitRaw : 50,
        cursor: Number.isFinite(cursorRaw) ? cursorRaw : undefined,
      });

      const nextCursor =
        jobs.length > 0 ? jobs[jobs.length - 1].createdAt : null;

      return res.json({ jobs, nextCursor });
    } catch (err) {
      console.error("[Generations] List error:", err);
      return res.status(500).json({
        error: err instanceof Error ? err.message : "Internal server error",
      });
    }
  });

  // GET /generations/:id
  router.get("/:id", (req: Request, res: Response) => {
    const id = String(req.params.id);
    const job = repo.get(id);
    if (!job || job.removedAt !== null) {
      return res.status(404).json({ error: "Generation not found" });
    }
    return res.json({ job });
  });

  // DELETE /generations/:id
  router.delete("/:id", async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const outcome = await engine.remove(id);
      if (outcome === "not-found") {
        return res.status(404).json({ error: "Generation not found" });
      }
      return res.json({ ok: true, outcome });
    } catch (err) {
      console.error("[Generations] Delete error:", err);
      return res.status(500).json({
        error: err instanceof Error ? err.message : "Internal server error",
      });
    }
  });

  return router;
}
