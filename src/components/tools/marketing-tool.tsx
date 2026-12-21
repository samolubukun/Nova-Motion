"use client";

import * as React from "react";
import Link from "next/link";
import { Megaphone } from "lucide-react";

import {
  MARKETING_ASPECT_RATIOS,
  MARKETING_FORMATS,
  MARKETING_MAX_PRODUCTS,
} from "@/lib/catalog/studios";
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
import {
  Composer,
  ComposerBar,
  ComposerPrompt,
} from "@/components/studio-ui/composer";
import { STARTERS } from "@/lib/catalog/starters";
import { GenerationHistory } from "@/components/studio-ui/generation-history";
import { UploadSlot } from "@/components/studio-ui/upload-slot";
import { cn } from "@/lib/utils";

export function MarketingTool({ initialFormat }: { initialFormat?: string }) {
  const [formatId, setFormatId] = React.useState(
    MARKETING_FORMATS.some((f) => f.id === initialFormat) ? (initialFormat as string) : MARKETING_FORMATS[0].id
  );
  const [prompt, setPrompt] = React.useState("");
  const [products, setProducts] = React.useState<string[]>([]);
  const [duration, setDuration] = React.useState(5);
  const [aspectRatio, setAspectRatio] = React.useState("9:16");
  const [resolution, setResolution] = React.useState("480p");
  const [submitting, setSubmitting] = React.useState(false);

  const canSubmit = products.length > 0 && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await submitGeneration({
        kind: "marketing",
        prompt: prompt.trim(),
        format: formatId,
        products,
        duration,
        aspectRatio,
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
    <div className="flex flex-col gap-6 pb-10">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Marketing Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Upload 1–3 product photos and turn them into a video ad across 6 formats.
        </p>
        <Link
          href="/studio/marketing/generations"
          className="inline-block text-xs text-primary hover:underline"
        >
          My generations
        </Link>
      </header>

      {/* Format picker */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {MARKETING_FORMATS.map((fmt) => {
          const active = fmt.id === formatId;
          return (
            <button
              key={fmt.id}
              type="button"
              onClick={() => setFormatId(fmt.id)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                active
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-raised hover:text-foreground"
              )}
            >
              <p className="text-xs font-semibold truncate">{fmt.name}</p>
            </button>
          );
        })}
      </div>

      <GenerationHistory
        kind="marketing"
        icon={Megaphone}
        starters={STARTERS.marketing}
        onPickStarter={setPrompt}
        columnsClass="grid-cols-1 lg:grid-cols-2"
        emptyTitle="No spots yet"
        emptyDescription="Drop in a product photo, pick a format, and cut your first ad."
      />

      <Composer onSubmit={() => void handleSubmit()} className="sticky bottom-4">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            Product photos ({products.length}/{MARKETING_MAX_PRODUCTS})
          </Label>
          <div className="flex flex-wrap gap-2">
            {products.map((url, idx) => (
              <div key={`${url}-${idx}`} className="w-16">
                <UploadSlot
                  label={`Product ${idx + 1}`}
                  value={url}
                  onChange={(next) => {
                    if (!next) {
                      setProducts((prev) => prev.filter((_, i) => i !== idx));
                    }
                  }}
                />
              </div>
            ))}
            {products.length < MARKETING_MAX_PRODUCTS && (
              <div className="w-28">
                <UploadSlot
                  label="Add product"
                  onChange={(next) => {
                    if (next) setProducts((prev) => [...prev, next]);
                  }}
                />
              </div>
            )}
          </div>
        </div>

        <ComposerPrompt
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Optional brief: tone, setting, or key visual beat…"
          aria-label="Ad brief"
          maxLength={2000}
        />

        <ComposerBar>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(duration)} onValueChange={(v) => setDuration(Number(v))}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {[5, 10, 15].map((d) => (
                  <SelectItem key={d} value={String(d)}>{d}s</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={aspectRatio} onValueChange={setAspectRatio}>
              <SelectTrigger size="sm" className="bg-panel border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {MARKETING_ASPECT_RATIOS.map((ar) => (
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
          </div>

          <Button
            onClick={() => void handleSubmit()}
            disabled={!canSubmit}
            size="sm"
          >
            {submitting ? (
              <Spinner className="size-3.5" label="Submitting" />
            ) : (
              <Megaphone className="size-3.5" />
            )}
            Create Ad
          </Button>
        </ComposerBar>
      </Composer>
    </div>
  );
}
