"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function VideoPlayer({
  src,
  poster,
  className,
}: {
  src: string;
  poster?: string;
  className?: string;
}) {
  return (
    <video
      src={src}
      poster={poster}
      controls
      playsInline
      preload="metadata"
      className={cn(
        "w-full rounded-xl border border-border bg-black object-contain",
        className
      )}
    />
  );
}
