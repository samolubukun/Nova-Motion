"use client";

import * as React from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { presets, type Preset } from "@/lib/catalog/presets";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function PresetPickerDialog({
  open,
  onOpenChange,
  value,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  onSelect: (slug: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Camera Preset</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[60dvh] overflow-y-auto pr-1">
          {presets.map((preset: Preset) => {
            const selected = preset.slug === value;
            return (
              <button
                key={preset.slug}
                type="button"
                onClick={() => {
                  onSelect(preset.slug);
                  onOpenChange(false);
                }}
                className={cn(
                  "group relative overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  selected
                    ? "border-primary bg-primary/10"
                    : "border-border bg-panel hover:border-primary/40"
                )}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <Image
                    src={preset.image}
                    alt={preset.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 200px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" />
                    </span>
                  )}
                </div>
                <div className="p-2">
                  <p className="text-xs font-medium text-foreground truncate">
                    {preset.name}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
