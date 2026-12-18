import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { RequestRecord } from "@/lib/schemas";
import { Navbar } from "@/components/Navbar";
import { RequestDetailClient } from "@/components/RequestDetailClient";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await getAuthContext();
  if (!auth) redirect("/login");

  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("requests")
    .select("*, profiles:created_by(email)")
    .eq("id", id)
    .single();

  if (!data) notFound();

  if (auth.role === "creator" && data.created_by !== auth.userId) {
    redirect("/dashboard");
  }
  if (auth.role === "reviewer" && data.status === "Draft") {
    redirect("/dashboard");
  }

  const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
  const record: RequestRecord = {
    ...data,
    creator_email: profile?.email ?? undefined,
  };

  return (
    <div className="min-h-screen">
      <Navbar email={auth.email} role={auth.role} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <RequestDetailClient initialRequest={record} role={auth.role} />
      </main>
    </div>
  );
}
