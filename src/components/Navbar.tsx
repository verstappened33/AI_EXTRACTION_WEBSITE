"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Role } from "@/lib/schemas";
import { LogOut, Plus, ShieldCheck } from "lucide-react";

export function Navbar({ email, role }: { email: string; role: Role }) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-slate-900">
          <ShieldCheck className="h-5 w-5 text-indigo-600" />
          <span>Prewise Requests</span>
        </Link>

        <div className="flex items-center gap-3">
          {role === "creator" && (
            <Link
              href="/requests/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              New Request
            </Link>
          )}

          <div className="hidden items-center gap-2 text-sm text-slate-600 sm:flex">
            <span>{email}</span>
            <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium capitalize text-indigo-700">
              {role}
            </span>
          </div>

          <button
            onClick={handleSignOut}
            title="Sign out"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
