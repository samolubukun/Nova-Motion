import { StudioGenerations } from "@/components/studio-ui/studio-generations";

export const metadata = { title: "My generations · Marketing Studio — NovaMotion" };

export default function MarketingGenerationsPage() {
  return <StudioGenerations kind="marketing" studioName="Marketing Studio" href="/studio/marketing" unit="ad" />;
}
