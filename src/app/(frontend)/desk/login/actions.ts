"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, adminConfigured, checkPassword, createSession } from "@/lib/social/auth";

export type LoginState = { status: "idle" | "error"; message: string };

/** Only ever send the browser back inside the desk it came from. */
function safeNext(value: string): string {
  return value.startsWith("/desk") && !value.startsWith("/desk/login")
    ? value
    : "/desk";
}

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!adminConfigured()) {
    return {
      status: "error",
      message: "Admin access is not configured. Set ADMIN_PASSWORD on the server and restart.",
    };
  }

  const password = String(formData.get("password") ?? "");
  if (!password) return { status: "error", message: "Enter the admin password." };

  const ok = await checkPassword(password);
  if (!ok) {
    // Slows a guesser down; the real protection is the password itself.
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { status: "error", message: "That password is not right." };
  }

  const session = await createSession();
  const [jar, h] = await Promise.all([cookies(), headers()]);
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? "http";

  jar.set(ADMIN_COOKIE, session.value, {
    httpOnly: true,
    sameSite: "lax",
    secure: proto === "https",
    path: "/",
    maxAge: session.maxAge,
  });

  redirect(safeNext(String(formData.get("next") ?? "")));
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
  redirect("/desk/login");
}
