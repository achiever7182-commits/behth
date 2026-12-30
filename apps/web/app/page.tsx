import { fetchApiHealth } from "@/lib/api/client";
import { HomeView } from "@/components/home/home-view";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const health = await fetchApiHealth();

  return <HomeView apiConnected={health?.status === "ok"} apiVersion={health?.version ?? null} />;
}
