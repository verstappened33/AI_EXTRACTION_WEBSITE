import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { RequestRecord } from "@/lib/schemas";
import { Navbar } from "@/components/Navbar";
import { DashboardClient } from "@/components/DashboardClient";

export default async function DashboardPage() {
  const auth = await getAuthContext();
  if (!auth) redirect("/login");

  const supabase = await createClient();
  let query = supabase
    .from("requests")
    .select("*, profiles:created_by(email)")
    .order("created_at", { ascending: false });

  if (auth.role === "creator") {
    query = query.eq("created_by", auth.userId);
  } else {
    query = query.neq("status", "Draft");
  }

  const { data } = await query;

  const requests: RequestRecord[] = (data ?? []).map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      ...row,
      creator_email: profile?.email ?? undefined,
    };
  });

  return (
    <div className="min-h-screen">
      <Navbar email={auth.email} role={auth.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <DashboardClient requests={requests} role={auth.role} />
      </main>
    </div>
  );
}
