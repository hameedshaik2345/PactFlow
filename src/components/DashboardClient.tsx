"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  FilePlus2,
  Files,
  Loader2,
  Plug,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  calculateProposalTotal,
  formatMoney,
  type Proposal,
  type ProposalStatus,
  type UserSession,
} from "@/lib/types";
import { SourceBadge, StatusBadge } from "./StatusBadge";

interface DashboardClientProps {
  user: UserSession;
  initialProposals: Proposal[];
  baseUrl: string;
}

export function DashboardClient({ user, initialProposals, baseUrl }: DashboardClientProps) {
  const router = useRouter();
  const [proposals, setProposals] = useState<Proposal[]>(initialProposals);
  const [filter, setFilter] = useState<"all" | ProposalStatus>("all");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const mcpUrl = `${baseUrl}/api/mcp/${user.mcpToken}`;

  const metrics = useMemo(() => {
    let pipelineValue = 0;
    let wonValue = 0;
    let liveCount = 0;
    let totalViews = 0;

    for (const p of proposals) {
      const total = calculateProposalTotal(p).combinedTotal;
      if (p.status === "accepted") {
        wonValue += p.acceptedTotal ?? total;
      }
      if (p.status === "published" || p.status === "accepted") {
        pipelineValue += total;
      }
      if (p.status === "published") liveCount += 1;
      totalViews += p.viewsCount;
    }

    return { pipelineValue, wonValue, liveCount, totalViews };
  }, [proposals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return proposals.filter((p) => {
      if (filter !== "all" && p.status !== filter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q) ||
        p.clientCompany.toLowerCase().includes(q)
      );
    });
  }, [proposals, filter, search]);

  async function copyText(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function copyMcpUrl() {
    await navigator.clipboard.writeText(mcpUrl);
    setCopiedMcp(true);
    setTimeout(() => setCopiedMcp(false), 1800);
  }

  async function handleCreateBlankProposal() {
    setCreating(true);
    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "New Client Proposal",
          clientName: "Client Contact",
          clientCompany: "Acme Corp",
          clientEmail: "",
          currency: "USD",
          validUntil: "30 days from issue",
          accentColor: "#4F46E5",
          executiveSummary:
            "Outline the client's core goals, proposed solution, and measurable outcomes here.",
          scopeSections: [
            {
              heading: "Phase 1: Discovery & Strategy",
              description: "Align on requirements, success metrics, and delivery plan.",
              deliverables: ["Kickoff workshop & architecture brief", "Weekly milestone roadmap"],
            },
          ],
          pricingTiers: [
            {
              name: "Standard Engagement",
              subtitle: "Complete end-to-end delivery",
              price: 5000,
              billingType: "one_time",
              isRecommended: true,
              features: ["Dedicated senior lead", "Full deliverables & handoff"],
            },
          ],
          addons: [
            {
              name: "Priority Fast-Track Delivery",
              description: "Accelerate delivery timeline by 30%",
              price: 1200,
              billingType: "one_time",
              defaultSelected: false,
            },
          ],
          milestones: [
            {
              phase: "Kickoff",
              timeline: "Week 1",
              deliverable: "Project plan approved",
              paymentPercent: 50,
            },
            {
              phase: "Final Handoff",
              timeline: "Week 3",
              deliverable: "All deliverables complete",
              paymentPercent: 50,
            },
          ],
          terms: "50% upon signature, 50% upon completion (Net 14).",
          status: "draft",
        }),
      });
      const data = await res.json();
      if (res.ok && data.proposal) {
        router.push(`/dashboard/proposals/${data.proposal.id}`);
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleDuplicate(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/proposals/${id}/duplicate`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.proposal) {
        setProposals((prev) => [data.proposal, ...prev]);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this proposal permanently?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/proposals/${id}`, { method: "DELETE" });
      if (res.ok) {
        setProposals((prev) => prev.filter((p) => p.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Proposals & Deal Rooms
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Drafted by Claude via MCP or edited right here — published live for clients to sign.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/mcp"
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
          >
            <Plug className="h-4 w-4" />
            Connect Claude (MCP)
          </Link>
          <button
            onClick={handleCreateBlankProposal}
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {creating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FilePlus2 className="h-4 w-4" />
            )}
            New Proposal
          </button>
        </div>
      </div>

      {/* MCP Quick Connect Bar */}
      <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white to-violet-50/80 p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Your Remote Claude MCP Connector URL
              </div>
              <p className="text-xs text-slate-600">
                Paste this URL into Claude&apos;s Custom Connectors, then ask Claude to draft a
                proposal from notes or screenshots.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 max-w-xs sm:max-w-md truncate">
              {mcpUrl}
            </code>
            <button
              onClick={copyMcpUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {copiedMcp ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy URL
                </>
              )}
            </button>
            <Link
              href="/dashboard/mcp"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Setup & Test
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Active + Won Value</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatMoney(metrics.pipelineValue)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Published & accepted deals</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Closed Won</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-700">
            {formatMoney(metrics.wonValue)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">E-signed by clients</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Live Client Rooms</div>
          <div className="mt-1.5 text-2xl font-bold text-indigo-700">{metrics.liveCount}</div>
          <div className="mt-1 text-[11px] text-slate-400">Awaiting client review</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Total Client Views</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">{metrics.totalViews}</div>
          <div className="mt-1 text-[11px] text-slate-400">Tracked across all links</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {(
            [
              ["all", "All"],
              ["draft", "Drafts"],
              ["published", "Live"],
              ["accepted", "Accepted"],
              ["declined", "Declined"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === key
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client or proposal..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* Proposals List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-slate-700">No proposals match this filter.</p>
          <p className="mt-1 text-xs text-slate-500">
            Create one manually or ask Claude to generate one via MCP.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => {
            const totals = calculateProposalTotal(p);
            const liveUrl = `${baseUrl}/p/${p.slug}`;
            const displayAmount =
              p.status === "accepted" && p.acceptedTotal != null
                ? p.acceptedTotal
                : totals.combinedTotal;

            return (
              <div
                key={p.id}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-300/80 hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={p.status} />
                      <SourceBadge source={p.source} />
                      <span className="text-xs font-medium text-slate-500">
                        {p.clientCompany} • {p.clientName}
                      </span>
                    </div>

                    <Link
                      href={`/dashboard/proposals/${p.id}`}
                      className="block text-base font-bold text-slate-900 hover:text-indigo-600 truncate transition-colors"
                    >
                      {p.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">
                        {formatMoney(displayAmount, p.currency)}
                        {totals.activeTier?.billingType === "monthly" ? "/mo" : ""}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5 text-slate-400" />
                        {p.viewsCount} views
                      </span>
                      <span>
                        Updated {new Date(p.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                      {p.status === "accepted" && p.acceptedByName && (
                        <span className="font-medium text-emerald-700">
                          Signed by {p.acceptedByName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/dashboard/proposals/${p.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                    >
                      Edit Proposal
                    </Link>

                    <Link
                      href={p.status === "draft" ? `/p/${p.slug}?preview=1` : `/p/${p.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-indigo-600" />
                      {p.status === "draft" ? "Preview" : "Live Room"}
                    </Link>

                    <button
                      onClick={() => copyText(liveUrl, p.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      title="Copy client room link"
                    >
                      {copiedId === p.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Link
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleDuplicate(p.id)}
                      disabled={busyId === p.id}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
                      title="Duplicate proposal"
                    >
                      <Files className="h-3.5 w-3.5" />
                    </button>

                    <button
                      onClick={() => handleDelete(p.id)}
                      disabled={busyId === p.id}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      title="Delete proposal"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
