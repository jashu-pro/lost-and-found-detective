import { ItemReportForm } from "@/components/forms/ItemReportForm";
import { FilePlus2 } from "lucide-react";

export default function ReportLostPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <FilePlus2 className="h-3.5 w-3.5" />
            Lost Item Intake
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
            Report a Lost Item
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Share what you lost and where it was last seen. Our AI agents will
            immediately scan found reports for potential matches.
          </p>
        </div>
      </div>

      <ItemReportForm mode="lost" />
    </div>
  );
}
