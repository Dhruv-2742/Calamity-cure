"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface BootstrapState {
  error?: string;
}

export async function bootstrapAdminAction(
  _prev: BootstrapState,
  formData: FormData
): Promise<BootstrapState> {
  const setupKey = String(formData.get("setupKey") ?? "").trim();
  const expectedKey = process.env.CALAMITY_ADMIN_SETUP_KEY;

  if (!expectedKey || setupKey !== expectedKey) {
    return { error: "Invalid administrator setup key." };
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claimsData?.claims?.sub) {
    return { error: "You must be signed in before claiming initial administrator access." };
  }

  const { error } = await supabase.rpc("bootstrap_initial_admin", {
    p_setup_key: setupKey,
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/admin");
}
