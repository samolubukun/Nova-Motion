"use client";

import * as React from "react";
import Link from "next/link";
import { Scissors } from "lucide-react";

import { EDIT_MODELS, getEditModel } from "@/lib/catalog/models";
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
import { Textarea } from "@/components/ui/textarea";
import { GenerationHistory } from "@/components/studio-ui/generation-history";
import { UploadSlot } from "@/components/studio-ui/upload-slot";

export function EditVideoTool() {
  const [mode, setMode] = React.useState<"motion-transfer" | "object-swap">("motion-transfer");
  const [modelId, setModelId] = React.useState(EDIT_MODELS[0].id);
  const [resolution, setResolution] = React.useState("720p");
  const [prompt, setPrompt] = React.useState("");
  const [clip, setClip] = React.useState<string | undefined>();
  const [clipDuration, setClipDuration] = React.useState(6);
  const [references, setReferences] = React.useState<string[]>([]);
  const [submitting, setSubmitting] = React.useState(false);

  const model = getEditModel(modelId) ?? EDIT_MODELS[0];
  const canSubmit =
    Boolean(clip) &&
    (prompt.trim().length > 0 || references.length > 0) &&
    !submitting;

  const handleSubmit = async () => {
    if (!canSubmit || !clip) return;
    setSubmitting(true);
    try {
      await submitGeneration({
        kind: "video-edit",
        mode,
        model: model.id,
        prompt: prompt.trim(),
        clip,
        clipDuration: Math.max(4, Math.min(30, Math.round(clipDuration))),
        references,
        resolution,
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
      <aside className="rounded-2xl border border-border bg-panel p-4 space-y-5 h-fit lg:sticky lg:top-20">
        <div className="grid grid-cols-2 rounded-lg border border-border bg-background p-1 text-xs font-medium">
          <Link
            href="/studio/create/video"
            className="flex items-center justify-center rounded-md py-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            Create
          </Link>
          <span className="flex items-center justify-center rounded-md bg-raised py-1.5 text-foreground">
            Edit
          </span>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Edit mode</Label>
          <div className="grid grid-cols-2 gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={mode === "motion-transfer" ? "default" : "outline"}
              onClick={() => setMode("motion-transfer")}
            >
              Motion transfer
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "object-swap" ? "default" : "outline"}
              onClick={() => setMode("object-swap")}
            >
              Object swap
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Source clip (4–30s)</Label>
          <UploadSlot
            label="Upload MP4 / MOV"
            accept="video/mp4,video/quicktime"
            value={clip}
            onChange={(next) => {
              setClip(next);
              if (next) {
                const probe = document.createElement("video");
                probe.preload = "metadata";
                probe.src = next;
                probe.onloadedmetadata = () => {
                  if (Number.isFinite(probe.duration) && probe.duration > 0) {
                    setClipDuration(Math.max(4, Math.min(30, Math.round(probe.duration))));
                  }
                };
              }
            }}
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">
            Reference images ({references.length}/4)
          </Label>
          <div className="grid grid-cols-2 gap-2">
            {references.map((url, idx) => (
              <UploadSlot
                key={`${url}-${idx}`}
                label={`Ref ${idx + 1}`}
                value={url}
                onChange={(next) => {
                  if (!next) {
                    setReferences((prev) => prev.filter((_, i) => i !== idx));
                  }
                }}
              />
            ))}
            {references.length < 4 && (
              <UploadSlot
                label="Add ref"
                onChange={(next) => {
                  if (next) setReferences((prev) => [...prev, next]);
                }}
              />
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-prompt" className="text-xs text-muted-foreground">
            Direction (optional with references)
          </Label>
          <Textarea
            id="edit-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe what to keep and what to change…"
            className="min-h-[80px] bg-card border-border text-sm resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Model</Label>
            <Select value={model.id} onValueChange={setModelId}>
              <SelectTrigger size="sm" className="w-full bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {EDIT_MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Resolution</Label>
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

        <Button
          onClick={() => void handleSubmit()}
          disabled={!canSubmit}
          className="w-full"
        >
          {submitting ? (
            <Spinner className="size-4" label="Submitting" />
          ) : (
            <Scissors className="size-4" />
          )}
          Edit Video
        </Button>
      </aside>

      <section className="space-y-4 min-w-0">
        <header className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            Edit Video
          </h1>
          <p className="text-sm text-muted-foreground">
            Transfer motion from a clip or swap elements using reference images.
          </p>
        </header>

        <GenerationHistory
          kind="video-edit"
          icon={Scissors}
          columnsClass="grid-cols-1 xl:grid-cols-2"
          emptyTitle="No cuts yet"
          emptyDescription="Upload a 4–30 second clip, then describe the change or add a reference image."
        />
      </section>
    </div>
  );
}
