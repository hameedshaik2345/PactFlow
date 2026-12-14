# PactFlow — Interactive Client Proposals Powered by Claude MCP

**Claude writes the proposal. PactFlow closes the deal — with zero AI inside.**

PactFlow is an interactive B2B Client Proposal, Pricing & E-Signature Room SaaS built on the Model Context Protocol (MCP):
- **Customers bring their own Claude plan** via PactFlow's remote Streamable HTTP MCP server.
- **PactFlow has zero AI SDKs and zero AI API keys inside** — paying \$0.00 per customer for LLM tokens.
- **PactFlow stays live on the internet 24/7** after the Claude chat ends: owners edit proposals in a full dashboard, publish live client deal rooms (`/p/[slug]`), and clients toggle optional add-ons, ask questions, and e-sign contracts online.

---

## Quick Evaluator Access (Seeded Demo Account)

- **Demo Email:** `demo@pactflow.io`
- **Demo Password:** `Volopay2026!`
- **Workspace:** `Apex Digital Studio`
- **Remote MCP Endpoint:** `<YOUR_APP_URL>/api/mcp/pact_demo_volopay_2026`
- **Sample Live Client Deal Room:** `<YOUR_APP_URL>/p/horizon-pay-checkout-sprint`

---

## End-to-End Flow

1. **Work from Claude (MCP):**
   - Connect `<YOUR_APP_URL>/api/mcp/pact_demo_volopay_2026` in Claude.ai (`Settings → Connectors → Add custom connector`), Claude Desktop (`mcp-remote`), or Claude Code (`claude mcp add --transport http pactflow <URL>`).
   - Paste messy discovery call notes or a screenshot of a client brief into Claude and ask it to create a proposal.
   - Claude calls `create_proposal`, `list_proposals`, `get_proposal`, `update_proposal`, or `publish_proposal`.
2. **Edit in PactFlow:**
   - Sign in to `/dashboard`, open the draft created by Claude, refine scope sections, pricing tiers, toggleable add-ons, milestones, terms, and brand accent color, then click **Publish Live**.
3. **Close Live with Real Clients:**
   - Open the shareable link `/p/[slug]` (no login required for clients).
   - Clients switch packages, toggle optional add-ons (total updates live), post Q&A comments, and draw/type their e-signature to lock an official signed agreement certificate.

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. On first boot, PactFlow automatically initializes `local.db` (SQLite via `@libsql/client`) and seeds the demo workspace and 3 realistic proposals.

---

## Deploy Live on the Internet (Vercel + Turso Free Tier)

Because serverless functions on Vercel don't persist a local `local.db` file across cold starts, pair Vercel with a free **Turso** libSQL database:

1. Create a free database on [turso.tech](https://turso.tech) and grab:
   - `TURSO_DATABASE_URL` (e.g. `libsql://pactflow-yourname.turso.io`)
   - `TURSO_AUTH_TOKEN`
2. Push this repo to GitHub and import it into [vercel.com](https://vercel.com).
3. Add environment variables in Vercel Project Settings:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
   - `SESSION_SECRET` (any strong random 32+ char string)
   - `NEXT_PUBLIC_APP_URL` (your deployed `https://...vercel.app` URL)
4. Deploy! Schema and demo data seed automatically on the first request.

> Alternatively, deploy as a single container on **Render** or **Railway** with a persistent disk mounted and `TURSO_DATABASE_URL="file:/data/pactflow.db"`.
