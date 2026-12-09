import type { DynamicFormField } from "../types/event";

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  firstError?: string;
  sanitized: Record<string, string | string[] | number>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

export function validateFormSubmission(
  fields: DynamicFormField[],
  rawResponses: Record<string, unknown>
): ValidationResult {
  const errors: Record<string, string> = {};
  const sanitized: Record<string, string | string[] | number> = {};

  for (const field of fields) {
    const raw = rawResponses[field.id];

    if (field.type === "checkbox") {
      const selected = Array.isArray(raw)
        ? raw.map((v) => String(v).trim()).filter(Boolean)
        : [];
      if (field.required && selected.length === 0) {
        errors[field.id] = `${field.label} is required.`;
        continue;
      }
      if (field.options && field.options.length > 0) {
        const allowed = new Set(field.options);
        const invalid = selected.find((v) => !allowed.has(v));
        if (invalid) {
          errors[field.id] = `Invalid option selected for ${field.label}.`;
          continue;
        }
      }
      sanitized[field.id] = selected;
      continue;
    }

    const strVal = raw === undefined || raw === null ? "" : String(raw).trim();

    if (field.required && !strVal) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (!strVal) {
      sanitized[field.id] = "";
      continue;
    }

    if (field.type === "email" && !EMAIL_REGEX.test(strVal)) {
      errors[field.id] = `${field.label} must be a valid email address.`;
      continue;
    }

    if (field.type === "phone" && !PHONE_REGEX.test(strVal)) {
      errors[field.id] = `${field.label} must be a valid phone number.`;
      continue;
    }

    if (field.type === "number") {
      const num = Number(strVal);
      if (Number.isNaN(num)) {
        errors[field.id] = `${field.label} must be a valid number.`;
        continue;
      }
      sanitized[field.id] = num;
      continue;
    }

    if (field.type === "date" && Number.isNaN(Date.parse(strVal))) {
      errors[field.id] = `${field.label} must be a valid date.`;
      continue;
    }

    if (
      (field.type === "dropdown" || field.type === "radio") &&
      field.options &&
      field.options.length > 0 &&
      !field.options.includes(strVal)
    ) {
      errors[field.id] = `Please select a valid option for ${field.label}.`;
      continue;
    }

    sanitized[field.id] = strVal;
  }

  const firstError = Object.values(errors)[0];
  return {
    valid: !firstError,
    errors,
    firstError,
    sanitized,
  };
}
