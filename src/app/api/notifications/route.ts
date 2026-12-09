import { NextResponse } from "next/server";
import { listNotifications, markNotificationRead } from "@/lib/data-store";

export async function GET() {
  try {
    const data = await listNotifications();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load notifications",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: "Missing notification id" }, { status: 400 });
    }
    await markNotificationRead(String(body.id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}
