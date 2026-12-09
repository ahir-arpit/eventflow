import { Link } from "react-router-dom";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";

export function NewEventPlaceholderPage() {
  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <CalendarPlus className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Event Creation (Next Phase — Module 3)
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The quick action navigation is wired up. The full Event Creation form (details, schedule, venue/online mode, banner &amp; logo upload) will be built in the next phase.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    </DashboardLayout>
  );
}
