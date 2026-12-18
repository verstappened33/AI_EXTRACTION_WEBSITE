"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { ExtractedData } from "@/lib/schemas";
import { AlertTriangle, ArrowLeft, Sparkles } from "lucide-react";

export function NewRequestForm() {
  const router = useRouter();
  const [rawText, setRawText] = useState("");
  const [extracting, setExtracting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [estimatedBudget, setEstimatedBudget] = useState("");
  const [neededBy, setNeededBy] = useState("");
  const [missingInfo, setMissingInfo] = useState<string[]>([]);

  const [savingMode, setSavingMode] = useState<"draft" | "submit" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isFormValid = title.trim().length >= 3 && description.trim().length >= 10;

  async function handleExtract() {
    setError(null);
    setExtracting(true);
    try {
      const res = await fetch("/api/ai/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Extraction failed.");
        return;
      }
      const d = json.data;
      setTitle(d.title ?? "");
      setDescription(d.description ?? "");
      setCategory(d.category ?? "General");
      setPriority(d.priority ?? "Medium");
      setEstimatedBudget(d.estimatedBudget ?? "");
      setNeededBy(d.neededBy ?? "");
      setMissingInfo(d.missingInfo ?? []);
    } catch {
      setError("Network error while calling AI extraction.");
    } finally {
      setExtracting(false);
    }
  }

  async function handleSave(submitImmediately: boolean) {
    setError(null);
    setSavingMode(submitImmediately ? "submit" : "draft");
    try {
      const extracted_data: ExtractedData = {
        category,
        priority,
        estimatedBudget: estimatedBudget.trim() || null,
        neededBy: neededBy.trim() || null,
        missingInfo,
      };

      const createRes = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, extracted_data }),
      });
      const createJson = await createRes.json();
      if (!createRes.ok) {
        const fieldErrors = createJson.details
          ? Object.values(createJson.details as Record<string, string[]>)
              .flat()
              .join(" ")
          : "";
        setError(fieldErrors || createJson.error || "Failed to create request.");
        return;
      }

      const id = createJson.data.id as string;

      if (submitImmediately) {
        const transRes = await fetch(`/api/requests/${id}/transition`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nextStatus: "Submitted" }),
        });
        if (!transRes.ok) {
          const transJson = await transRes.json();
          setError(transJson.error ?? "Saved draft, but failed to submit.");
          return;
        }
      }

      router.push(`/requests/${id}`);
      router.refresh();
    } catch {
      setError("Network error while saving request.");
    } finally {
      setSavingMode(null);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href="/dashboard"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      <h1 className="text-2xl font-bold text-slate-900">Create New Request</h1>
      <p className="mb-6 text-sm text-slate-500">
        Paste a rough note to auto-extract structured fields with Gemini, or fill the form manually.
      </p>

      {/* AI Smart Draft Box */}
      <section className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50/50 p-5">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-indigo-900">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          AI Smart Draft (Gemini Structured Extraction)
        </div>
        <textarea
          rows={3}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="e.g. I need a laptop with 32GB RAM and 1TB SSD for ML development by next Friday. Budget is ₹1 lakh."
          className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={extracting || rawText.trim().length < 10}
            onClick={handleExtract}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {extracting ? "Extracting..." : "Extract with AI"}
          </button>
        </div>
      </section>

      {/* Missing Info Detector */}
      {missingInfo.length > 0 && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            AI noticed potentially missing details
          </div>
          <ul className="list-inside list-disc space-y-0.5 text-xs text-amber-800">
            {missingInfo.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Editable Request Form */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Title * <span className="text-xs font-normal text-slate-400">(min 3 chars)</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Laptop Purchase Request"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Description * <span className="text-xs font-normal text-slate-400">(min 10 chars)</span>
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you need and why..."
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
              placeholder="e.g. ₹1,00,000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Needed By</label>
            <input
              type="text"
              value={neededBy}
              onChange={(e) => setNeededBy(e.target.value)}
              placeholder="e.g. Next Friday"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
        )}

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={savingMode !== null || !isFormValid}
            onClick={() => handleSave(false)}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {savingMode === "draft" ? "Saving Draft..." : "Save as Draft"}
          </button>
          <button
            type="button"
            disabled={savingMode !== null || !isFormValid}
            onClick={() => handleSave(true)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {savingMode === "submit"
              ? "Submitting & generating AI brief..."
              : "Submit for Review"}
          </button>
        </div>
      </div>
    </main>
  );
}
