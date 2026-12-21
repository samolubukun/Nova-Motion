import { CinemaTool } from "@/components/tools/cinema-tool";

export const metadata = {
  title: "Cinema Studio — NovaMotion",
};

export default async function CinemaPage({
  searchParams,
}: {
  searchParams: Promise<{ genre?: string }>;
}) {
  const { genre } = await searchParams;
  return <CinemaTool initialGenre={genre} />;
}
