"use client";

import * as React from "react";
import { Download, ExternalLink, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function MediaViewer({
  open,
  onOpenChange,
  title,
  url,
  contentType,
  prompt,
  downloadHref,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  url: string;
  contentType: string;
  prompt?: string;
  /** Stable, prompt-named download address; falls back to the raw url. */
  downloadHref?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    if (!prompt) return;
    void navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="truncate pr-8">{title}</DialogTitle>
        </DialogHeader>

        <div className="overflow-hidden rounded-xl border border-border bg-black flex items-center justify-center max-h-[65dvh]">
          {contentType.startsWith("video/") ? (
            <video src={url} controls className="max-h-[65dvh] w-full object-contain" />
          ) : contentType.startsWith("audio/") ? (
            <div className="w-full p-8 bg-panel">
              <audio src={url} controls className="w-full" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={title} className="max-h-[65dvh] w-full object-contain" />
          )}
        </div>

        {prompt && (
          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
            {prompt}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            {prompt && (
              <Button variant="ghost" size="sm" onClick={handleCopy}>
                {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
                {copied ? "Copied" : "Copy prompt"}
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={url} target="_blank" rel="noreferrer">
                <ExternalLink className="size-3.5" />
                Open
              </a>
            </Button>
            <Button size="sm" asChild>
              <a href={downloadHref ?? url} download>
                <Download className="size-3.5" />
                Download
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
