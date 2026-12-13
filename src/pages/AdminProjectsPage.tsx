import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  PageRoute,
  PricingOption,
  ProjectItem,
  ProjectPricing,
  ProjectSection,
  ProjectSectionType,
} from '../content/portfolioData';
import { formatIndianCurrency, slugifyProjectName } from '../utils/portfolioLogic';
import { AdminHeader } from '../components/AdminHeader';
import { ProjectArtwork } from '../components/ProjectArtwork';
import {
  compressImageForFirestore,
  deleteProjectFromFirestore,
  savePortfolioCategories,
  saveProjectToFirestore,
  syncStarterProjectsToFirestore,
  type PublicPortfolioData,
} from '../services/portfolioFirestore';

const COVER_IMAGE_PRESETS = [
  { label: 'Finance Desk', url: '/src/assets/images/project_finance_portal_1797080520981.jpg' },
  { label: 'Commercial Bank', url: '/src/assets/images/project_banking_credit_1797080522988.jpg' },
  { label: 'Excel Analytics', url: '/src/assets/images/project_excel_analytics_1797080522682.jpg' },
  { label: 'Audit Reports', url: '/src/assets/images/project_office_suite_1797080525244.jpg' },
] as const;

interface AdminProjectsPageProps {
  username: string;
  projects: ProjectItem[];
  categories: string[];
  syncedProjectIds: string[];
  seededDefaults: boolean;
  onPortfolioSynced: (data: PublicPortfolioData) => void;
  onCategoriesUpdated: (nextCategories: string[]) => void;
  onNavigate: (route: PageRoute) => void;
  onSignOut: () => void;
}

interface ProjectFormState {
  title: string;
  slug: string;
  slugTouched: boolean;
  category: string;
  year: string;
  summary: string;
  liveUrl: string;
  domainLabel: string;
  toolsText: string;
  imageUrl: string;
  pricing: ProjectPricing;
  sections: ProjectSection[];
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyForm(defaultCategory: string): ProjectFormState {
  return {
    title: '',
    slug: '',
    slugTouched: false,
    category: defaultCategory || 'Finance',
    year: String(new Date().getFullYear()),
    summary: '',
    liveUrl: '',
    domainLabel: '',
    toolsText: '',
    imageUrl: '',
    pricing: {
      enabled: false,
      mode: 'single',
      amount: 1499,
      label: 'One-time',
      options: [],
    },
    sections: [
      {
        id: makeId('sec'),
        type: 'description',
        title: 'Overview',
        content: '',
      },
    ],
  };
}

function projectToForm(project: ProjectItem): ProjectFormState {
  const existingSections: ProjectSection[] =
    project.sections && project.sections.length > 0
      ? project.sections.map((s) => ({
          ...s,
          items: s.items ? [...s.items] : undefined,
          specs: s.specs ? s.specs.map((r) => ({ ...r })) : undefined,
        }))
      : [
          {
            id: makeId('sec'),
            type: 'description',
            title: 'Overview',
            content: project.details || project.summary,
          },
          ...(project.deliverables.length > 0
            ? [
                {
                  id: makeId('sec'),
                  type: 'highlights' as const,
                  title: 'Highlights',
                  items: [...project.deliverables],
                },
              ]
            : []),
          ...(project.supportsCalculatorPreview
            ? [
                {
                  id: makeId('sec'),
                  type: 'emi-calculator' as const,
                  title: 'EMI Estimator',
                  defaultAmount: 1000000,
                  defaultRate: 9,
                  defaultTenure: 60,
                },
              ]
            : []),
        ];

  return {
    title: project.title,
    slug: project.slug,
    slugTouched: true,
    category: project.category,
    year: project.year,
    summary: project.summary,
    liveUrl: project.liveUrl ?? '',
    domainLabel: project.domainLabel ?? '',
    toolsText: project.tools.join(', '),
    imageUrl: project.imageUrl ?? '',
    pricing: project.pricing
      ? {
          enabled: Boolean(project.pricing.enabled),
          mode: project.pricing.mode === 'selection' ? 'selection' : 'single',
          amount: project.pricing.amount ?? 1499,
          label: project.pricing.label ?? '',
          options: (project.pricing.options || []).map((o) => ({ ...o })),
        }
      : {
          enabled: false,
          mode: 'single',
          amount: 1499,
          label: 'One-time',
          options: [],
        },
    sections: existingSections,
  };
}

function createSectionTemplate(type: ProjectSectionType): ProjectSection {
  const id = makeId('sec');
  switch (type) {
    case 'description':
      return { id, type, title: 'Details', content: '' };
    case 'highlights':
      return { id, type, title: 'Key Highlights', items: [''] };
    case 'specs':
      return {
        id,
        type,
        title: 'Specifications',
        specs: [{ label: 'Format', value: 'Microsoft Excel (.xlsx)' }],
      };
    case 'emi-calculator':
      return {
        id,
        type,
        title: 'Loan EMI Estimator',
        defaultAmount: 1000000,
        defaultRate: 9,
        defaultTenure: 60,
      };
    case 'fd-calculator':
      return {
        id,
        type,
        title: 'Deposit Maturity Calculator',
        defaultAmount: 500000,
        defaultRate: 7.25,
        defaultTenure: 3,
      };
    case 'cta':
      return {
        id,
        type,
        title: 'Need a Custom Workbook?',
        content: 'Reach out directly for branch-specific spreadsheets or advisory.',
        buttonLabel: 'Contact Rahul Popat',
        buttonUrl: '',
      };
  }
}

const SECTION_TYPE_LABELS: { type: ProjectSectionType; label: string }[] = [
  { type: 'description', label: 'Details / Text' },
  { type: 'highlights', label: 'Highlights List' },
  { type: 'specs', label: 'Specs Table' },
  { type: 'emi-calculator', label: 'EMI Calculator' },
  { type: 'fd-calculator', label: 'FD Calculator' },
  { type: 'cta', label: 'Call to Action' },
];

export function AdminProjectsPage({
  username,
  projects,
  categories,
  syncedProjectIds,
  seededDefaults,
  onPortfolioSynced,
  onCategoriesUpdated,
  onNavigate,
  onSignOut,
}: AdminProjectsPageProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProjectFormState>(() => createEmptyForm(categories[0] || 'Finance'));
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [syncingStarters, setSyncingStarters] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(createEmptyForm(categories[0] || 'Finance'));
    setError(null);
    setFeedback(null);
    setFormOpen(true);
  };

