import { NextResponse } from "next/server";
import { listLostItems, createLostItemReport } from "@/lib/data-store";
import { reportLostSchema } from "@/lib/validations";

export async function GET() {
  try {
    const result = await listLostItems();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch lost items" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = reportLostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const result = await createLostItemReport({
      ...parsed.data,
      imageUrl: parsed.data.imageUrl || null,
      aiAnalysis: body.aiAnalysis || null,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create lost report" },
      { status: 500 }
    );
  }
}
