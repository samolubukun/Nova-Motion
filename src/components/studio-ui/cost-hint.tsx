"use client";

import { formatUsd } from "@/lib/catalog/estimate";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function CostHint({ usd }: { usd?: number | null }) {
  const label = formatUsd(usd);
  if (!label) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground cursor-default">
          {label}
        </span>
      </TooltipTrigger>
      <TooltipContent>Estimate from provider list prices</TooltipContent>
    </Tooltip>
  );
}
