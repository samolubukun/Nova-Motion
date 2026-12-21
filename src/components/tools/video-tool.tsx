"use client";

import * as React from "react";
import Link from "next/link";
import { Film, SlidersHorizontal, Sparkles } from "lucide-react";

import { VIDEO_MODELS, getVideoModel } from "@/lib/catalog/models";
import { getPreset } from "@/lib/catalog/presets";
import { submitGeneration } from "@/lib/jobs/generations-client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { STARTERS } from "@/lib/catalog/starters";
import { GenerationHistory } from "@/components/studio-ui/generation-history";
import { UploadSlot } from "@/components/studio-ui/upload-slot";
import { PresetPickerDialog } from "@/components/tools/preset-picker";

export function VideoTool({ initialPreset }: { initialPreset?: string }) {
  const [prompt, setPrompt] = React.useState("");
  const [modelId, setModelId] = React.useState("wan-3.0");
  const [presetSlug, setPresetSlug] = React.useState(getPreset(initialPreset ?? "") ? (initialPreset as string) : "general");
  const [presetOpen, setPresetOpen] = React.useState(false);
  const [duration, setDuration] = React.useState(5);
  const [aspectRatio, setAspectRatio] = React.useState("16:9");
  const [resolution, setResolution] = React.useState("720p");
  const [audio, setAudio] = React.useState(true);
  const [enhance, setEnhance] = React.useState(false);
  const [startFrame, setStartFrame] = React.useState<string | undefined>();
  const [endFrame, setEndFrame] = React.useState<string | undefined>();
  const [submitting, setSubmitting] = React.useState(false);

  const model = getVideoModel(modelId) ?? VIDEO_MODELS[0];
  const preset = getPreset(presetSlug);

  React.useEffect(() => {
    if (!model.durations.includes(duration)) setDuration(model.durations[0]);
    if (!model.aspectRatios.includes(aspectRatio)) setAspectRatio(model.aspectRatios[0]);
    if (!model.resolutions.includes(resolution)) setResolution(model.resolutions[0]);
    if (model.frames !== "start-and-end" || !startFrame) {
      setEndFrame(undefined);
    }
  }, [model, duration, aspectRatio, resolution, startFrame]);

  const handleSubmit = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await submitGeneration({
        kind: "video",
        prompt: trimmed,
        model: model.id,
        preset: presetSlug,
        duration,
        aspectRatio,
        resolution,
        audio: model.audio ? audio : false,
        enhance,
        ...(startFrame ? { startFrame } : {}),
        ...(startFrame && endFrame && model.frames === "start-and-end"
          ? { endFrame }
          : {}),
      });
      setPrompt("");
    } catch {
      // Toast handled by submitGeneration
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr] pb-12">
      {/* Left control rail */}
      <aside className="rounded-2xl border border-border bg-panel p-4 space-y-5 h-fit lg:sticky lg:top-20">
        {/* Mode switcher: Create | Edit */}
        <div className="grid grid-cols-2 rounded-lg border border-border bg-background p-1 text-xs font-medium">
          <span className="flex items-center justify-center rounded-md bg-raised py-1.5 text-foreground">
            Create
          </span>
          <Link
            href="/studio/create/video/edit"
            className="flex items-center justify-center rounded-md py-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            Edit
          </Link>
        </div>

        <div className="space-y-2">
          <Label htmlFor="video-prompt" className="text-xs text-muted-foreground">
            Prompt
          </Label>
          <Textarea
            id="video-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the shot, action, and lighting…"
            className="min-h-[96px] bg-card border-border text-sm resize-none"
            maxLength={4000}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Model</Label>
          <Select value={model.id} onValueChange={setModelId}>
            <SelectTrigger className="w-full bg-card border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {VIDEO_MODELS.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  <span className="flex items-center justify-between gap-3 w-full">
                    <span>{m.name}</span>
                    <span className="text-[10px] uppercase font-mono text-muted-foreground">
                      {m.tier}
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Camera Preset</Label>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between bg-card border-border"
            onClick={() => setPresetOpen(true)}
          >
            <span className="truncate">{preset?.name ?? "General"}</span>
            <SlidersHorizontal className="size-3.5 text-muted-foreground" />
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Duration</Label>
            <Select value={String(duration)} onValueChange={(v) => setDuration(Number(v))}>
              <SelectTrigger size="sm" className="w-full bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {model.durations.map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {d}s
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Aspect</Label>
            <Select value={aspectRatio} onValueChange={setAspectRatio}>
              <SelectTrigger size="sm" className="w-full bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {model.aspectRatios.map((ar) => (
                  <SelectItem key={ar} value={ar}>
                    {ar}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Res</Label>
            <Select value={resolution} onValueChange={setResolution}>
              <SelectTrigger size="sm" className="w-full bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {model.resolutions.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Frames */}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Frames (optional)</Label>
          <div className="grid grid-cols-2 gap-2">
            <UploadSlot
              label="Start frame"
              value={startFrame}
              onChange={setStartFrame}
            />
            {model.frames === "start-and-end" && startFrame && (
              <UploadSlot
                label="End frame"
                value={endFrame}
                onChange={setEndFrame}
              />
            )}
          </div>
        </div>

        <div className="space-y-3 pt-1 border-t border-border">
          {model.audio && (
            <label className="flex items-center justify-between text-xs">
              <span className="text-foreground">Generate audio</span>
              <Switch checked={audio} onCheckedChange={setAudio} />
            </label>
          )}
          <label className="flex items-center justify-between text-xs">
            <span className="text-foreground inline-flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-accent-ink" />
              Enhance prompt
            </span>
            <Switch checked={enhance} onCheckedChange={setEnhance} />
          </label>
        </div>

        <Button
          onClick={() => void handleSubmit()}
          disabled={!prompt.trim() || submitting}
          className="w-full"
        >
          {submitting ? (
            <Spinner className="size-4" label="Submitting" />
          ) : (
            <Film className="size-4" />
          )}
          Generate Video
        </Button>
      </aside>

      {/* Main canvas / history */}
      <section className="space-y-4 min-w-0">
        <header className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Video Studio
          </h1>
          <p className="text-sm text-muted-foreground">
            Create clips from text, start/end frames, and camera presets.
          </p>
        </header>

        <GenerationHistory
          kind="video"
        icon={Film}
        starters={STARTERS.video}
        onPickStarter={setPrompt}
          columnsClass="grid-cols-1 xl:grid-cols-2"
          emptyTitle="Nothing rendered yet"
          emptyDescription="Write a prompt in the rail on the left. Your first clip lands here."
        />
      </section>

      <PresetPickerDialog
        open={presetOpen}
        onOpenChange={setPresetOpen}
        value={presetSlug}
        onSelect={setPresetSlug}
      />
    </div>
  );
}
