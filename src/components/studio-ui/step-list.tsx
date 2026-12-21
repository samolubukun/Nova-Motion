"use client";

import * as React from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export function StepList({
  steps,
  currentStep,
  status,
  className,
}: {
  steps: readonly string[];
  currentStep?: string;
  status: "pending" | "running" | "completed" | "error";
  className?: string;
}) {
  const currentIdx = currentStep
    ? steps.findIndex((s) => s.toLowerCase() === currentStep.toLowerCase())
    : -1;

  return (
    <ol className={cn("space-y-2 text-xs", className)} aria-live="polite">
      {steps.map((label, idx) => {
        const done =
          status === "completed" || (currentIdx >= 0 && idx < currentIdx);
        const active =
          (status === "pending" || status === "running") &&
          (currentIdx >= 0 ? idx === currentIdx : idx === 0);

        return (
          <li
            key={label}
            className={cn(
              "flex items-center gap-2.5",
              done
                ? "text-foreground"
                : active
                  ? "text-primary font-medium"
                  : "text-muted-foreground"
            )}
          >
            {done ? (
              <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
            ) : active ? (
              <Spinner className="size-3.5 shrink-0 text-primary" label={label} />
            ) : (
              <Circle className="size-3.5 shrink-0 opacity-40" />
            )}
            <span>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
