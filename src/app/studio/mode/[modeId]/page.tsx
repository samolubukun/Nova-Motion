import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ modeId: string }>;
}

export default async function LegacyModeRedirect({ params }: PageProps) {
  const { modeId } = await params;
  redirect(`/studio/pipelines/${modeId}`);
}
