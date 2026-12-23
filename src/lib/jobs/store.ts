"use client";

import { useSyncExternalStore } from "react";
import type { Job, JobFilter, PollSnapshot } from "./types";

const STORAGE_KEY = "nm_jobs_v2";
const MAX_JOBS = 200;
const POLL_VISIBLE_MS = 2500;
const POLL_HIDDEN_MS = 10000;
const MAX_CONSECUTIVE_FAILURES = 5;

const jobsMap = new Map<string, Job>();
const listeners = new Set<() => void>();
const pollTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pollFailures = new Map<string, number>();

let snapshotCache: Job[] = [];
let hydrated = false;

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    const ordered = getSortedJobs().slice(0, MAX_JOBS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ordered));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

function getSortedJobs(): Job[] {
  return Array.from(jobsMap.values()).sort((a, b) => b.createdAt - a.createdAt);
}

function emit(): void {
  snapshotCache = getSortedJobs();
  persist();
  for (const listener of listeners) {
    listener();
  }
}

function hydrateOnce(): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    for (const item of parsed.slice(0, MAX_JOBS)) {
      if (item && typeof item.id === "string" && typeof item.status === "string") {
        jobsMap.set(item.id, item as Job);
      }
    }
    snapshotCache = getSortedJobs();
  } catch {
    // Ignore malformed persisted data
  }
}

function subscribe(listener: () => void): () => void {
  hydrateOnce();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Job[] {
  hydrateOnce();
  return snapshotCache;
}

const EMPTY_SNAPSHOT: Job[] = [];
function getServerSnapshot(): Job[] {
  return EMPTY_SNAPSHOT;
}

export function listJobs(filter?: JobFilter): Job[] {
  hydrateOnce();
  if (!filter) return snapshotCache;
  return snapshotCache.filter((job) => {
    if (filter.kind && job.kind !== filter.kind) return false;
    if (filter.source && job.source !== filter.source) return false;
    if (filter.status && job.status !== filter.status) return false;
    return true;
  });
}

export function getJob(jobId: string): Job | undefined {
  hydrateOnce();
  return jobsMap.get(jobId);
}

export function addJob(job: Job): Job {
  hydrateOnce();
  jobsMap.set(job.id, { ...job, updatedAt: job.updatedAt ?? Date.now() });
  if (jobsMap.size > MAX_JOBS) {
    const sorted = getSortedJobs();
    for (const stale of sorted.slice(MAX_JOBS)) {
      jobsMap.delete(stale.id);
      stopPolling(stale.id);
    }
  }
  emit();
  return jobsMap.get(job.id)!;
}

export function updateJob(jobId: string, patch: Partial<Job>): Job | undefined {
  hydrateOnce();
  const existing = jobsMap.get(jobId);
  if (!existing) return undefined;
  const updated: Job = {
    ...existing,
    ...patch,
    id: existing.id,
    updatedAt: Date.now(),
  };
  jobsMap.set(jobId, updated);
  emit();
  return updated;
}

export function removeJob(jobId: string): void {
  hydrateOnce();
  stopPolling(jobId);
  if (jobsMap.delete(jobId)) {
    emit();
  }
}

export function clearJobs(predicate?: (job: Job) => boolean): void {
  hydrateOnce();
  let changed = false;
  for (const [id, job] of Array.from(jobsMap.entries())) {
    if (!predicate || predicate(job)) {
      stopPolling(id);
      jobsMap.delete(id);
      changed = true;
    }
  }
  if (changed) emit();
}

export function stopPolling(jobId: string): void {
  const timer = pollTimers.get(jobId);
  if (timer) {
    clearTimeout(timer);
    pollTimers.delete(jobId);
  }
  pollFailures.delete(jobId);
}

export interface StartPollingOptions {
  visibleIntervalMs?: number;
  hiddenIntervalMs?: number;
  maxConsecutiveFailures?: number;
  onComplete?: (job: Job) => void;
  onError?: (job: Job) => void;
}

export function startPolling(
  jobId: string,
  fetcher: (jobId: string) => Promise<PollSnapshot>,
  options: StartPollingOptions = {}
): () => void {
  stopPolling(jobId);

  const visibleMs = options.visibleIntervalMs ?? POLL_VISIBLE_MS;
  const hiddenMs = options.hiddenIntervalMs ?? POLL_HIDDEN_MS;
  const maxFailures = options.maxConsecutiveFailures ?? MAX_CONSECUTIVE_FAILURES;

  let cancelled = false;

  const scheduleNext = () => {
    if (cancelled) return;
    const isHidden =
      typeof document !== "undefined" && document.hidden === true;
    const delay = isHidden ? hiddenMs : visibleMs;
    const timer = setTimeout(() => {
      void tick();
    }, delay);
    pollTimers.set(jobId, timer);
  };

  const tick = async () => {
    if (cancelled || !jobsMap.has(jobId)) {
      stopPolling(jobId);
      return;
    }

    try {
      const snap = await fetcher(jobId);
      if (cancelled || !jobsMap.has(jobId)) return;

      pollFailures.delete(jobId);
      const updated = updateJob(jobId, {
        status: snap.status,
        ...(snap.step !== undefined ? { step: snap.step } : {}),
        ...(snap.progress !== undefined ? { progress: snap.progress } : {}),
        ...(snap.outputs !== undefined ? { outputs: snap.outputs } : {}),
        ...(snap.error !== undefined ? { error: snap.error } : {}),
        ...(snap.warnings !== undefined ? { warnings: snap.warnings } : {}),
        ...(snap.approval !== undefined ? { approval: snap.approval } : {}),
        ...(snap.provider !== undefined ? { provider: snap.provider } : {}),
        ...(snap.model !== undefined ? { model: snap.model } : {}),
      });

      if (snap.status === "completed") {
        stopPolling(jobId);
        if (updated) options.onComplete?.(updated);
        return;
      }
      if (snap.status === "error") {
        stopPolling(jobId);
        if (updated) options.onError?.(updated);
        return;
      }
      scheduleNext();
    } catch {
      if (cancelled || !jobsMap.has(jobId)) return;
      const failures = (pollFailures.get(jobId) ?? 0) + 1;
      pollFailures.set(jobId, failures);

      if (failures >= maxFailures) {
        const updated = updateJob(jobId, {
          status: "error",
          error: "Lost connection to the server",
        });
        stopPolling(jobId);
        if (updated) options.onError?.(updated);
        return;
      }
      scheduleNext();
    }
  };

  // Run first poll on next tick so callers can finish setup cleanly.
  scheduleNext();

  return () => {
    cancelled = true;
    stopPolling(jobId);
  };
}

export function useJobs(filter?: JobFilter): Job[] {
  const all = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!filter) return all;
  return all.filter((job) => {
    if (filter.kind && job.kind !== filter.kind) return false;
    if (filter.source && job.source !== filter.source) return false;
    if (filter.status && job.status !== filter.status) return false;
    return true;
  });
}

export function _resetJobStoreForTests(): void {
  for (const id of Array.from(pollTimers.keys())) {
    stopPolling(id);
  }
  jobsMap.clear();
  pollFailures.clear();
  snapshotCache = [];
  hydrated = true;
}
