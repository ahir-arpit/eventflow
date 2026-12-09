import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DynamicRegistrationForm } from "@/components/DynamicRegistrationForm";
import { apiRequest } from "@/lib/api";
import {
  ALL_FIELD_TYPES,
  COMMON_FIELD_PRESETS,
  FIELD_TYPE_LABELS,
  OPTION_FIELD_TYPES,
  createDefaultFormFields,
  createFieldId,
  type FieldPreset,
} from "@/lib/formDefaults";
import type {
  DynamicFieldType,
  DynamicFormField,
  EventDetail,
} from "@/types/event";

export function FormBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [fields, setFields] = useState<DynamicFormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [dirty, setDirty] = useState(false);
  const [mobileView, setMobileView] = useState<"builder" | "preview">("builder");

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<{ event: EventDetail }>(`/api/events/${id}`);
      setEvent(res.event);
      setFields(
        res.event.formFields && res.event.formFields.length > 0
          ? res.event.formFields
          : createDefaultFormFields()
      );
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load form builder.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  function updateFields(updater: (prev: DynamicFormField[]) => DynamicFormField[]) {
    setFields((prev) => updater(prev));
    setDirty(true);
    setSaveMessage("");
    setError("");
  }

  function handleAddPreset(preset: FieldPreset) {
    const newField: DynamicFormField = {
      id: createFieldId(preset.label),
      label: preset.label,
      type: preset.type,
      required: preset.required,
      placeholder: preset.placeholder,
      options: preset.options ? [...preset.options] : undefined,
    };
    updateFields((prev) => [...prev, newField]);
  }

  function handleAddCustomField() {
    const newField: DynamicFormField = {
      id: createFieldId("custom"),
      label: "Custom Question",
      type: "short_text",
      required: false,
      placeholder: "Enter your answer",
    };
    updateFields((prev) => [...prev, newField]);
  }

  function handleFieldChange(fieldId: string, updated: DynamicFormField) {
    updateFields((prev) => prev.map((f) => (f.id === fieldId ? updated : f)));
  }

  function handleTypeChange(field: DynamicFormField, nextType: DynamicFieldType) {
    const needsOptions = OPTION_FIELD_TYPES.has(nextType);
    handleFieldChange(field.id, {
      ...field,
      type: nextType,
      options: needsOptions
        ? field.options && field.options.length > 0
          ? field.options
          : ["Option 1", "Option 2"]
        : undefined,
      placeholder: needsOptions ? undefined : field.placeholder,
    });
  }

  function handleMoveField(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    updateFields((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function handleRemoveField(fieldId: string) {
    updateFields((prev) => prev.filter((f) => f.id !== fieldId));
  }

  async function saveForm(): Promise<boolean> {
    if (!id) return false;
    if (fields.length === 0) {
      setError("Registration form must contain at least one field.");
      return false;
    }

    for (const field of fields) {
      if (!field.label.trim()) {
        setError("Every field must have a label.");
        return false;
      }
      if (OPTION_FIELD_TYPES.has(field.type)) {
        const cleanOptions = (field.options || []).map((o) => o.trim()).filter(Boolean);
        if (cleanOptions.length === 0) {
          setError(`"${field.label}" must have at least one option.`);
          return false;
        }
      }
    }

    const sanitizedPayload = fields.map((f) => ({
      ...f,
      label: f.label.trim(),
      placeholder: f.placeholder?.trim() || undefined,
      options: OPTION_FIELD_TYPES.has(f.type)
        ? (f.options || []).map((o) => o.trim()).filter(Boolean)
        : undefined,
    }));

    setError("");
    setSaving(true);
    try {
      const res = await apiRequest<{ event: EventDetail }>(
        `/api/events/${id}/form`,
        {
          method: "PUT",
          body: JSON.stringify({ formFields: sanitizedPayload }),
        }
      );
      setEvent(res.event);
      if (res.event.formFields) {
        setFields(res.event.formFields);
      }
      setDirty(false);
      setSaveMessage("Registration form saved.");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save form.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handlePreviewOnLandingPage() {
    if (dirty) {
      const ok = await saveForm();
      if (!ok) return;
    }
    navigate(`/events/${id}/preview`);
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500 shadow-sm">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
          <span className="text-sm font-medium">Loading form builder...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (!event) {
    return (
      <DashboardLayout>
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error || "Event not found."}</span>
          <button
            type="button"
            onClick={() => void loadEvent()}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Top Toolbar */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="min-w-0">
            <Link
              to={`/events/${event._id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to {event.name}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                Dynamic Registration Form Builder
              </h1>
              {dirty ? (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                  Unsaved changes
                </span>
              ) : saveMessage ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <Check className="h-3 w-3" />
                  {saveMessage}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileView("builder")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  mobileView === "builder"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Fields
              </button>
              <button
                type="button"
                onClick={() => setMobileView("preview")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  mobileView === "preview"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Preview
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handlePreviewOnLandingPage()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Eye className="h-4 w-4" />
              Preview on Landing Page
            </button>

            <button
              type="button"
              onClick={() => void saveForm()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? "Saving..." : "Save Form"}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Panel: Field Builder */}
          <div
            className={`space-y-4 lg:col-span-7 ${
              mobileView === "preview" ? "hidden lg:block" : "block"
            }`}
          >
            {/* Quick-Add Common Fields + Custom Field */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Add Fields
                </h2>
                <button
                  type="button"
                  onClick={handleAddCustomField}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Custom Field
                </button>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Quick-add common participant fields:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {COMMON_FIELD_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleAddPreset(preset)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Plus className="h-3 w-3" />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Fields List */}
            {fields.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No fields yet. Click any preset above or &ldquo;Add Custom Field&rdquo; to start building your form.
              </div>
            ) : (
              <div className="space-y-3">
                {fields.map((field, idx) => {
                  const hasOptions = OPTION_FIELD_TYPES.has(field.type);
                  return (
                    <div
                      key={field.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <span className="text-xs font-semibold text-slate-400">
                          Field #{idx + 1} · {FIELD_TYPE_LABELS[field.type]}
                        </span>

                        <div className="flex items-center gap-1">
                          <label className="mr-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) =>
                                handleFieldChange(field.id, {
                                  ...field,
                                  required: e.target.checked,
                                })
                              }
                              className="h-3.5 w-3.5 rounded accent-indigo-600"
                            />
                            Mandatory
                          </label>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveField(idx, -1)}
                            title="Move up"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === fields.length - 1}
                            onClick={() => handleMoveField(idx, 1)}
                            title="Move down"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveField(field.id)}
                            title="Remove field"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Field Label
                          </label>
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) =>
                              handleFieldChange(field.id, {
                                ...field,
                                label: e.target.value,
                              })
                            }
                            placeholder="e.g. College / University"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Field Type
                          </label>
                          <select
                            value={field.type}
                            onChange={(e) =>
                              handleTypeChange(
                                field,
                                e.target.value as DynamicFieldType
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                          >
                            {ALL_FIELD_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {FIELD_TYPE_LABELS[type]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {!hasOptions && field.type !== "date" && (
                        <div className="mt-3">
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Placeholder (optional)
                          </label>
                          <input
                            type="text"
                            value={field.placeholder || ""}
                            onChange={(e) =>
                              handleFieldChange(field.id, {
                                ...field,
                                placeholder: e.target.value,
                              })
                            }
                            placeholder="Helper text shown inside input"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                          />
                        </div>
                      )}

                      {hasOptions && (
                        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700">
                              Options
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleFieldChange(field.id, {
                                  ...field,
                                  options: [
                                    ...(field.options || []),
                                    `Option ${(field.options?.length || 0) + 1}`,
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                            >
                              <Plus className="h-3 w-3" />
                              Add Option
                            </button>
                          </div>

                          <div className="space-y-2">
                            {(field.options || []).map((opt, optIdx) => (
                              <div key={optIdx} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => {
                                    const nextOpts = [...(field.options || [])];
                                    nextOpts[optIdx] = e.target.value;
                                    handleFieldChange(field.id, {
                                      ...field,
                                      options: nextOpts,
                                    });
                                  }}
                                  placeholder={`Option ${optIdx + 1}`}
                                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                                />
                                <button
                                  type="button"
                                  disabled={(field.options?.length || 0) <= 1}
                                  onClick={() => {
                                    const nextOpts = (field.options || []).filter(
                                      (_, i) => i !== optIdx
                                    );
                                    handleFieldChange(field.id, {
                                      ...field,
                                      options: nextOpts,
                                    });
                                  }}
                                  className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                                  title="Remove option"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Panel: Live Interactive Form Preview */}
          <div
            className={`lg:col-span-5 ${
              mobileView === "builder" ? "hidden lg:block" : "block"
            }`}
          >
            <div className="sticky top-20 space-y-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-100 p-3">
                <p className="mb-2 px-1 text-xs font-semibold text-slate-600">
                  Live Form Preview (test validation below)
                </p>
                <DynamicRegistrationForm
                  fields={fields}
                  accentColor={event.landingConfig?.theme.primaryColor}
                  previewMode
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
