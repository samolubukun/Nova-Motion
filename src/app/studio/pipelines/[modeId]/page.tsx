"use client";

import * as React from "react";
import { notFound } from "next/navigation";

import { getModeById } from "@/lib/modes/registry";
import { recordRecentMode } from "@/lib/nav";
import { StandardFormGenerator } from "@/components/generators/StandardFormGenerator";
import { MultimodalChatStudio } from "@/components/generators/MultimodalChatStudio";

interface PageProps {
  params: Promise<{ modeId: string }>;
}

export default function PipelineModePage({ params }: PageProps) {
  const { modeId } = React.use(params);
  const mode = getModeById(modeId);

  React.useEffect(() => {
    if (mode) {
      recordRecentMode(mode.id);
    }
  }, [mode]);

  if (!mode) {
    notFound();
  }

  if (mode.ui === "chat") {
    return <MultimodalChatStudio modeId={mode.id} />;
  }

  return (
    <StandardFormGenerator
      modeId={mode.id}
      title={mode.title}
      subtitle={mode.tagline}
    />
  );
}
