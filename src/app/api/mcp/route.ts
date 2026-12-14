import { handleMcpHttpRequest, handleMcpOptions } from "@/lib/mcp-handler";

export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return handleMcpOptions();
}

export async function GET(req: Request) {
  return handleMcpHttpRequest(req);
}

export async function POST(req: Request) {
  return handleMcpHttpRequest(req);
}

export async function DELETE(req: Request) {
  return handleMcpHttpRequest(req);
}
