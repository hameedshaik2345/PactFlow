import { NextResponse } from "next/server";
import { z } from "zod";
import { addProposalComment, getProposalBySlug, setProposalStatus } from "@/lib/proposals";

const DeclineSchema = z.object({
  reason: z.string().max(1000).optional().default(""),
  actorName: z.string().max(100).optional(),
});

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(req: Request, context: RouteContext) {
  const { slug } = await context.params;
  const proposal = await getProposalBySlug(slug);
  if (!proposal || proposal.status === "draft") {
    return NextResponse.json({ error: "Proposal not available." }, { status: 404 });
  }
  if (proposal.status === "accepted") {
    return NextResponse.json({ error: "Accepted proposals cannot be declined." }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = DeclineSchema.safeParse(body);
  const actor = (parsed.success && parsed.data.actorName) || proposal.clientName;

  const updated = await setProposalStatus(proposal.id, proposal.userId, "declined", actor);
  if (parsed.success && parsed.data.reason.trim()) {
    await addProposalComment({
      proposalId: proposal.id,
      authorName: actor,
      authorRole: "client",
      sectionRef: "Decision",
      body: `Declined proposal: ${parsed.data.reason.trim()}`,
    });
  }

  return NextResponse.json({ proposal: updated });
}
