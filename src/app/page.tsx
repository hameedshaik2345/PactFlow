import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Globe,
  MessageSquare,
  PenTool,
  Plug,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { DEMO_CREDENTIALS, ensureDbReady } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { listPublicLiveProposals } from "@/lib/proposals";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureDbReady();
  const [user, liveRooms] = await Promise.all([
    getCurrentUser(),
    listPublicLiveProposals(),
  ]);
  const latestRoom = liveRooms[0];
  const latestRoomHref = latestRoom ? `/p/${latestRoom.slug}` : "/rooms";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">PactFlow</span>
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
              <ShieldCheck className="h-3.5 w-3.5" />
              0 AI Keys Inside
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/rooms"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Globe className="h-4 w-4 text-indigo-600" />
              Client Deal Rooms ({liveRooms.length})
            </Link>
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                >
                  Start Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-white">
          <div className="absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-50/70 via-white to-white pointer-events-none" />
          <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700 mb-6">
                <Plug className="h-3.5 w-3.5" />
                Powered by Customer&apos;s Own Claude via MCP — $0 AI Cost To Us
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
                Claude writes the proposal.{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  PactFlow closes the deal.
                </span>
              </h1>

              <p className="mt-6 text-lg leading-relaxed text-slate-600 sm:text-xl">
                Paste messy discovery notes or a client brief into Claude. Via MCP, Claude sends a
                structured proposal straight into PactFlow — where you refine pricing, publish a live
                deal room, and let clients toggle add-ons, ask questions, and e-sign online.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href={user ? "/dashboard" : "/login"}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
                >
                  {user ? "Go to Workspace" : "Try Demo Workspace"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/rooms"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 transition-all"
                >
                  <Globe className="h-4 w-4 text-indigo-600" />
                  Browse Live Client Rooms ({liveRooms.length})
                </Link>
                {latestRoom && (
                  <Link
                    href={latestRoomHref}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors"
                  >
                    Latest: {latestRoom.clientCompany} →
                  </Link>
                )}
              </div>

              {/* Evaluator Test Credentials Callout */}
              <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-slate-200 bg-slate-50/90 p-4 text-left shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Instant Evaluator Access
                  </div>
                  <Link
                    href="/login"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    1-Click Sign In →
                  </Link>
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
                    <span className="text-slate-400 block">Email</span>
                    <code className="font-mono font-semibold text-slate-800">
                      {DEMO_CREDENTIALS.email}
                    </code>
                  </div>
                  <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
                    <span className="text-slate-400 block">Password</span>
                    <code className="font-mono font-semibold text-slate-800">
                      {DEMO_CREDENTIALS.password}
                    </code>
                  </div>
                  <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/80">
                    <span className="text-slate-400 block">MCP Endpoint</span>
                    <code className="font-mono font-semibold text-indigo-700 truncate block">
                      /api/mcp/{DEMO_CREDENTIALS.mcpToken}
                    </code>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step Big Picture Flow */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How PactFlow works without a single AI key inside
            </h2>
            <p className="mt-2 text-slate-600">
              Claude does all the reading, scoping, and writing on your customer&apos;s plan. PactFlow
              stays live on the internet after the chat ends.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
            {[
              {
                step: "01",
                icon: Sparkles,
                title: "Ask Claude",
                desc: "Drop discovery notes or a brief screenshot into Claude: “Create a 3-tier proposal for Horizon Pay.”",
                badge: "Customer's Claude Plan",
              },
              {
                step: "02",
                icon: Plug,
                title: "Lands via MCP",
                desc: "Claude calls PactFlow’s remote Streamable HTTP MCP tool create_proposal with structured scope & tiers.",
                badge: "Remote MCP Protocol",
              },
              {
                step: "03",
                icon: PenTool,
                title: "Edit & Publish",
                desc: "Review in PactFlow’s editor, adjust margins or milestones, pick brand colors, and hit Publish Live.",
                badge: "Human Control",
              },
              {
                step: "04",
                icon: CheckCircle2,
                title: "Client Closes Live",
                desc: "Your client toggles add-ons, sees live pricing, asks questions, and e-signs — tracked in real time.",
                badge: "Stays Live 24/7",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-400">STEP {item.step}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 flex-1">{item.desc}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-semibold text-indigo-600">
                  {item.badge}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Why People Pay for PactFlow */}
        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <SlidersHorizontal className="h-6 w-6 text-indigo-600 mb-3" />
                <h3 className="text-base font-bold text-slate-900">
                  Interactive Pricing & Add-On Calculator
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Unlike static PDFs or chat text, clients switch tiers and toggle add-ons live to
                  build their own package — increasing average deal size automatically.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <MessageSquare className="h-6 w-6 text-indigo-600 mb-3" />
                <h3 className="text-base font-bold text-slate-900">
                  In-Room Q&A & View Analytics
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Know the exact moment a prospect opens your link, answer questions right inside
                  the proposal, or ask Claude via MCP which deals need follow-up.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <FileCheck2 className="h-6 w-6 text-indigo-600 mb-3" />
                <h3 className="text-base font-bold text-slate-900">
                  Handwritten E-Signature & Certificate
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Clients draw or type their signature directly in the browser, locking scope and
                  pricing into a timestamped acceptance certificate ready to print as PDF.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
        PactFlow — Built with Next.js, libSQL, and Model Context Protocol (MCP). Zero AI keys inside.
      </footer>
    </div>
  );
}
