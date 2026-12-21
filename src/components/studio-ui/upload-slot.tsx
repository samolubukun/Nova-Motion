"use client";

import * as React from "react";
import { UploadCloud, X } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export function UploadSlot({
  label,
  accept = "image/jpeg,image/png,image/webp",
  value,
  onChange,
  onError,
  className,
}: {
  label: string;
  accept?: string;
  value?: string;
  onChange: (url: string | undefined) => void;
  onError?: (message: string) => void;
  className?: string;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        const msg = data.error || `Upload failed (${res.status})`;
        setError(msg);
        onError?.(msg);
        return;
      }
      onChange(data.url);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setError(msg);
      onError?.(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />

      {value ? (
        <div className="relative group rounded-xl border border-border bg-panel overflow-hidden aspect-square">
          {accept.startsWith("video") ? (
            <video src={value} className="w-full h-full object-cover" muted />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt={label} className="w-full h-full object-cover" />
          )}
          <button
            type="button"
            onClick={() => onChange(undefined)}
            aria-label={`Remove ${label}`}
            className="absolute top-1.5 right-1.5 rounded-md bg-black/75 p-1 text-white hover:bg-destructive hover:text-destructive-foreground transition-colors"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-panel/60 px-3 py-5 text-center text-xs text-muted-foreground hover:border-primary/50 hover:bg-raised/60 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
        >
          {uploading ? (
            <Spinner className="size-4 text-primary" label="Uploading" />
          ) : (
            <UploadCloud className="size-4 text-muted-foreground" />
          )}
          <span className="font-medium">{uploading ? "Uploading…" : label}</span>
        </button>
      )}

      {error && (
        <p role="alert" className="text-[11px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
