import { NextResponse } from "next/server";
import { getCurrentUser, rotateUserMcpToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const mcpToken = await rotateUserMcpToken(user.id);
  return NextResponse.json({ mcpToken });
}
