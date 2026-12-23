'use client';

import { reviewPreference } from '@/lib/review-preference';
import React, { createContext, useContext, useMemo, useState, ReactNode } from 'react';
import {
  addJob,
  clearJobs,
  removeJob,
  startPolling,
  updateJob,
  useJobs,
} from '@/lib/jobs/store';
import type { Job, JobStatus, PollSnapshot } from '@/lib/jobs/types';

export interface RenderTask {
  id: string;
  title: string;
  mode: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  step: number;
  stepDescription: string;
  progress: number;
  createdAt: string;
  completedAt?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  prompt?: string;
  error?: string;
  isLocalFallback?: boolean;
  params?: Record<string, any>;
}

interface StudioContextType {
  tasks: RenderTask[];
  activeTaskCount: number;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  startTask: (
    task: Omit<
      RenderTask,
      'id' | 'status' | 'step' | 'stepDescription' | 'progress' | 'createdAt'
    >
  ) => string;
  startVideoJob: (payload: Record<string, any>) => Promise<string>;
  cancelTask: (id: string) => void;
  clearCompleted: () => void;
  historyTasks: RenderTask[];
}

const StudioContext = createContext<StudioContextType | undefined>(undefined);

function mapServerStatus(status: unknown): JobStatus {
  const s = typeof status === 'string' ? status.toLowerCase() : '';
  if (s === 'completed' || s === 'complete' || s === 'done' || s === 'succeeded') {
    return 'completed';
  }
  if (s === 'failed' || s === 'error' || s === 'cancelled' || s === 'canceled') {
    return 'error';
  }
  if (s === 'processing' || s === 'rendering' || s === 'running' || s === 'active') {
    return 'running';
  }
  return 'pending';
}

function mapJobStatusToTaskStatus(status: JobStatus): RenderTask['status'] {
  switch (status) {
    case 'pending':
      return 'queued';
    case 'running':
      return 'processing';
    case 'completed':
      return 'completed';
    case 'error':
      return 'failed';
  }
}

function progressToStepNumber(progress: number, status: JobStatus): number {
  if (status === 'completed') return 4;
  if (progress >= 80) return 4;
  if (progress >= 55) return 3;
  if (progress >= 25) return 2;
  return 1;
}

function jobToRenderTask(job: Job): RenderTask {
  const videoOutput = job.outputs.find((o) => o.contentType.startsWith('video/')) ?? job.outputs[0];
  return {
    id: job.id,
    title: job.title,
    mode: job.mode || job.kind,
    status: mapJobStatusToTaskStatus(job.status),
    step: progressToStepNumber(job.progress, job.status),
    stepDescription: job.error || job.step || '',
    progress: job.progress,
    createdAt: new Date(job.createdAt).toISOString(),
    completedAt: job.status === 'completed' && job.updatedAt ? new Date(job.updatedAt).toISOString() : undefined,
    videoUrl: videoOutput?.url,
    thumbnailUrl: job.thumbnailUrl,
    prompt: job.prompt,
    error: job.error,
  };
}

