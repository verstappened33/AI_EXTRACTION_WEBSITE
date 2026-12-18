import { createClient } from "./supabase/server";
import type { Role } from "./schemas";

export interface AuthContext {
  userId: string;
  email: string;
  role: Role;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, role")
    .eq("id", user.id)
    .single();

  if (!profile) {
    const fallbackRole: Role =
      user.user_metadata?.role === "reviewer" ? "reviewer" : "creator";
    return {
      userId: user.id,
      email: user.email ?? "",
      role: fallbackRole,
    };
  }

  return {
    userId: user.id,
    email: profile.email,
    role: profile.role as Role,
  };
}
