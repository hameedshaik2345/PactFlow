import { NextResponse } from "next/server";
import { z } from "zod";
import { updateClientSelections } from "@/lib/proposals";

const SelectionSchema = z.object({
  selectedTierId: z.string().nullable(),
  selectedAddonIds: z.array(z.string()),
});

type RouteContext = { params: Promise<{ slug: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  const { slug } = await context.params;
  try {
    const body = await req.json();
    const parsed = SelectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid selections." }, { status: 400 });
    }

    const updated = await updateClientSelections(
      slug,
      parsed.data.selectedTierId,
      parsed.data.selectedAddonIds
    );
    if (!updated) return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    return NextResponse.json({ proposal: updated });
  } catch {
    return NextResponse.json({ error: "Failed to save selections." }, { status: 500 });
  }
}
