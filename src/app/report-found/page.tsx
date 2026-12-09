import { ItemReportForm } from "@/components/forms/ItemReportForm";
import { PackageCheck } from "lucide-react";

export default function ReportFoundPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-600">
            <PackageCheck className="h-3.5 w-3.5" />
            Found Item Intake
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
            Report a Found Item
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload a photo and location details. Keep one secret detail private so
            the true owner can verify ownership.
          </p>
        </div>
      </div>

      <ItemReportForm mode="found" />
    </div>
  );
}
