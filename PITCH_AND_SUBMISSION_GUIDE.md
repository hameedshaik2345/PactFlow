# Volopay Product & Tech Assignment — Submission & 5-Min Pitch Guide

## 1. Final Assignment Checklist (Every Requirement Verified)

- [x] **Not a website builder or online shop:** PactFlow is a B2B Interactive Client Proposal, Pricing Configurator & E-Signature Deal Room SaaS (competing with PandaDoc / Proposify / Qwilr).
- [x] **Works from Claude (MCP):** Stateless Streamable HTTP MCP server at `/api/mcp/<token>` exposing `create_proposal`, `list_proposals`, `get_proposal`, `update_proposal`, `publish_proposal`, plus MCP resources & prompts.
- [x] **Lets a person change it:** Authenticated owner dashboard (`/dashboard`) and multi-section editor (`/dashboard/proposals/[id]`) to edit title, client details, executive summary, scope deliverables, pricing tiers, optional add-ons, milestones, terms, brand color, and reply to client comments.
- [x] **Stays live on the internet & serves real people:** Public deal rooms (`/p/[slug]`) track views, persist client package/add-on selections, store client comments, and record handwritten/typed e-signatures into a printable acceptance certificate.
- [x] **Zero AI inside:** Audited codebase — zero OpenAI, Anthropic, or Gemini SDKs or API keys anywhere.

---

## 2. What to Send in the Submission Form (Page 3)

1. **Your video:** Loom / YouTube unlisted link (strictly **≤ 5 minutes** — use the beat sheet below).
2. **Your live app:**
   - URL: `https://<your-deployed-url>`
   - Test Email: `demo@pactflow.io`
   - Test Password: `Volopay2026!`
   - *(Tip: Mention that `/login` also has a 1-click "Demo Sign In" button!)*
3. **Your MCP link & setup steps:**
   - Remote MCP URL: `https://<your-deployed-url>/api/mcp/pact_demo_volopay_2026`
   - **Option A (Claude.ai / Claude Desktop Custom Connector):**
     1. Open Claude → **Settings → Connectors → Add custom connector**.
     2. Name: `PactFlow`, URL: `https://<your-deployed-url>/api/mcp/pact_demo_volopay_2026`.
     3. Start a chat and ask Claude: *"Turn these discovery notes into a 3-tier proposal in PactFlow..."*
   - **Option B (Claude Code CLI):**
     `claude mcp add --transport http pactflow https://<your-deployed-url>/api/mcp/pact_demo_volopay_2026`
   - **Option C (In-App Protocol Verifier):**
     Sign in and visit `/dashboard/mcp` to test `tools/list` and `create_proposal` live via JSON-RPC.

---

## 3. 5-Minute Founder Pitch Video Script (Page 2 Timing)

### 1. Who you are (0:00 – 0:45 | 45 sec)
- Introduce yourself, your engineering/product background, and why you love building practical B2B tools with clean unit economics.

### 2. Your best work (0:45 – 1:15 | 30 sec)
- Highlight 1 standout project/achievement with concrete numbers (users, latency, revenue, conversion lift, or hours saved) — show proof/metrics on screen if possible.

### 3. Why this business will win (1:15 – 2:15 | 1 min)
- **Who it's for:** Freelancers, boutique agencies, fractional execs, and B2B consultants sending 5–30 proposals/month.
- **The problem:** Tools like PandaDoc & Proposify charge \$35–\$65/seat/month and still force founders to spend 2–3 hours writing proposals from messy call notes.
- **Why they need PactFlow and not just Claude:** Claude can write text in a chat window, but a chat window cannot host a branded live URL, track prospect views, let clients toggle optional add-ons with live pricing math, handle Q&A threads, or capture an e-signature after the chat ends.
- **Why PactFlow wins:** Customers already pay \$20/mo for Claude. PactFlow connects via MCP so Claude does the heavy cognitive drafting at \$0 cost to us, while PactFlow runs the live closing room.

### 4. Live Demo (2:15 – 4:15 | 2 min)
1. *(0:30)* Show **Claude** connected to PactFlow's MCP URL. Paste messy discovery notes (e.g. a fintech client brief) and ask Claude to draft a 3-tier proposal with optional add-ons. Watch `create_proposal` run.
2. *(0:40)* Switch to **PactFlow Dashboard** (`/dashboard`), open the newly created draft, show the `"Claude MCP"` badge, edit a tier price and add-on description, pick a brand color, and click **Publish Live**.
3. *(0:50)* Open the **Live Client Room** (`/p/<slug>`) in an incognito/second tab. Switch pricing tier, toggle an add-on on (point out the live total recalculating), post a quick client comment, click **Accept & Sign Proposal**, draw an e-signature, and show the locked **Signed Certificate** + updated **Accepted** status back in the Dashboard!

### 5. The Money (4:15 – 5:00 | 45 sec)
- **Cost per customer:** ~\$0.10–\$0.25/month (serverless compute + Turso row storage). **\$0.00 AI cost** (100% offloaded to customer's Claude plan).
- **Pricing:** **\$29/month** flat (unlimited proposals & client rooms) — >98% gross margin, undercutting PandaDoc/Proposify while giving superior AI drafting via Claude.
- **First 100 customers:** Launch on Product Hunt + MCP directories (`pulsemcp.com`, `smithery.ai`), post 60-second "Claude → Signed Deal" demos on X/LinkedIn, and partner with boutique design/dev agency communities.
- **Year 1 & Year 3 vision:**
  - **Year 1:** 500 paying teams × \$29/mo = **\$174K ARR** (~98% gross margin).
  - **Year 3:** Expand into full deal-to-cash rooms (Stripe milestone deposits, recurring retainers, CRM sync) → 5,000+ teams at \$49 ARPU = **\$2.9M+ ARR**.