async function fetchVideoJobSnapshot(jobId: string): Promise<PollSnapshot> {
  const res = await fetch(`/api/videos/${encodeURIComponent(jobId)}`, {
    method: 'GET',
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 404) {
      return {
        status: 'error',
        step: 'Job not found',
        error: body?.error || 'Job not found on render server.',
      };
    }
    throw new Error(body?.error || `Server returned ${res.status}`);
  }

  const data = await res.json();
  const status = mapServerStatus(data.status);
  const step =
    typeof data.step === 'string' && data.step.length > 0
      ? data.step
      : typeof data.currentStage === 'string' && data.currentStage.length > 0
        ? data.currentStage
        : status === 'completed'
          ? 'Completed'
          : status === 'error'
            ? 'Failed'
            : status === 'running'
              ? 'Rendering video...'
              : 'Queued on render server';

  const progress =
    typeof data.progress === 'number'
      ? Math.max(0, Math.min(100, data.progress))
      : status === 'completed'
        ? 100
        : undefined;

  const outputs =
    typeof data.videoUrl === 'string' && data.videoUrl.length > 0
      ? [{ url: data.videoUrl, contentType: 'video/mp4' }]
      : undefined;

  return {
    status,
    step,
    progress,
    outputs,
    error: typeof data.error === 'string' ? data.error : undefined,
    warnings: Array.isArray(data.warnings) ? data.warnings : undefined,
    approval: data.approval ?? null,
  };
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const jobs = useJobs();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const tasks = useMemo(() => jobs.map(jobToRenderTask), [jobs]);
  const activeTaskCount = useMemo(
    () => jobs.filter((j) => j.status === 'pending' || j.status === 'running').length,
    [jobs]
  );
  const historyTasks = useMemo(
    () => tasks.filter((t) => t.status === 'completed'),
    [tasks]
  );

  const startTask: StudioContextType['startTask'] = (taskData) => {
    const newId = `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    addJob({
      id: newId,
      kind: 'pipeline',
      source: 'pipeline',
      title: taskData.title,
      mode: taskData.mode,
      prompt: taskData.prompt,
      thumbnailUrl: taskData.thumbnailUrl,
      status: 'pending',
      step: 'Submitting job request to API Gateway...',
      progress: 0,
      outputs: [],
      createdAt: Date.now(),
    });
    return newId;
  };

  const startVideoJob = async (payload: Record<string, any>): Promise<string> => {
    const promptText = payload.prompt || payload.idea || payload.brief || payload.title || '';
    const title = `${payload.videoType || 'Video'}: ${String(promptText || 'Pipeline Render').slice(0, 48)}`;
    const thumbnailUrl = payload.images?.[0] || payload.referenceImages?.[0] || '/thumbnails/stock-video.webp';

    const tempId = `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    addJob({
      id: tempId,
      kind: 'pipeline',
      source: 'pipeline',
      title,
      mode: payload.videoType || 'general',
      prompt: typeof promptText === 'string' ? promptText : undefined,
      thumbnailUrl,
      status: 'pending',
      step: 'Submitting to render server...',
      progress: 0,
      outputs: [],
      createdAt: Date.now(),
    });

    try {
      const response = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewPreference() ? { ...payload, requireApproval: true } : payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data?.success === false) {
        const message =
          data?.error ||
          (response.status === 503
            ? 'Unable to connect to render server.'
            : `Request failed with status ${response.status}`);
        updateJob(tempId, {
          status: 'error',
          step: 'Submission failed',
          error: message,
        });
        return tempId;
      }

      const serverJobId: string | undefined = data?.jobId;
      if (!serverJobId) {
        updateJob(tempId, {
          status: 'error',
          step: 'Submission failed',
          error: 'Server did not return a job ID.',
        });
        return tempId;
      }

      // Replace optimistic placeholder with server job ID and start real polling.
      removeJob(tempId);
      addJob({
        id: serverJobId,
        kind: 'pipeline',
        source: 'pipeline',
        title,
        mode: payload.videoType || 'general',
        prompt: typeof promptText === 'string' ? promptText : undefined,
        thumbnailUrl,
        status: mapServerStatus(data.status),
        step: 'Queued on render server',
        progress: 0,
        outputs: [],
        createdAt: Date.now(),
      });

      startPolling(serverJobId, fetchVideoJobSnapshot);
      return serverJobId;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Network error submitting video job.';
      updateJob(tempId, {
        status: 'error',
        step: 'Submission failed',
        error: message,
      });
      return tempId;
    }
  };

  const cancelTask = (id: string) => {
    removeJob(id);
  };

  const clearCompleted = () => {
    clearJobs((j) => j.status === 'completed' || j.status === 'error');
  };

  return (
    <StudioContext.Provider
      value={{
        tasks,
        activeTaskCount,
        isDrawerOpen,
        setIsDrawerOpen,
        startTask,
        startVideoJob,
        cancelTask,
        clearCompleted,
        historyTasks,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const context = useContext(StudioContext);
  if (!context) {
    throw new Error('useStudio must be used within a StudioProvider');
  }
  return context;
}
