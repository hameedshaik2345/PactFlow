import { ensureDbReady } from "./db";
import { generateId } from "./crypto";
import {
  calculateProposalTotal,
  slugifyText,
  type CurrencyCode,
  type PricingTier,
  type Proposal,
  type ProposalAddon,
  type ProposalComment,
  type ProposalEvent,
  type ProposalMilestone,
  type ProposalStatus,
  type ProposalUpsertInputSchema,
  type ScopeSection,
} from "./types";
import type { z } from "zod";

type ProposalInput = z.infer<typeof ProposalUpsertInputSchema>;

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToProposal(row: Record<string, unknown>): Proposal {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    slug: String(row.slug),
    title: String(row.title),
    clientName: String(row.client_name),
    clientCompany: String(row.client_company),
    clientEmail: String(row.client_email || ""),
    status: String(row.status) as ProposalStatus,
    source: (String(row.source) === "claude_mcp" ? "claude_mcp" : "manual") as
      | "claude_mcp"
      | "manual",
    currency: String(row.currency || "USD") as CurrencyCode,
    validUntil: String(row.valid_until || ""),
    accentColor: String(row.accent_color || "#4F46E5"),
    executiveSummary: String(row.executive_summary || ""),
    scopeSections: safeJsonParse<ScopeSection[]>(row.scope_sections, []),
    pricingTiers: safeJsonParse<PricingTier[]>(row.pricing_tiers, []),
    addons: safeJsonParse<ProposalAddon[]>(row.addons, []),
    milestones: safeJsonParse<ProposalMilestone[]>(row.milestones, []),
    terms: String(row.terms || ""),
    selectedTierId: row.selected_tier_id ? String(row.selected_tier_id) : null,
    selectedAddonIds: safeJsonParse<string[]>(row.selected_addon_ids, []),
    viewsCount: Number(row.views_count ?? 0),
    lastViewedAt: row.last_viewed_at ? String(row.last_viewed_at) : null,
    acceptedByName: row.accepted_by_name ? String(row.accepted_by_name) : null,
    acceptedByTitle: row.accepted_by_title ? String(row.accepted_by_title) : null,
    acceptedByEmail: row.accepted_by_email ? String(row.accepted_by_email) : null,
    signatureData: row.signature_data ? String(row.signature_data) : null,
    acceptedTotal: row.accepted_total != null ? Number(row.accepted_total) : null,
    acceptedAt: row.accepted_at ? String(row.accepted_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    workspaceName: row.workspace_name ? String(row.workspace_name) : undefined,
    workspaceTagline: row.workspace_tagline ? String(row.workspace_tagline) : undefined,
  };
}

function normalizeStructuredContent(input: ProposalInput) {
  const scopeSections: ScopeSection[] = input.scopeSections.map((s) => ({
    id: s.id || generateId("sec"),
    heading: s.heading,
    description: s.description ?? "",
    deliverables: s.deliverables ?? [],
  }));

  const pricingTiers: PricingTier[] = input.pricingTiers.map((t) => ({
    id: t.id || generateId("tier"),
    name: t.name,
    subtitle: t.subtitle ?? "",
    price: Number(t.price),
    billingType: t.billingType ?? "one_time",
    isRecommended: Boolean(t.isRecommended),
    features: t.features ?? [],
  }));

  const addons: ProposalAddon[] = input.addons.map((a) => ({
    id: a.id || generateId("addon"),
    name: a.name,
    description: a.description ?? "",
    price: Number(a.price),
    billingType: a.billingType ?? "one_time",
    defaultSelected: Boolean(a.defaultSelected),
  }));

  const milestones: ProposalMilestone[] = input.milestones.map((m) => ({
    id: m.id || generateId("ms"),
    phase: m.phase,
    timeline: m.timeline ?? "",
    deliverable: m.deliverable ?? "",
    paymentPercent: Number(m.paymentPercent ?? 0),
  }));

  const defaultTier =
    pricingTiers.find((t) => t.id === input.selectedTierId) ??
    pricingTiers.find((t) => t.isRecommended) ??
    pricingTiers[0] ??
    null;

  const validAddonIds = new Set(addons.map((a) => a.id));
  const selectedAddonIds =
    input.selectedAddonIds !== undefined
      ? input.selectedAddonIds.filter((id) => validAddonIds.has(id))
      : addons.filter((a) => a.defaultSelected).map((a) => a.id);

  return {
    scopeSections,
    pricingTiers,
    addons,
    milestones,
    selectedTierId: defaultTier?.id ?? null,
    selectedAddonIds,
  };
}

