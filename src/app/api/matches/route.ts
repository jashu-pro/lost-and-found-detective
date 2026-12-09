import { NextResponse } from "next/server";
import { listMatches } from "@/lib/data-store";

export async function GET() {
  try {
    const result = await listMatches();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load matches" },
      { status: 500 }
    );
  }
}
