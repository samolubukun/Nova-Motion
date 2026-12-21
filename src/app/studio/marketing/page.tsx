import { MarketingTool } from "@/components/tools/marketing-tool";

export const metadata = {
  title: "Marketing Studio — NovaMotion",
};

export default async function MarketingPage({
  searchParams,
}: {
  searchParams: Promise<{ format?: string }>;
}) {
  const { format } = await searchParams;
  return <MarketingTool initialFormat={format} />;
}
