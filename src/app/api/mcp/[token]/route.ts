import { handleMcpHttpRequest, handleMcpOptions } from "@/lib/mcp-handler";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ token: string }> };

export async function OPTIONS() {
  return handleMcpOptions();
}

export async function GET(req: Request, context: RouteContext) {
  const { token } = await context.params;
  return handleMcpHttpRequest(req, token);
}

export async function POST(req: Request, context: RouteContext) {
  const { token } = await context.params;
  return handleMcpHttpRequest(req, token);
}

export async function DELETE(req: Request, context: RouteContext) {
  const { token } = await context.params;
  return handleMcpHttpRequest(req, token);
}
