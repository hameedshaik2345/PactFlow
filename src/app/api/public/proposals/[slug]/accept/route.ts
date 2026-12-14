import { NextResponse } from "next/server";
import { z } from "zod";
import { acceptProposalBySlug } from "@/lib/proposals";

const AcceptSchema = z.object({
  signerName: z.string().min(2).max(120),
  signerTitle: z.string().min(1).max(120),
  signerEmail: z.string().email(),
  signatureData: z.string().min(10),
  selectedTierId: z.string().nullable().optional(),
  selectedAddonIds: z.array(z.string()).optional(),
});

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(req: Request, context: RouteContext) {
  const { slug } = await context.params;
  try {
    const body = await req.json();
    const parsed = AcceptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter your full name, title, email, and signature." },
        { status: 400 }
      );
    }

    const accepted = await acceptProposalBySlug(slug, parsed.data);
    if (!accepted) return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    return NextResponse.json({ proposal: accepted });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to accept proposal.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
