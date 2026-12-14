"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  MessageSquare,
  Plus,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import {
  CURRENCIES,
  calculateProposalTotal,
  formatMoney,
  type CurrencyCode,
  type PricingTier,
  type Proposal,
  type ProposalAddon,
  type ProposalComment,
  type ProposalEvent,
  type ProposalMilestone,
  type ScopeSection,
} from "@/lib/types";
import { SourceBadge, StatusBadge } from "./StatusBadge";

const ACCENT_SWATCHES = [
  "#4F46E5",
  "#2563EB",
  "#0F766E",
  "#7C3AED",
  "#059669",
  "#E11D48",
];

function tempId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function ProposalEditorClient({
  initialProposal,
  initialComments,
  initialEvents,
  baseUrl,
}: {
  initialProposal: Proposal;
  initialComments: ProposalComment[];
  initialEvents: ProposalEvent[];
  baseUrl: string;
}) {
  const [proposal, setProposal] = useState<Proposal>(initialProposal);
  const [comments, setComments] = useState<ProposalComment[]>(initialComments);
  const [events, setEvents] = useState<ProposalEvent[]>(initialEvents);
  const [sectionTab, setSectionTab] = useState<
    "overview" | "scope" | "pricing" | "milestones"
  >("overview");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Team reply state
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  const liveUrl = `${baseUrl}/p/${proposal.slug}`;
  const totals = calculateProposalTotal(proposal);

  async function persistProposal(overrideStatus?: Proposal["status"]) {
    setSaving(true);
    setError(null);
    const nextStatus = overrideStatus ?? proposal.status;

    try {
      const res = await fetch(`/api/proposals/${proposal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: proposal.title,
          clientName: proposal.clientName,
          clientCompany: proposal.clientCompany,
          clientEmail: proposal.clientEmail,
          currency: proposal.currency,
          validUntil: proposal.validUntil,
          accentColor: proposal.accentColor,
          executiveSummary: proposal.executiveSummary,
          scopeSections: proposal.scopeSections,
          pricingTiers: proposal.pricingTiers,
          addons: proposal.addons,
          milestones: proposal.milestones,
          terms: proposal.terms,
          status: nextStatus,
          selectedTierId: proposal.selectedTierId,
          selectedAddonIds: proposal.selectedAddonIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save changes.");
        return;
      }
      setProposal(data.proposal);
      setComments(data.comments);
      setEvents(data.events);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2200);
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyLiveLink() {
    await navigator.clipboard.writeText(liveUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  }

  async function handlePostReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setReplying(true);
    try {
      const res = await fetch(`/api/proposals/${proposal.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim(), sectionRef: "Team Reply" }),
      });
      const data = await res.json();
      if (res.ok && data.comment) {
        setComments((prev) => [...prev, data.comment]);
        setReplyText("");
      }
    } finally {
      setReplying(false);
    }
  }

  // Scope helpers
  function updateScope(idx: number, patch: Partial<ScopeSection>) {
    setProposal((p) => {
      const next = [...p.scopeSections];
      next[idx] = { ...next[idx], ...patch };
      return { ...p, scopeSections: next };
    });
  }

  function addScopeSection() {
    setProposal((p) => ({
      ...p,
      scopeSections: [
        ...p.scopeSections,
        {
          id: tempId("sec"),
          heading: `Workstream ${p.scopeSections.length + 1}`,
          description: "",
          deliverables: ["Key deliverable 1"],
        },
      ],
    }));
  }

  function removeScope(idx: number) {
    setProposal((p) => ({
      ...p,
      scopeSections: p.scopeSections.filter((_, i) => i !== idx),
    }));
  }

  // Tier helpers
  function updateTier(idx: number, patch: Partial<PricingTier>) {
    setProposal((p) => {
      const next = p.pricingTiers.map((t, i) => {
        if (patch.isRecommended === true && i !== idx) {
          return { ...t, isRecommended: false };
        }
        return i === idx ? { ...t, ...patch } : t;
      });
      return { ...p, pricingTiers: next };
    });
  }

  function addTier() {
    setProposal((p) => ({
      ...p,
      pricingTiers: [
        ...p.pricingTiers,
        {
          id: tempId("tier"),
          name: "New Package",
          subtitle: "Describe who this package is best for",
          price: 5000,
          billingType: "one_time",
          isRecommended: false,
          features: ["Included deliverable"],
        },
      ],
    }));
  }

  function removeTier(idx: number) {
    if (proposal.pricingTiers.length <= 1) return;
    setProposal((p) => ({
      ...p,
      pricingTiers: p.pricingTiers.filter((_, i) => i !== idx),
    }));
  }

  // Addon helpers
  function updateAddon(idx: number, patch: Partial<ProposalAddon>) {
    setProposal((p) => {
      const next = [...p.addons];
      next[idx] = { ...next[idx], ...patch };
      return { ...p, addons: next };
    });
  }

  function addAddon() {
    setProposal((p) => ({
      ...p,
      addons: [
        ...p.addons,
        {
          id: tempId("addon"),
          name: "Optional Add-on",
          description: "Describe what this optional upgrade includes",
          price: 1000,
          billingType: "one_time",
          defaultSelected: false,
        },
      ],
    }));
  }

  function removeAddon(idx: number) {
    setProposal((p) => ({
      ...p,
      addons: p.addons.filter((_, i) => i !== idx),
    }));
  }

  // Milestone helpers
  function updateMilestone(idx: number, patch: Partial<ProposalMilestone>) {
    setProposal((p) => {
      const next = [...p.milestones];
      next[idx] = { ...next[idx], ...patch };
      return { ...p, milestones: next };
    });
  }

  function addMilestone() {
    setProposal((p) => ({
      ...p,
      milestones: [
        ...p.milestones,
        {
          id: tempId("ms"),
          phase: `Phase ${p.milestones.length + 1}`,
          timeline: "Week 2",
          deliverable: "Milestone deliverable",
          paymentPercent: 25,
        },
      ],
    }));
  }

  function removeMilestone(idx: number) {
    setProposal((p) => ({
      ...p,
      milestones: p.milestones.filter((_, i) => i !== idx),
    }));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <Link
            href="/dashboard"
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={proposal.status} />
              <SourceBadge source={proposal.source} />
              <span className="text-xs text-slate-500">
                {proposal.clientCompany} • {proposal.clientName}
              </span>
            </div>
            <h1 className="mt-1 text-lg font-bold text-slate-900 truncate">{proposal.title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 mr-1">
              <CheckCircle2 className="h-4 w-4" />
              Saved
            </span>
          )}

          <button
            onClick={handleCopyLiveLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? "Copied URL" : "Copy Client URL"}
          </button>

          <Link
            href={proposal.status === "draft" ? `/p/${proposal.slug}?preview=1` : `/p/${proposal.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5 text-indigo-600" />
            {proposal.status === "draft" ? "Preview Room" : "Open Live Room"}
          </Link>

          <button
            onClick={() => persistProposal()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Changes
          </button>

          {proposal.status === "draft" && (
            <button
              onClick={() => persistProposal("published")}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" />
              Publish Live
            </button>
          )}
          {proposal.status === "published" && (
            <button
              onClick={() => persistProposal("draft")}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
            >
              Move to Draft
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Main Editor */}
        <div className="lg:col-span-8 space-y-4">
          {/* Section Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
            {(
              [
                ["overview", "1. Overview & Terms"],
                ["scope", `2. Scope (${proposal.scopeSections.length})`],
                ["pricing", `3. Pricing & Add-ons (${proposal.pricingTiers.length})`],
                ["milestones", `4. Milestones (${proposal.milestones.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setSectionTab(key)}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  sectionTab === key
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab 1: Overview & Terms */}
          {sectionTab === "overview" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Proposal Title
                  </label>
                  <input
                    type="text"
                    value={proposal.title}
                    onChange={(e) => setProposal({ ...proposal, title: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Contact Name
                  </label>
                  <input
                    type="text"
                    value={proposal.clientName}
                    onChange={(e) => setProposal({ ...proposal, clientName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Company
                  </label>
                  <input
                    type="text"
                    value={proposal.clientCompany}
                    onChange={(e) => setProposal({ ...proposal, clientCompany: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Email
                  </label>
                  <input
                    type="email"
                    value={proposal.clientEmail}
                    onChange={(e) => setProposal({ ...proposal, clientEmail: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Currency
                    </label>
                    <select
                      value={proposal.currency}
                      onChange={(e) =>
                        setProposal({ ...proposal, currency: e.target.value as CurrencyCode })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Valid Until
                    </label>
                    <input
                      type="text"
                      value={proposal.validUntil}
                      onChange={(e) => setProposal({ ...proposal, validUntil: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Client Room Brand Accent
                </label>
                <div className="flex items-center gap-2">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setProposal({ ...proposal, accentColor: hex })}
                      className={`h-7 w-7 rounded-full transition-transform cursor-pointer ${
                        proposal.accentColor.toLowerCase() === hex.toLowerCase()
                          ? "ring-2 ring-offset-2 ring-slate-900 scale-110"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Executive Summary
                </label>
                <textarea
                  rows={5}
                  value={proposal.executiveSummary}
                  onChange={(e) => setProposal({ ...proposal, executiveSummary: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Commercial & Legal Terms
                </label>
                <textarea
                  rows={4}
                  value={proposal.terms}
                  onChange={(e) => setProposal({ ...proposal, terms: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Tab 2: Scope & Deliverables */}
          {sectionTab === "scope" && (
            <div className="space-y-4">
              {proposal.scopeSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={sec.heading}
                      onChange={(e) => updateScope(idx, { heading: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeScope(idx)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={sec.description}
                    onChange={(e) => updateScope(idx, { description: e.target.value })}
                    placeholder="Workstream overview..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                  />

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Deliverables (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={sec.deliverables.join("\n")}
                      onChange={(e) =>
                        updateScope(idx, {
                          deliverables: e.target.value.split("\n"),
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addScopeSection}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white py-3.5 text-xs font-semibold text-slate-600 hover:border-indigo-400 hover:text-indigo-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Scope Section
              </button>
            </div>
          )}

          {/* Tab 3: Pricing Tiers & Toggleable Add-Ons */}
          {sectionTab === "pricing" && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Pricing Packages</h3>
                  <button
                    type="button"
                    onClick={addTier}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Tier
                  </button>
                </div>

                {proposal.pricingTiers.map((tier, idx) => (
                  <div
                    key={tier.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Package Name
                        </label>
                        <input
                          type="text"
                          value={tier.name}
                          onChange={(e) => updateTier(idx, { name: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-bold focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Price ({proposal.currency})
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={tier.price}
                          onChange={(e) => updateTier(idx, { price: Number(e.target.value) })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Billing
                        </label>
                        <select
                          value={tier.billingType}
                          onChange={(e) =>
                            updateTier(idx, {
                              billingType: e.target.value as PricingTier["billingType"],
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="one_time">One-time</option>
                          <option value="monthly">Monthly</option>
                          <option value="milestone">Milestone</option>
                        </select>
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeTier(idx)}
                          disabled={proposal.pricingTiers.length <= 1}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
                      <input
                        type="text"
                        value={tier.subtitle}
                        onChange={(e) => updateTier(idx, { subtitle: e.target.value })}
                        placeholder="Package subtitle..."
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tier.isRecommended}
                          onChange={(e) => updateTier(idx, { isRecommended: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                        />
                        Highlight as Recommended Tier
                      </label>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        Included Features (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={tier.features.join("\n")}
                        onChange={(e) =>
                          updateTier(idx, { features: e.target.value.split("\n") })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Interactive Add-ons */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Interactive Client Add-ons
                    </h3>
                    <p className="text-xs text-slate-500">
                      Clients can toggle these on/off live in their deal room.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addAddon}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Add-on
                  </button>
                </div>

                {proposal.addons.map((addon, idx) => (
                  <div
                    key={addon.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Add-on Name
                        </label>
                        <input
                          type="text"
                          value={addon.name}
                          onChange={(e) => updateAddon(idx, { name: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Price ({proposal.currency})
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={addon.price}
                          onChange={(e) => updateAddon(idx, { price: Number(e.target.value) })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Billing
                        </label>
                        <select
                          value={addon.billingType}
                          onChange={(e) =>
                            updateAddon(idx, {
                              billingType: e.target.value as ProposalAddon["billingType"],
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="one_time">One-time</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeAddon(idx)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <input
                        type="text"
                        value={addon.description}
                        onChange={(e) => updateAddon(idx, { description: e.target.value })}
                        placeholder="Short description..."
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={addon.defaultSelected}
                          onChange={(e) =>
                            updateAddon(idx, { defaultSelected: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                        />
                        Selected by default
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 4: Milestones */}
          {sectionTab === "milestones" && (
            <div className="space-y-3">
              {proposal.milestones.map((ms, idx) => (
                <div
                  key={ms.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm grid grid-cols-1 gap-3 sm:grid-cols-12 items-end"
                >
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Phase
                    </label>
                    <input
                      type="text"
                      value={ms.phase}
                      onChange={(e) => updateMilestone(idx, { phase: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Timeline
                    </label>
                    <input
                      type="text"
                      value={ms.timeline}
                      onChange={(e) => updateMilestone(idx, { timeline: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Deliverable
                    </label>
                    <input
                      type="text"
                      value={ms.deliverable}
                      onChange={(e) => updateMilestone(idx, { deliverable: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Payment %
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={ms.paymentPercent}
                      onChange={(e) =>
                        updateMilestone(idx, { paymentPercent: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeMilestone(idx)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addMilestone}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white py-3.5 text-xs font-semibold text-slate-600 hover:border-indigo-400 hover:text-indigo-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Milestone
              </button>
            </div>
          )}
        </div>

        {/* Right: Deal Inspector, Signature, Q&A, Activity */}
        <div className="lg:col-span-4 space-y-5">
          {/* Deal Snapshot */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Deal Summary
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                <Eye className="h-3.5 w-3.5 text-indigo-600" />
                {proposal.viewsCount} views
              </span>
            </div>

            <div>
              <div className="text-xs text-slate-500">
                Selected Package:{" "}
                <strong className="text-slate-800">{totals.activeTier?.name ?? "None"}</strong>
              </div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {formatMoney(
                  proposal.status === "accepted" && proposal.acceptedTotal != null
                    ? proposal.acceptedTotal
                    : totals.combinedTotal,
                  proposal.currency
                )}
              </div>
              {proposal.lastViewedAt && (
                <div className="mt-1 text-[11px] text-slate-400">
                  Last viewed {new Date(proposal.lastViewedAt).toLocaleString()}
                </div>
              )}
            </div>

            {proposal.status === "accepted" && proposal.signatureData && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
                <div className="text-xs font-bold text-emerald-800">
                  Signed by {proposal.acceptedByName}
                </div>
                <div className="text-[11px] text-emerald-700">
                  {proposal.acceptedByTitle} • {proposal.acceptedByEmail}
                </div>
                <div className="rounded-lg bg-white p-2 border border-emerald-200">
                  <img
                    src={proposal.signatureData}
                    alt="Client signature"
                    className="h-14 w-auto object-contain"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Client Q&A Thread */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Client Questions ({comments.length})
              </h3>
            </div>

            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No client comments yet. Questions asked in the live room appear here.
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-xl p-3 text-xs ${
                      c.authorRole === "owner"
                        ? "bg-indigo-50/80 border border-indigo-100"
                        : "bg-slate-50 border border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>
                        {c.authorName}{" "}
                        <span className="text-[10px] font-medium text-slate-500">
                          ({c.authorRole === "owner" ? "You" : "Client"})
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-400">{c.sectionRef}</span>
                    </div>
                    <p className="mt-1 text-slate-700 leading-relaxed">{c.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handlePostReply} className="flex gap-2 pt-1">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Reply to client..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={replying || !replyText.trim()}
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3 py-2 text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          {/* Activity Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Activity Log
            </h3>
            <div className="space-y-2.5">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-start gap-2.5 text-xs">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                  <div>
                    <div className="font-medium text-slate-800">{ev.summary}</div>
                    <div className="text-[11px] text-slate-400">
                      {ev.actor} • {new Date(ev.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
