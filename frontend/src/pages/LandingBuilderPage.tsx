import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { LandingPageRenderer } from "@/components/LandingPageRenderer";
import { SectionEditor } from "@/components/landing-builder/SectionEditor";
import { apiRequest, resolveAssetUrl } from "@/lib/api";
import {
  ALL_SECTION_TYPES,
  SECTION_LABELS,
  createFallbackLandingConfig,
  createSectionByType,
} from "@/lib/landingDefaults";
import type {
  EventDetail,
  LandingConfig,
  LandingSection,
  LandingTheme,
  SectionType,
} from "@/types/event";

type BuilderTab = "hero" | "sections" | "appearance";

const THEME_PRESETS: Array<{ name: string; theme: LandingTheme }> = [
  {
    name: "Indigo Light",
    theme: {
      primaryColor: "#4f46e5",
      backgroundColor: "#f8fafc",
      surfaceColor: "#ffffff",
      textColor: "#0f172a",
      fontFamily: "sans",
    },
  },
  {
    name: "Emerald Clean",
    theme: {
      primaryColor: "#059669",
      backgroundColor: "#f0fdf4",
      surfaceColor: "#ffffff",
      textColor: "#064e3b",
      fontFamily: "sans",
    },
  },
  {
    name: "Slate Dark",
    theme: {
      primaryColor: "#6366f1",
      backgroundColor: "#0f172a",
      surfaceColor: "#1e293b",
      textColor: "#f8fafc",
      fontFamily: "sans",
    },
  },
  {
    name: "Editorial Warm",
    theme: {
      primaryColor: "#b45309",
      backgroundColor: "#fffbeb",
      surfaceColor: "#ffffff",
      textColor: "#292524",
      fontFamily: "serif",
    },
  },
];

