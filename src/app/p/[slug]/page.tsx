import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getProposalBySlug, getProposalComments } from "@/lib/proposals";
import { PublicProposalClient } from "@/components/PublicProposalClient";

export const dynamic = "force-dynamic";

export default async function PublicProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const proposal = await getProposalBySlug(slug);
  if (!proposal) notFound();

  const currentUser = await getCurrentUser();
  const isOwner = currentUser?.id === proposal.userId;
  const isPreview = preview === "1" && isOwner;

  if (proposal.status === "draft" && !isPreview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-3">
          <h1 className="text-lg font-bold text-slate-900">Proposal Being Prepared</h1>
          <p className="text-sm text-slate-600">
            This proposal for <strong>{proposal.clientCompany}</strong> is still in draft mode and
            hasn&apos;t been published live yet.
          </p>
          {isOwner && (
            <Link
              href={`/dashboard/proposals/${proposal.id}`}
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Open in Editor to Publish
            </Link>
          )}
        </div>
      </div>
    );
  }

  const comments = await getProposalComments(proposal.id);

  return (
    <PublicProposalClient
      initialProposal={proposal}
      initialComments={comments}
      isPreview={isPreview}
    />
  );
}
