import { NextResponse } from "next/server";
import { z } from "zod";
import { addProposalComment, getProposalBySlug } from "@/lib/proposals";

const ClientCommentSchema = z.object({
  authorName: z.string().min(1).max(80),
  sectionRef: z.string().max(80).optional().default("General"),
  body: z.string().min(1).max(2000),
});

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(req: Request, context: RouteContext) {
  const { slug } = await context.params;
  const proposal = await getProposalBySlug(slug);
  if (!proposal || proposal.status === "draft") {
    return NextResponse.json({ error: "Proposal not available" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = ClientCommentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter your name and comment." }, { status: 400 });
  }

  const comment = await addProposalComment({
    proposalId: proposal.id,
    authorName: parsed.data.authorName,
    authorRole: "client",
    sectionRef: parsed.data.sectionRef,
    body: parsed.data.body,
  });

  return NextResponse.json({ comment }, { status: 201 });
}
