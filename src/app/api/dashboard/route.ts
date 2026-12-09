import { NextResponse } from "next/server";
import { getDashboardData } from "@/lib/data-store";

export async function GET() {
  try {
    const data = await getDashboardData();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Dashboard error" },
      { status: 500 }
    );
  }
}
