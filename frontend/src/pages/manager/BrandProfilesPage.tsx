
import { useEffect, useState } from "react";
import {
  getMyWorkspaces,
  getBrandProfile,
  createBrandProfile,
  updateBrandProfile,
  type ClientWorkspace,
  type BrandProfile,
  type BrandProfilePayload,
} from "../../services/userService";

const emptyForm: BrandProfilePayload = {
  business_name: "",
  industry: "other",
  website: "",
  description: "",
  brand_primary_color: "#000000",
  brand_secondary_color: "#ffffff",
  target_audience: "",
  target_age_group: "",
  target_location: "",
  business_goals: "",
  preferred_platforms: [],
  contact_person: "",
  contact_email: "",
  contact_phone: "",
};

const industries = [
  ["retail", "Retail"],
  ["fashion", "Fashion"],
  ["food", "Food & Beverage"],
  ["healthcare", "Healthcare"],
  ["education", "Education"],
  ["technology", "Technology"],
  ["real_estate", "Real Estate"],
  ["other", "Other"],
];

const platforms = [
  "Instagram",
  "Facebook",
  "YouTube",
  "LinkedIn",
  "TikTok",
];

export default function BrandProfilesPage() {
  const [workspaces, setWorkspaces] = useState<ClientWorkspace[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<BrandProfilePayload>(emptyForm);
  const [profile, setProfile] = useState<BrandProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadWorkspaces() {
      try {
        const data = await getMyWorkspaces();
        setWorkspaces(data);
        if (data.length > 0) setSelectedId(data[0].id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load workspaces.");
      } finally {
        setLoading(false);
      }
    }
    loadWorkspaces();
  }, []);

  useEffect(() => {
    if (!selectedId) return;

    async function loadProfile() {
      setLoading(true);
      setError("");
      setSuccess("");
      setProfile(null);
      setForm(emptyForm);

      try {
        const data = await getBrandProfile(selectedId);
        if (data) {
          setProfile(data);
          const {
            id,
            client,
            created_at,
            updated_at,
            logo,
            ...payload
          } = data;
          setForm(payload);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [selectedId]);

  function updateField<K extends keyof BrandProfilePayload>(
    key: K,
    value: BrandProfilePayload[K]
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function togglePlatform(platform: string) {
    const updated = form.preferred_platforms.includes(platform)
      ? form.preferred_platforms.filter((item) => item !== platform)
      : [...form.preferred_platforms, platform];

    updateField("preferred_platforms", updated);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = profile
        ? await updateBrandProfile(selectedId, form)
        : await createBrandProfile(selectedId, form);

      setProfile(result);
      setSuccess(profile ? "Brand profile updated successfully!" : "Brand profile created successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  if (loading && workspaces.length === 0) {
    return <div className="p-6">Loading workspaces...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">
          Brand Profiles
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Manage brand information for your assigned client workspaces.
        </p>
      </div>

      {workspaces.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          No active client workspaces assigned to you.
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Select Client Workspace
            </label>
            <select
              value={selectedId ?? ""}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-sm dark:border-gray-700 dark:text-white"
            >
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="p-4">Loading brand profile...</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
                  {success}
                </div>
              )}

              <Section title="Business Information">
                <Field label="Business Name" required>
                  <input required value={form.business_name} onChange={(e) => updateField("business_name", e.target.value)} className={inputClass} />
                </Field>

                <Field label="Industry">
                  <select value={form.industry} onChange={(e) => updateField("industry", e.target.value)} className={inputClass}>
                    {industries.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Website">
                  <input type="url" value={form.website} onChange={(e) => updateField("website", e.target.value)} className={inputClass} placeholder="https://example.com" />
                </Field>

                <Field label="Business Description" full>
                  <textarea rows={3} value={form.description} onChange={(e) => updateField("description", e.target.value)} className={inputClass} />
                </Field>
              </Section>

              <Section title="Brand Identity">
                <Field label="Primary Brand Color">
                  <input type="color" value={form.brand_primary_color || "#000000"} onChange={(e) => updateField("brand_primary_color", e.target.value)} className="h-12 w-full rounded-lg border border-gray-300 p-1" />
                </Field>

                <Field label="Secondary Brand Color">
                  <input type="color" value={form.brand_secondary_color || "#ffffff"} onChange={(e) => updateField("brand_secondary_color", e.target.value)} className="h-12 w-full rounded-lg border border-gray-300 p-1" />
                </Field>
              </Section>

              <Section title="Target Audience">
                <Field label="Target Audience" full>
                  <textarea rows={3} value={form.target_audience} onChange={(e) => updateField("target_audience", e.target.value)} className={inputClass} placeholder="Describe the ideal customers..." />
                </Field>

                <Field label="Target Age Group">
                  <input value={form.target_age_group} onChange={(e) => updateField("target_age_group", e.target.value)} className={inputClass} placeholder="e.g. 18-35" />
                </Field>

                <Field label="Target Location">
                  <input value={form.target_location} onChange={(e) => updateField("target_location", e.target.value)} className={inputClass} placeholder="e.g. Kerala, India" />
                </Field>
              </Section>

              <Section title="Business Goals & Platforms">
                <Field label="Business Goals" full>
                  <textarea rows={3} value={form.business_goals} onChange={(e) => updateField("business_goals", e.target.value)} className={inputClass} placeholder="What does the business want to achieve?" />
                </Field>

                <Field label="Preferred Social Media Platforms" full>
                  <div className="flex flex-wrap gap-4">
                    {platforms.map((platform) => (
                      <label key={platform} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={form.preferred_platforms.includes(platform)}
                          onChange={() => togglePlatform(platform)}
                        />
                        {platform}
                      </label>
                    ))}
                  </div>
                </Field>
              </Section>

              <Section title="Contact Information">
                <Field label="Contact Person">
                  <input value={form.contact_person} onChange={(e) => updateField("contact_person", e.target.value)} className={inputClass} />
                </Field>

                <Field label="Contact Email">
                  <input type="email" value={form.contact_email} onChange={(e) => updateField("contact_email", e.target.value)} className={inputClass} />
                </Field>

                <Field label="Contact Phone">
                  <input value={form.contact_phone} onChange={(e) => updateField("contact_phone", e.target.value)} className={inputClass} />
                </Field>
              </Section>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-500 px-6 py-3 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
                >
                  {saving ? "Saving..." : profile ? "Update Brand Profile" : "Create Brand Profile"}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-transparent px-4 py-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:text-white";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <h3 className="mb-5 text-lg font-semibold text-gray-800 dark:text-white">
        {title}
      </h3>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">{children}</div>
    </div>
  );
}

function Field({
  label,
  children,
  full = false,
  required = false,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
  required?: boolean;
}) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}
