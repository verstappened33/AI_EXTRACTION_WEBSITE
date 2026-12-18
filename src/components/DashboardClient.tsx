"use client";

import { useState } from "react";
import Link from "next/link";
import type { RequestRecord, RequestStatus, Role } from "@/lib/schemas";
import { StatusBadge } from "./StatusBadge";
import { ArrowRight, Plus } from "lucide-react";

const FILTERS: Array<"All" | RequestStatus> = [
  "All",
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
];

export function DashboardClient({
  requests,
  role,
}: {
  requests: RequestRecord[];
  role: Role;
}) {
  const [filter, setFilter] = useState<"All" | RequestStatus>("All");

  const visibleFilters =
    role === "reviewer" ? FILTERS.filter((f) => f !== "Draft") : FILTERS;

  const filtered =
    filter === "All" ? requests : requests.filter((r) => r.status === filter);

  const counts = {
    total: requests.length,
    pending: requests.filter((r) => r.status === "Submitted").length,
    approved: requests.filter((r) => r.status === "Approved").length,
    rejected: requests.filter((r) => r.status === "Rejected").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {role === "creator" ? "Creator Dashboard" : "Reviewer Dashboard"}
          </h1>
          <p className="text-sm text-slate-500">
            {role === "creator"
              ? "Draft, extract, and track your approval requests."
              : "Review submitted requests with AI risk & triage briefs."}
          </p>
        </div>

        {role === "creator" && (
          <Link
            href="/requests/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Request
          </Link>
        )}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Total Requests" value={counts.total} />
        <StatCard label="Pending Review" value={counts.pending} accent="text-amber-600" />
        <StatCard label="Approved" value={counts.approved} accent="text-emerald-600" />
        <StatCard label="Rejected" value={counts.rejected} accent="text-rose-600" />
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {visibleFilters.map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              filter === status
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Requests Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No requests found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  {role === "reviewer" && <th className="px-4 py-3">AI Risk</th>}
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <Link href={`/requests/${req.id}`} className="hover:text-indigo-600">
                        {req.title}
                      </Link>
                      {role === "reviewer" && req.creator_email && (
                        <div className="text-xs font-normal text-slate-400">
                          {req.creator_email}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {req.extracted_data?.category ?? "General"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={req.status} />
                    </td>
                    {role === "reviewer" && (
                      <td className="px-4 py-3 capitalize">
                        {req.ai_review ? (
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-medium ${
                              req.ai_review.riskLevel === "high"
                                ? "bg-rose-50 text-rose-700"
                                : req.ai_review.riskLevel === "medium"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {req.ai_review.riskLevel}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(req.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/requests/${req.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                      >
                        View <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent = "text-slate-900",
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent}`}>{value}</p>
    </div>
  );
}
