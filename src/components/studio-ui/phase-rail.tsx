import { cn } from "@/lib/utils";

/**
 * The stages every pipeline moves through, in order. The render server reports
 * a free-form step message and a 0-100 progress value but no stage id, so the
 * active phase here is estimated from progress.
 */
const PHASES = [
  { id: "script", label: "Script", from: 0 },
  { id: "visuals", label: "Visuals", from: 15 },
  { id: "voice", label: "Voice", from: 45 },
  { id: "assemble", label: "Assemble", from: 65 },
  { id: "render", label: "Render", from: 80 },
] as const;

function activeIndex(progress: number) {
  let idx = 0;
  PHASES.forEach((p, i) => {
    if (progress >= p.from) idx = i;
  });
  return idx;
}

/** A five-segment rail: finished phases fill, the current one pulses. */
export function PhaseRail({
  progress,
  status,
  className,
}: {
  progress: number;
  status: "pending" | "running" | "completed" | "error";
  className?: string;
}) {
  const current = status === "completed" ? PHASES.length : activeIndex(progress);

  return (
    <ol
      className={cn("grid grid-cols-5 gap-1", className)}
      aria-label={`Pipeline phase: ${PHASES[Math.min(current, PHASES.length - 1)].label} (estimated)`}
    >
      {PHASES.map((phase, i) => {
        const done = i < current;
        const active = i === current && status !== "error";
        return (
          <li key={phase.id} className="space-y-1">
            <div
              className={cn(
                "h-1 rounded-full bg-track",
                done && "bg-primary",
                active && "bg-primary/60 animate-pulse motion-reduce:animate-none",
                status === "error" && i === current && "bg-destructive"
              )}
            />
            <span
              className={cn(
                "block truncate text-[10px] font-medium uppercase tracking-wider",
                done || active ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {phase.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
