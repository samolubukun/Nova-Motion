import { notFound } from "next/navigation";
import { KitShowcase } from "./kit-showcase";

export default function KitPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <KitShowcase />;
}
