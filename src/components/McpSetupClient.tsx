"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  Loader2,
  Play,
  Plug,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type { UserSession } from "@/lib/types";

export function McpSetupClient({
  user,
  initialBaseUrl,
}: {
  user: UserSession;
  initialBaseUrl: string;
}) {
  const [mcpToken, setMcpToken] = useState(user.mcpToken);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"connector" | "desktop" | "cli">("connector");
  const [rotating, setRotating] = useState(false);

  // Protocol tester state (pure deterministic JSON-RPC, zero AI)
  const [testing, setTesting] = useState<"list" | "create" | null>(null);
  const [testOutput, setTestOutput] = useState<string | null>(null);

  const origin =
    initialBaseUrl && !initialBaseUrl.includes("localhost") && !initialBaseUrl.includes("127.0.0.1")
      ? initialBaseUrl
      : typeof window !== "undefined"
      ? window.location.origin
      : initialBaseUrl;
  const mcpUrl = `${origin}/api/mcp/${mcpToken}`;

  const desktopConfigJson = JSON.stringify(
    {
      mcpServers: {
        pactflow: {
          command: "npx",
          args: ["-y", "mcp-remote", mcpUrl],
        },
      },
    },
    null,
    2
  );

  const cliCommand = `claude mcp add --transport http pactflow ${mcpUrl}`;

  const sampleClaudePrompt = `Create a PactFlow proposal using these discovery call notes:
- Client: Priya Nair, VP of Operations at NovaFleet Logistics (priya@novafleet.io)
- Project: Dispatch & Driver Payout Portal Redesign (6 weeks)
- Packages:
  1) UX Blueprint ($6,800 one-time)
  2) Full Design + React Build ($13,900 one-time, recommended)
  3) Ongoing Product Retainer ($5,500/mo)
- Optional add-ons the client can toggle:
  - Driver Mobile App Prototype ($2,200 one-time)
  - Weekly Analytics Dashboard ($1,600 one-time)
- Milestones: 40% kickoff, 30% prototype approval, 30% final handoff.
Save it as a draft so I can review pricing before publishing.`;

  async function copy(value: string, key: string) {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  async function handleRotateToken() {
    if (!confirm("Rotate your MCP token? Existing Claude connections will need the new URL.")) {
      return;
    }
    setRotating(true);
    try {
      const res = await fetch("/api/auth/me", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.mcpToken) {
        setMcpToken(data.mcpToken);
      }
    } finally {
      setRotating(false);
    }
  }

  async function runProtocolTest(mode: "list" | "create") {
    setTesting(mode);
    setTestOutput(null);
    try {
      const payload =
        mode === "list"
          ? { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }
          : {
              jsonrpc: "2.0",
              id: 2,
              method: "tools/call",
              params: {
                name: "create_proposal",
                arguments: {
                  title: "MCP Protocol Verification Proposal",
                  clientName: "Priya Nair",
                  clientCompany: "NovaFleet Logistics",
                  clientEmail: "priya@novafleet.io",
                  currency: "USD",
                  validUntil: "2026-12-31",
                  executiveSummary:
                    "Created directly via a live Streamable HTTP MCP tools/call request to verify end-to-end Claude MCP integration.",
                  scopeSections: [
                    {
                      heading: "1. Workflow & UI Architecture",
                      description: "Streamlined fleet dispatch and instant driver settlement UX.",
                      deliverables: [
                        "End-to-end Figma prototype",
                        "Production React component library",
                      ],
                    },
                  ],
                  pricingTiers: [
                    {
                      name: "UX Blueprint",
                      subtitle: "Research & Figma system",
                      price: 6800,
                      billingType: "one_time",
                      isRecommended: false,
                      features: ["User flows", "Interactive Figma kit"],
                    },
                    {
                      name: "Full Design + React Ship",
                      subtitle: "Design system + production frontend",
                      price: 13900,
                      billingType: "one_time",
                      isRecommended: true,
                      features: ["Everything in UX Blueprint", "Typed React components", "QA"],
                    },
                  ],
                  addons: [
                    {
                      name: "Driver Mobile App Prototype",
                      description: "Interactive iOS/Android driver payout screens",
                      price: 2200,
                      billingType: "one_time",
                      defaultSelected: true,
                    },
                  ],
                  milestones: [
                    {
                      phase: "Kickoff",
                      timeline: "Week 1",
                      deliverable: "Architecture brief",
                      paymentPercent: 40,
                    },
                    {
                      phase: "Delivery",
                      timeline: "Week 6",
                      deliverable: "Final handoff",
                      paymentPercent: 60,
                    },
                  ],
                  publishImmediately: false,
                },
              },
            };

      const res = await fetch(mcpUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      try {
        setTestOutput(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setTestOutput(text);
      }
    } catch (err) {
      setTestOutput(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setTesting(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Plug className="h-3.5 w-3.5" />
            Model Context Protocol (Streamable HTTP)
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Connect Claude to {user.workspaceName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Your customer&apos;s Claude account sends structured proposals here. Zero AI keys live inside PactFlow.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to Proposals
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Remote MCP Endpoint Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Your Remote MCP Endpoint Link</h2>
            <p className="text-xs text-slate-500">
              Token-scoped endpoint for your workspace. Works statelessly across serverless & local hosts.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            5 MCP Tools Active
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs sm:text-sm text-slate-900 break-all">
            {mcpUrl}
          </code>
          <div className="flex items-center gap-2">
            <button
              onClick={() => copy(mcpUrl, "url")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              {copiedKey === "url" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedKey === "url" ? "Copied!" : "Copy MCP URL"}
            </button>
            <button
              onClick={handleRotateToken}
              disabled={rotating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="Rotate secret workspace token"
            >
              <RefreshCw className={`h-4 w-4 ${rotating ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Connection Tabs */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-3 gap-2">
          {(
            [
              ["connector", "Claude.ai / Custom Connector"],
              ["desktop", "Claude Desktop Config"],
              ["cli", "Claude Code CLI"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`rounded-t-xl px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                activeTab === key
                  ? "border-indigo-600 bg-white text-indigo-700"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-4">
          {activeTab === "connector" && (
            <ol className="space-y-2.5 text-sm text-slate-700 list-decimal list-inside">
              <li>
                Open <strong>Claude.ai</strong> (or Claude Desktop) and go to{" "}
                <strong>Settings → Connectors → Add custom connector</strong>.
              </li>
              <li>
                Name it <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">PactFlow</code>{" "}
                and paste your Remote MCP URL above:{" "}
                <code className="font-mono text-xs bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded break-all">
                  {mcpUrl}
                </code>
              </li>
              <li>
                Save and start a new chat in Claude. Enable the PactFlow connector and try the prompt
                below!
              </li>
            </ol>
          )}

          {activeTab === "desktop" && (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">
                Add this block to your <code className="font-mono text-xs">claude_desktop_config.json</code>{" "}
                and restart Claude Desktop:
              </p>
              <div className="relative">
                <pre className="rounded-xl bg-slate-900 p-4 text-xs text-slate-100 overflow-x-auto font-mono">
                  {desktopConfigJson}
                </pre>
                <button
                  onClick={() => copy(desktopConfigJson, "desktop")}
                  className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  {copiedKey === "desktop" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "desktop" ? "Copied" : "Copy JSON"}
                </button>
              </div>
            </div>
          )}

          {activeTab === "cli" && (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">
                Run this single command in your terminal to connect Claude Code:
              </p>
              <div className="relative flex items-center">
                <pre className="w-full rounded-xl bg-slate-900 p-4 pr-24 text-xs text-slate-100 overflow-x-auto font-mono">
                  {cliCommand}
                </pre>
                <button
                  onClick={() => copy(cliCommand, "cli")}
                  className="absolute right-3 inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  {copiedKey === "cli" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "cli" ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}

          {/* Sample Prompt */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Sample Prompt to Paste Into Claude
              </span>
              <button
                onClick={() => copy(sampleClaudePrompt, "prompt")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {copiedKey === "prompt" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                {copiedKey === "prompt" ? "Copied" : "Copy Prompt"}
              </button>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed">
              {sampleClaudePrompt}
            </pre>
          </div>
        </div>
      </div>

      {/* Deterministic Live MCP Protocol Tester */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Live MCP Protocol Verifier (JSON-RPC)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Test your live remote MCP server directly in the browser (sends real MCP JSON-RPC
              requests; zero AI used).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => runProtocolTest("list")}
              disabled={testing !== null}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              {testing === "list" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 text-indigo-600" />}
              Test tools/list
            </button>
            <button
              onClick={() => runProtocolTest("create")}
              disabled={testing !== null}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {testing === "create" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 text-emerald-400" />}
              Simulate MCP create_proposal
            </button>
          </div>
        </div>

        {testOutput && (
          <div className="space-y-2">
            <pre className="max-h-80 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-emerald-300">
              {testOutput}
            </pre>
            {testing === null && testOutput.includes("Proposal created") && (
              <div className="flex items-center justify-end">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  View newly created proposal in Dashboard →
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
