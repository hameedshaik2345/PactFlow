import { cookies, headers } from "next/headers";
import { ensureDbReady, DEMO_CREDENTIALS } from "./db";
import {
  generateId,
  generateMcpToken,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "./crypto";
import type { UserSession } from "./types";

export const SESSION_COOKIE_NAME = "pactflow_session";

function rowToUserSession(row: Record<string, unknown>): UserSession {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    workspaceName: String(row.workspace_name),
    workspaceTagline: String(row.workspace_tagline || ""),
    mcpToken: String(row.mcp_token),
  };
}

export async function getUserById(userId: string): Promise<UserSession | null> {
  const db = await ensureDbReady();
  const res = await db.execute({
    sql: "SELECT id, email, name, workspace_name, workspace_tagline, mcp_token FROM users WHERE id = ?",
    args: [userId],
  });
  if (res.rows.length === 0) return null;
  return rowToUserSession(res.rows[0] as unknown as Record<string, unknown>);
}

export async function getCurrentUser(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const parsed = verifySessionToken(token);
  if (!parsed) return null;
  return getUserById(parsed.userId);
}

export async function resolveWorkspaceByMcpToken(token?: string | null): Promise<UserSession | null> {
  const db = await ensureDbReady();
  const cleanToken = token?.trim();

  if (cleanToken) {
    const res = await db.execute({
      sql: "SELECT id, email, name, workspace_name, workspace_tagline, mcp_token FROM users WHERE mcp_token = ?",
      args: [cleanToken],
    });
    if (res.rows.length > 0) {
      return rowToUserSession(res.rows[0] as unknown as Record<string, unknown>);
    }
    return null;
  }

  // Fallback to default demo workspace when /api/mcp is invoked without a token
  const demoRes = await db.execute({
    sql: "SELECT id, email, name, workspace_name, workspace_tagline, mcp_token FROM users WHERE email = ?",
    args: [DEMO_CREDENTIALS.email],
  });
  if (demoRes.rows.length === 0) return null;
  return rowToUserSession(demoRes.rows[0] as unknown as Record<string, unknown>);
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<{ user: UserSession; cookieToken: string } | null> {
  const db = await ensureDbReady();
  const normalized = email.trim().toLowerCase();
  const res = await db.execute({
    sql: "SELECT id, email, name, password_hash, workspace_name, workspace_tagline, mcp_token FROM users WHERE email = ?",
    args: [normalized],
  });
  if (res.rows.length === 0) return null;
  const row = res.rows[0] as unknown as Record<string, unknown>;
  if (!verifyPassword(password, String(row.password_hash))) {
    return null;
  }
  const user = rowToUserSession(row);
  return { user, cookieToken: signSessionToken(user.id) };
}

export async function registerUser(input: {
  email: string;
  password: string;
  name: string;
  workspaceName: string;
  workspaceTagline?: string;
}): Promise<{ user: UserSession; cookieToken: string }> {
  const db = await ensureDbReady();
  const normalized = input.email.trim().toLowerCase();
  const existing = await db.execute({
    sql: "SELECT id FROM users WHERE email = ?",
    args: [normalized],
  });
  if (existing.rows.length > 0) {
    throw new Error("An account with this email already exists.");
  }

  const userId = generateId("usr");
  const mcpToken = generateMcpToken();
  const now = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO users (id, email, name, password_hash, workspace_name, workspace_tagline, mcp_token, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      userId,
      normalized,
      input.name.trim(),
      hashPassword(input.password),
      input.workspaceName.trim(),
      (input.workspaceTagline ?? "").trim(),
      mcpToken,
      now,
    ],
  });

  const user: UserSession = {
    id: userId,
    email: normalized,
    name: input.name.trim(),
    workspaceName: input.workspaceName.trim(),
    workspaceTagline: (input.workspaceTagline ?? "").trim(),
    mcpToken,
  };

  return { user, cookieToken: signSessionToken(userId) };
}

export async function rotateUserMcpToken(userId: string): Promise<string> {
  const db = await ensureDbReady();
  const nextToken = generateMcpToken();
  await db.execute({
    sql: "UPDATE users SET mcp_token = ? WHERE id = ?",
    args: [nextToken, userId],
  });
  return nextToken;
}

export async function getBaseUrlFromHeaders(req?: Request): Promise<string> {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  if (req) {
    const url = new URL(req.url);
    const forwardedHost = req.headers.get("x-forwarded-host");
    const forwardedProto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
    if (forwardedHost) {
      return `${forwardedProto}://${forwardedHost}`;
    }
    return `${url.protocol}//${url.host}`;
  }
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host");
    const proto = h.get("x-forwarded-proto") || "http";
    if (host) return `${proto}://${host}`;
  } catch {
    // Ignore outside request context
  }
  return "http://localhost:3000";
}
