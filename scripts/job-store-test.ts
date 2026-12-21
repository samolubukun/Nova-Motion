import assert from "node:assert/strict";
import {
  _resetJobStoreForTests,
  addJob,
  getJob,
  startPolling,
} from "../src/lib/jobs/store";
import type { PollSnapshot } from "../src/lib/jobs/types";

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  _resetJobStoreForTests();

  // 1. pending -> running -> completed
  addJob({
    id: "job-ok",
    kind: "pipeline",
    source: "pipeline",
    title: "Test job",
    status: "pending",
    step: "Queued",
    progress: 0,
    outputs: [],
    createdAt: Date.now(),
  });

  const sequence: PollSnapshot[] = [
    { status: "running", step: "Generating frames", progress: 40 },
    {
      status: "completed",
      step: "Done",
      progress: 100,
      outputs: [{ url: "https://example.com/out.mp4", contentType: "video/mp4" }],
    },
  ];
  let idx = 0;
  let completedCalled = false;

  startPolling(
    "job-ok",
    async () => {
      const next = sequence[idx] ?? sequence[sequence.length - 1];
      idx += 1;
      return next;
    },
    {
      visibleIntervalMs: 10,
      hiddenIntervalMs: 10,
      onComplete: () => {
        completedCalled = true;
      },
    }
  );

  await sleep(120);
  const doneJob = getJob("job-ok");
  assert.ok(doneJob, "job-ok should exist");
  assert.equal(doneJob.status, "completed");
  assert.equal(doneJob.progress, 100);
  assert.equal(doneJob.outputs[0]?.url, "https://example.com/out.mp4");
  assert.equal(completedCalled, true);

  // 2. 5 consecutive failures -> error "Lost connection to the server"
  addJob({
    id: "job-fail",
    kind: "image",
    source: "generation",
    title: "Fail job",
    status: "pending",
    step: "Queued",
    progress: 0,
    outputs: [],
    createdAt: Date.now(),
  });

  let attempts = 0;
  let errorCalled = false;

  startPolling(
    "job-fail",
    async () => {
      attempts += 1;
      throw new Error("network down");
    },
    {
      visibleIntervalMs: 10,
      hiddenIntervalMs: 10,
      maxConsecutiveFailures: 5,
      onError: () => {
        errorCalled = true;
      },
    }
  );

  await sleep(200);
  const failJob = getJob("job-fail");
  assert.ok(failJob, "job-fail should exist");
  assert.equal(attempts, 5);
  assert.equal(failJob.status, "error");
  assert.equal(failJob.error, "Lost connection to the server");
  assert.equal(errorCalled, true);

  console.log("ok");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
