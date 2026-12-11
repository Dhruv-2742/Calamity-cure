import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Tables, UserRole } from "@/types/database";

export interface AuthContext {
  userId: string;
  email: string;
  profile: Tables<"profiles">;
  unreadNotifications: number;
}

export async function getCurrentAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return null;
  }

  const userId = claimsData.claims.sub;
  const email =
    typeof claimsData.claims.email === "string" ? claimsData.claims.email : "";

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (profileError || !profile) {
    return null;
  }

  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  return {
    userId,
    email: profile.email || email,
    profile,
    unreadNotifications: count ?? 0,
  };
}

export async function requireAuth(loginPath = "/login"): Promise<AuthContext> {
  const context = await getCurrentAuthContext();
  if (!context) {
    redirect(loginPath);
  }
  if (!context.profile.is_active) {
    redirect("/login?error=account_disabled");
  }
  return context;
}

export async function requireRole(
  allowedRoles: UserRole[],
  loginPath = "/login"
): Promise<AuthContext> {
  const context = await requireAuth(loginPath);
  if (!allowedRoles.includes(context.profile.role)) {
    redirect("/dashboard?error=unauthorized_role");
  }
  return context;
}
