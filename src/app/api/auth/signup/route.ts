import { NextResponse } from "next/server";
import { z } from "zod";
import { registerUser, SESSION_COOKIE_NAME } from "@/lib/auth";

const SignupSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(120),
  workspaceName: z.string().min(2).max(100),
  workspaceTagline: z.string().max(140).optional().default(""),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = SignupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill all required fields (password must be at least 6 characters)." },
        { status: 400 }
      );
    }

    const result = await registerUser(parsed.data);
    const res = NextResponse.json({ user: result.user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, result.cookieToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Signup failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
