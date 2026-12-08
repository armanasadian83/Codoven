import HomeDiscovery from "@/components/home/HomeDiscovery";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const initialQuery =
    typeof params.q === "string" ? params.q.slice(0, 200) : "";
  return <HomeDiscovery key={initialQuery} initialQuery={initialQuery} />;
}
