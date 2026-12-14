"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  CheckCircle2,
  FileCheck2,
  Loader2,
  MessageSquare,
  PenTool,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  billingSuffix,
  calculateProposalTotal,
  formatMoney,
  type Proposal,
  type ProposalComment,
} from "@/lib/types";
import { SignaturePad } from "./SignaturePad";
import { StatusBadge } from "./StatusBadge";

interface PublicProposalClientProps {
  initialProposal: Proposal;
  initialComments: ProposalComment[];
  isPreview: boolean;
}

export function PublicProposalClient({
  initialProposal,
  initialComments,
  isPreview,
}: PublicProposalClientProps) {
  const [proposal, setProposal] = useState<Proposal>(initialProposal);
  const [comments, setComments] = useState<ProposalComment[]>(initialComments);
  const [savingSelection, setSavingSelection] = useState(false);

  // Comment form
  const [authorName, setAuthorName] = useState(initialProposal.clientName);
  const [commentSection, setCommentSection] = useState("General");
  const [commentBody, setCommentBody] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  // Accept & E-sign modal
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [signerName, setSignerName] = useState(initialProposal.clientName);
  const [signerTitle, setSignerTitle] = useState("");
  const [signerEmail, setSignerEmail] = useState(initialProposal.clientEmail);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);

  const isLocked = proposal.status === "accepted" || proposal.status === "declined";
  const totals = calculateProposalTotal(proposal);

  useEffect(() => {
    if (isPreview || proposal.status === "draft") return;
    fetch(`/api/public/proposals/${proposal.slug}/view`, { method: "POST" }).catch(() => {});
  }, [isPreview, proposal.slug, proposal.status]);

  async function saveSelections(nextTierId: string | null, nextAddons: string[]) {
    setProposal((p) => ({
      ...p,
      selectedTierId: nextTierId,
      selectedAddonIds: nextAddons,
    }));

    if (isLocked || proposal.status === "draft") return;
    setSavingSelection(true);
    try {
      await fetch(`/api/public/proposals/${proposal.slug}/selections`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedTierId: nextTierId,
          selectedAddonIds: nextAddons,
        }),
      });
    } finally {
      setSavingSelection(false);
    }
  }

  function handleSelectTier(tierId: string) {
    if (isLocked) return;
    saveSelections(tierId, proposal.selectedAddonIds);
  }

  function handleToggleAddon(addonId: string) {
    if (isLocked) return;
    const exists = proposal.selectedAddonIds.includes(addonId);
    const next = exists
      ? proposal.selectedAddonIds.filter((id) => id !== addonId)
      : [...proposal.selectedAddonIds, addonId];
    saveSelections(proposal.selectedTierId, next);
  }

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commentBody.trim() || !authorName.trim()) return;
    setPostingComment(true);
    try {
      const res = await fetch(`/api/public/proposals/${proposal.slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: authorName.trim(),
          sectionRef: commentSection,
          body: commentBody.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.comment) {
        setComments((prev) => [...prev, data.comment]);
        setCommentBody("");
      }
    } finally {
      setPostingComment(false);
    }
  }

  const handleSignatureChange = useCallback((dataUrl: string | null) => {
    setSignatureData(dataUrl);
  }, []);

  async function handleAcceptSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSignError(null);
    if (!signatureData) {
      setSignError("Please draw or type your signature before accepting.");
      return;
    }
    if (!agreedTerms) {
      setSignError("Please confirm you agree to the scope and terms.");
      return;
    }

    setSigning(true);
    try {
      const res = await fetch(`/api/public/proposals/${proposal.slug}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signerName: signerName.trim(),
          signerTitle: signerTitle.trim(),
          signerEmail: signerEmail.trim(),
          signatureData,
          selectedTierId: proposal.selectedTierId,
          selectedAddonIds: proposal.selectedAddonIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSignError(data.error || "Could not complete signature.");
        setSigning(false);
        return;
      }
      setProposal(data.proposal);
      setSignModalOpen(false);
    } catch {
      setSignError("Network error while submitting signature.");
    } finally {
      setSigning(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Draft Preview Banner */}
      {proposal.status === "draft" && (
        <div className="bg-amber-500 px-4 py-2.5 text-center text-xs font-semibold text-white no-print">
          Draft Preview Mode — Publish this proposal in your dashboard before sharing with{" "}
          {proposal.clientName}.{" "}
          <Link href={`/dashboard/proposals/${proposal.id}`} className="underline ml-1">
            Back to Editor
          </Link>
        </div>
      )}

      {/* Top Executive Brand Strip */}
      <div
        className="border-b border-slate-200 bg-white"
        style={{ borderTop: `5px solid ${proposal.accentColor}` }}
      >
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
                  style={{ backgroundColor: proposal.accentColor }}
                >
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {proposal.workspaceName || "PactFlow Studio"}
                  </div>
                  {proposal.workspaceTagline && (
                    <div className="text-xs text-slate-500">{proposal.workspaceTagline}</div>
                  )}
                </div>
              </div>

              <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {proposal.title}
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Prepared exclusively for{" "}
                <strong className="text-slate-900">{proposal.clientName}</strong> at{" "}
                <strong className="text-slate-900">{proposal.clientCompany}</strong>
              </p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
              <StatusBadge status={proposal.status} />
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Valid until {proposal.validUntil || "30 days"}
              </div>
              {proposal.status === "accepted" && (
                <button
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        {/* Official Signed Acceptance Certificate */}
        {proposal.status === "accepted" && (
          <section className="rounded-2xl border-2 border-emerald-500/40 bg-emerald-50/70 p-6 shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                  Official Signed Agreement
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  Accepted by {proposal.acceptedByName}
                  {proposal.acceptedByTitle ? `, ${proposal.acceptedByTitle}` : ""}
                </h2>
                <p className="text-xs text-slate-600">
                  Package: <strong>{totals.activeTier?.name}</strong> • Total Locked:{" "}
                  <strong>
                    {formatMoney(proposal.acceptedTotal ?? totals.combinedTotal, proposal.currency)}
                  </strong>{" "}
                  • Signed on{" "}
                  {proposal.acceptedAt
                    ? new Date(proposal.acceptedAt).toLocaleString()
                    : "Verified"}
                </p>
              </div>

              {proposal.signatureData && (
                <div className="rounded-xl border border-emerald-200 bg-white px-4 py-2.5 shadow-xs">
                  <img
                    src={proposal.signatureData}
                    alt="Signed signature"
                    className="h-14 w-auto object-contain"
                  />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Executive Summary */}
        {proposal.executiveSummary && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Executive Summary
            </h2>
            <div className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-slate-700">
              {proposal.executiveSummary}
            </div>
          </section>
        )}

        {/* Scope & Deliverables */}
        {proposal.scopeSections.length > 0 && (
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Scope & Deliverables
              </h2>
              <p className="text-sm text-slate-500">
                Clear workstreams and tangible outputs included in this engagement.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {proposal.scopeSections.map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3"
                >
                  <h3 className="text-base font-bold text-slate-900">{sec.heading}</h3>
                  {sec.description && (
                    <p className="text-sm text-slate-600 leading-relaxed">{sec.description}</p>
                  )}
                  <ul className="space-y-2 pt-1">
                    {sec.deliverables
                      .filter((d) => d.trim().length > 0)
                      .map((deliv, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: proposal.accentColor }}
                          />
                          <span>{deliv}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Interactive Pricing Tiers */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                1. Choose Your Package
              </h2>
              <p className="text-sm text-slate-500">
                {isLocked
                  ? "Selected engagement tier locked for this agreement."
                  : "Click any package below to configure your investment live."}
              </p>
            </div>
            {savingSelection && (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Saving selection...
              </span>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              proposal.pricingTiers.length === 1
                ? "md:grid-cols-1 max-w-xl"
                : proposal.pricingTiers.length === 2
                ? "md:grid-cols-2"
                : "md:grid-cols-3"
            }`}
          >
            {proposal.pricingTiers.map((tier) => {
              const selected = totals.activeTier?.id === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleSelectTier(tier.id)}
                  className={`relative flex flex-col rounded-2xl border p-6 text-left transition-all ${
                    selected
                      ? "border-indigo-600 bg-white ring-2 ring-indigo-600/20 shadow-md"
                      : "border-slate-200 bg-white hover:border-slate-300 shadow-sm"
                  } ${isLocked ? "cursor-default" : "cursor-pointer"}`}
                  style={
                    selected
                      ? {
                          borderColor: proposal.accentColor,
                          boxShadow: `0 10px 25px -5px ${proposal.accentColor}22`,
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    {tier.isRecommended ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                        style={{ backgroundColor: proposal.accentColor }}
                      >
                        <Sparkles className="h-3 w-3" />
                        Recommended
                      </span>
                    ) : (
                      <span />
                    )}

                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        selected ? "border-transparent text-white" : "border-slate-300"
                      }`}
                      style={selected ? { backgroundColor: proposal.accentColor } : undefined}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{tier.name}</h3>
                  {tier.subtitle && (
                    <p className="mt-1 text-xs text-slate-500 min-h-[2rem]">{tier.subtitle}</p>
                  )}

                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">
                      {formatMoney(tier.price, proposal.currency)}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {billingSuffix(tier.billingType)}
                    </span>
                  </div>

                  <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 flex-1">
                    {tier.features
                      .filter((f) => f.trim().length > 0)
                      .map((feat, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{feat}</span>
                        </li>
                      ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </section>

        {/* Interactive Optional Add-ons */}
        {proposal.addons.length > 0 && (
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                2. Optional Add-Ons
              </h2>
              <p className="text-sm text-slate-500">
                Toggle optional accelerators on or off — your total investment updates live below.
              </p>
            </div>

            <div className="space-y-3">
              {proposal.addons.map((addon) => {
                const active = proposal.selectedAddonIds.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => handleToggleAddon(addon.id)}
                    className={`w-full flex items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 text-left transition-all ${
                      active
                        ? "border-indigo-500 bg-indigo-50/40 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    } ${isLocked ? "cursor-default" : "cursor-pointer"}`}
                    style={active ? { borderColor: proposal.accentColor } : undefined}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          active ? "border-transparent text-white" : "border-slate-300 bg-white"
                        }`}
                        style={active ? { backgroundColor: proposal.accentColor } : undefined}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{addon.name}</div>
                        {addon.description && (
                          <div className="mt-0.5 text-xs text-slate-600">{addon.description}</div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold text-slate-900">
                        +{formatMoney(addon.price, proposal.currency)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {addon.billingType === "monthly" ? "per month" : "one-time"}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Milestones */}
        {proposal.milestones.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Timeline & Payment Milestones
            </h2>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Phase</th>
                    <th className="px-5 py-3.5">Timeline</th>
                    <th className="px-5 py-3.5">Key Deliverable</th>
                    <th className="px-5 py-3.5 text-right">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposal.milestones.map((ms) => (
                    <tr key={ms.id}>
                      <td className="px-5 py-4 font-semibold text-slate-900">{ms.phase}</td>
                      <td className="px-5 py-4 text-slate-600">{ms.timeline}</td>
                      <td className="px-5 py-4 text-slate-600">{ms.deliverable}</td>
                      <td className="px-5 py-4 text-right font-bold text-slate-900">
                        {ms.paymentPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Terms + Q&A Grid */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Terms & Conditions
            </h3>
            <div className="whitespace-pre-line text-xs sm:text-sm leading-relaxed text-slate-600">
              {proposal.terms || "Standard mutual confidentiality and milestone payment terms apply."}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 no-print">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Questions & Discussion ({comments.length})
              </h3>
            </div>

            <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Have a question on scope, timeline, or terms? Ask right here.
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-xl p-3 text-xs ${
                      c.authorRole === "owner"
                        ? "bg-indigo-50/70 border border-indigo-100"
                        : "bg-slate-50 border border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>
                        {c.authorName}{" "}
                        <span className="text-[10px] font-medium text-slate-500">
                          {c.authorRole === "owner"
                            ? `(${proposal.workspaceName || "Team"})`
                            : "(Client)"}
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-400">{c.sectionRef}</span>
                    </div>
                    <p className="mt-1 text-slate-700 leading-relaxed">{c.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleCommentSubmit} className="space-y-2 pt-1 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <select
                  value={commentSection}
                  onChange={(e) => setCommentSection(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                >
                  <option value="General">General</option>
                  <option value="Scope">Scope</option>
                  <option value="Pricing & Add-ons">Pricing & Add-ons</option>
                  <option value="Milestones">Milestones</option>
                  <option value="Terms">Terms</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Ask a question or leave feedback..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={postingComment || !commentBody.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* Sticky Live Investment & Acceptance Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(15,23,42,0.06)] no-print">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {totals.activeTier?.name ?? "Selected Investment"}
              {proposal.selectedAddonIds.length > 0
                ? ` + ${proposal.selectedAddonIds.length} add-on${
                    proposal.selectedAddonIds.length > 1 ? "s" : ""
                  }`
                : ""}
            </div>
            <div className="flex flex-wrap items-baseline gap-2">
              {totals.oneTimeTotal > 0 && (
                <span className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {formatMoney(totals.oneTimeTotal, proposal.currency)}
                  <span className="text-xs font-medium text-slate-500 ml-1">one-time</span>
                </span>
              )}
              {totals.monthlyTotal > 0 && (
                <span className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {totals.oneTimeTotal > 0 ? "+ " : ""}
                  {formatMoney(totals.monthlyTotal, proposal.currency)}
                  <span className="text-xs font-medium text-slate-500 ml-0.5">/mo</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {proposal.status === "accepted" ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/20">
                <CheckCircle2 className="h-4 w-4" />
                Signed & Accepted
              </span>
            ) : proposal.status === "draft" ? (
              <span className="rounded-xl bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">
                Draft Mode — Publish to Enable E-Signature
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setSignModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.01] cursor-pointer"
                style={{ backgroundColor: proposal.accentColor }}
              >
                <PenTool className="h-4 w-4" />
                Accept & Sign Proposal
              </button>
            )}
          </div>
        </div>
      </div>

      {/* E-Signature Acceptance Modal */}
      {signModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Accept & E-Sign Proposal</h2>
                <p className="text-xs text-slate-500">
                  Confirming <strong>{totals.activeTier?.name}</strong> (
                  {formatMoney(totals.combinedTotal, proposal.currency)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSignModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {signError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {signError}
              </div>
            )}

            <form onSubmit={handleAcceptSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    placeholder="Maya Lin"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Title / Role
                  </label>
                  <input
                    type="text"
                    required
                    value={signerTitle}
                    onChange={(e) => setSignerTitle(e.target.value)}
                    placeholder="VP of Product"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={signerEmail}
                  onChange={(e) => setSignerEmail(e.target.value)}
                  placeholder="maya@company.com"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Electronic Signature
                </label>
                <SignaturePad onChange={handleSignatureChange} signerName={signerName} />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>
                  I authorize acceptance of this proposal on behalf of{" "}
                  <strong>{proposal.clientCompany}</strong> under the scope, selected add-ons, and
                  terms listed.
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSignModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={signing}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: proposal.accentColor }}
                >
                  {signing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {signing ? "Completing..." : "Complete & Sign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
