import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { ExtractTextSchema } from "@/lib/schemas";
import { extractRequestFromText } from "@/lib/ai";

export async function POST(request: Request) {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.role !== "creator") {
    return NextResponse.json(
      { error: "Only Creators can extract new requests." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = ExtractTextSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const extracted = await extractRequestFromText(parsed.data.rawText);
    return NextResponse.json({ data: extracted }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to extract request data.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
