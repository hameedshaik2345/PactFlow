import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { getBaseUrlFromHeaders, resolveWorkspaceByMcpToken } from "./auth";
import {
  createProposal,
  getProposalByIdOrSlugForUser,
  getProposalComments,
  listProposalsForUser,
  setProposalStatus,
  updateProposal,
} from "./proposals";
import {
  AddonInputSchema,
  CURRENCIES,
  MilestoneInputSchema,
  PROPOSAL_STATUSES,
  PricingTierInputSchema,
  ScopeSectionInputSchema,
  calculateProposalTotal,
  formatMoney,
  type UserSession,
} from "./types";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function buildMcpServer(user: UserSession, baseUrl: string): McpServer {
  const server = new McpServer({
    name: "pactflow-proposals",
    version: "1.0.0",
  });

  server.registerTool(
    "create_proposal",
    {
      title: "Create Interactive Client Proposal",
      description:
        "Create a live, interactive client proposal in PactFlow with scope sections, tiered pricing options, toggleable add-ons, milestone schedule, and terms. Returns both the owner editor link and the shareable live client deal room link.",
      inputSchema: {
        title: z.string().min(2).describe("Proposal title, e.g. 'Q2 Product Design & Engineering Sprint'"),
        clientName: z.string().min(1).describe("Primary client contact name"),
        clientCompany: z.string().min(1).describe("Client company or organization name"),
        clientEmail: z.string().optional().default("").describe("Client contact email (optional)"),
        currency: z.enum(CURRENCIES).optional().default("USD").describe("3-letter currency code"),
        validUntil: z
          .string()
          .optional()
          .default("30 days from issue")
          .describe("Expiration date or validity window"),
        accentColor: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional()
          .default("#4F46E5")
          .describe("Hex brand color, e.g. #4F46E5"),
        executiveSummary: z
          .string()
          .describe("Executive summary framing the client problem, goals, and proposed approach"),
        scopeSections: z
          .array(ScopeSectionInputSchema)
          .min(1)
          .describe("Structured workstreams with heading, description, and bullet deliverables"),
        pricingTiers: z
          .array(PricingTierInputSchema)
          .min(1)
          .describe("1 to 3 selectable pricing packages (mark one as isRecommended: true)"),
        addons: z
          .array(AddonInputSchema)
          .optional()
          .default([])
          .describe("Optional add-ons clients can toggle on/off live in their deal room"),
        milestones: z
          .array(MilestoneInputSchema)
          .optional()
          .default([])
          .describe("Delivery phases, timelines, and payment split percentages"),
        terms: z
          .string()
          .optional()
          .default("50% upon signature, 50% on final delivery (Net 14). Full IP transfers upon final payment.")
          .describe("Commercial, IP, and payment terms"),
        publishImmediately: z
          .boolean()
          .optional()
          .default(false)
          .describe("If false (default), saves as a draft for human review; if true, publishes live immediately."),
      },
    },
    async (args) => {
      const proposal = await createProposal(
        user.id,
        {
          title: args.title,
          clientName: args.clientName,
          clientCompany: args.clientCompany,
          clientEmail: args.clientEmail ?? "",
          currency: args.currency ?? "USD",
          validUntil: args.validUntil ?? "30 days from issue",
          accentColor: args.accentColor ?? "#4F46E5",
          executiveSummary: args.executiveSummary,
          scopeSections: args.scopeSections,
          pricingTiers: args.pricingTiers,
          addons: args.addons ?? [],
          milestones: args.milestones ?? [],
          terms:
            args.terms ??
            "50% upon signature, 50% on final delivery (Net 14). Full IP transfers upon final payment.",
          status: args.publishImmediately ? "published" : "draft",
        },
        "claude_mcp",
        "Claude (via MCP)"
      );

      const totals = calculateProposalTotal(proposal);
      const editUrl = `${baseUrl}/dashboard/proposals/${proposal.id}`;
      const liveUrl = `${baseUrl}/p/${proposal.slug}`;

      return {
        content: [
          {
            type: "text",
            text: [
              `Proposal created in ${user.workspaceName}!`,
              `- Title: ${proposal.title}`,
              `- Client: ${proposal.clientName} (${proposal.clientCompany})`,
              `- Status: ${proposal.status.toUpperCase()}`,
              `- Recommended Total: ${formatMoney(totals.combinedTotal, proposal.currency)}`,
              `- Edit in PactFlow: ${editUrl}`,
              `- Live Client Room: ${liveUrl}${
                proposal.status === "draft"
                  ? " (currently draft — review & click Publish in PactFlow or call publish_proposal)"
                  : ""
              }`,
            ].join("\n"),
          },
        ],
      };
    }
  );

  server.registerTool(
    "list_proposals",
    {
      title: "List Workspace Proposals",
      description:
        "List proposals in your PactFlow workspace with their status, client company, active deal value, view counts, and links.",
      inputSchema: {
        status: z
          .enum(PROPOSAL_STATUSES)
          .optional()
          .describe("Optional filter by proposal status: draft, published, accepted, or declined"),
      },
    },
    async ({ status }) => {
      const all = await listProposalsForUser(user.id);
      const filtered = status ? all.filter((p) => p.status === status) : all;

      if (filtered.length === 0) {
        return {
          content: [{ type: "text", text: "No matching proposals found in this workspace." }],
        };
      }

      const lines = filtered.map((p) => {
        const total = calculateProposalTotal(p);
        return [
          `• [${p.status.toUpperCase()}] ${p.title} (${p.clientCompany} — ${p.clientName})`,
          `  ID: ${p.id} | Slug: ${p.slug} | Value: ${formatMoney(total.combinedTotal, p.currency)} | Views: ${p.viewsCount}`,
          `  Editor: ${baseUrl}/dashboard/proposals/${p.id}`,
          `  Client Room: ${baseUrl}/p/${p.slug}`,
        ].join("\n");
      });

      return {
        content: [{ type: "text", text: lines.join("\n\n") }],
      };
    }
  );

  server.registerTool(
    "get_proposal",
    {
      title: "Get Proposal Details & Client Activity",
      description:
        "Fetch complete details of a proposal by ID or slug, including client-selected pricing tier/add-ons, client comments, view count, and e-signature status.",
      inputSchema: {
        idOrSlug: z.string().min(1).describe("Proposal ID (prop_...) or URL slug"),
      },
    },
    async ({ idOrSlug }) => {
      const proposal = await getProposalByIdOrSlugForUser(idOrSlug, user.id);
      if (!proposal) {
        return {
          isError: true,
          content: [{ type: "text", text: `Proposal '${idOrSlug}' not found in your workspace.` }],
        };
      }

      const comments = await getProposalComments(proposal.id);
      const totals = calculateProposalTotal(proposal);

      const summary = {
        id: proposal.id,
        slug: proposal.slug,
        status: proposal.status,
        title: proposal.title,
        client: `${proposal.clientName} (${proposal.clientCompany})`,
        viewsCount: proposal.viewsCount,
        lastViewedAt: proposal.lastViewedAt,
        selectedTier: totals.activeTier?.name ?? null,
        selectedAddons: proposal.addons
          .filter((a) => proposal.selectedAddonIds.includes(a.id))
          .map((a) => a.name),
        calculatedTotal: formatMoney(totals.combinedTotal, proposal.currency),
        accepted: proposal.status === "accepted"
          ? {
              acceptedByName: proposal.acceptedByName,
              acceptedByTitle: proposal.acceptedByTitle,
              acceptedAt: proposal.acceptedAt,
              acceptedTotal: proposal.acceptedTotal,
            }
          : null,
        comments,
        editorUrl: `${baseUrl}/dashboard/proposals/${proposal.id}`,
        clientRoomUrl: `${baseUrl}/p/${proposal.slug}`,
        proposalData: proposal,
      };

      return {
        content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
      };
    }
  );

  server.registerTool(
    "update_proposal",
    {
      title: "Update Existing Proposal",
      description:
        "Update fields on an existing PactFlow proposal (title, summary, scope sections, pricing tiers, add-ons, milestones, terms, or status). Omitted fields preserve their current values.",
      inputSchema: {
        idOrSlug: z.string().min(1).describe("Proposal ID or slug to update"),
        title: z.string().optional(),
        clientName: z.string().optional(),
        clientCompany: z.string().optional(),
        clientEmail: z.string().optional(),
        currency: z.enum(CURRENCIES).optional(),
        validUntil: z.string().optional(),
        executiveSummary: z.string().optional(),
        scopeSections: z.array(ScopeSectionInputSchema).optional(),
        pricingTiers: z.array(PricingTierInputSchema).optional(),
        addons: z.array(AddonInputSchema).optional(),
        milestones: z.array(MilestoneInputSchema).optional(),
        terms: z.string().optional(),
        status: z.enum(PROPOSAL_STATUSES).optional(),
      },
    },
    async (args) => {
      const existing = await getProposalByIdOrSlugForUser(args.idOrSlug, user.id);
      if (!existing) {
        return {
          isError: true,
          content: [{ type: "text", text: `Proposal '${args.idOrSlug}' not found.` }],
        };
      }

      const updated = await updateProposal(
        existing.id,
        user.id,
        {
          title: args.title ?? existing.title,
          clientName: args.clientName ?? existing.clientName,
          clientCompany: args.clientCompany ?? existing.clientCompany,
          clientEmail: args.clientEmail ?? existing.clientEmail,
          currency: args.currency ?? existing.currency,
          validUntil: args.validUntil ?? existing.validUntil,
          accentColor: existing.accentColor,
          executiveSummary: args.executiveSummary ?? existing.executiveSummary,
          scopeSections: args.scopeSections ?? existing.scopeSections,
          pricingTiers: args.pricingTiers ?? existing.pricingTiers,
          addons: args.addons ?? existing.addons,
          milestones: args.milestones ?? existing.milestones,
          terms: args.terms ?? existing.terms,
          status: args.status ?? existing.status,
          selectedTierId: existing.selectedTierId,
          selectedAddonIds: existing.selectedAddonIds,
        },
        "Claude (via MCP)"
      );

      if (!updated) {
        return { isError: true, content: [{ type: "text", text: "Failed to update proposal." }] };
      }

      return {
        content: [
          {
            type: "text",
            text: `Updated '${updated.title}' (${updated.status}).\nEditor: ${baseUrl}/dashboard/proposals/${updated.id}\nLive Client Room: ${baseUrl}/p/${updated.slug}`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "publish_proposal",
    {
      title: "Publish Proposal Live",
      description:
        "Publish a draft proposal so its shareable Client Room URL is live on the internet for client viewing, add-on selection, comments, and e-signature.",
      inputSchema: {
        idOrSlug: z.string().min(1).describe("Proposal ID or slug to publish"),
      },
    },
    async ({ idOrSlug }) => {
      const existing = await getProposalByIdOrSlugForUser(idOrSlug, user.id);
      if (!existing) {
        return {
          isError: true,
          content: [{ type: "text", text: `Proposal '${idOrSlug}' not found.` }],
        };
      }
      const published = await setProposalStatus(
        existing.id,
        user.id,
        "published",
        "Claude (via MCP)"
      );
      return {
        content: [
          {
            type: "text",
            text: `Proposal '${published?.title}' is now LIVE!\nShare this Client Room link with ${existing.clientName}: ${baseUrl}/p/${existing.slug}`,
          },
        ],
      };
    }
  );

  server.registerResource(
    "workspace-proposals",
    "pactflow://proposals",
    {
      title: "Workspace Proposals Pipeline",
      description: "JSON summary of all proposals in the connected PactFlow workspace",
      mimeType: "application/json",
    },
    async (uri) => {
      const proposals = await listProposalsForUser(user.id);
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(
              proposals.map((p) => ({
                id: p.id,
                slug: p.slug,
                title: p.title,
                clientCompany: p.clientCompany,
                status: p.status,
                viewsCount: p.viewsCount,
                total: calculateProposalTotal(p).combinedTotal,
                currency: p.currency,
                liveUrl: `${baseUrl}/p/${p.slug}`,
              })),
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.registerPrompt(
    "draft_proposal_from_notes",
    {
      title: "Draft Interactive Proposal from Client Notes",
      description:
        "Turn raw discovery call notes, emails, or uploaded briefs into a complete interactive PactFlow proposal.",
      argsSchema: {
        notes: z.string().describe("Raw call notes, email thread, or project brief"),
        clientCompany: z.string().optional().describe("Optional client company name"),
      },
    },
    ({ notes, clientCompany }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Turn the following client notes${
              clientCompany ? ` for ${clientCompany}` : ""
            } into a sharp, commercially compelling proposal and save it to PactFlow using the create_proposal tool. Include 2–3 clear pricing tiers (with one recommended), 2–3 optional add-ons the client can toggle, structured scope deliverables, and milestone payment splits.\n\nNotes:\n${notes}`,
          },
        },
      ],
    })
  );

  return server;
}

export function handleMcpOptions(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function handleMcpHttpRequest(
  req: Request,
  explicitToken?: string
): Promise<Response> {
  const url = new URL(req.url);
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : null;
  const queryToken = url.searchParams.get("token");
  const token = explicitToken || bearerToken || queryToken || null;

  const user = await resolveWorkspaceByMcpToken(token);
  if (!user) {
    return withCors(
      Response.json(
        {
          jsonrpc: "2.0",
          error: { code: -32001, message: "Invalid PactFlow MCP workspace token." },
          id: null,
        },
        { status: 401 }
      )
    );
  }

  // Helpful GET info response for browsers opening the MCP URL directly
  if (req.method === "GET") {
    const accept = req.headers.get("accept") || "";
    if (!accept.includes("text/event-stream")) {
      const baseUrl = await getBaseUrlFromHeaders(req);
      return withCors(
        Response.json({
          name: "PactFlow Remote MCP Server",
          protocol: "Model Context Protocol (Streamable HTTP)",
          workspace: user.workspaceName,
          endpoint: `${baseUrl}/api/mcp/${user.mcpToken}`,
          tools: [
            "create_proposal",
            "list_proposals",
            "get_proposal",
            "update_proposal",
            "publish_proposal",
          ],
          zeroAiInside: true,
        })
      );
    }
  }

  // Parse JSON body up front and normalize Accept header so serverless runtimes
  // and minimal MCP clients work reliably across Next.js / Vercel.
  let normalizedReq = req;
  let parsedBody: unknown = undefined;
  if (req.method === "POST") {
    try {
      parsedBody = await req.json();
    } catch {
      return withCors(
        Response.json(
          {
            jsonrpc: "2.0",
            error: { code: -32700, message: "Parse error: Invalid JSON body" },
            id: null,
          },
          { status: 400 }
        )
      );
    }

    const accept = req.headers.get("accept") || "";
    if (!accept.includes("application/json") || !accept.includes("text/event-stream")) {
      const nextHeaders = new Headers(req.headers);
      nextHeaders.set("accept", "application/json, text/event-stream");
      normalizedReq = new Request(req.url, {
        method: req.method,
        headers: nextHeaders,
      });
    }
  }

  try {
    const baseUrl = await getBaseUrlFromHeaders(req);
    const server = buildMcpServer(user, baseUrl);
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    await server.connect(transport);

    try {
      const response = await transport.handleRequest(
        normalizedReq,
        parsedBody !== undefined ? { parsedBody } : undefined
      );
      return withCors(response);
    } finally {
      await server.close().catch(() => {});
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal MCP server error";
    console.error("MCP handler error:", err);
    return withCors(
      Response.json(
        {
          jsonrpc: "2.0",
          error: { code: -32603, message },
          id: null,
        },
        { status: 500 }
      )
    );
  }
}
