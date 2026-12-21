import { VideoTool } from "@/components/tools/video-tool";

export const metadata = {
  title: "Video Studio — NovaMotion",
};

export default async function CreateVideoPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string }>;
}) {
  const { preset } = await searchParams;
  return <VideoTool initialPreset={preset} />;
}
