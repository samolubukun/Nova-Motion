"use client";

import * as React from "react";
import Link from "next/link";
import { Mic } from "lucide-react";

import { LIPSYNC_MODELS, VOICES, getLipsyncModel } from "@/lib/catalog/models";
import {
  LIPSYNC_DELIVERIES,
  LIPSYNC_VOICES,
  lipsyncMaxChars,
} from "@/lib/catalog/studios";
import { submitGeneration } from "@/lib/jobs/generations-client";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  Composer,
  ComposerBar,
  ComposerPrompt,
} from "@/components/studio-ui/composer";
import { STARTERS } from "@/lib/catalog/starters";
import { GenerationHistory } from "@/components/studio-ui/generation-history";
import { UploadSlot } from "@/components/studio-ui/upload-slot";
import { cn } from "@/lib/utils";

export function LipsyncTool() {
  const [prompt, setPrompt] = React.useState("");
  const [portrait, setPortrait] = React.useState<string | undefined>();
  const [modelId, setModelId] = React.useState(LIPSYNC_MODELS[0].id);
  const [voiceId, setVoiceId] = React.useState(LIPSYNC_VOICES[0].id);
  const [deliveryId, setDeliveryId] = React.useState(LIPSYNC_DELIVERIES[0].id);
  const [duration, setDuration] = React.useState(5);
  const [aspectRatio, setAspectRatio] = React.useState("9:16");
  const [resolution, setResolution] = React.useState("480p");
  const [useTts, setUseTts] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const model = getLipsyncModel(modelId) ?? LIPSYNC_MODELS[0];
  const maxChars = lipsyncMaxChars(duration);
  const overBudget = prompt.length > maxChars;
  const canSubmit = Boolean(portrait && prompt.trim()) && !overBudget && !submitting;

  React.useEffect(() => {
    if (!model.durations.includes(duration)) setDuration(model.durations[0]);
    if (!model.aspectRatios.includes(aspectRatio)) setAspectRatio(model.aspectRatios[0]);
    if (!model.resolutions.includes(resolution)) setResolution(model.resolutions[0]);
  }, [model, duration, aspectRatio, resolution]);

  React.useEffect(() => {
    if (useTts && !VOICES.some((v) => v.id === voiceId)) {
      setVoiceId(VOICES[0].id);
    } else if (!useTts && !LIPSYNC_VOICES.some((v) => v.id === voiceId)) {
      setVoiceId(LIPSYNC_VOICES[0].id);
    }
  }, [useTts, voiceId]);

  const handleSubmit = async () => {
    if (!canSubmit || !portrait) return;
    setSubmitting(true);
    try {
      await submitGeneration({
        kind: "lipsync",
        prompt: prompt.trim(),
        portrait,
        model: useTts ? "seedance-2.5-talking-avatar" : model.id,
        voice: voiceId,
        delivery: deliveryId,
        duration,
        aspectRatio,
        resolution,
        useTts,
      });
      setPrompt("");
    } catch {
      // Toast handled by submitGeneration
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Lipsync Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Add a portrait and write the line to speak. Toggle Real voice (TTS) for ElevenLabs talking-avatar sync (4s minimum).
        </p>
        <Link
          href="/studio/lipsync/generations"
          className="inline-block text-xs text-primary hover:underline"
        >
          My generations
        </Link>
      </header>

      <GenerationHistory
        kind="lipsync"
        icon={Mic}
        starters={STARTERS.lipsync}
        onPickStarter={setPrompt}
        columnsClass="grid-cols-1 lg:grid-cols-2"
        emptyTitle="No one is talking yet"
        emptyDescription="Upload a portrait, write the line, and give it a voice."
      />

      <Composer onSubmit={() => void handleSubmit()} className="sticky bottom-4">
        <div className="flex gap-3 items-start">
          <div className="w-24 shrink-0">
            <UploadSlot
              label="Portrait"
              value={portrait}
              onChange={setPortrait}
            />
          </div>
          <div className="flex-1 space-y-2">
            <ComposerPrompt
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Write the exact line the person should speak…"
              aria-label="Spoken line"
            />
            <div className="flex items-center justify-between px-1.5 text-[11px]">
              <span className={cn("font-mono tabular-nums", overBudget ? "text-destructive" : "text-muted-foreground")}>
                {prompt.length}/{maxChars} chars ({duration}s budget)
              </span>
              <label className="inline-flex items-center gap-2 text-muted-foreground">
                <Switch checked={useTts} onCheckedChange={setUseTts} />
                <span>Real voice (TTS)</span>
              </label>
            </div>
          </div>
        </div>

        <ComposerBar>
          <div className="flex flex-wrap items-center gap-2">
            {!useTts && (
              <Select value={model.id} onValueChange={setModelId}>
                <SelectTrigger size="sm" className="bg-panel border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                  {LIPSYNC_MODELS.filter((m) => m.mode === "i2v").map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select value={voiceId} onValueChange={setVoiceId}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {(useTts ? VOICES : LIPSYNC_VOICES).map((v) => (
                  <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={deliveryId} onValueChange={setDeliveryId}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {LIPSYNC_DELIVERIES.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={String(duration)} onValueChange={(v) => setDuration(Number(v))}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {model.durations.map((d) => (
                  <SelectItem key={d} value={String(d)}>{d}s</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={() => void handleSubmit()}
            disabled={!canSubmit}
            size="sm"
          >
            {submitting ? (
              <Spinner className="size-3.5" label="Submitting" />
            ) : (
              <Mic className="size-3.5" />
            )}
            Generate
          </Button>
        </ComposerBar>
      </Composer>
    </div>
  );
}
