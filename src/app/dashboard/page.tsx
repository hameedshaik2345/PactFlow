import { redirect } from "next/navigation";
import { getBaseUrlFromHeaders, getCurrentUser } from "@/lib/auth";
import { listProposalsForUser } from "@/lib/proposals";
import { Navbar } from "@/components/Navbar";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [proposals, baseUrl] = await Promise.all([
    listProposalsForUser(user.id),
    getBaseUrlFromHeaders(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />
      <main className="flex-1">
        <DashboardClient user={user} initialProposals={proposals} baseUrl={baseUrl} />
      </main>
    </div>
  );
}
