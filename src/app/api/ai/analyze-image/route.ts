import { NextResponse } from "next/server";
import { z } from "zod";
import { runImageAnalysisAgent } from "@/agents/image-analysis-agent";

const analyzeSchema = z.object({
  imageBase64: z.string().min(10, "Image data is required"),
  mimeType: z.string().min(3),
  itemName: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = analyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid image payload" },
        { status: 400 }
      );
    }

    const result = await runImageAnalysisAgent({
      imageBase64: parsed.data.imageBase64,
      mimeType: parsed.data.mimeType,
      itemNameHint: parsed.data.itemName,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Image analysis agent failed",
      },
      { status: 500 }
    );
  }
}
