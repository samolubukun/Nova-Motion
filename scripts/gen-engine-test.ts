import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SqliteGenerationsRepo } from "../render-server/generations/repo";
import { GenerationsEngine } from "../render-server/generations/engine";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-gen-engine-"));
  const repo = new SqliteGenerationsRepo(path.join(tmpDir, "test.db"));

  const cleaned: string[] = [];
  const engine = new GenerationsEngine(repo, {
    concurrency: 2,
    onCleanupOutputs: async (outputs) => {
      for (const o of outputs) cleaned.push(o.url);
    },
  });

  try {
    // 1. Reconcile on boot
    const stale = repo.create({
      kind: "image",
      settings: {},
      status: "running",
    });
    assert.equal(engine.boot(), 1);
    assert.equal(repo.get(stale.id)?.status, "error");

    // 2. Concurrency cap
    let runningNow = 0;
    let maxRunning = 0;
    engine.registerRunner("image", async ({ reportStep }) => {
      runningNow += 1;
      maxRunning = Math.max(maxRunning, runningNow);
      reportStep("Working", 50);
      await sleep(60);
      runningNow -= 1;
      return {
        outputs: [{ url: "https://example.com/img.png", contentType: "image/png" }],
      };
    });

    const jobs = [0, 1, 2, 3].map(() =>
      repo.create({ kind: "image", settings: {} })
    );
    for (const j of jobs) engine.enqueue(j.id);
    await sleep(250);

    assert.ok(maxRunning <= 2, `Expected maxRunning <= 2, got ${maxRunning}`);
    for (const j of jobs) {
      assert.equal(repo.get(j.id)?.status, "completed");
    }

    // 3. Error path (readable message, no retries)
    let attempts = 0;
    engine.registerRunner("audio", async () => {
      attempts += 1;
      throw new Error("boom provider error");
    });
    const bad = repo.create({ kind: "audio", settings: {} });
    engine.enqueue(bad.id);
    await sleep(60);
    assert.equal(attempts, 1);
    assert.equal(repo.get(bad.id)?.status, "error");
    assert.equal(repo.get(bad.id)?.error, "boom provider error");

    // 4. Remove while running -> cleaned up and deleted after runner finishes
    engine.registerRunner("video", async () => {
      await sleep(80);
      return {
        outputs: [{ url: "https://example.com/rm.mp4", contentType: "video/mp4" }],
      };
    });
    const removed = repo.create({ kind: "video", settings: {} });
    engine.enqueue(removed.id);
    await sleep(15);
    const res = await engine.remove(removed.id);
    assert.equal(res, "marked-removed");
    await sleep(120);
    assert.equal(repo.get(removed.id), null);
    assert.deepEqual(cleaned, ["https://example.com/rm.mp4"]);

    console.log("ok");
  } finally {
    repo.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // Windows WAL handle release can briefly lag after close()
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
