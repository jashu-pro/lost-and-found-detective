import { NextResponse } from "next/server";
import {
  getPublicItemById,
  updateItemStatus,
  deleteItemReport,
} from "@/lib/data-store";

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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  try {
    const { type, id } = await context.params;
    if (type !== "lost" && type !== "found") {
      return NextResponse.json({ error: "Invalid item type" }, { status: 400 });
    }
    const body = (await req.json()) as { status?: string };
    if (
      body.status !== "open" &&
      body.status !== "closed" &&
      body.status !== "recovered"
    ) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const item = await updateItemStatus(type, id, body.status);
    return NextResponse.json({ item });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update item";
    const isForbidden = msg.startsWith("FORBIDDEN:");
    return NextResponse.json(
      { error: isForbidden ? msg.replace(/^FORBIDDEN:\s*/, "") : msg },
      { status: isForbidden ? 403 : 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  try {
    const { type, id } = await context.params;
    if (type !== "lost" && type !== "found") {
      return NextResponse.json({ error: "Invalid item type" }, { status: 400 });
    }
    await deleteItemReport(type, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete item";
    const isForbidden = msg.startsWith("FORBIDDEN:");
    return NextResponse.json(
      { error: isForbidden ? msg.replace(/^FORBIDDEN:\s*/, "") : msg },
      { status: isForbidden ? 403 : 500 }
    );
  }
}
