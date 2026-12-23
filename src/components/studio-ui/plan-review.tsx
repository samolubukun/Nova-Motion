"use client";

import * as React from "react";

import type { PlanPreview } from "@/lib/job-notices";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { reviewPreference, setReviewPreference, subscribeReviewPreference } from "@/lib/review-preference";

export function ReviewToggle() {
  const on = React.useSyncExternalStore(subscribeReviewPreference, reviewPreference, () => false);
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
      <span>Review the plan before generating (explainer, drama, Luma and agentic pipelines)</span>
      <Switch checked={on} onCheckedChange={setReviewPreference} />
    </label>
  );
}

export function PlanReview({ jobId, plan }: { jobId: string; plan: PlanPreview }) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const decide = async (approved: boolean) => {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/videos/${encodeURIComponent(jobId)}/approval`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved }),
    }).catch(() => null);
    if (!res?.ok) {
      setError("Could not send your decision. Try again.");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 rounded-md border border-primary/40 bg-panel p-2.5 text-[11px]">
      <p className="font-medium text-foreground">
        {plan.scenes.length
          ? `${plan.scenes.length} scenes, ${plan.narrationWords} spoken words. Media is generated after you approve.`
          : "The script model failed. Approving continues with a generic outline where the pipeline has one; otherwise the job stops with the error."}
      </p>
      {plan.scenes.length > 0 && (
        <ol className="max-h-48 list-decimal space-y-1.5 overflow-y-auto pl-4 text-muted-foreground">
          {plan.scenes.map((scene, i) => (
            <li key={i}>
              {scene.narration && <span className="text-foreground">{scene.narration} </span>}
              {scene.visual}
            </li>
          ))}
        </ol>
      )}
      {plan.sampleImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={plan.sampleImageUrl} alt="Sample frame" className="max-h-40 rounded-md" />
      )}
      {plan.sampleAudioUrl && <audio controls src={plan.sampleAudioUrl} className="h-8 w-full" />}
      {error && <p className="text-destructive">{error}</p>}
      <div className="flex gap-1.5">
        <Button size="xs" disabled={busy} onClick={() => decide(true)}>
          Approve
        </Button>
        <Button size="xs" variant="outline" disabled={busy} onClick={() => decide(false)}>
          Reject
        </Button>
      </div>
    </div>
  );
}
