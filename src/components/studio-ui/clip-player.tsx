"use client";

import * as React from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Evenly spaced bars; the played part is the same bars in the primary color. */
const bars = (color: string) =>
  `repeating-linear-gradient(90deg, ${color} 0 3px, transparent 3px 7px)`;

function format(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Plays one voiceover, with a bar track that doubles as the seek control. */
export function ClipPlayer({ src, label }: { src: string; label: string }) {
  const audio = React.useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [time, setTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);

  const progress = duration > 0 ? (time / duration) * 100 : 0;

  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  };

  const seek = (value: number) => {
    const el = audio.current;
    if (!el || !duration) return;
    el.currentTime = value;
    setTime(value);
  };

  return (
    <div className="flex w-full min-w-0 items-center gap-3 p-4">
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <Button
        variant="secondary"
        size="icon"
        onClick={toggle}
        aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        className="shrink-0 rounded-full"
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </Button>
      <div className="relative h-8 min-w-0 flex-1">
        <div className="absolute inset-0" style={{ backgroundImage: bars("var(--color-border, #2a2d36)") }} />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: bars("var(--color-primary, #4da3ff)"),
            clipPath: `inset(0 ${100 - progress}% 0 0)`,
          }}
        />
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={time}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label={`Seek ${label}`}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>
      <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
        {format(time)} / {format(duration)}
      </span>
    </div>
  );
}
