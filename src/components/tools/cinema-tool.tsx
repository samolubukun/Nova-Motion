"use client";

import * as React from "react";
import Link from "next/link";
import { Clapperboard } from "lucide-react";

import {
  CINEMA_APERTURES,
  CINEMA_CAMERAS,
  CINEMA_FOCALS,
  CINEMA_GENRES,
  CINEMA_LENSES,
  CINEMA_LIGHTING,
  CINEMA_MOVEMENTS,
  findChoice,
  genreImage,
  type Choice,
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
  ComposerPill,
  ComposerPrompt,
} from "@/components/studio-ui/composer";
import { STARTERS } from "@/lib/catalog/starters";
import { GenerationHistory } from "@/components/studio-ui/generation-history";
import { OptionDialog } from "@/components/studio-ui/option-dialog";
import { UploadSlot } from "@/components/studio-ui/upload-slot";

type RigKey =
  | "genre"
  | "camera"
  | "lens"
  | "focal"
  | "aperture"
  | "movement"
  | "lighting";

const RIG_CONFIG: Array<{
  key: RigKey;
  label: string;
  choices: readonly Choice[];
  hasImages?: boolean;
}> = [
  { key: "genre", label: "Genre", choices: CINEMA_GENRES, hasImages: true },
  { key: "camera", label: "Camera", choices: CINEMA_CAMERAS },
  { key: "lens", label: "Lens", choices: CINEMA_LENSES },
  { key: "focal", label: "Focal", choices: CINEMA_FOCALS },
  { key: "aperture", label: "Aperture", choices: CINEMA_APERTURES },
  { key: "movement", label: "Movement", choices: CINEMA_MOVEMENTS },
  { key: "lighting", label: "Lighting", choices: CINEMA_LIGHTING },
];

export function CinemaTool({ initialGenre }: { initialGenre?: string }) {
  const [prompt, setPrompt] = React.useState("");
  const [rig, setRig] = React.useState<Record<RigKey, string>>({
    genre: CINEMA_GENRES.some((g) => g.id === initialGenre) ? (initialGenre as string) : "general",
    camera: "digital",
    lens: "auto",
    focal: "auto",
    aperture: "auto",
    movement: "auto",
    lighting: "auto",
  });
  const [openRig, setOpenRig] = React.useState<RigKey | null>(null);
  const [duration, setDuration] = React.useState(5);
  const [aspectRatio, setAspectRatio] = React.useState("16:9");
  const [resolution, setResolution] = React.useState("480p");
  const [audio, setAudio] = React.useState(true);
  const [startFrame, setStartFrame] = React.useState<string | undefined>();
  const [submitting, setSubmitting] = React.useState(false);

  const activeDialog = openRig
    ? RIG_CONFIG.find((c) => c.key === openRig)
    : undefined;

  const handleSubmit = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await submitGeneration({
        kind: "cinema",
        prompt: trimmed,
        ...rig,
        duration,
        aspectRatio,
        resolution,
        audio,
        ...(startFrame ? { startFrame } : {}),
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
          Cinema Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Direct the shot like a film set: pick the camera format, lens, focal length, aperture, movement, and lighting.
        </p>
        <Link
          href="/studio/cinema/generations"
          className="inline-block text-xs text-primary hover:underline"
        >
          My generations
        </Link>
      </header>

      <GenerationHistory
        kind="cinema"
        icon={Clapperboard}
        starters={STARTERS.cinema}
        onPickStarter={setPrompt}
        columnsClass="grid-cols-1 lg:grid-cols-2"
        emptyTitle="Set is quiet"
        emptyDescription="Describe the scene, set the rig below, and call action on your first shot."
      />

      <Composer onSubmit={() => void handleSubmit()} className="sticky bottom-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {RIG_CONFIG.map((item) => {
            const current = findChoice(item.choices, rig[item.key]);
            return (
              <ComposerPill
                key={item.key}
                onClick={() => setOpenRig(item.key)}
              >
                <span className="text-muted-foreground">{item.label}:</span>
                <span className="text-foreground">{current?.name ?? "Auto"}</span>
              </ComposerPill>
            );
          })}
        </div>

        <div className="flex gap-3 items-start">
          <div className="w-20 shrink-0">
            <UploadSlot
              label="Frame"
              value={startFrame}
              onChange={setStartFrame}
            />
          </div>
          <ComposerPrompt
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the scene, subject, and action…"
            aria-label="Cinema scene prompt"
            maxLength={4000}
          />
        </div>

        <ComposerBar>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(duration)} onValueChange={(v) => setDuration(Number(v))}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {[4, 5, 6, 8, 10, 15].map((d) => (
                  <SelectItem key={d} value={String(d)}>{d}s</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={aspectRatio} onValueChange={setAspectRatio}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {["16:9", "21:9", "9:16", "4:3", "1:1"].map((ar) => (
                  <SelectItem key={ar} value={ar}>{ar}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={resolution} onValueChange={setResolution}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {["480p", "720p", "1080p"].map((r) => (
                  <SelectItem key={r} value={r}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground px-1">
              <Switch checked={audio} onCheckedChange={setAudio} />
              <span>Audio</span>
            </label>
          </div>

          <Button
            onClick={() => void handleSubmit()}
            disabled={!prompt.trim() || submitting}
            size="sm"
          >
            {submitting ? (
              <Spinner className="size-3.5" label="Submitting" />
            ) : (
              <Clapperboard className="size-3.5" />
            )}
            Shoot
          </Button>
        </ComposerBar>
      </Composer>

      {activeDialog && (
        <OptionDialog
          open={true}
          onOpenChange={(open) => {
            if (!open) setOpenRig(null);
          }}
          title={`Select ${activeDialog.label}`}
          choices={activeDialog.choices}
          value={rig[activeDialog.key]}
          onSelect={(id) =>
            setRig((prev) => ({ ...prev, [activeDialog.key]: id }))
          }
          getImage={activeDialog.hasImages ? genreImage : undefined}
        />
      )}
    </div>
  );
}
