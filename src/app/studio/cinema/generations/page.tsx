import { StudioGenerations } from "@/components/studio-ui/studio-generations";

export const metadata = { title: "My generations · Cinema Studio — NovaMotion" };

export default function CinemaGenerationsPage() {
  return <StudioGenerations kind="cinema" studioName="Cinema Studio" href="/studio/cinema" unit="shot" />;
}
