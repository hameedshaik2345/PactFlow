import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, Globe, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { listPublicLiveProposals } from "@/lib/proposals";
import { calculateProposalTotal, formatMoney } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function ClientRoomsPortalPage() {
  const proposals = await listPublicLiveProposals();
  const liveCount = proposals.filter((p) => p.status === "published").length;
  const acceptedCount = proposals.filter((p) => p.status === "accepted").length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">PactFlow</span>
              <span className="ml-2 hidden sm:inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                Client Deal Rooms
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Home
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800"
            >
              Seller Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
              <Globe className="h-3.5 w-3.5" />
              Live Public Deal Rooms
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Client Proposals Ready for Review
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Open any published proposal to choose a package, toggle add-ons, ask questions, and
              e-sign online.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-indigo-700 ring-1 ring-indigo-600/20">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {liveCount} Live to Sign
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700 ring-1 ring-emerald-600/20">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {acceptedCount} Accepted
            </span>
          </div>
        </div>

        {proposals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-sm font-semibold text-slate-700">No published proposals yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Publish a proposal from the Seller Dashboard to make it appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {proposals.map((p) => {
              const totals = calculateProposalTotal(p);
              const displayAmount =
                p.status === "accepted" && p.acceptedTotal != null
                  ? p.acceptedTotal
                  : totals.combinedTotal;

              return (
                <Link
                  key={p.id}
                  href={`/p/${p.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
                  style={{ borderTop: `4px solid ${p.accentColor}` }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={p.status} />
                      <span className="text-xs font-medium text-slate-500">
                        From {p.workspaceName || "Apex Digital Studio"}
                      </span>
                    </div>

                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        For {p.clientCompany} • {p.clientName}
                      </div>
                      <h2 className="mt-1 text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {p.title}
                      </h2>
                    </div>

                    {p.executiveSummary && (
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {p.executiveSummary}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <div className="text-[11px] text-slate-400">
                        {p.pricingTiers.length} package{p.pricingTiers.length === 1 ? "" : "s"} •{" "}
                        {p.addons.length} add-on{p.addons.length === 1 ? "" : "s"}
                      </div>
                      <div className="text-base font-extrabold text-slate-900">
                        {formatMoney(displayAmount, p.currency)}
                        {totals.activeTier?.billingType === "monthly" ? "/mo" : ""}
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      {p.status === "accepted" ? "View Signed Deal" : "Open Deal Room"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Draft proposals stay hidden until published by the seller.
          </span>
          <Link href="/dashboard" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Manage or publish drafts in Seller Dashboard →
          </Link>
        </div>
      </main>
    </div>
  );
}
