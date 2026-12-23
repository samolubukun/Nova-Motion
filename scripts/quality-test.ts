/** Offline checks for the plan check, ducking and approval queue. */
import assert from "node:assert";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { checkPlan } from "../src/lib/script-craft";
import { duckedVolume } from "../src/remotion/compositions/components/duck";

const weak = {
  beats: [1, 2, 3].map(() => ({ narration: "In this video we look", scene: "a stunning futuristic city", shot_size: "WIDE" })),
};
assert.ok(checkPlan(weak, 30).length >= 4);
assert.deepEqual(
  checkPlan({ beats: [{ narration: "Bees can count.", scene: "a bee on a number card", shot_size: "CLOSE" }] }, 30),
  []
);

const voice = [{ from: 30, to: 60 }];
assert.ok(duckedVolume(45, 0.1, voice) < 0.04);
assert.equal(duckedVolume(0, 0.1, voice), 0.1);

async function approvalQueue() {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "nova-q-"));
  const queue = await import("../render-server/queue");
  const { runInJob, approvalGate } = await import("../src/lib/job-notices");
  const log: string[] = [];
  queue.setRenderCallback((job) =>
    runInJob(
      { onNotice: () => {}, approve: job.requireApproval ? (p) => queue.waitForApproval(job.id, p) : undefined },
      async () => {
        await approvalGate()?.({ scenes: [], narrationWords: 0 });
        log.push(job.requireApproval ? "gated" : "plain");
        queue.updateJobStatus(job.id, { status: "completed" });
      }
    )
  );
  const tick = () => new Promise((r) => setTimeout(r, 30));

  queue.setNextJobApproval(true);
  const first = queue.createJob("VoxVideo");
  queue.createJob("VoxVideo");
  await tick();
  assert.deepEqual(log, ["plain"], "a waiting job must not block the queue");
  assert.equal(queue.decideApproval(first.id, true), true);
  await tick();
  assert.deepEqual(log, ["plain", "gated"]);

  queue.setNextJobApproval(true);
  const rejected = queue.createJob("VoxVideo");
  await tick();
  queue.decideApproval(rejected.id, false);
  await tick();
  assert.equal(queue.getJob(rejected.id)?.status, "failed");
  assert.equal(log.length, 2, "nothing runs after a rejection");
}

approvalQueue().then(
  () => {
    console.log("ok (quality features)");
    process.exit(0);
  },
  (err) => {
    console.error(err);
    process.exit(1);
  }
);
