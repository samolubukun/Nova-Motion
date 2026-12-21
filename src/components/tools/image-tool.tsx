"use client";

import * as React from "react";
import { Sparkles, Image as ImageIcon } from "lucide-react";

import { IMAGE_MODELS, getImageModel } from "@/lib/catalog/models";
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
import { UploadSlot } from "@/components/studio-ui/upload-slot";

export function ImageTool() {
  const [prompt, setPrompt] = React.useState("");
  const [modelId, setModelId] = React.useState(IMAGE_MODELS[0].id);
  const [aspectRatio, setAspectRatio] = React.useState("1:1");
  const [count, setCount] = React.useState(1);
  const [references, setReferences] = React.useState<string[]>([]);
  const [submitting, setSubmitting] = React.useState(false);

  const model = getImageModel(modelId) ?? IMAGE_MODELS[0];

  React.useEffect(() => {
    if (!model.aspectRatios.includes(aspectRatio)) {
      setAspectRatio(model.aspectRatios[0]);
    }
    if (references.length > model.maxReferences) {
      setReferences((prev) => prev.slice(0, model.maxReferences));
    }
  }, [model, aspectRatio, references.length]);

  const handleSubmit = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await submitGeneration({
        kind: "image",
        prompt: trimmed,
        model: model.id,
        aspectRatio,
        count,
        references,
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
          Image Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Generate stills or edit with reference imagery. Runs directly on your configured providers.
        </p>
      </header>

      <GenerationHistory
        kind="image"
        icon={ImageIcon}
        starters={STARTERS.image}
        onPickStarter={setPrompt}
        emptyTitle="Your stills land here"
        emptyDescription="Describe a scene below, pick a model and ratio, and render your first frame."
      />

      <Composer onSubmit={() => void handleSubmit()} className="sticky bottom-4">
        {model.maxReferences > 0 && (
          <div className="flex flex-wrap gap-2">
            {references.map((url, idx) => (
              <div key={`${url}-${idx}`} className="w-16">
                <UploadSlot
                  label={`Ref ${idx + 1}`}
                  value={url}
                  onChange={(next) => {
                    if (!next) {
                      setReferences((prev) => prev.filter((_, i) => i !== idx));
                    }
                  }}
                />
              </div>
            ))}
            {references.length < model.maxReferences && (
              <div className="w-28">
                <UploadSlot
                  label="Add ref"
                  onChange={(next) => {
                    if (next) setReferences((prev) => [...prev, next]);
                  }}
                />
              </div>
            )}
          </div>
        )}

        <ComposerPrompt
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the image you want to create…"
          aria-label="Image prompt"
          maxLength={4000}
        />

        <ComposerBar>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={model.id} onValueChange={setModelId}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue placeholder="Model" />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {IMAGE_MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={aspectRatio} onValueChange={setAspectRatio}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue placeholder="Aspect" />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {model.aspectRatios.map((ar) => (
                  <SelectItem key={ar} value={ar}>
                    {ar}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={String(count)} onValueChange={(v) => setCount(Number(v))}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue placeholder="Count" />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {[1, 2, 3, 4].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} {n === 1 ? "image" : "images"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={() => void handleSubmit()}
            disabled={!prompt.trim() || submitting}
            size="sm"
          >
            {submitting ? (
              <Spinner className="size-3.5" label="Submitting" />
            ) : (
              <Sparkles className="size-3.5" />
            )}
            Generate
          </Button>
        </ComposerBar>
      </Composer>
    </div>
  );
}
