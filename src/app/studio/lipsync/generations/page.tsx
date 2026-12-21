import { StudioGenerations } from "@/components/studio-ui/studio-generations";

export const metadata = { title: "My generations · Lipsync Studio — NovaMotion" };

export default function LipsyncGenerationsPage() {
  return <StudioGenerations kind="lipsync" studioName="Lipsync Studio" href="/studio/lipsync" unit="clip" />;
}
