import { NextResponse } from "next/server";
import { recordProposalView } from "@/lib/proposals";

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(_req: Request, context: RouteContext) {
  const { slug } = await context.params;
  await recordProposalView(slug);
  return NextResponse.json({ ok: true });
}
