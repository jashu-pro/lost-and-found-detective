import { NextResponse } from "next/server";
import { listFoundItems, createFoundItemReport } from "@/lib/data-store";
import { reportFoundSchema } from "@/lib/validations";

export async function GET() {
  try {
    const result = await listFoundItems();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch found items" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = reportFoundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const result = await createFoundItemReport({
      ...parsed.data,
      imageUrl: parsed.data.imageUrl || null,
      aiAnalysis: body.aiAnalysis || null,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create found report" },
      { status: 500 }
    );
  }
}
