import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteProposal,
  getProposalByIdForUser,
  getProposalComments,
  getProposalEvents,
  updateProposal,
} from "@/lib/proposals";
import { ProposalUpsertInputSchema } from "@/lib/types";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const proposal = await getProposalByIdForUser(id, user.id);
  if (!proposal) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [comments, events] = await Promise.all([
    getProposalComments(proposal.id),
    getProposalEvents(proposal.id),
  ]);

  return NextResponse.json({ proposal, comments, events });
}

export async function PATCH(req: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = ProposalUpsertInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const proposal = await updateProposal(id, user.id, parsed.data, user.name);
    if (!proposal) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [comments, events] = await Promise.all([
      getProposalComments(proposal.id),
      getProposalEvents(proposal.id),
    ]);

    return NextResponse.json({ proposal, comments, events });
  } catch {
    return NextResponse.json({ error: "Failed to update proposal." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const deleted = await deleteProposal(id, user.id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
