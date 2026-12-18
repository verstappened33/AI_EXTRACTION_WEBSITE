import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TransitionPayloadSchema, type RequestStatus } from "@/lib/schemas";
import { validateTransition } from "@/lib/workflow";
import { generateReviewBrief } from "@/lib/ai";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = TransitionPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await supabase
    .from("requests")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  if (auth.role === "creator" && existing.created_by !== auth.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const check = validateTransition(
    existing.status as RequestStatus,
    parsed.data.nextStatus,
    auth.role
  );

  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }

  let aiReview = existing.ai_review;
  if (existing.status === "Draft" && parsed.data.nextStatus === "Submitted") {
    try {
      aiReview = await generateReviewBrief({
        title: existing.title,
        description: existing.description,
        extracted_data: existing.extracted_data,
      });
    } catch {
      // Non-blocking: submission still succeeds even if Gemini is unavailable.
      aiReview = null;
    }
  }

  const { data, error } = await supabase
    .from("requests")
    .update({
      status: parsed.data.nextStatus,
      ai_review: aiReview,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 200 });
}
