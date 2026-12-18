"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { ExtractedData, RequestRecord, RequestStatus, Role } from "@/lib/schemas";
import { StatusBadge } from "./StatusBadge";
import { ArrowLeft, CheckCircle2, Pencil, Sparkles, XCircle } from "lucide-react";

export function RequestDetailClient({
  initialRequest,
  role,
}: {
  initialRequest: RequestRecord;
  role: Role;
}) {
  const router = useRouter();
  const [req, setReq] = useState<RequestRecord>(initialRequest);
  const [loadingAction, setLoadingAction] = useState<RequestStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Draft edit state
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [title, setTitle] = useState(initialRequest.title);
  const [description, setDescription] = useState(initialRequest.description);
  const [category, setCategory] = useState(initialRequest.extracted_data?.category ?? "General");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High">(
    initialRequest.extracted_data?.priority ?? "Medium"
  );
  const [estimatedBudget, setEstimatedBudget] = useState(
    initialRequest.extracted_data?.estimatedBudget ?? ""
  );
  const [neededBy, setNeededBy] = useState(initialRequest.extracted_data?.neededBy ?? "");

  async function handleTransition(nextStatus: RequestStatus) {
    setError(null);
    setLoadingAction(nextStatus);
    try {
      const res = await fetch(`/api/requests/${req.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Action failed.");
        return;
      }
      setReq((prev) => ({ ...prev, ...json.data }));
      router.refresh();
    } catch {
      setError("Network error while updating status.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleSaveEdit() {
    setError(null);
    setSavingEdit(true);
    try {
      const extracted_data: ExtractedData = {
        category,
        priority,
        estimatedBudget: estimatedBudget.trim() || null,
        neededBy: neededBy.trim() || null,
        missingInfo: req.extracted_data?.missingInfo ?? [],
      };
      const res = await fetch(`/api/requests/${req.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, extracted_data }),
      });
      const json = await res.json();
      if (!res.ok) {
        const fieldErrors = json.details
          ? Object.values(json.details as Record<string, string[]>).flat().join(" ")
          : "";
        setError(fieldErrors || json.error || "Failed to update draft.");
        return;
      }
      setReq((prev) => ({ ...prev, ...json.data }));
      setEditing(false);
      router.refresh();
    } catch {
      setError("Network error while saving draft.");
    } finally {
      setSavingEdit(false);
    }
  }

  const canEdit = role === "creator" && req.status === "Draft";
  const canSubmit = role === "creator" && req.status === "Draft";
  const canCancel =
    role === "creator" &&
    req.status !== "Approved" &&
    req.status !== "Cancelled";
  const canReview = role === "reviewer" && req.status === "Submitted";

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      {/* Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{req.title}</h1>
              <StatusBadge status={req.status} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {req.creator_email ? `Created by ${req.creator_email} · ` : ""}
              Updated {new Date(req.updated_at).toLocaleString()}
            </p>
          </div>

          {/* Role-based Action Buttons */}
          {!editing && (
            <div className="flex flex-wrap gap-2">
              {canEdit && (
                <button
                  disabled={loadingAction !== null}
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-4 w-4" />
                  Edit Draft
                </button>
              )}
              {canSubmit && (
                <button
                  disabled={loadingAction !== null}
                  onClick={() => handleTransition("Submitted")}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {loadingAction === "Submitted"
                    ? "Submitting & generating AI brief..."
                    : "Submit for Review"}
                </button>
              )}
              {canCancel && (
                <button
                  disabled={loadingAction !== null}
                  onClick={() => handleTransition("Cancelled")}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {loadingAction === "Cancelled" ? "Cancelling..." : "Cancel Request"}
                </button>
              )}
              {canReview && (
                <>
                  <button
                    disabled={loadingAction !== null}
                    onClick={() => handleTransition("Approved")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {loadingAction === "Approved" ? "Approving..." : "Approve"}
                  </button>
                  <button
                    disabled={loadingAction !== null}
                    onClick={() => handleTransition("Rejected")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    {loadingAction === "Rejected" ? "Rejecting..." : "Reject"}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        {editing ? (
          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Description *</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as "Low" | "Medium" | "High")}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Estimated Budget
                </label>
                <input
                  type="text"
                  value={estimatedBudget}
                  onChange={(e) => setEstimatedBudget(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Needed By</label>
                <input
                  type="text"
                  value={neededBy}
                  onChange={(e) => setNeededBy(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingEdit || title.trim().length < 3 || description.trim().length < 10}
                onClick={handleSaveEdit}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Description
              </h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {req.description}
              </p>
            </div>

            {/* Structured Extracted Metadata */}
            {req.extracted_data && (
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
                <MetaField label="Category" value={req.extracted_data.category} />
                <MetaField label="Priority" value={req.extracted_data.priority} />
                <MetaField
                  label="Estimated Budget"
                  value={req.extracted_data.estimatedBudget ?? "Not specified"}
                />
                <MetaField
                  label="Needed By"
                  value={req.extracted_data.neededBy ?? "Not specified"}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* AI Reviewer Triage & Risk Brief */}
      {req.ai_review && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              AI Reviewer Triage & Risk Brief
            </div>
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="rounded-full bg-white px-2.5 py-0.5 text-slate-700 shadow-2xs">
                Completeness: {req.ai_review.completenessScore}%
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 capitalize ${
                  req.ai_review.riskLevel === "high"
                    ? "bg-rose-100 text-rose-800"
                    : req.ai_review.riskLevel === "medium"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {req.ai_review.riskLevel} risk
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-700">{req.ai_review.summary}</p>

          <div className="mt-4 rounded-lg bg-white p-3.5 text-sm">
            <span className="font-semibold text-slate-900">
              Recommendation:{" "}
              <span className="capitalize text-indigo-600">
                {req.ai_review.recommendedDecision.replace("_", " ")}
              </span>
            </span>
            <p className="mt-1 text-xs text-slate-600">{req.ai_review.reasoning}</p>
          </div>

          {req.ai_review.policyFlags.length > 0 && (
            <div className="mt-4">
              <p className="mb-1 text-xs font-semibold uppercase text-slate-500">
                Policy / Completeness Flags
              </p>
              <ul className="list-inside list-disc space-y-0.5 text-xs text-slate-700">
                {req.ai_review.policyFlags.map((flag, i) => (
                  <li key={i}>{flag}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetaField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}