async function generateUniqueSlug(title: string, clientCompany: string): Promise<string> {
  const db = await ensureDbReady();
  const base = slugifyText(`${clientCompany}-${title}`) || "proposal";
  const existing = await db.execute({
    sql: "SELECT slug FROM proposals WHERE slug = ?",
    args: [base],
  });
  if (existing.rows.length === 0) return base;
  const suffix = generateId("").replace("_", "").slice(0, 5);
  return `${base.slice(0, 42)}-${suffix}`;
}

export async function addProposalEvent(
  proposalId: string,
  eventType: ProposalEvent["eventType"],
  actor: string,
  summary: string
): Promise<void> {
  const db = await ensureDbReady();
  await db.execute({
    sql: `INSERT INTO proposal_events (id, proposal_id, event_type, actor, summary, created_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [generateId("evt"), proposalId, eventType, actor, summary, new Date().toISOString()],
  });
}

export async function listProposalsForUser(userId: string): Promise<Proposal[]> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: `SELECT p.*, u.workspace_name, u.workspace_tagline
          FROM proposals p
          JOIN users u ON p.user_id = u.id
          WHERE p.user_id = ?
          ORDER BY p.updated_at DESC`,
    args: [userId],
  });
  return res.rows.map((r) => rowToProposal(r as unknown as Record<string, unknown>));
}

export async function listPublicLiveProposals(): Promise<Proposal[]> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: `SELECT p.*, u.workspace_name, u.workspace_tagline
          FROM proposals p
          JOIN users u ON p.user_id = u.id
          WHERE p.status IN ('published', 'accepted')
          ORDER BY CASE WHEN p.status = 'published' THEN 0 ELSE 1 END, p.updated_at DESC`,
    args: [],
  });
  return res.rows.map((r) => rowToProposal(r as unknown as Record<string, unknown>));
}

export async function getProposalByIdForUser(
  proposalId: string,
  userId: string
): Promise<Proposal | null> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: `SELECT p.*, u.workspace_name, u.workspace_tagline
          FROM proposals p
          JOIN users u ON p.user_id = u.id
          WHERE p.id = ? AND p.user_id = ?`,
    args: [proposalId, userId],
  });
  if (res.rows.length === 0) return null;
  return rowToProposal(res.rows[0] as unknown as Record<string, unknown>);
}

export async function getProposalByIdOrSlugForUser(
  idOrSlug: string,
  userId: string
): Promise<Proposal | null> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: `SELECT p.*, u.workspace_name, u.workspace_tagline
          FROM proposals p
          JOIN users u ON p.user_id = u.id
          WHERE (p.id = ? OR p.slug = ?) AND p.user_id = ?`,
    args: [idOrSlug, idOrSlug, userId],
  });
  if (res.rows.length === 0) return null;
  return rowToProposal(res.rows[0] as unknown as Record<string, unknown>);
}

export async function getProposalBySlug(slug: string): Promise<Proposal | null> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: `SELECT p.*, u.workspace_name, u.workspace_tagline
          FROM proposals p
          JOIN users u ON p.user_id = u.id
          WHERE p.slug = ?`,
    args: [slug],
  });
  if (res.rows.length === 0) return null;
  return rowToProposal(res.rows[0] as unknown as Record<string, unknown>);
}

export async function createProposal(
  userId: string,
  input: ProposalInput,
  source: "claude_mcp" | "manual",
  actorName: string
): Promise<Proposal> {
  const db = await ensureDbReady();
  const id = generateId("prop");
  const slug = await generateUniqueSlug(input.title, input.clientCompany);
  const now = new Date().toISOString();
  const status: ProposalStatus = input.status ?? "draft";
  const structured = normalizeStructuredContent(input);

  await db.execute({
    sql: `INSERT INTO proposals (
      id, user_id, slug, title, client_name, client_company, client_email,
      status, source, currency, valid_until, accent_color, executive_summary,
      scope_sections, pricing_tiers, addons, milestones, terms,
      selected_tier_id, selected_addon_ids, views_count, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      userId,
      slug,
      input.title.trim(),
      input.clientName.trim(),
      input.clientCompany.trim(),
      input.clientEmail.trim(),
      status,
      source,
      input.currency,
      input.validUntil,
      input.accentColor,
      input.executiveSummary,
      JSON.stringify(structured.scopeSections),
      JSON.stringify(structured.pricingTiers),
      JSON.stringify(structured.addons),
      JSON.stringify(structured.milestones),
      input.terms,
      structured.selectedTierId,
      JSON.stringify(structured.selectedAddonIds),
      0,
      now,
      now,
    ],
  });

  await addProposalEvent(
    id,
    source === "claude_mcp" ? "created_mcp" : "created_manual",
    actorName,
    source === "claude_mcp"
      ? `Created proposal for ${input.clientCompany} via Claude MCP`
      : `Created proposal for ${input.clientCompany}`
  );

  if (status === "published") {
    await addProposalEvent(id, "published", actorName, `Published live client room /p/${slug}`);
  }

  const created = await getProposalByIdForUser(id, userId);
  if (!created) throw new Error("Failed to load created proposal");
  return created;
}

