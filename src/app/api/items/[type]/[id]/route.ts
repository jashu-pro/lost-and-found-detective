import { NextResponse } from "next/server";
import { getPublicItemById } from "@/lib/data-store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  try {
    const { type, id } = await context.params;
    if (type !== "lost" && type !== "found") {
      return NextResponse.json({ error: "Invalid item type" }, { status: 400 });
    }
    const item = await getPublicItemById(type, id);
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    return NextResponse.json({ item });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load item" },
      { status: 500 }
    );
  }
}
