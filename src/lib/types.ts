import { z } from "zod";

export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "SGD", "AUD"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export const PROPOSAL_STATUSES = ["draft", "published", "accepted", "declined"] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export interface ScopeSection {
  id: string;
  heading: string;
  description: string;
  deliverables: string[];
}

export interface PricingTier {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  billingType: "one_time" | "monthly" | "milestone";
  isRecommended: boolean;
  features: string[];
}

export interface ProposalAddon {
  id: string;
  name: string;
  description: string;
  price: number;
  billingType: "one_time" | "monthly";
  defaultSelected: boolean;
}

export interface ProposalMilestone {
  id: string;
  phase: string;
  timeline: string;
  deliverable: string;
  paymentPercent: number;
}

export interface ProposalComment {
  id: string;
  proposalId: string;
  authorName: string;
  authorRole: "client" | "owner";
  sectionRef: string;
  body: string;
  createdAt: string;
}

export interface ProposalEvent {
  id: string;
  proposalId: string;
  eventType:
    | "created_mcp"
    | "created_manual"
    | "edited"
    | "published"
    | "viewed"
    | "selection_changed"
    | "commented"
    | "accepted"
    | "declined";
  actor: string;
  summary: string;
  createdAt: string;
}

export interface Proposal {
  id: string;
  userId: string;
  slug: string;
  title: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  status: ProposalStatus;
  source: "claude_mcp" | "manual";
  currency: CurrencyCode;
  validUntil: string;
  accentColor: string;
  executiveSummary: string;
  scopeSections: ScopeSection[];
  pricingTiers: PricingTier[];
  addons: ProposalAddon[];
  milestones: ProposalMilestone[];
  terms: string;
  selectedTierId: string | null;
  selectedAddonIds: string[];
  viewsCount: number;
  lastViewedAt: string | null;
  acceptedByName: string | null;
  acceptedByTitle: string | null;
  acceptedByEmail: string | null;
  signatureData: string | null;
  acceptedTotal: number | null;
  acceptedAt: string | null;
  createdAt: string;
  updatedAt: string;
  workspaceName?: string;
  workspaceTagline?: string;
}

export interface UserSession {
  id: string;
  email: string;
  name: string;
  workspaceName: string;
  workspaceTagline: string;
  mcpToken: string;
}

// Shared Zod schemas for both API validation and MCP tool inputs
export const ScopeSectionInputSchema = z.object({
  id: z.string().optional(),
  heading: z.string().min(1),
  description: z.string().default(""),
  deliverables: z.array(z.string()).default([]),
});

export const PricingTierInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  subtitle: z.string().default(""),
  price: z.number().nonnegative(),
  billingType: z.enum(["one_time", "monthly", "milestone"]).default("one_time"),
  isRecommended: z.boolean().default(false),
  features: z.array(z.string()).default([]),
});

export const AddonInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  description: z.string().default(""),
  price: z.number().nonnegative(),
  billingType: z.enum(["one_time", "monthly"]).default("one_time"),
  defaultSelected: z.boolean().default(false),
});

export const MilestoneInputSchema = z.object({
  id: z.string().optional(),
  phase: z.string().min(1),
  timeline: z.string().default(""),
  deliverable: z.string().default(""),
  paymentPercent: z.number().min(0).max(100).default(0),
});

export const ProposalUpsertInputSchema = z.object({
  title: z.string().min(2).max(180),
  clientName: z.string().min(1).max(120),
  clientCompany: z.string().min(1).max(120),
  clientEmail: z.string().email().or(z.literal("")).default(""),
  currency: z.enum(CURRENCIES).default("USD"),
  validUntil: z.string().default("30 days from issue"),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#4F46E5"),
  executiveSummary: z.string().default(""),
  scopeSections: z.array(ScopeSectionInputSchema).default([]),
  pricingTiers: z.array(PricingTierInputSchema).min(1),
  addons: z.array(AddonInputSchema).default([]),
  milestones: z.array(MilestoneInputSchema).default([]),
  terms: z.string().default(""),
  status: z.enum(PROPOSAL_STATUSES).optional(),
  selectedTierId: z.string().nullable().optional(),
  selectedAddonIds: z.array(z.string()).optional(),
});

export function formatMoney(amount: number, currency: string = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function calculateProposalTotal(
  proposal: Pick<Proposal, "pricingTiers" | "addons" | "selectedTierId" | "selectedAddonIds">
): { oneTimeTotal: number; monthlyTotal: number; combinedTotal: number; activeTier: PricingTier | null } {
  const activeTier =
    proposal.pricingTiers.find((t) => t.id === proposal.selectedTierId) ??
    proposal.pricingTiers.find((t) => t.isRecommended) ??
    proposal.pricingTiers[0] ??
    null;

  let oneTimeTotal = 0;
  let monthlyTotal = 0;

  if (activeTier) {
    if (activeTier.billingType === "monthly") {
      monthlyTotal += activeTier.price;
    } else {
      oneTimeTotal += activeTier.price;
    }
  }

  for (const addon of proposal.addons) {
    if (proposal.selectedAddonIds.includes(addon.id)) {
      if (addon.billingType === "monthly") {
        monthlyTotal += addon.price;
      } else {
        oneTimeTotal += addon.price;
      }
    }
  }

  return {
    oneTimeTotal,
    monthlyTotal,
    combinedTotal: oneTimeTotal + monthlyTotal,
    activeTier,
  };
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function billingSuffix(type: "one_time" | "monthly" | "milestone"): string {
  if (type === "monthly") return "/mo";
  if (type === "milestone") return " (milestone-based)";
  return " one-time";
}
