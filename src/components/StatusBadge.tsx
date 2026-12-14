import { Sparkles, CheckCircle2, Clock, FileEdit, XCircle, PenTool } from "lucide-react";
import type { ProposalStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: ProposalStatus }) {
  switch (status) {
    case "accepted":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Accepted
        </span>
      );
    case "published":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 animate-pulse" />
          Live
        </span>
      );
    case "declined":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
          <XCircle className="h-3.5 w-3.5" />
          Declined
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
          <FileEdit className="h-3.5 w-3.5" />
          Draft
        </span>
      );
  }
}

export function SourceBadge({ source }: { source: "claude_mcp" | "manual" }) {
  if (source === "claude_mcp") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700 ring-1 ring-inset ring-violet-600/15">
        <Sparkles className="h-3 w-3" />
        Claude MCP
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-300/60">
      <PenTool className="h-3 w-3" />
      App Editor
    </span>
  );
}

export function ZeroAiBadge() {
  return (
    <span
      title="Zero OpenAI, Anthropic, or LLM API keys inside PactFlow. Customers bring their own Claude via MCP."
      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
    >
      <Clock className="h-3 w-3 hidden" />
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      0 AI Keys Inside
    </span>
  );
}
