import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserProfile, AppRole } from "@/lib/types";

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase.from("users").select("*").eq("id", user.id).single<UserProfile>();
  return { supabase, user, profile };
}

export async function requireAdmin() {
  const result = await getCurrentUser();
  if (!result.user) redirect("/login");
  if (!result.profile || result.profile.rol !== "ADMIN") redirect("/dashboard");
  return result as typeof result & { user: NonNullable<typeof result.user>; profile: UserProfile };
}

export function canManage(role: AppRole | undefined) { return role === "ADMIN"; }

