import { NextResponse } from "next/server";
import { ensureDbReady } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureDbReady();
  return NextResponse.json({
    ok: true,
    service: "PactFlow",
    aiInside: false,
    mcpProtocol: "2025-03-26 Streamable HTTP",
  });
}
