import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { addProposalComment, getProposalByIdForUser } from "@/lib/proposals";

const CommentSchema = z.object({
  body: z.string().min(1).max(2000),
  sectionRef: z.string().max(80).optional().default("General"),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const proposal = await getProposalByIdForUser(id, user.id);
  if (!proposal) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = CommentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Comment cannot be empty." }, { status: 400 });
  }

  const comment = await addProposalComment({
    proposalId: proposal.id,
    authorName: user.name,
    authorRole: "owner",
    sectionRef: parsed.data.sectionRef,
    body: parsed.data.body,
  });

  return NextResponse.json({ comment }, { status: 201 });
}
