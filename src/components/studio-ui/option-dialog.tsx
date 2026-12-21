"use client";

import * as React from "react";
import { Check } from "lucide-react";
import type { Choice } from "@/lib/catalog/studios";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function OptionDialog({
  open,
  onOpenChange,
  title,
  choices,
  value,
  onSelect,
  getImage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  choices: readonly Choice[];
  value: string;
  onSelect: (id: string) => void;
  getImage?: (id: string) => string | undefined;
}) {
  const [previewId, setPreviewId] = React.useState(value);

  React.useEffect(() => {
    if (open) setPreviewId(value);
  }, [open, value]);

  const previewChoice =
    choices.find((c) => c.id === previewId) ?? choices[0];
  const previewSrc = getImage && previewChoice ? getImage(previewChoice.id) : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5 max-h-[320px] overflow-y-auto space-y-1 pr-1">
            {choices.map((choice) => {
              const selected = choice.id === value;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onMouseEnter={() => setPreviewId(choice.id)}
                  onFocus={() => setPreviewId(choice.id)}
                  onClick={() => {
                    onSelect(choice.id);
                    onOpenChange(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    selected
                      ? "bg-primary/15 text-primary font-medium"
                      : "text-foreground hover:bg-raised"
                  )}
                >
                  <span className="truncate">{choice.name}</span>
                  {selected && <Check className="size-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="sm:col-span-7 flex flex-col gap-3 rounded-xl border border-border bg-panel p-4">
            {previewSrc ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewSrc}
                  alt={previewChoice?.name ?? ""}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {previewChoice?.name}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {previewChoice?.direction || "Left to the model to decide naturally."}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