export async function updateProposal(
  proposalId: string,
  userId: string,
  input: ProposalInput,
  actorName: string
): Promise<Proposal | null> {
  const existing = await getProposalByIdForUser(proposalId, userId);
  if (!existing) return null;

  const db = await ensureDbReady();
  const now = new Date().toISOString();
  const nextStatus: ProposalStatus = input.status ?? existing.status;
  const structured = normalizeStructuredContent(input);

  await db.execute({
    sql: `UPDATE proposals SET
      title = ?, client_name = ?, client_company = ?, client_email = ?,
      status = ?, currency = ?, valid_until = ?, accent_color = ?,
      executive_summary = ?, scope_sections = ?, pricing_tiers = ?,
      addons = ?, milestones = ?, terms = ?,
      selected_tier_id = ?, selected_addon_ids = ?, updated_at = ?
      WHERE id = ? AND user_id = ?`,
    args: [
      input.title.trim(),
      input.clientName.trim(),
      input.clientCompany.trim(),
      input.clientEmail.trim(),
      nextStatus,
      input.currency,
      input.validUntil,
      input.accentColor,
      input.executiveSummary,
      JSON.stringify(structured.scopeSections),
      JSON.stringify(structured.pricingTiers),
      JSON.stringify(structured.addons),
      JSON.stringify(structured.milestones),
      input.terms,
      structured.selectedTierId,
      JSON.stringify(structured.selectedAddonIds),
      now,
      proposalId,
      userId,
    ],
  });

  if (existing.status !== "published" && nextStatus === "published") {
    await addProposalEvent(
      proposalId,
      "published",
      actorName,
      `Published live client room /p/${existing.slug}`
    );
  } else {
    await addProposalEvent(proposalId, "edited", actorName, "Updated proposal content & pricing");
  }

  return getProposalByIdForUser(proposalId, userId);
}

export async function setProposalStatus(
  proposalId: string,
  userId: string,
  status: ProposalStatus,
  actorName: string
): Promise<Proposal | null> {
  const existing = await getProposalByIdForUser(proposalId, userId);
  if (!existing) return null;
  const db = await ensureDbReady();
  await db.execute({
    sql: "UPDATE proposals SET status = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    args: [status, new Date().toISOString(), proposalId, userId],
  });
  await addProposalEvent(
    proposalId,
    status === "published" ? "published" : "edited",
    actorName,
    status === "published"
      ? `Published live client room /p/${existing.slug}`
      : `Changed status to ${status}`
  );
  return getProposalByIdForUser(proposalId, userId);
}

export async function deleteProposal(proposalId: string, userId: string): Promise<boolean> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: "DELETE FROM proposals WHERE id = ? AND user_id = ?",
    args: [proposalId, userId],
  });
  return res.rowsAffected > 0;
}

export async function getProposalComments(proposalId: string): Promise<ProposalComment[]> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: "SELECT * FROM proposal_comments WHERE proposal_id = ? ORDER BY created_at ASC",
    args: [proposalId],
  });
  return res.rows.map((r) => {
    const row = r as unknown as Record<string, unknown>;
    return {
      id: String(row.id),
      proposalId: String(row.proposal_id),
      authorName: String(row.author_name),
      authorRole: String(row.author_role) === "owner" ? "owner" : "client",
      sectionRef: String(row.section_ref || "General"),
      body: String(row.body),
      createdAt: String(row.created_at),
    };
  });
}

