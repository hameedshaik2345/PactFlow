import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createProposal, listProposalsForUser } from "@/lib/proposals";
import { ProposalUpsertInputSchema } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const proposals = await listProposalsForUser(user.id);
  return NextResponse.json({ proposals });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = ProposalUpsertInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const proposal = await createProposal(user.id, parsed.data, "manual", user.name);
    return NextResponse.json({ proposal }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create proposal." }, { status: 500 });
  }
}
