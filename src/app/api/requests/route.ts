import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CreateRequestSchema } from "@/lib/schemas";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const formatted = (data ?? []).map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      ...row,
      creator_email: profile?.email ?? undefined,
      profiles: undefined,
    };
  });

  return NextResponse.json({ data: formatted }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.role !== "creator") {
    return NextResponse.json(
      { error: "Only Creators can create requests." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = CreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description,
      status: "Draft",
      created_by: auth.userId,
      extracted_data: parsed.data.extracted_data ?? null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
