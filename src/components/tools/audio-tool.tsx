"use client";

import * as React from "react";
import { Volume2 } from "lucide-react";

import { SPEECH_MODELS, VOICES, getSpeechModel } from "@/lib/catalog/models";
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
import { Composer, ComposerBar, ComposerPrompt } from "@/components/studio-ui/composer";
import { STARTERS } from "@/lib/catalog/starters";
import { GenerationHistory } from "@/components/studio-ui/generation-history";

const MAX_CHARS = 3000;

export function AudioTool() {
  const [prompt, setPrompt] = React.useState("");
  const [modelId, setModelId] = React.useState(SPEECH_MODELS[0].id);
  const [voiceId, setVoiceId] = React.useState(VOICES[0].id);
  const [submitting, setSubmitting] = React.useState(false);

  const model = getSpeechModel(modelId) ?? SPEECH_MODELS[0];

  const handleSubmit = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || trimmed.length > MAX_CHARS || submitting) return;
    setSubmitting(true);
    try {
      await submitGeneration({
        kind: "audio",
        prompt: trimmed,
        model: model.id,
        voice: voiceId,
      });
      setPrompt("");
    } catch {
      // Toast already surfaced by submitGeneration
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Audio Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Generate clean voiceovers and narration with ElevenLabs and MiniMax speech models.
        </p>
      </header>

      <GenerationHistory
        kind="audio"
        icon={Volume2}
        starters={STARTERS.audio}
        onPickStarter={setPrompt}
        columnsClass="grid-cols-1 md:grid-cols-2"
        emptyTitle="No takes recorded"
        emptyDescription="Paste a script below, choose a voice, and record your first take."
      />

      <Composer onSubmit={() => void handleSubmit()} className="sticky bottom-4">
        <ComposerPrompt
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Write the script to speak…"
          aria-label="Voiceover script"
          maxLength={MAX_CHARS}
        />

        <ComposerBar>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={model.id} onValueChange={setModelId}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue placeholder="Model" />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {SPEECH_MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={voiceId} onValueChange={setVoiceId}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue placeholder="Voice" />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {VOICES.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="inline-block size-2 rounded-full"
                        style={{ backgroundColor: v.color }}
                      />
                      <span>{v.name}</span>
                      <span className="text-muted-foreground text-xs">
                        {v.tone}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <span className="font-mono text-[11px] tabular-nums text-muted-foreground px-1">
              {prompt.length}/{MAX_CHARS}
            </span>
          </div>

          <Button
            onClick={() => void handleSubmit()}
            disabled={!prompt.trim() || prompt.length > MAX_CHARS || submitting}
            size="sm"
          >
            {submitting ? (
              <Spinner className="size-3.5" label="Submitting" />
            ) : (
              <Volume2 className="size-3.5" />
            )}
            Generate
          </Button>
        </ComposerBar>
      </Composer>
    </div>
  );
}
