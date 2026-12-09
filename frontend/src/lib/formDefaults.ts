import type { DynamicFieldType, DynamicFormField } from "@/types/event";

export const FIELD_TYPE_LABELS: Record<DynamicFieldType, string> = {
  short_text: "Short Text",
  long_text: "Long Text",
  email: "Email",
  phone: "Phone",
  number: "Number",
  dropdown: "Dropdown",
  radio: "Radio Buttons",
  checkbox: "Checkboxes",
  date: "Date",
};

export const ALL_FIELD_TYPES: DynamicFieldType[] = [
  "short_text",
  "long_text",
  "email",
  "phone",
  "number",
  "dropdown",
  "radio",
  "checkbox",
  "date",
];

export const OPTION_FIELD_TYPES = new Set<DynamicFieldType>([
  "dropdown",
  "radio",
  "checkbox",
]);

export interface FieldPreset {
  label: string;
  type: DynamicFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export const COMMON_FIELD_PRESETS: FieldPreset[] = [
  { label: "Full Name", type: "short_text", required: true, placeholder: "Enter your full name" },
  { label: "Email Address", type: "email", required: true, placeholder: "you@example.com" },
  { label: "Phone Number", type: "phone", required: true, placeholder: "+91 9876543210" },
  { label: "College / University", type: "short_text", required: true, placeholder: "Enter institution name" },
  { label: "Course / Branch", type: "short_text", required: false, placeholder: "e.g. B.Tech CSE" },
  {
    label: "Year of Study",
    type: "dropdown",
    required: false,
    options: ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"],
  },
  { label: "Company", type: "short_text", required: false, placeholder: "Company or organization" },
  { label: "Designation", type: "short_text", required: false, placeholder: "Your role or title" },
  { label: "Age", type: "number", required: false, placeholder: "Enter your age" },
  {
    label: "Gender",
    type: "radio",
    required: false,
    options: ["Male", "Female", "Other", "Prefer not to say"],
  },
  { label: "Address", type: "long_text", required: false, placeholder: "Full postal address" },
];

export function createFieldId(label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  return `field_${slug || "custom"}_${Date.now().toString(36)}`;
}

export function createDefaultFormFields(): DynamicFormField[] {
  return [
    {
      id: "field_full_name",
      label: "Full Name",
      type: "short_text",
      required: true,
      placeholder: "Enter your full name",
    },
    {
      id: "field_email",
      label: "Email Address",
      type: "email",
      required: true,
      placeholder: "you@example.com",
    },
    {
      id: "field_phone",
      label: "Phone Number",
      type: "phone",
      required: true,
      placeholder: "+91 9876543210",
    },
  ];
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

export function validateDynamicForm(
  fields: DynamicFormField[],
  values: Record<string, string | string[]>
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const raw = values[field.id];

    if (field.type === "checkbox") {
      const selected = Array.isArray(raw) ? raw : [];
      if (field.required && selected.length === 0) {
        errors[field.id] = `${field.label} is required.`;
      }
      continue;
    }

    const strVal = typeof raw === "string" ? raw.trim() : "";

    if (field.required && !strVal) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (!strVal) continue;

    if (field.type === "email" && !EMAIL_REGEX.test(strVal)) {
      errors[field.id] = "Please enter a valid email address.";
    } else if (field.type === "phone" && !PHONE_REGEX.test(strVal)) {
      errors[field.id] = "Please enter a valid phone number.";
    } else if (field.type === "number" && Number.isNaN(Number(strVal))) {
      errors[field.id] = "Please enter a valid number.";
    } else if (field.type === "date" && Number.isNaN(Date.parse(strVal))) {
      errors[field.id] = "Please enter a valid date.";
    }
  }

  return errors;
}
