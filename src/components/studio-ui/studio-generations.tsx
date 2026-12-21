import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { JobKind } from "@/lib/jobs/types";
import { GenerationHistory } from "@/components/studio-ui/generation-history";

/** The full history of one studio, linked from its workspace. */
export function StudioGenerations({
  kind,
  studioName,
  href,
  unit,
}: {
  kind: JobKind;
  studioName: string;
  href: string;
  unit: string;
}) {
  return (
    <div className="flex flex-col gap-6 pb-10">
      <header className="space-y-2">
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          {studioName}
        </Link>
        <h1 className="font-heading text-2xl font-bold tracking-tight">My generations</h1>
        <p className="text-sm text-muted-foreground">
          Every {unit} you have made in {studioName}.
        </p>
      </header>
      <GenerationHistory
        kind={kind}
        emptyTitle={`No ${unit}s yet`}
        emptyDescription={`${unit.charAt(0).toUpperCase() + unit.slice(1)}s you make in ${studioName} show up here.`}
      />
    </div>
  );
}
