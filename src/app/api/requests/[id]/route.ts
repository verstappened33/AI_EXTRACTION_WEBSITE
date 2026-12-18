import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { UpdateRequestSchema } from "@/lib/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("requests")
    .select("*, profiles:created_by(email)")
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  if (auth.role === "creator" && data.created_by !== auth.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (auth.role === "reviewer" && data.status === "Draft") {
    return NextResponse.json(
      { error: "Reviewers cannot view Draft requests." },
      { status: 403 }
    );
  }

  const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
  return NextResponse.json(
    {
      data: {
        ...data,
        creator_email: profile?.email ?? undefined,
        profiles: undefined,
      },
    },
    { status: 200 }
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.role !== "creator") {
    return NextResponse.json(
      { error: "Only Creators can edit requests." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = UpdateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await supabase
    .from("requests")
    .select("id, created_by, status")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }
  if (existing.created_by !== auth.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (existing.status !== "Draft") {
    return NextResponse.json(
      { error: "Only Draft requests can be edited." },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from("requests")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 200 });
}
