import { notFound, redirect } from "next/navigation";
import { getBaseUrlFromHeaders, getCurrentUser } from "@/lib/auth";
import {
  getProposalByIdForUser,
  getProposalComments,
  getProposalEvents,
} from "@/lib/proposals";
import { Navbar } from "@/components/Navbar";
import { ProposalEditorClient } from "@/components/ProposalEditorClient";

export const dynamic = "force-dynamic";

export default async function ProposalEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const proposal = await getProposalByIdForUser(id, user.id);
  if (!proposal) notFound();

  const [comments, events, baseUrl] = await Promise.all([
    getProposalComments(proposal.id),
    getProposalEvents(proposal.id),
    getBaseUrlFromHeaders(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar user={user} />
      <main className="flex-1">
        <ProposalEditorClient
          initialProposal={proposal}
          initialComments={comments}
          initialEvents={events}
          baseUrl={baseUrl}
        />
      </main>
    </div>
  );
}