export function LandingBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [config, setConfig] = useState<LandingConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<BuilderTab>("hero");
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);
  const [newHighlight, setNewHighlight] = useState("");
  const [addSectionType, setAddSectionType] = useState<SectionType>("about");

  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [dirty, setDirty] = useState(false);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest<{ event: EventDetail }>(`/api/events/${id}`);
      setEvent(res.event);
      const initialConfig =
        res.event.landingConfig || createFallbackLandingConfig(res.event);
      setConfig(initialConfig);
      if (initialConfig.sections.length > 0) {
        setExpandedSectionId(initialConfig.sections[0].id);
      }
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load landing page.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  function updateConfig(updater: (prev: LandingConfig) => LandingConfig) {
    setConfig((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
    setSaveMessage("");
  }

  async function handleBannerUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP, GIF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Banner image size must be 5MB or less.");
      return;
    }

    setError("");
    setUploadingBanner(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await apiRequest<{ url: string }>("/api/uploads/image", {
        method: "POST",
        body: formData,
      });
      updateConfig((prev) => ({
        ...prev,
        hero: { ...prev.hero, bannerUrl: res.url },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Banner upload failed.");
    } finally {
      setUploadingBanner(false);
    }
  }

  function handleAddHighlight() {
    const trimmed = newHighlight.trim();
    if (!trimmed || !config) return;
    if (config.hero.highlights.length >= 12) {
      setError("Maximum 12 highlights are allowed.");
      return;
    }
    updateConfig((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        highlights: [...prev.hero.highlights, trimmed],
      },
    }));
    setNewHighlight("");
  }

  function handleMoveSection(index: number, direction: -1 | 1) {
    if (!config) return;
    const target = index + direction;
    if (target < 0 || target >= config.sections.length) return;
    updateConfig((prev) => {
      const next = [...prev.sections];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, sections: next };
    });
  }

  function handleAddSection() {
    if (!event || !config) return;
    const newSec = createSectionByType(addSectionType, event);
    updateConfig((prev) => ({
      ...prev,
      sections: [...prev.sections, newSec],
    }));
    setExpandedSectionId(newSec.id);
  }

  function handleUpdateSection(sectionId: string, updated: LandingSection) {
    updateConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? updated : s)),
    }));
  }

  function handleRemoveSection(sectionId: string) {
    updateConfig((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== sectionId),
    }));
  }

  async function saveLandingConfig(): Promise<boolean> {
    if (!id || !config) return false;
    if (config.hero.heading.trim().length < 3) {
      setError("Hero heading must be at least 3 characters.");
      setActiveTab("hero");
      return false;
    }
    if (config.hero.subheading.trim().length < 10) {
      setError("Hero description must be at least 10 characters.");
      setActiveTab("hero");
      return false;
    }

    setError("");
    setSaving(true);
    try {
      const res = await apiRequest<{ event: EventDetail }>(
        `/api/events/${id}/landing`,
        {
          method: "PUT",
          body: JSON.stringify(config),
        }
      );
      setEvent(res.event);
      if (res.event.landingConfig) {
        setConfig(res.event.landingConfig);
      }
      setDirty(false);
      setSaveMessage("Landing page saved.");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save landing page.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleOpenFullPreview() {
    if (dirty) {
      const ok = await saveLandingConfig();
      if (!ok) return;
    }
    navigate(`/events/${id}/preview`);
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500 shadow-sm">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
          <span className="text-sm font-medium">Loading landing page builder...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (!event || !config) {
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
        {/* Top Builder Toolbar */}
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
                Landing Page Builder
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
                onClick={() => setMobileView("editor")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  mobileView === "editor"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Edit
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
                Live Preview
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleOpenFullPreview()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Eye className="h-4 w-4" />
              Preview Page
            </button>

            <button
              type="button"
              onClick={() => void saveLandingConfig()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Split Editor + Live Preview */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Panel: No-Code Builder Controls */}
          <div
            className={`space-y-4 lg:col-span-5 ${
              mobileView === "preview" ? "hidden lg:block" : "block"
            }`}
          >
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
              {[
                { id: "hero" as const, label: "Hero & Banner", icon: ImageIcon },
                { id: "sections" as const, label: "Sections", icon: Layers },
                { id: "appearance" as const, label: "Appearance", icon: Palette },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    activeTab === tab.id
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab 1: Hero & Banner */}
            {activeTab === "hero" && (
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Page Heading
                  </label>
                  <input
                    type="text"
                    value={config.hero.heading}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, heading: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Event Description / Subtitle
                  </label>
                  <textarea
                    rows={4}
                    value={config.hero.subheading}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, subheading: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Custom Banner Image
                  </label>
                  {config.hero.bannerUrl ? (
                    <div className="relative overflow-hidden rounded-xl border border-slate-200">
                      <img
                        src={resolveAssetUrl(config.hero.bannerUrl)}
                        alt="Hero banner"
                        className="h-36 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, bannerUrl: undefined },
                          }))
                        }
                        className="absolute right-2 top-2 rounded-lg bg-slate-900/75 p-1.5 text-white hover:bg-slate-900"
                        title="Remove banner"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex h-28 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                      <ImageIcon className="h-6 w-6" />
                      <span className="mt-1 text-xs">No custom banner set</span>
                    </div>
                  )}

                  <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    {uploadingBanner ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {uploadingBanner
                        ? "Uploading..."
                        : config.hero.bannerUrl
                          ? "Change Banner"
                          : "Upload Custom Banner"}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      disabled={uploadingBanner}
                      onChange={handleBannerUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Event Highlights
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddHighlight();
                        }
                      }}
                      placeholder="e.g. Certificate Included"
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={handleAddHighlight}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  {config.hero.highlights.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {config.hero.highlights.map((hl, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {hl}
                          <button
                            type="button"
                            onClick={() =>
                              updateConfig((prev) => ({
                                ...prev,
                                hero: {
                                  ...prev.hero,
                                  highlights: prev.hero.highlights.filter(
                                    (_, i) => i !== idx
                                  ),
                                },
                              }))
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: Sections (Add, Remove, Reorder, Edit) */}
            {activeTab === "sections" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Add Section
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={addSectionType}
                      onChange={(e) =>
                        setAddSectionType(e.target.value as SectionType)
                      }
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                    >
                      {ALL_SECTION_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {SECTION_LABELS[type]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddSection}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>

                {config.sections.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                    No sections added. Use &ldquo;Add Section&rdquo; above to add About, Schedule, Speakers, Sponsors, Venue, FAQs, or Contact.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {config.sections.map((section, idx) => {
                      const isExpanded = expandedSectionId === section.id;
                      return (
                        <div
                          key={section.id}
                          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSectionId(isExpanded ? null : section.id)
                              }
                              className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                              ) : (
                                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  {section.title}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  {SECTION_LABELS[section.type]}
                                </p>
                              </div>
                            </button>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateSection(section.id, {
                                    ...section,
                                    enabled: !section.enabled,
                                  })
                                }
                                title={section.enabled ? "Hide section" : "Show section"}
                                className={`rounded-lg p-1.5 text-xs ${
                                  section.enabled
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-400"
                                }`}
                              >
                                {section.enabled ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveSection(idx, -1)}
                                title="Move up"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                disabled={idx === config.sections.length - 1}
                                onClick={() => handleMoveSection(idx, 1)}
                                title="Move down"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRemoveSection(section.id)}
                                title="Remove section"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-4">
                              <SectionEditor
                                section={section}
                                onChange={(updated) =>
                                  handleUpdateSection(section.id, updated)
                                }
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Appearance (Colors, Fonts, Layout) */}
            {activeTab === "appearance" && (
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Layout Template
                  </label>
                  <div className="rounded-xl border-2 border-indigo-600 bg-indigo-50/50 p-3">
                    <p className="text-sm font-semibold text-indigo-900">
                      Classic Event Layout
                    </p>
                    <p className="mt-0.5 text-xs text-indigo-700">
                      Hero banner, key event details bar, and stacked custom sections.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Quick Color Presets
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {THEME_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          updateConfig((prev) => ({
                            ...prev,
                            theme: { ...preset.theme },
                          }))
                        }
                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                          style={{ backgroundColor: preset.theme.primaryColor }}
                        />
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {(
                    [
                      ["primaryColor", "Accent / Primary"],
                      ["backgroundColor", "Page Background"],
                      ["surfaceColor", "Card Surface"],
                      ["textColor", "Text Color"],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        {label}
                      </label>
                      <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-2.5 py-1.5">
                        <input
                          type="color"
                          value={config.theme[field]}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              theme: {
                                ...prev.theme,
                                [field]: e.target.value,
                              },
                            }))
                          }
                          className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                        <span className="text-xs font-mono text-slate-600">
                          {config.theme[field]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Font Family
                  </label>
                  <select
                    value={config.theme.fontFamily}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        theme: {
                          ...prev.theme,
                          fontFamily: e.target.value as LandingTheme["fontFamily"],
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                  >
                    <option value="sans">Modern Sans-Serif</option>
                    <option value="serif">Classic Serif</option>
                    <option value="mono">Technical Monospace</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel: Live Preview */}
          <div
            className={`lg:col-span-7 ${
              mobileView === "editor" ? "hidden lg:block" : "block"
            }`}
          >
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <span className="text-xs font-semibold text-slate-600">
                  Live Landing Page Preview
                </span>
                <span className="text-[11px] text-slate-400">
                  /event/{event.slug}
                </span>
              </div>
              <div className="max-h-[75vh] overflow-y-auto">
                <LandingPageRenderer event={event} config={config} compact />
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