  const openEditForm = (project: ProjectItem) => {
    setEditingId(project.id);
    setForm(projectToForm(project));
    setError(null);
    setFeedback(null);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(createEmptyForm(categories[0] || 'Finance'));
    setError(null);
  };

  const handleSyncStarters = async () => {
    setError(null);
    setFeedback(null);
    setSyncingStarters(true);
    try {
      const synced = await syncStarterProjectsToFirestore(categories);
      onPortfolioSynced(synced);
      setFeedback('Starter projects synced to Firebase Firestore.');
    } catch {
      setError('Could not sync starter projects to Firebase.');
    } finally {
      setSyncingStarters(false);
    }
  };

  const handleAddCategory = async () => {
    const clean = newCategoryName.trim();
    if (clean.length < 2) {
      setError('Enter a category name of at least 2 characters.');
      return;
    }
    if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setError(`Category "${clean}" already exists.`);
      return;
    }
    setError(null);
    setAddingCategory(true);
    try {
      const updated = await savePortfolioCategories([...categories, clean], seededDefaults);
      onCategoriesUpdated(updated);
      setForm((prev) => ({ ...prev, category: clean }));
      setNewCategoryName('');
      setFeedback(`Category "${clean}" added.`);
    } catch {
      setError('Could not save category to Firebase.');
    } finally {
      setAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (categoryName: string) => {
    setError(null);
    try {
      const remaining = categories.filter((c) => c.toLowerCase() !== categoryName.toLowerCase());
      const updated = await savePortfolioCategories(remaining, seededDefaults);
      onCategoriesUpdated(updated);
      if (form.category === categoryName && updated.length > 0) {
        setForm((prev) => ({ ...prev, category: updated[0] }));
      }
      setFeedback(`Category "${categoryName}" removed.`);
    } catch {
      setError('Could not remove category.');
    }
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Image must be under 4 MB.');
      return;
    }

    setUploadingImage(true);
    try {
      const compressedDataUrl = await compressImageForFirestore(file);
      setForm((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
      setFeedback('Image prepared — click Save Project to store it in Firestore.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not process image. Please try another JPG, PNG, or WebP file.',
      );
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Pricing option helpers
  const addPricingOption = () => {
    const newOption: PricingOption = {
      id: makeId('opt'),
      name: '',
      price: 999,
      note: '',
    };
    setForm((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        options: [...(prev.pricing.options || []), newOption],
      },
    }));
  };

  const updatePricingOption = (index: number, patch: Partial<PricingOption>) => {
    setForm((prev) => {
      const next = [...(prev.pricing.options || [])];
      next[index] = { ...next[index], ...patch };
      return { ...prev, pricing: { ...prev.pricing, options: next } };
    });
  };

  const removePricingOption = (index: number) => {
    setForm((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        options: (prev.pricing.options || []).filter((_, i) => i !== index),
      },
    }));
  };

