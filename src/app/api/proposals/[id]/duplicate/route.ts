import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createProposal, getProposalByIdForUser } from "@/lib/proposals";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_req: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await getProposalByIdForUser(id, user.id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const copy = await createProposal(
    user.id,
    {
      title: `${existing.title} (Copy)`,
      clientName: existing.clientName,
      clientCompany: existing.clientCompany,
      clientEmail: existing.clientEmail,
      currency: existing.currency,
      validUntil: existing.validUntil,
      accentColor: existing.accentColor,
      executiveSummary: existing.executiveSummary,
      scopeSections: existing.scopeSections,
      pricingTiers: existing.pricingTiers,
      addons: existing.addons,
      milestones: existing.milestones,
      terms: existing.terms,
      status: "draft",
      selectedTierId: existing.selectedTierId,
      selectedAddonIds: existing.selectedAddonIds,
    },
    "manual",
    user.name
  );

  return NextResponse.json({ proposal: copy }, { status: 201 });
}
