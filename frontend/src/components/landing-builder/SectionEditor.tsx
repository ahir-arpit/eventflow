import { useState, type ChangeEvent } from "react";
import { Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { apiRequest, resolveAssetUrl } from "@/lib/api";
import type { LandingSection } from "@/types/event";

interface SectionEditorProps {
  section: LandingSection;
  onChange: (updated: LandingSection) => void;
}

export function SectionEditor({ section, onChange }: SectionEditorProps) {
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");

  async function handleImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    key: string,
    onSuccess: (url: string) => void
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (PNG, JPG, WEBP, GIF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image file size must be 5MB or less.");
      return;
    }

    setUploadError("");
    setUploadingKey(key);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await apiRequest<{ url: string }>("/api/uploads/image", {
        method: "POST",
        body: formData,
      });
      onSuccess(res.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingKey(null);
    }
  }

  return (
    <div className="space-y-4 border-t border-slate-100 pt-4">
      {uploadError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {uploadError}
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-600">
          Section Title
        </label>
        <input
          type="text"
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {(section.type === "about" || section.type === "venue") && (
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {section.type === "about" ? "About Content" : "Venue & Directions"}
          </label>
          <textarea
            rows={4}
            value={section.content || ""}
            onChange={(e) => onChange({ ...section, content: e.target.value })}
            placeholder={
              section.type === "about"
                ? "Share full details about the event..."
                : "Address, landmarks, or online joining instructions..."
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      )}

      {section.type === "schedule" && (
        <div className="space-y-3">
          {(section.items || []).map((item, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={item.time}
                  onChange={(e) => {
                    const next = [...(section.items || [])];
                    next[idx] = { ...item, time: e.target.value };
                    onChange({ ...section, items: next });
                  }}
                  placeholder="10:00 AM"
                  className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...(section.items || [])];
                    next[idx] = { ...item, title: e.target.value };
                    onChange({ ...section, items: next });
                  }}
                  placeholder="Session title"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = (section.items || []).filter((_, i) => i !== idx);
                    onChange({ ...section, items: next });
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove item"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={item.description || ""}
                onChange={(e) => {
                  const next = [...(section.items || [])];
                  next[idx] = { ...item, description: e.target.value };
                  onChange({ ...section, items: next });
                }}
                placeholder="Optional short description"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                items: [
                  ...(section.items || []),
                  { time: "11:00 AM", title: "New Session", description: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Schedule Item
          </button>
        </div>
      )}

      {section.type === "speakers" && (
        <div className="space-y-3">
          {(section.speakers || []).map((sp, idx) => {
            const key = `speaker-${section.id}-${idx}`;
            return (
              <div
                key={idx}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="grid flex-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={sp.name}
                      onChange={(e) => {
                        const next = [...(section.speakers || [])];
                        next[idx] = { ...sp, name: e.target.value };
                        onChange({ ...section, speakers: next });
                      }}
                      placeholder="Speaker name"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <input
                      type="text"
                      value={sp.role}
                      onChange={(e) => {
                        const next = [...(section.speakers || [])];
                        next[idx] = { ...sp, role: e.target.value };
                        onChange({ ...section, speakers: next });
                      }}
                      placeholder="Role / Title"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (section.speakers || []).filter((_, i) => i !== idx);
                      onChange({ ...section, speakers: next });
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Remove speaker"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <input
                  type="text"
                  value={sp.bio || ""}
                  onChange={(e) => {
                    const next = [...(section.speakers || [])];
                    next[idx] = { ...sp, bio: e.target.value };
                    onChange({ ...section, speakers: next });
                  }}
                  placeholder="Short bio (optional)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />

                <div className="flex items-center gap-3">
                  {sp.imageUrl && (
                    <div className="relative">
                      <img
                        src={resolveAssetUrl(sp.imageUrl)}
                        alt={sp.name || "Speaker"}
                        className="h-10 w-10 rounded-full border border-slate-200 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...(section.speakers || [])];
                          next[idx] = { ...sp, imageUrl: "" };
                          onChange({ ...section, speakers: next });
                        }}
                        className="absolute -right-1 -top-1 rounded-full bg-slate-900 p-0.5 text-white"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                    {uploadingKey === key ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{sp.imageUrl ? "Change Photo" : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      disabled={uploadingKey === key}
                      onChange={(e) =>
                        void handleImageUpload(e, key, (url) => {
                          const next = [...(section.speakers || [])];
                          next[idx] = { ...sp, imageUrl: url };
                          onChange({ ...section, speakers: next });
                        })
                      }
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                speakers: [
                  ...(section.speakers || []),
                  { name: "Speaker Name", role: "Keynote Speaker", bio: "", imageUrl: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Speaker / Guest
          </button>
        </div>
      )}

      {section.type === "sponsors" && (
        <div className="space-y-3">
          {(section.sponsors || []).map((sp, idx) => {
            const key = `sponsor-${section.id}-${idx}`;
            return (
              <div
                key={idx}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="grid flex-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={sp.name}
                      onChange={(e) => {
                        const next = [...(section.sponsors || [])];
                        next[idx] = { ...sp, name: e.target.value };
                        onChange({ ...section, sponsors: next });
                      }}
                      placeholder="Sponsor name"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <input
                      type="text"
                      value={sp.tier || ""}
                      onChange={(e) => {
                        const next = [...(section.sponsors || [])];
                        next[idx] = { ...sp, tier: e.target.value };
                        onChange({ ...section, sponsors: next });
                      }}
                      placeholder="Tier (e.g. Gold, Partner)"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (section.sponsors || []).filter((_, i) => i !== idx);
                      onChange({ ...section, sponsors: next });
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Remove sponsor"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  {sp.logoUrl && (
                    <div className="relative">
                      <img
                        src={resolveAssetUrl(sp.logoUrl)}
                        alt={sp.name || "Sponsor"}
                        className="h-10 w-16 rounded-lg border border-slate-200 bg-white object-contain p-1"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...(section.sponsors || [])];
                          next[idx] = { ...sp, logoUrl: "" };
                          onChange({ ...section, sponsors: next });
                        }}
                        className="absolute -right-1 -top-1 rounded-full bg-slate-900 p-0.5 text-white"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                    {uploadingKey === key ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{sp.logoUrl ? "Change Logo" : "Upload Logo"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      disabled={uploadingKey === key}
                      onChange={(e) =>
                        void handleImageUpload(e, key, (url) => {
                          const next = [...(section.sponsors || [])];
                          next[idx] = { ...sp, logoUrl: url };
                          onChange({ ...section, sponsors: next });
                        })
                      }
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                sponsors: [
                  ...(section.sponsors || []),
                  { name: "Sponsor Name", tier: "Partner", logoUrl: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Sponsor
          </button>
        </div>
      )}

      {section.type === "faqs" && (
        <div className="space-y-3">
          {(section.faqs || []).map((faq, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...(section.faqs || [])];
                    next[idx] = { ...faq, question: e.target.value };
                    onChange({ ...section, faqs: next });
                  }}
                  placeholder="Question"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = (section.faqs || []).filter((_, i) => i !== idx);
                    onChange({ ...section, faqs: next });
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove FAQ"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) => {
                  const next = [...(section.faqs || [])];
                  next[idx] = { ...faq, answer: e.target.value };
                  onChange({ ...section, faqs: next });
                }}
                placeholder="Answer"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...section,
                faqs: [
                  ...(section.faqs || []),
                  { question: "Question?", answer: "Answer here." },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add FAQ
          </button>
        </div>
      )}

      {section.type === "contact" && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Contact Email
              </label>
              <input
                type="email"
                value={section.contactEmail || ""}
                onChange={(e) =>
                  onChange({ ...section, contactEmail: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Contact Phone
              </label>
              <input
                type="tel"
                value={section.contactPhone || ""}
                onChange={(e) =>
                  onChange({ ...section, contactPhone: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Note
            </label>
            <input
              type="text"
              value={section.contactNote || ""}
              onChange={(e) =>
                onChange({ ...section, contactNote: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}
