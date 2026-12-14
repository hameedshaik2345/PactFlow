import { redirect } from "next/navigation";
import { getBaseUrlFromHeaders, getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { McpSetupClient } from "@/components/McpSetupClient";

export const dynamic = "force-dynamic";

export default async function McpSetupPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const baseUrl = await getBaseUrlFromHeaders();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />
      <main className="flex-1">
        <McpSetupClient user={user} initialBaseUrl={baseUrl} />
      </main>
    </div>
  );
}
