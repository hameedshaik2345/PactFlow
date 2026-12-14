import { createClient, type Client } from "@libsql/client";
import { hashPassword } from "./crypto";

let _client: Client | null = null;
let _initPromise: Promise<void> | null = null;

export const DEMO_CREDENTIALS = {
  email: "demo@pactflow.io",
  password: "Volopay2026!",
  name: "Alex Rivera",
  workspaceName: "Apex Digital Studio",
  workspaceTagline: "Product Design & Engineering Partner",
  mcpToken: "pact_demo_volopay_2026",
} as const;

export function getDbClient(): Client {
  if (_client) return _client;
  const url = process.env.TURSO_DATABASE_URL || "file:local.db";
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;
  _client = createClient({ url, authToken });
  return _client;
}

export async function ensureDbReady(): Promise<Client> {
  const db = getDbClient();
  if (!_initPromise) {
    _initPromise = initializeSchemaAndSeed(db).catch((err) => {
      _initPromise = null;
      throw err;
    });
  }
  await _initPromise;
  return db;
}

async function initializeSchemaAndSeed(db: Client): Promise<void> {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      workspace_name TEXT NOT NULL,
      workspace_tagline TEXT NOT NULL DEFAULT '',
      mcp_token TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS proposals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      client_name TEXT NOT NULL,
      client_company TEXT NOT NULL,
      client_email TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      source TEXT NOT NULL DEFAULT 'manual',
      currency TEXT NOT NULL DEFAULT 'USD',
      valid_until TEXT NOT NULL DEFAULT '',
      accent_color TEXT NOT NULL DEFAULT '#4F46E5',
      executive_summary TEXT NOT NULL DEFAULT '',
      scope_sections TEXT NOT NULL DEFAULT '[]',
      pricing_tiers TEXT NOT NULL DEFAULT '[]',
      addons TEXT NOT NULL DEFAULT '[]',
      milestones TEXT NOT NULL DEFAULT '[]',
      terms TEXT NOT NULL DEFAULT '',
      selected_tier_id TEXT,
      selected_addon_ids TEXT NOT NULL DEFAULT '[]',
      views_count INTEGER NOT NULL DEFAULT 0,
      last_viewed_at TEXT,
      accepted_by_name TEXT,
      accepted_by_title TEXT,
      accepted_by_email TEXT,
      signature_data TEXT,
      accepted_total REAL,
      accepted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS proposal_comments (
      id TEXT PRIMARY KEY,
      proposal_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL DEFAULT 'client',
      section_ref TEXT NOT NULL DEFAULT 'General',
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS proposal_events (
      id TEXT PRIMARY KEY,
      proposal_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      actor TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_proposals_user ON proposals(user_id);
    CREATE INDEX IF NOT EXISTS idx_proposals_slug ON proposals(slug);
    CREATE INDEX IF NOT EXISTS idx_comments_proposal ON proposal_comments(proposal_id);
    CREATE INDEX IF NOT EXISTS idx_events_proposal ON proposal_events(proposal_id);
  `);

  const existing = await db.execute({
    sql: "SELECT id FROM users WHERE email = ?",
    args: [DEMO_CREDENTIALS.email],
  });

  if (existing.rows.length > 0) return;

  const now = new Date();
  const iso = (daysAgo: number, hoursAgo = 0) =>
    new Date(now.getTime() - (daysAgo * 24 + hoursAgo) * 3600 * 1000).toISOString();

  const demoUserId = "usr_demo_apex";
  await db.execute({
    sql: `INSERT INTO users (id, email, name, password_hash, workspace_name, workspace_tagline, mcp_token, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      demoUserId,
      DEMO_CREDENTIALS.email,
      DEMO_CREDENTIALS.name,
      hashPassword(DEMO_CREDENTIALS.password),
      DEMO_CREDENTIALS.workspaceName,
      DEMO_CREDENTIALS.workspaceTagline,
      DEMO_CREDENTIALS.mcpToken,
      iso(14),
    ],
  });

  // Seed Proposal 1: Published Live Proposal ready for evaluators to inspect, toggle add-ons, comment, & sign
  const p1Id = "prop_demo_horizon";
  await db.execute({
    sql: `INSERT INTO proposals (
      id, user_id, slug, title, client_name, client_company, client_email,
      status, source, currency, valid_until, accent_color, executive_summary,
      scope_sections, pricing_tiers, addons, milestones, terms,
      selected_tier_id, selected_addon_ids, views_count, last_viewed_at,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      p1Id,
      demoUserId,
      "horizon-pay-checkout-sprint",
      "Q1 Embedded Checkout & Treasury UX Sprint",
      "Maya Lin",
      "Horizon Pay",
      "maya.lin@horizonpay.io",
      "published",
      "claude_mcp",
      "USD",
      "2026-12-31",
      "#4F46E5",
      "Horizon Pay is expanding into multi-currency B2B treasury workflows and needs a frictionless, conversion-tested checkout & card-issuance onboarding flow.\n\nThis 4-week sprint pairs our senior product design and frontend engineering team with your product squad to ship production-ready Figma systems and React components without slowing your core roadmap.",
      JSON.stringify([
        {
          id: "sec_1",
          heading: "1. Discovery & Conversion Audit",
          description: "End-to-end teardown of your current KYC, card-issuance, and checkout drop-off points.",
          deliverables: [
            "Funnel telemetry & heuristic friction audit across 14 screens",
            "Competitive benchmark vs Stripe Treasury, Ramp, and Mercury",
            "Prioritized UX opportunity matrix signed off in Week 1",
          ],
        },
        {
          id: "sec_2",
          heading: "2. Design System & High-Fidelity Flows",
          description: "Accessible, token-driven Figma component kit tailored for multi-currency enterprise workflows.",
          deliverables: [
            "Complete Figma UI kit with light/dark tokens and responsive states",
            "Interactive click-through prototype for stakeholder & customer testing",
            "Empty, error, compliance-review, and approval micro-states",
          ],
        },
        {
          id: "sec_3",
          heading: "3. Production React Implementation",
          description: "Clean, typed React + Tailwind components handed off with Storybook docs and QA.",
          deliverables: [
            "Modular TypeScript UI components matching your design tokens",
            "WCAG 2.1 AA keyboard navigation and form validation",
            "2 weeks of post-launch visual & interaction QA",
          ],
        },
      ]),
      JSON.stringify([
        {
          id: "tier_core",
          name: "Design Sprint",
          subtitle: "UX audit + complete Figma system & interactive prototype",
          price: 8500,
          billingType: "one_time",
          isRecommended: false,
          features: [
            "4-week dedicated senior product designer",
            "Full Figma component library + clickable prototype",
            "Async Loom walkthroughs twice weekly",
          ],
        },
        {
          id: "tier_growth",
          name: "Design + Frontend Ship",
          subtitle: "End-to-end UX + production React & Tailwind components",
          price: 14500,
          billingType: "one_time",
          isRecommended: true,
          features: [
            "Everything in Design Sprint",
            "Production React + TypeScript component implementation",
            "Dedicated Slack channel with daily engineering sync",
            "2 weeks post-launch QA & polish",
          ],
        },
        {
          id: "tier_partner",
          name: "Embedded Product Squad",
          subtitle: "Ongoing monthly design & frontend velocity retainer",
          price: 9200,
          billingType: "monthly",
          isRecommended: false,
          features: [
            "Dedicated designer + senior frontend engineer",
            "Unlimited scoped iterations & design system expansion",
            "Weekly executive metrics & roadmap reviews",
          ],
        },
      ]),
      JSON.stringify([
        {
          id: "addon_research",
          name: "5 Live Customer Usability Interviews",
          description: "Recruit, moderate, and synthesize 5 recorded 30-min sessions with finance controllers.",
          price: 1800,
          billingType: "one_time",
          defaultSelected: true,
        },
        {
          id: "addon_rush",
          name: "Priority 2-Week Accelerated Delivery",
          description: "Add a second senior designer to compress core Figma handoff into 10 business days.",
          price: 2500,
          billingType: "one_time",
          defaultSelected: false,
        },
        {
          id: "addon_retainer",
          name: "Post-Launch Design System Support",
          description: "Monthly component updates, PR reviews, and office hours after launch.",
          price: 1200,
          billingType: "monthly",
          defaultSelected: false,
        },
      ]),
      JSON.stringify([
        {
          id: "ms_1",
          phase: "Kickoff & Audit",
          timeline: "Week 1",
          deliverable: "UX teardown & wireframe architecture approved",
          paymentPercent: 40,
        },
        {
          id: "ms_2",
          phase: "Visual System & Prototype",
          timeline: "Week 2–3",
          deliverable: "High-fidelity Figma flows & usability validation",
          paymentPercent: 30,
        },
        {
          id: "ms_3",
          phase: "Code Handoff & QA",
          timeline: "Week 4",
          deliverable: "Production React PRs merged & signed off",
          paymentPercent: 30,
        },
      ]),
      "1. Payment Terms: 40% upon signature, 30% at Week 2 design sign-off, 30% on final delivery (Net 14).\n2. Intellectual Property: 100% of custom Figma files and React code transfer to Horizon Pay upon final payment.\n3. Confidentiality: Covered by mutual NDA; all customer data stays within Horizon Pay environments.",
      "tier_growth",
      JSON.stringify(["addon_research"]),
      7,
      iso(0, 2),
      iso(3),
      iso(0, 2),
    ],
  });

  await db.execute({
    sql: `INSERT INTO proposal_comments (id, proposal_id, author_name, author_role, section_ref, body, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      "cmt_demo_1",
      p1Id,
      "Maya Lin",
      "client",
      "Pricing & Add-ons",
      "Love the Design + Frontend Ship tier. Quick question: can we start the 5 usability interviews in Week 2 so our VP of Product can join?",
      iso(1, 5),
    ],
  });
  await db.execute({
    sql: `INSERT INTO proposal_comments (id, proposal_id, author_name, author_role, section_ref, body, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      "cmt_demo_2",
      p1Id,
      "Alex Rivera",
      "owner",
      "Pricing & Add-ons",
      "Absolutely! We will schedule all 5 finance controller sessions in Week 2 and share live Zoom links + recordings.",
      iso(1, 2),
    ],
  });

  await db.execute({
    sql: `INSERT INTO proposal_events (id, proposal_id, event_type, actor, summary, created_at)
          VALUES (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?)`,
    args: [
      "evt_1",
      p1Id,
      "created_mcp",
      "Claude (via MCP)",
      "Generated proposal from Horizon Pay discovery call transcript",
      iso(3),
      "evt_2",
      p1Id,
      "published",
      "Alex Rivera",
      "Published live client room /p/horizon-pay-checkout-sprint",
      iso(2),
      "evt_3",
      p1Id,
      "viewed",
      "Maya Lin (Client)",
      "Opened live proposal room (7 total views)",
      iso(0, 2),
    ],
  });

  // Seed Proposal 2: Draft created via Claude MCP awaiting owner edit & publish
  const p2Id = "prop_demo_finstack";
  await db.execute({
    sql: `INSERT INTO proposals (
      id, user_id, slug, title, client_name, client_company, client_email,
      status, source, currency, valid_until, accent_color, executive_summary,
      scope_sections, pricing_tiers, addons, milestones, terms,
      selected_tier_id, selected_addon_ids, views_count,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      p2Id,
      demoUserId,
      "finstack-soc2-readiness-architecture",
      "SOC 2 Type II & Cloud Security Architecture Review",
      "Rohan Verma",
      "FinStack Labs",
      "rohan@finstack.dev",
      "draft",
      "claude_mcp",
      "USD",
      "2026-12-28",
      "#0F766E",
      "FinStack Labs needs an external architecture & IAM hardening sprint ahead of their Q1 enterprise bank partnerships and SOC 2 Type II audit window.",
      JSON.stringify([
        {
          id: "sec_fs_1",
          heading: "AWS & Kubernetes Perimeter Hardening",
          description: "Least-privilege IAM roles, VPC segmentation, and secrets rotation audit.",
          deliverables: [
            "Terraform PRs for private subnet isolation & KMS key rotation",
            "Automated CI/CD container vulnerability gates",
          ],
        },
        {
          id: "sec_fs_2",
          heading: "Compliance Evidence & Runbook Automation",
          description: "Zero-touch audit trail generation mapped to SOC 2 Trust Services Criteria.",
          deliverables: [
            "Incident response & access-review runbooks",
            "Pre-audit readiness walkthrough with your CTO",
          ],
        },
      ]),
      JSON.stringify([
        {
          id: "tier_fs_std",
          name: "Audit & Remediation Plan",
          subtitle: "Full architecture review + prioritized remediation roadmap",
          price: 6200,
          billingType: "one_time",
          isRecommended: false,
          features: ["14-day deep security review", "Executive risk scorecard", "1 remediation workshop"],
        },
        {
          id: "tier_fs_full",
          name: "Hands-On Remediation Sprint",
          subtitle: "Audit + we write and ship the Terraform & IAM fixes with your team",
          price: 11800,
          billingType: "one_time",
          isRecommended: true,
          features: [
            "Everything in Audit Plan",
            "Production Terraform & IAM PR implementation",
            "Mock auditor readiness interview",
          ],
        },
      ]),
      JSON.stringify([
        {
          id: "addon_fs_pentest",
          name: "API Penetration Test Coordination",
          description: "Scoped OWASP API Top 10 validation report for enterprise buyers.",
          price: 3200,
          billingType: "one_time",
          defaultSelected: false,
        },
      ]),
      JSON.stringify([
        {
          id: "ms_fs_1",
          phase: "Infra Discovery",
          timeline: "Week 1",
          deliverable: "Gap report & IAM threat model",
          paymentPercent: 50,
        },
        {
          id: "ms_fs_2",
          phase: "Hardening & Sign-off",
          timeline: "Week 2–3",
          deliverable: "Merged Terraform PRs & SOC 2 control matrix",
          paymentPercent: 50,
        },
      ]),
      "50% kickoff deposit, 50% upon delivery of final control matrix.",
      "tier_fs_full",
      JSON.stringify([]),
      0,
      iso(0, 6),
      iso(0, 6),
    ],
  });

  await db.execute({
    sql: `INSERT INTO proposal_events (id, proposal_id, event_type, actor, summary, created_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [
      "evt_fs_1",
      p2Id,
      "created_mcp",
      "Claude (via MCP)",
      "Drafted from CTO Slack notes — ready for pricing review",
      iso(0, 6),
    ],
  });

  // Seed Proposal 3: Accepted & Signed Deal
  const p3Id = "prop_demo_kinetix";
  const sampleSvgSig =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="90" viewBox="0 0 320 90"><path d="M22 62 C 40 20, 64 22, 58 58 C 55 72, 78 30, 95 45 C 108 56, 120 38, 138 48 C 154 57, 175 28, 198 46 C 214 58, 248 44, 290 42" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/></svg>`
    );

  await db.execute({
    sql: `INSERT INTO proposals (
      id, user_id, slug, title, client_name, client_company, client_email,
      status, source, currency, valid_until, accent_color, executive_summary,
      scope_sections, pricing_tiers, addons, milestones, terms,
      selected_tier_id, selected_addon_ids, views_count, last_viewed_at,
      accepted_by_name, accepted_by_title, accepted_by_email, signature_data, accepted_total, accepted_at,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      p3Id,
      demoUserId,
      "kinetix-series-a-brand-launch",
      "Series A Brand Identity & Interactive Launch System",
      "Elena Rostova",
      "Kinetix Robotics",
      "elena@kinetix.ai",
      "accepted",
      "claude_mcp",
      "USD",
      "2026-12-20",
      "#2563EB",
      "Complete visual identity refresh, pitch narrative deck, and developer documentation theme ahead of Kinetix Robotics' $18M Series A announcement.",
      JSON.stringify([
        {
          id: "sec_kx_1",
          heading: "Brand Identity & Visual Language",
          description: "Logo lockups, typography scale, motion principles, and industrial color palette.",
          deliverables: ["Brand guidelines PDF & Figma token library", "3D hardware render art direction"],
        },
      ]),
      JSON.stringify([
        {
          id: "tier_kx_1",
          name: "Series A Launch Package",
          subtitle: "Full rebrand + investor deck + press kit",
          price: 12000,
          billingType: "one_time",
          isRecommended: true,
          features: ["Brand system", "20-slide Series A deck", "Social launch templates"],
        },
      ]),
      JSON.stringify([
        {
          id: "addon_kx_video",
          name: "60-Second Launch Motion Teaser",
          description: "Product reveal animation for LinkedIn & X announcement day.",
          price: 2800,
          billingType: "one_time",
          defaultSelected: true,
        },
      ]),
      JSON.stringify([
        {
          id: "ms_kx_1",
          phase: "Brand Foundations",
          timeline: "Weeks 1–2",
          deliverable: "Approved direction & deck narrative",
          paymentPercent: 50,
        },
        {
          id: "ms_kx_2",
          phase: "Final Launch Kit",
          timeline: "Weeks 3–4",
          deliverable: "All production assets & motion teaser",
          paymentPercent: 50,
        },
      ]),
      "Net 15 payment on milestone completion. Full IP transfer upon final payment.",
      "tier_kx_1",
      JSON.stringify(["addon_kx_video"]),
      12,
      iso(4),
      "Elena Rostova",
      "Co-Founder & CEO",
      "elena@kinetix.ai",
      sampleSvgSig,
      14800,
      iso(4),
      iso(10),
      iso(4),
    ],
  });

  await db.execute({
    sql: `INSERT INTO proposal_events (id, proposal_id, event_type, actor, summary, created_at)
          VALUES (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?)`,
    args: [
      "evt_kx_1",
      p3Id,
      "created_mcp",
      "Claude (via MCP)",
      "Created Series A launch proposal from brief PDF",
      iso(10),
      "evt_kx_2",
      p3Id,
      "accepted",
      "Elena Rostova",
      "Electronically signed & accepted ($14,800 total)",
      iso(4),
    ],
  });
}
