import { NextResponse } from "next/server";
import { runAndPersistMatchingWorkflow } from "@/lib/data-store";

export async function POST() {
  try {
    const result = await runAndPersistMatchingWorkflow();
    return NextResponse.json({
      discoveredCount: result.matches.length,
      matches: result.matches,
      logs: result.logs,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Matching workflow failed" },
      { status: 500 }
    );
  }
}
