import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { validateDynamicForm } from "@/lib/formDefaults";
import type { DynamicFormField } from "@/types/event";

interface DynamicRegistrationFormProps {
  fields: DynamicFormField[];
  accentColor?: string;
  surfaceColor?: string;
  previewMode?: boolean;
  submitLabel?: string;
  onSubmit?: (values: Record<string, string | string[]>) => Promise<void>;
}

export function DynamicRegistrationForm({
  fields,
  accentColor = "#4f46e5",
  surfaceColor = "#ffffff",
  previewMode = false,
  submitLabel = "Complete Registration",
  onSubmit,
}: DynamicRegistrationFormProps) {
  const [values, setValues] = useState<Record<string, string | string[]>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [previewSuccess, setPreviewSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  function setFieldValue(fieldId: string, value: string | string[]) {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
    setPreviewSuccess(false);
    setErrors((prev) => {
      if (!prev[fieldId]) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  }

  function toggleCheckboxOption(fieldId: string, option: string) {
    const current = Array.isArray(values[fieldId])
      ? (values[fieldId] as string[])
      : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    setFieldValue(fieldId, next);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError("");
    setPreviewSuccess(false);

    const validationErrors = validateDynamicForm(fields, values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (previewMode || !onSubmit) {
      setPreviewSuccess(true);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit registration."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-black/10 p-6 shadow-sm sm:p-7"
      style={{ backgroundColor: surfaceColor }}
      noValidate
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">
            Event Registration
          </h2>
          <p className="mt-0.5 text-xs opacity-70 sm:text-sm">
            Fill in the details below to register for this event.
          </p>
        </div>
        {previewMode && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
            Form Preview
          </span>
        )}
      </div>

      {submitError && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {submitError}
        </div>
      )}

      {previewSuccess && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Validation passed! Form inputs are ready for public registration.</span>
        </div>
      )}

      {fields.length === 0 ? (
        <p className="rounded-xl border border-dashed border-black/15 p-6 text-center text-sm opacity-65">
          No registration fields configured yet.
        </p>
      ) : (
        <div className="space-y-4">
          {fields.map((field) => {
            const err = errors[field.id];
            const strVal =
              typeof values[field.id] === "string"
                ? (values[field.id] as string)
                : "";
            const arrVal = Array.isArray(values[field.id])
              ? (values[field.id] as string[])
              : [];
            const inputClass = `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              err
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
            }`;

            return (
              <div key={field.id}>
                <label className="mb-1.5 block text-sm font-medium">
                  {field.label}
                  {field.required && <span className="ml-1 text-rose-500">*</span>}
                </label>

                {field.type === "long_text" ? (
                  <textarea
                    rows={3}
                    value={strVal}
                    placeholder={field.placeholder}
                    onChange={(e) => setFieldValue(field.id, e.target.value)}
                    className={inputClass}
                  />
                ) : field.type === "dropdown" ? (
                  <select
                    value={strVal}
                    onChange={(e) => setFieldValue(field.id, e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select {field.label}</option>
                    {(field.options || []).map((opt, idx) => (
                      <option key={idx} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === "radio" ? (
                  <div className="space-y-2 pt-1">
                    {(field.options || []).map((opt, idx) => (
                      <label
                        key={idx}
                        className="flex cursor-pointer items-center gap-2.5 text-sm"
                      >
                        <input
                          type="radio"
                          name={field.id}
                          value={opt}
                          checked={strVal === opt}
                          onChange={() => setFieldValue(field.id, opt)}
                          className="h-4 w-4 accent-indigo-600"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : field.type === "checkbox" ? (
                  <div className="space-y-2 pt-1">
                    {(field.options || []).map((opt, idx) => (
                      <label
                        key={idx}
                        className="flex cursor-pointer items-center gap-2.5 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={arrVal.includes(opt)}
                          onChange={() => toggleCheckboxOption(field.id, opt)}
                          className="h-4 w-4 rounded accent-indigo-600"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    type={
                      field.type === "short_text"
                        ? "text"
                        : field.type === "phone"
                          ? "tel"
                          : field.type
                    }
                    value={strVal}
                    placeholder={field.placeholder}
                    onChange={(e) => setFieldValue(field.id, e.target.value)}
                    className={inputClass}
                  />
                )}

                {err && <p className="mt-1 text-xs font-medium text-rose-600">{err}</p>}
              </div>
            );
          })}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
            style={{ backgroundColor: accentColor }}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {previewMode ? "Test Form Validation" : submitLabel}
          </button>
        </div>
      )}
    </form>
  );
}
