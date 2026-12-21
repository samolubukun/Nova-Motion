import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SqliteGenerationsRepo } from "../render-server/generations/repo";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-gen-repo-"));
const dbPath = path.join(tmpDir, "test.db");

try {
  const repo = new SqliteGenerationsRepo(dbPath);

  const a = repo.create({
    kind: "image",
    settings: { prompt: "first" },
    createdAt: 1000,
  });
  const b = repo.create({
    kind: "video",
    settings: { prompt: "second" },
    createdAt: 2000,
  });
  const c = repo.create({
    kind: "image",
    settings: { prompt: "third" },
    status: "running",
    createdAt: 3000,
  });

  // List ordering (newest first)
  const all = repo.list();
  assert.deepEqual(
    all.map((r) => r.id),
    [c.id, b.id, a.id]
  );

  // Filter by kind
  const images = repo.list({ kind: "image" });
  assert.deepEqual(
    images.map((r) => r.id),
    [c.id, a.id]
  );

  // Cursor pagination
  const older = repo.list({ cursor: 3000 });
  assert.deepEqual(
    older.map((r) => r.id),
    [b.id, a.id]
  );

  // Update
  const updated = repo.update(a.id, {
    status: "completed",
    step: "Done",
    progress: 100,
    outputs: [{ url: "https://example.com/a.png", contentType: "image/png" }],
  });
  assert.equal(updated?.status, "completed");
  assert.equal(updated?.outputs.length, 1);

  // Mark removed hides from default list
  repo.markRemoved(b.id);
  const visible = repo.list();
  assert.equal(visible.some((r) => r.id === b.id), false);
  const withRemoved = repo.list({ includeRemoved: true });
  assert.equal(withRemoved.some((r) => r.id === b.id), true);

  // Reconcile interrupted marks pending/running (both b and c) as error
  const reconciled = repo.reconcileInterrupted();
  assert.equal(reconciled, 2);
  const cAfter = repo.get(c.id);
  assert.equal(cAfter?.status, "error");
  assert.ok(cAfter?.error?.includes("Interrupted by a server restart"));

  // Delete
  assert.equal(repo.delete(b.id), true);
  assert.equal(repo.get(b.id), null);

  repo.close();
  console.log("ok");
} finally {
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // Windows WAL handle release can briefly lag after close()
  }
}
