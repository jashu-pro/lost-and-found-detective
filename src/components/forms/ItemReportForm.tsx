"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Upload,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  X,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
  Textarea,
  Select,
  Badge,
} from "@/components/ui/primitives";
import { ITEM_CATEGORIES } from "@/lib/utils";
import { reportLostSchema, reportFoundSchema } from "@/lib/validations";
import type { ImageAnalysisResult } from "@/types";

interface ItemReportFormProps {
  mode: "lost" | "found";
}

export function ItemReportForm({ mode }: ItemReportFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [colour, setColour] = useState("");
  const [brand, setBrand] = useState("");
  const [location, setLocation] = useState("");
  const [eventDateTime, setEventDateTime] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [privateHint, setPrivateHint] = useState("");

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<ImageAnalysisResult | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successId, setSuccessId] = useState<string | null>(null);

  const isLost = mode === "lost";

  const compressImage = async (file: File): Promise<File> => {
    if (file.size <= 400 * 1024) return file;
    return new Promise((resolve) => {
      const img = new window.Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            resolve(
              new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
                type: "image/jpeg",
              })
            );
          },
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    if (!rawFile.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }

    if (rawFile.size > 12 * 1024 * 1024) {
      setError("Image size must be under 12 MB.");
      return;
    }

    setError(null);
    const file = await compressImage(rawFile);
    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);

    // Upload to /api/upload
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", isLost ? "lost-item-images" : "found-item-images");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadJson.error || "Failed to upload image");
      }

      setUploadedUrl(uploadJson.url);

      // Run Gemini Image Analysis Agent
      setAnalyzingImage(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const base64 = (reader.result as string).split(",")[1];
          const aiRes = await fetch("/api/ai/analyze-image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              imageBase64: base64,
              mimeType: file.type,
              itemName: itemName || undefined,
            }),
          });
          if (aiRes.ok) {
            const aiData = await aiRes.json();
            if (aiData.analysis) {
              setAiAnalysis(aiData.analysis);
              if (!colour && aiData.analysis.primaryColors?.length > 0) {
                setColour(aiData.analysis.primaryColors.join(", "));
              }
              if (
                isLost &&
                !brand &&
                aiData.analysis.brandMarkings?.length > 0 &&
                aiData.analysis.brandMarkings[0] !== "None visible"
              ) {
                setBrand(aiData.analysis.brandMarkings[0]);
              }
            }
          }
        } catch {
          // Non-blocking: image analysis is helpful but form submission still works
        } finally {
          setAnalyzingImage(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Image upload failed. Please retry."
      );
    } finally {
      setUploading(false);
    }
  };

  const clearImage = () => {
    setPreviewUrl(null);
    setUploadedUrl(null);
    setAiAnalysis(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const payload = {
      itemName,
      category,
      description,
      colour,
      ...(isLost ? { brand } : {}),
      location,
      eventDateTime,
      imageUrl: uploadedUrl || "",
      contactName,
      contactEmail,
      contactPhone,
      privateVerificationHint: privateHint,
    };

    const schema = isLost ? reportLostSchema : reportFoundSchema;
    const parsed = schema.safeParse(payload);

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      setError("Please review the highlighted fields below.");
      return;
    }

    setSubmitting(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);
    try {
      const endpoint = isLost ? "/api/items/lost" : "/api/items/found";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          ...parsed.data,
          aiAnalysis,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to submit report");
      }
      setSuccessId(json.item?.id || "submitted");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          "AI matching took too long. Your report may already be saved—check Browse Items."
        );
      } else {
        setError(err instanceof Error ? err.message : "Submission failed");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSubmitting(false);
    }
  };

  if (successId) {
    return (
      <Card className="mx-auto max-w-2xl border-emerald-200 bg-white">
        <CardContent className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">
            {isLost ? "Lost Item Report Published" : "Found Item Report Published"}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Our multi-agent AI Detective has indexed your report and started
            scanning for potential campus matches. Your private contact details
            and verification clues remain strictly confidential.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => router.push("/matches")}>
              <Sparkles className="h-4 w-4" />
              View AI Matches
            </Button>
            <Button variant="outline" onClick={() => router.push("/items")}>
              Browse All Items
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Item Details */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Item Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                  Item Name *
                </label>
                <Input
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder={
                    isLost
                      ? "e.g., Space Grey MacBook Pro 14-inch"
                      : "e.g., Black Leather Wallet"
                  }
                />
                {fieldErrors.itemName && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.itemName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                    Category *
                  </label>
                  <Select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {ITEM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                    Primary Colour *
                  </label>
                  <Input
                    value={colour}
                    onChange={(e) => setColour(e.target.value)}
                    placeholder="e.g., Navy Blue, Matte Black"
                  />
                  {fieldErrors.colour && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.colour}
                    </p>
                  )}
                </div>
              </div>

              {isLost && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                    Brand (Optional)
                  </label>
                  <Input
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g., Apple, Sony, Hydro Flask, North Face"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                  Public Description *
                </label>
                <Textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe visible features, size, case, or condition. Avoid sharing secret details you want reserved for ownership verification."
                />
                {fieldErrors.description && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                    {isLost ? "Last Seen Location *" : "Found Location *"}
                  </label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={
                      isLost
                        ? "e.g. Main Library Level 2, Student Union, Bus Stop A"
                        : "e.g. Main Library Front Desk, Engineering Lobby"
                    }
                  />
                  {fieldErrors.location && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.location}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                    {isLost
                      ? "Lost Date & Approximate Time *"
                      : "Found Date & Time *"}
                  </label>
                  <Input
                    type="datetime-local"
                    value={eventDateTime}
                    onChange={(e) => setEventDateTime(e.target.value)}
                  />
                  {fieldErrors.eventDateTime && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.eventDateTime}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-violet-600" />
                  Private Verification &amp; Contact Details
                </CardTitle>
                <Badge variant="violet">Hidden from Public</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                  Private Ownership Verification Clue *
                </label>
                <Textarea
                  rows={2}
                  value={privateHint}
                  onChange={(e) => setPrivateHint(e.target.value)}
                  placeholder={
                    isLost
                      ? "e.g., Lockscreen wallpaper is a golden retriever; small scratch near USB-C port"
                      : "e.g., Has a 2024 Robotics sticker inside the front pocket; initials 'J.K.' on tag"
                  }
                />
                <p className="mt-1 text-xs text-slate-500">
                  Stored separately with strict Row Level Security. Never shown
                  on public item cards.
                </p>
                {fieldErrors.privateVerificationHint && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.privateVerificationHint}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                    Your Name *
                  </label>
                  <Input
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Alex Rivera"
                  />
                  {fieldErrors.contactName && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.contactName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                    Campus Email *
                  </label>
                  <Input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="alex@university.edu"
                  />
                  {fieldErrors.contactEmail && (
                    <p className="mt-1 text-xs text-rose-600">
                      {fieldErrors.contactEmail}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#0F172A]">
                    Phone (Optional)
                  </label>
                  <Input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Image Upload & Preview + AI Vision */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-blue-600" />
                Item Photo &amp; AI Vision
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {previewUrl ? (
                <div className="relative h-56 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <Image
                    src={previewUrl}
                    alt="Item preview"
                    fill
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Remove image"
                    className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-slate-700 shadow-sm hover:bg-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  {uploading && (
                    <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-slate-900/75 px-3 py-2 text-xs text-white">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Uploading to secure storage...
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-52 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-6 text-center hover:border-blue-400 hover:bg-blue-50/30 cursor-pointer"
                >
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Upload className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-[#0F172A]">
                    Click to upload item photo
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    PNG, JPG, or WEBP up to 6 MB
                  </p>
                </button>
              )}

              {analyzingImage && (
                <div className="flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 text-xs font-medium text-violet-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Image Analysis Agent inspecting visual features...
                </div>
              )}

              {aiAnalysis && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                      AI Visual Extraction
                    </span>
                    <Badge variant="violet">Gemini Vision</Badge>
                  </div>
                  <p className="text-slate-600">{aiAnalysis.summary}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge variant="blue">{aiAnalysis.objectType}</Badge>
                    {aiAnalysis.primaryColors.map((c) => (
                      <Badge key={c}>{c}</Badge>
                    ))}
                    {aiAnalysis.brandMarkings
                      .filter((b) => b && b !== "None visible")
                      .map((b) => (
                        <Badge key={b} variant="violet">
                          {b}
                        </Badge>
                      ))}
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={submitting || uploading}
                className="w-full"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting &amp; Running AI Match...
                  </>
                ) : isLost ? (
                  "Submit Lost Item Report"
                ) : (
                  "Submit Found Item Report"
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
