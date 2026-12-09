import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { EventForm } from "@/components/EventForm";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import type { EventDetail } from "@/types/event";

export function CreateEventPage() {
  const { organization } = useAuth();
  const navigate = useNavigate();

  async function handleCreate(formData: FormData) {
    const res = await apiRequest<{ event: EventDetail }>("/api/events", {
      method: "POST",
      body: formData,
    });
    navigate(`/events/${res.event._id}`, { replace: true });
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Create New Event</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your event details, organizer contact info, and media to get started.
          </p>
        </div>

        <EventForm
          initialValues={{
            organizerName: organization?.name || "",
            organizerDetails: organization?.description || "",
            contactEmail: organization?.email || "",
            contactPhone: organization?.phone || "",
          }}
          submitLabel="Create Event"
          submittingLabel="Creating Event..."
          onSubmit={handleCreate}
          onCancel={() => navigate("/dashboard")}
        />
      </div>
    </DashboardLayout>
  );
}