export async function addProposalComment(input: {
  proposalId: string;
  authorName: string;
  authorRole: "client" | "owner";
  sectionRef?: string;
  body: string;
}): Promise<ProposalComment> {
  const db = await ensureDbReady();
  const id = generateId("cmt");
  const createdAt = new Date().toISOString();
  const sectionRef = (input.sectionRef || "General").trim();

  await db.execute({
    sql: `INSERT INTO proposal_comments (id, proposal_id, author_name, author_role, section_ref, body, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      input.proposalId,
      input.authorName.trim(),
      input.authorRole,
      sectionRef,
      input.body.trim(),
      createdAt,
    ],
  });

  await addProposalEvent(
    input.proposalId,
    "commented",
    input.authorName.trim(),
    `${input.authorRole === "client" ? "Client" : "Team"} commented on ${sectionRef}`
  );

  return {
    id,
    proposalId: input.proposalId,
    authorName: input.authorName.trim(),
    authorRole: input.authorRole,
    sectionRef,
    body: input.body.trim(),
    createdAt,
  };
}

export async function getProposalEvents(proposalId: string): Promise<ProposalEvent[]> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: "SELECT * FROM proposal_events WHERE proposal_id = ? ORDER BY created_at DESC LIMIT 30",
    args: [proposalId],
  });
  return res.rows.map((r) => {
    const row = r as unknown as Record<string, unknown>;
    return {
      id: String(row.id),
      proposalId: String(row.proposal_id),
      eventType: String(row.event_type) as ProposalEvent["eventType"],
      actor: String(row.actor),
      summary: String(row.summary),
      createdAt: String(row.created_at),
    };
  });
}

export async function recordProposalView(slug: string): Promise<void> {
  const db = await ensureDbReady();
  const proposal = await getProposalBySlug(slug);
  if (!proposal || proposal.status === "draft") return;

  const now = new Date().toISOString();
  await db.execute({
    sql: "UPDATE proposals SET views_count = views_count + 1, last_viewed_at = ? WHERE id = ?",
    args: [now, proposal.id],
  });

  // Avoid spamming activity feed on rapid refreshes within 2 minutes
  const recent = await db.execute({
    sql: `SELECT created_at FROM proposal_events
          WHERE proposal_id = ? AND event_type = 'viewed'
          ORDER BY created_at DESC LIMIT 1`,
    args: [proposal.id],
  });
  const lastViewEvt = recent.rows[0]?.created_at ? String(recent.rows[0].created_at) : null;
  if (!lastViewEvt || Date.now() - new Date(lastViewEvt).getTime() > 120_000) {
    await addProposalEvent(
      proposal.id,
      "viewed",
      `${proposal.clientName} / Visitor`,
      `Viewed live proposal room (${proposal.viewsCount + 1} views)`
    );
  }
}

export async function updateClientSelections(
  slug: string,
  selectedTierId: string | null,
  selectedAddonIds: string[]
): Promise<Proposal | null> {
  const proposal = await getProposalBySlug(slug);
  if (!proposal || proposal.status === "accepted" || proposal.status === "declined") {
    return proposal;
  }

  const validTier = proposal.pricingTiers.find((t) => t.id === selectedTierId);
  const validAddonSet = new Set(proposal.addons.map((a) => a.id));
  const cleanAddons = selectedAddonIds.filter((id) => validAddonSet.has(id));

  const db = await ensureDbReady();
  await db.execute({
    sql: "UPDATE proposals SET selected_tier_id = ?, selected_addon_ids = ?, updated_at = ? WHERE id = ?",
    args: [
      validTier ? validTier.id : proposal.selectedTierId,
      JSON.stringify(cleanAddons),
      new Date().toISOString(),
      proposal.id,
    ],
  });

  return getProposalBySlug(slug);
}

export async function acceptProposalBySlug(
  slug: string,
  payload: {
    signerName: string;
    signerTitle: string;
    signerEmail: string;
    signatureData: string;
    selectedTierId?: string | null;
    selectedAddonIds?: string[];
  }
): Promise<Proposal | null> {
  const proposal = await getProposalBySlug(slug);
  if (!proposal) return null;
  if (proposal.status === "draft") {
    throw new Error("Draft proposals must be published before they can be signed.");
  }
  if (proposal.status === "accepted") {
    return proposal;
  }

  const nextTierId = payload.selectedTierId ?? proposal.selectedTierId;
  const validAddonSet = new Set(proposal.addons.map((a) => a.id));
  const nextAddons = (payload.selectedAddonIds ?? proposal.selectedAddonIds).filter((id) =>
    validAddonSet.has(id)
  );

  const totals = calculateProposalTotal({
    pricingTiers: proposal.pricingTiers,
    addons: proposal.addons,
    selectedTierId: nextTierId,
    selectedAddonIds: nextAddons,
  });

  const now = new Date().toISOString();
  const db = await ensureDbReady();
  await db.execute({
    sql: `UPDATE proposals SET
      status = 'accepted',
      selected_tier_id = ?,
      selected_addon_ids = ?,
      accepted_by_name = ?,
      accepted_by_title = ?,
      accepted_by_email = ?,
      signature_data = ?,
      accepted_total = ?,
      accepted_at = ?,
      updated_at = ?
      WHERE id = ?`,
    args: [
      totals.activeTier?.id ?? nextTierId,
      JSON.stringify(nextAddons),
      payload.signerName.trim(),
      payload.signerTitle.trim(),
      payload.signerEmail.trim(),
      payload.signatureData,
      totals.combinedTotal,
      now,
      now,
      proposal.id,
    ],
  });

  await addProposalEvent(
    proposal.id,
    "accepted",
    payload.signerName.trim(),
    `Signed & accepted proposal (${totals.activeTier?.name ?? "Package"} — ${totals.combinedTotal.toLocaleString()} ${proposal.currency})`
  );

  return getProposalBySlug(slug);
}