  // Modular section helpers
  const addSection = (type: ProjectSectionType) => {
    setForm((prev) => ({
      ...prev,
      sections: [...prev.sections, createSectionTemplate(type)],
    }));
  };

  const updateSection = (index: number, patch: Partial<ProjectSection>) => {
    setForm((prev) => {
      const next = [...prev.sections];
      next[index] = { ...next[index], ...patch };
      return { ...prev, sections: next };
    });
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    setForm((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.sections.length) return prev;
      const next = [...prev.sections];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, sections: next };
    });
  };

  const removeSection = (index: number) => {
    setForm((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (form.title.trim().length < 2) {
      setError('Project title is required.');
      return;
    }
    if (form.summary.trim().length < 6) {
      setError('Please enter a short summary.');
      return;
    }

    const cleanSlug = slugifyProjectName(form.slug || form.title);
    if (!cleanSlug) {
      setError('Enter a valid URL name (letters, numbers, hyphens).');
      return;
    }

    const firstDesc = form.sections.find((s) => s.type === 'description')?.content?.trim();
    const firstHighlights = form.sections.find((s) => s.type === 'highlights')?.items?.filter(Boolean);

    const payload = {
      title: form.title.trim(),
      slug: cleanSlug,
      category: form.category.trim(),
      year: form.year.trim() || String(new Date().getFullYear()),
      summary: form.summary.trim(),
      details: firstDesc || form.summary.trim(),
      liveUrl: form.liveUrl.trim(),
      domainLabel: form.domainLabel.trim(),
      imageUrl: form.imageUrl.trim(),
      tools: form.toolsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      deliverables: firstHighlights && firstHighlights.length > 0 ? firstHighlights : [form.summary.trim()],
      pricing: form.pricing,
      sections: form.sections,
      supportsCalculatorPreview: form.sections.some((s) => s.type === 'emi-calculator'),
    };

    setSaving(true);
    try {
      const updated = await saveProjectToFirestore(payload, {
        editingId,
        existingSyncedIds: syncedProjectIds,
        seededDefaults,
        currentProjects: projects,
        categories,
      });
      onPortfolioSynced(updated);
      setFeedback(editingId ? 'Project updated.' : `Project published at /project/${cleanSlug}`);
      setFormOpen(false);
      setEditingId(null);
      setForm(createEmptyForm(updated.categories[0] || categories[0] || 'Finance'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save project to Firebase.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setFeedback(null);
    try {
      const updated = await deleteProjectFromFirestore(id, {
        currentProjects: projects,
        existingSyncedIds: syncedProjectIds,
        seededDefaults,
        categories,
      });
      onPortfolioSynced(updated);
      setConfirmDeleteId(null);
      if (editingId === id) {
        closeForm();
      }
      setFeedback('Project removed.');
    } catch {
      setError('Could not delete project from Firebase.');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0B0B0C]">
      <AdminHeader
        currentRoute="/admin/projects"
        username={username}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <section aria-labelledby="admin-projects-heading" className="flex-1 py-10 lg:py-14">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-[#222226]">
            <div>
              <h1
                id="admin-projects-heading"
                className="text-2xl sm:text-4xl font-semibold tracking-tight text-white"
              >
                Manage Projects
              </h1>
              <p className="mt-1.5 text-xs font-mono text-[#71717A] tabular-nums">
                {projects.length} live · {categories.length} categories
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
              {!seededDefaults && syncedProjectIds.length === 0 && (
                <button
                  type="button"
                  onClick={handleSyncStarters}
                  disabled={syncingStarters}
                  className="inline-flex items-center gap-2 rounded-md border border-[#27272A] px-4 py-2.5 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-white hover:text-white disabled:opacity-60"
                >
                  {syncingStarters ? 'Syncing…' : 'Sync Starter Projects'}
                </button>
              )}

              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-[#E4E4E7]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Project
              </button>
            </div>
          </div>

          {/* Categories Manager Strip */}
          <div className="mt-6 rounded-lg border border-[#222226] bg-[#111113] p-4 sm:p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono text-[#71717A] mr-1">Categories:</span>
                {categories.map((cat) => {
                  const used = projects.some((p) => p.category.toLowerCase() === cat.toLowerCase());
                  return (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1 text-xs text-[#E4E4E7]"
                    >
                      <span>{cat}</span>
                      {!used && categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          aria-label={`Remove category ${cat}`}
                          className="text-[#71717A] hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCategory();
                    }
                  }}
                  aria-label="New category name"
                  placeholder="New category..."
                  className="w-44 rounded-md border border-[#27272A] bg-[#0B0B0C] px-3 py-1.5 text-xs text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  disabled={addingCategory}
                  className="inline-flex items-center gap-1 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-white hover:border-white transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Category
                </button>
              </div>
            </div>
          </div>

          {feedback && (
            <p
              role="status"
              className="mt-5 rounded-md border border-[#27272A] bg-[#141416] px-4 py-2.5 text-xs text-white"
            >
              {feedback}
            </p>
          )}

          {error && !formOpen && (
            <p role="alert" className="mt-5 text-xs text-[#E4E4E7] border-l-2 border-white pl-3">
              {error}
            </p>
          )}

          {/* Full Modular Project Builder Form */}
          {formOpen && (
            <form
              onSubmit={handleSave}
              className="mt-8 rounded-lg border border-[#27272A] bg-[#111113] p-6 sm:p-8 space-y-7"
              data-testid="admin-project-form"
              noValidate
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#222226] pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {editingId ? 'Edit Project Page' : 'Create Project Page'}
                  </h2>
                  <p className="mt-0.5 text-xs font-mono text-[#71717A]">
                    /project/{form.slug || slugifyProjectName(form.title) || 'your-project-name'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  aria-label="Close project form"
                  className="rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#1C1C1F] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Section 1: Core Info & Custom Page URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="sm:col-span-2">
                  <label htmlFor="proj-title" className="block text-xs font-medium text-[#A1A1AA]">
                    Project Name
                  </label>
                  <input
                    id="proj-title"
                    type="text"
                    value={form.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setForm((p) => ({
                        ...p,
                        title: nextTitle,
                        slug: p.slugTouched ? p.slug : slugifyProjectName(nextTitle),
                      }));
                    }}
                    placeholder="e.g., GST Advisory Workbook"
                    className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="proj-slug" className="block text-xs font-medium text-[#A1A1AA]">
                    Page URL Slug (/project/...)
                  </label>
                  <div className="mt-2 flex items-center rounded-md border border-[#27272A] bg-[#0B0B0C] focus-within:border-white">
                    <span className="pl-3 pr-1 font-mono text-xs text-[#71717A] select-none">
                      /project/
                    </span>
                    <input
                      id="proj-slug"
                      type="text"
                      value={form.slug}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                          slugTouched: true,
                        }))
                      }
                      placeholder="gst-advisory-workbook"
                      className="w-full bg-transparent py-2.5 pr-3 font-mono text-sm text-white placeholder:text-[#52525B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="proj-category"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Category
                  </label>
                  <select
                    id="proj-category"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="proj-year" className="block text-xs font-medium text-[#A1A1AA]">
                    Year
                  </label>
                  <input
                    id="proj-year"
                    type="text"
                    value={form.year}
                    onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                    placeholder="2025"
                    className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="proj-tools" className="block text-xs font-medium text-[#A1A1AA]">
                    Tools (comma-separated)
                  </label>
                  <input
                    id="proj-tools"
                    type="text"
                    value={form.toolsText}
                    onChange={(e) => setForm((p) => ({ ...p, toolsText: e.target.value }))}
                    placeholder="Microsoft Excel, Credit Analysis"
                    className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="proj-summary" className="block text-xs font-medium text-[#A1A1AA]">
                  Short Summary (shown on project card &amp; top of page)
                </label>
                <input
                  id="proj-summary"
                  type="text"
                  value={form.summary}
                  onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                  placeholder="Concise one-line overview of this project"
                  className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="proj-live-url"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Live Website URL (optional)
                  </label>
                  <input
                    id="proj-live-url"
                    type="url"
                    value={form.liveUrl}
                    onChange={(e) => setForm((p) => ({ ...p, liveUrl: e.target.value }))}
                    placeholder="https://finance.rahulpopat.in"
                    className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="proj-domain" className="block text-xs font-medium text-[#A1A1AA]">
                    Link Label (optional)
                  </label>
                  <input
                    id="proj-domain"
                    type="text"
                    value={form.domainLabel}
                    onChange={(e) => setForm((p) => ({ ...p, domainLabel: e.target.value }))}
                    placeholder="finance.rahulpopat.in"
                    className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Section 2: Cover Image URL, Presets & Storage Upload */}
              <div className="rounded-md border border-[#222226] bg-[#0B0B0C] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-white">Cover Image (Saved in Firestore)</p>
                    <p className="mt-0.5 text-xs text-[#71717A]">
                      Upload a photo (auto-optimized for Firestore), paste an image URL, or pick a preset
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      id="proj-image-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageSelect}
                      className="sr-only"
                    />
                    <label
                      htmlFor="proj-image-file"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-white hover:border-white transition-colors"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {uploadingImage ? 'Optimizing…' : 'Upload Image'}
                    </label>

                    {form.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, imageUrl: '' }))}
                        className="rounded-md border border-[#27272A] px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-white"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="proj-image-url" className="sr-only">
                    Cover image URL
                  </label>
                  <input
                    id="proj-image-url"
                    type="text"
                    value={form.imageUrl.startsWith('data:image/') ? '' : form.imageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    placeholder={
                      form.imageUrl.startsWith('data:image/')
                        ? 'Uploaded photo ready to save in Firestore (or paste a URL to replace)'
                        : 'https://example.com/cover.jpg or /src/assets/images/...'
                    }
                    className="w-full rounded-md border border-[#27272A] bg-[#111113] px-3.5 py-2 text-xs font-mono text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-[#71717A]">Presets:</span>
                  {COVER_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, imageUrl: preset.url }))}
                      className={`rounded border px-2.5 py-1 text-[11px] transition-colors ${
                        form.imageUrl === preset.url
                          ? 'border-white bg-white text-[#0B0B0C] font-medium'
                          : 'border-[#27272A] text-[#A1A1AA] hover:border-white hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {form.imageUrl && (
                  <div className="flex items-center gap-4 pt-1">
                    <img
                      src={form.imageUrl}
                      alt="Uploaded project preview"
                      className="h-20 w-32 rounded border border-[#222226] object-cover grayscale"
                    />
                    <span className="text-xs font-mono text-[#71717A] break-all">
                      {form.imageUrl.startsWith('data:image/')
                        ? `Firestore optimized image (${Math.round(form.imageUrl.length / 1024)} KB)`
                        : form.imageUrl}
                    </span>
                  </div>
                )}
              </div>

              {/* Section 3: Pricing Settings (Enable/Off + Single Price OR Selection Price) */}
              <div className="rounded-md border border-[#222226] bg-[#0B0B0C] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Pricing</h3>
                    <p className="mt-0.5 text-xs text-[#71717A]">
                      Enable a single price or multiple selectable options on the project page.
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-2.5 text-xs font-medium text-white cursor-pointer">
                    <input
                      id="proj-pricing-enabled"
                      type="checkbox"
                      checked={form.pricing.enabled}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          pricing: { ...p.pricing, enabled: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-white"
                    />
                    Enable Price
                  </label>
                </div>

                {form.pricing.enabled && (
                  <div className="space-y-4 border-t border-[#1D1D20] pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            pricing: { ...p.pricing, mode: 'single' },
                          }))
                        }
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          form.pricing.mode === 'single'
                            ? 'bg-white text-[#0B0B0C]'
                            : 'border border-[#27272A] text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        Single Price
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            pricing: {
                              ...p.pricing,
                              mode: 'selection',
                              options:
                                p.pricing.options && p.pricing.options.length > 0
                                  ? p.pricing.options
                                  : [
                                      { id: makeId('opt'), name: 'Standard', price: 1499, note: '' },
                                      { id: makeId('opt'), name: 'Complete', price: 2999, note: '' },
                                    ],
                            },
                          }))
                        }
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          form.pricing.mode === 'selection'
                            ? 'bg-white text-[#0B0B0C]'
                            : 'border border-[#27272A] text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        Selection Price (Options)
                      </button>
                    </div>

                    {form.pricing.mode === 'single' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="proj-price-amount"
                            className="block text-xs text-[#A1A1AA]"
                          >
                            Amount (₹)
                          </label>
                          <input
                            id="proj-price-amount"
                            type="number"
                            min={0}
                            value={form.pricing.amount ?? 0}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                pricing: { ...p.pricing, amount: Number(e.target.value) || 0 },
                              }))
                            }
                            className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#111113] px-3 py-2 text-sm font-mono text-white focus:border-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="proj-price-label"
                            className="block text-xs text-[#A1A1AA]"
                          >
                            Label (e.g., One-time, Annual)
                          </label>
                          <input
                            id="proj-price-label"
                            type="text"
                            value={form.pricing.label ?? ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                pricing: { ...p.pricing, label: e.target.value },
                              }))
                            }
                            placeholder="One-time"
                            className="mt-1.5 w-full rounded-md border border-[#27272A] bg-[#111113] px-3 py-2 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label
                            htmlFor="proj-selection-heading"
                            className="block text-xs text-[#A1A1AA]"
                          >
                            Selection Section Title
                          </label>
                          <input
                            id="proj-selection-heading"
                            type="text"
                            value={form.pricing.label ?? ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                pricing: { ...p.pricing, label: e.target.value },
                              }))
                            }
                            placeholder="Choose an Edition"
                            className="mt-1.5 w-full sm:w-72 rounded-md border border-[#27272A] bg-[#111113] px-3 py-2 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                          />
                        </div>

                        {(form.pricing.options || []).map((opt, idx) => (
                          <div
                            key={opt.id}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start rounded-md border border-[#222226] bg-[#111113] p-3"
                          >
                            <div className="sm:col-span-4">
                              <input
                                type="text"
                                aria-label={`Option ${idx + 1} name`}
                                value={opt.name}
                                onChange={(e) => updatePricingOption(idx, { name: e.target.value })}
                                placeholder="Option name"
                                className="w-full rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1.5 text-xs text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <input
                                type="number"
                                min={0}
                                aria-label={`Option ${idx + 1} price`}
                                value={opt.price}
                                onChange={(e) =>
                                  updatePricingOption(idx, { price: Number(e.target.value) || 0 })
                                }
                                placeholder="Price ₹"
                                className="w-full rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1.5 text-xs font-mono text-white focus:border-white focus:outline-none"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <input
                                type="text"
                                aria-label={`Option ${idx + 1} note`}
                                value={opt.note ?? ''}
                                onChange={(e) => updatePricingOption(idx, { note: e.target.value })}
                                placeholder="Short note (optional)"
                                className="w-full rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1.5 text-xs text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                              />
                            </div>
                            <div className="sm:col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => removePricingOption(idx)}
                                aria-label={`Remove option ${idx + 1}`}
                                className="rounded p-1.5 text-[#71717A] hover:text-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={addPricingOption}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-white hover:border-white transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Price Option
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Section 4: Modular Page Sections & Components Builder */}
              <div className="rounded-md border border-[#222226] bg-[#0B0B0C] p-5 space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Page Sections &amp; Components
                  </h3>
                  <p className="mt-0.5 text-xs text-[#71717A]">
                    Add, reorder, or remove sections shown on /project/
                    {form.slug || slugifyProjectName(form.title) || 'slug'}.
                  </p>
                </div>

                {/* Add Component Toolbar */}
                <div className="flex flex-wrap items-center gap-2">
                  {SECTION_TYPE_LABELS.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addSection(item.type)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111113] px-3 py-1.5 text-xs font-medium text-[#E4E4E7] hover:border-white hover:text-white transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Sections Stack */}
                {form.sections.length === 0 ? (
                  <p className="text-xs text-[#71717A] py-4">
                    No sections added yet. Use the buttons above to add details, specs, or
                    calculators.
                  </p>
                ) : (
                  <div className="space-y-4" data-testid="admin-sections-stack">
                    {form.sections.map((section, idx) => (
                      <div
                        key={section.id}
                        className="rounded-md border border-[#27272A] bg-[#111113] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222226] pb-3">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                            {idx + 1}. {section.type}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveSection(idx, -1)}
                              disabled={idx === 0}
                              aria-label={`Move section ${idx + 1} up`}
                              className="rounded p-1 text-[#A1A1AA] hover:text-white disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, 1)}
                              disabled={idx === form.sections.length - 1}
                              aria-label={`Move section ${idx + 1} down`}
                              className="rounded p-1 text-[#A1A1AA] hover:text-white disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSection(idx)}
                              aria-label={`Remove section ${idx + 1}`}
                              className="rounded p-1 text-[#A1A1AA] hover:text-white"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#71717A] mb-1">
                            Section Heading
                          </label>
                          <input
                            type="text"
                            value={section.title}
                            onChange={(e) => updateSection(idx, { title: e.target.value })}
                            className="w-full rounded border border-[#27272A] bg-[#0B0B0C] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                          />
                        </div>

                        {section.type === 'description' && (
                          <div>
                            <label className="block text-[11px] text-[#71717A] mb-1">
                              Description Text
                            </label>
                            <textarea
                              rows={3}
                              value={section.content ?? ''}
                              onChange={(e) => updateSection(idx, { content: e.target.value })}
                              placeholder="Write full project details..."
                              className="w-full resize-y rounded border border-[#27272A] bg-[#0B0B0C] px-3 py-2 text-xs text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                            />
                          </div>
                        )}

                        {section.type === 'highlights' && (
                          <div>
                            <label className="block text-[11px] text-[#71717A] mb-1">
                              Highlight Points (one per line)
                            </label>
                            <textarea
                              rows={3}
                              value={(section.items || []).join('\n')}
                              onChange={(e) =>
                                updateSection(idx, { items: e.target.value.split('\n') })
                              }
                              placeholder="Automated formulas&#10;Print-ready audit format"
                              className="w-full resize-y rounded border border-[#27272A] bg-[#0B0B0C] px-3 py-2 text-xs text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                            />
                          </div>
                        )}

                        {section.type === 'specs' && (
                          <div className="space-y-2">
                            <span className="block text-[11px] text-[#71717A]">
                              Specification Rows
                            </span>
                            {(section.specs || []).map((row, rIdx) => (
                              <div key={rIdx} className="grid grid-cols-12 gap-2 items-center">
                                <input
                                  type="text"
                                  value={row.label}
                                  placeholder="Label"
                                  onChange={(e) => {
                                    const nextSpecs = [...(section.specs || [])];
                                    nextSpecs[rIdx] = { ...nextSpecs[rIdx], label: e.target.value };
                                    updateSection(idx, { specs: nextSpecs });
                                  }}
                                  className="col-span-5 rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1.5 text-xs text-white focus:border-white focus:outline-none"
                                />
                                <input
                                  type="text"
                                  value={row.value}
                                  placeholder="Value"
                                  onChange={(e) => {
                                    const nextSpecs = [...(section.specs || [])];
                                    nextSpecs[rIdx] = { ...nextSpecs[rIdx], value: e.target.value };
                                    updateSection(idx, { specs: nextSpecs });
                                  }}
                                  className="col-span-6 rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1.5 text-xs text-white focus:border-white focus:outline-none"
                                />
                                <button
                                  type="button"
                                  aria-label={`Remove spec row ${rIdx + 1}`}
                                  onClick={() => {
                                    const nextSpecs = (section.specs || []).filter(
                                      (_, i) => i !== rIdx,
                                    );
                                    updateSection(idx, { specs: nextSpecs });
                                  }}
                                  className="col-span-1 flex justify-end text-[#71717A] hover:text-white"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(idx, {
                                  specs: [...(section.specs || []), { label: '', value: '' }],
                                })
                              }
                              className="inline-flex items-center gap-1 text-xs text-[#D4D4D8] hover:text-white pt-1"
                            >
                              <Plus className="h-3 w-3" /> Add Row
                            </button>
                          </div>
                        )}

                        {(section.type === 'emi-calculator' || section.type === 'fd-calculator') && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <label className="block">
                              <span className="block text-[11px] text-[#71717A] mb-1">
                                Default Amount (₹)
                              </span>
                              <input
                                type="number"
                                value={section.defaultAmount ?? 1000000}
                                onChange={(e) =>
                                  updateSection(idx, {
                                    defaultAmount: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-full rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1.5 text-xs font-mono text-white focus:border-white focus:outline-none"
                              />
                            </label>
                            <label className="block">
                              <span className="block text-[11px] text-[#71717A] mb-1">
                                Default Rate (% p.a.)
                              </span>
                              <input
                                type="number"
                                step={0.25}
                                value={section.defaultRate ?? 9}
                                onChange={(e) =>
                                  updateSection(idx, { defaultRate: Number(e.target.value) || 0 })
                                }
                                className="w-full rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1.5 text-xs font-mono text-white focus:border-white focus:outline-none"
                              />
                            </label>
                            <label className="block">
                              <span className="block text-[11px] text-[#71717A] mb-1">
                                {section.type === 'emi-calculator'
                                  ? 'Default Months'
                                  : 'Default Years'}
                              </span>
                              <input
                                type="number"
                                value={section.defaultTenure ?? (section.type === 'emi-calculator' ? 60 : 3)}
                                onChange={(e) =>
                                  updateSection(idx, {
                                    defaultTenure: Number(e.target.value) || 1,
                                  })
                                }
                                className="w-full rounded border border-[#27272A] bg-[#0B0B0C] px-2.5 py-1.5 text-xs font-mono text-white focus:border-white focus:outline-none"
                              />
                            </label>
                          </div>
                        )}

                        {section.type === 'cta' && (
                          <div className="space-y-3">
                            <textarea
                              rows={2}
                              value={section.content ?? ''}
                              onChange={(e) => updateSection(idx, { content: e.target.value })}
                              placeholder="Supporting text..."
                              className="w-full resize-none rounded border border-[#27272A] bg-[#0B0B0C] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <input
                                type="text"
                                value={section.buttonLabel ?? ''}
                                onChange={(e) =>
                                  updateSection(idx, { buttonLabel: e.target.value })
                                }
                                placeholder="Button text"
                                className="rounded border border-[#27272A] bg-[#0B0B0C] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                              />
                              <input
                                type="url"
                                value={section.buttonUrl ?? ''}
                                onChange={(e) => updateSection(idx, { buttonUrl: e.target.value })}
                                placeholder="External URL (blank = Contact page)"
                                className="rounded border border-[#27272A] bg-[#0B0B0C] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <p role="alert" className="text-xs text-[#E4E4E7] border-l-2 border-white pl-3">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#E4E4E7] disabled:opacity-60"
                >
                  {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Publish Project'}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-md border border-[#27272A] px-4 py-2.5 text-sm font-medium text-[#A1A1AA] hover:border-white hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Existing Projects List */}
          <div className="mt-8 space-y-4" data-testid="admin-project-list">
            {projects.map((project) => (
              <article
                key={project.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 rounded-lg border border-[#222226] bg-[#111113] p-4 sm:p-5"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded border border-[#222226]">
                    <ProjectArtwork project={project} className="h-full w-full" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#71717A] tabular-nums">
                      <span className="text-white">{project.number}</span>
                      <span>·</span>
                      <span className="font-sans">{project.category}</span>
                      <span>·</span>
                      <span>{project.year}</span>
                      {project.pricing?.enabled && (
                        <>
                          <span>·</span>
                          <span className="text-white">
                            {project.pricing.mode === 'single'
                              ? formatIndianCurrency(project.pricing.amount ?? 0)
                              : `${project.pricing.options?.length ?? 0} options`}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 truncate text-base font-semibold text-white">
                      {project.title}
                    </h2>
                    <p className="mt-0.5 font-mono text-[11px] text-[#71717A]">
                      /project/{project.slug}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/project/${project.slug}`)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-[#A1A1AA] hover:border-white hover:text-white transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Open
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditForm(project)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:border-white hover:text-white transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  {confirmDeleteId === project.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(project.id)}
                        className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7]"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-md border border-[#27272A] px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(project.id)}
                      aria-label={`Delete ${project.title}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-[#A1A1AA] hover:border-white hover:text-white transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
