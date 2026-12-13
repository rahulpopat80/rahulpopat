import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_CATEGORIES,
  PROJECTS as DEFAULT_PROJECTS,
  type InquiryItem,
  type PricingOption,
  type ProjectItem,
  type ProjectPricing,
  type ProjectSection,
  type ProjectSectionType,
  type ProjectSpecRow,
} from '../content/portfolioData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { slugifyProjectName, type ContactFormInput } from '../utils/portfolioLogic';

const ALLOWED_SECTION_TYPES: readonly ProjectSectionType[] = [
  'description',
  'highlights',
  'specs',
  'emi-calculator',
  'fd-calculator',
  'cta',
];

const ALLOWED_VISUAL_SCHEMES = [
  'photo',
  'ledger-schematic',
  'deposit-ladder',
  'office-curriculum',
] as const;

export const MAX_FIRESTORE_IMAGE_URL_CHARS = 350000;

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (cleaned.length >= 1) {
    return cleaned.slice(0, 128);
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clampString(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function isSafeWebUrl(url: string): boolean {
  if (!url) return true;
  return /^https?:\/\/.+/.test(url);
}

function isSafeAssetUrl(url: string): boolean {
  if (!url) return true;
  if (url.length > MAX_FIRESTORE_IMAGE_URL_CHARS) return false;
  return (
    /^(https?:\/\/|\/).+/.test(url) ||
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)
  );
}

function sanitizePricing(pricing?: ProjectPricing): ProjectPricing {
  if (!pricing || !pricing.enabled) {
    return { enabled: false, mode: 'single' };
  }
  const mode = pricing.mode === 'selection' ? 'selection' : 'single';
  const result: ProjectPricing = {
    enabled: true,
    mode,
  };
  if (mode === 'single') {
    const amount = Number(pricing.amount);
    result.amount = Number.isFinite(amount) && amount >= 0 ? Math.min(amount, 100000000) : 0;
    const label = clampString(pricing.label, 80);
    if (label) result.label = label;
  } else {
    const label = clampString(pricing.label, 80);
    if (label) result.label = label;
    const options: PricingOption[] = (pricing.options || [])
      .slice(0, 10)
      .map((opt, idx) => {
        const price = Number(opt.price);
        const cleanOpt: PricingOption = {
          id: sanitizeId(opt.id || `opt-${idx + 1}`, 'opt'),
          name: clampString(opt.name, 80) || `Option ${idx + 1}`,
          price: Number.isFinite(price) && price >= 0 ? Math.min(price, 100000000) : 0,
        };
        const note = clampString(opt.note, 160);
        if (note) cleanOpt.note = note;
        return cleanOpt;
      });
    result.options = options;
  }
  return result;
}

function sanitizeSections(sections?: ProjectSection[]): ProjectSection[] {
  if (!Array.isArray(sections)) return [];
  const cleaned: ProjectSection[] = [];
  for (let i = 0; i < Math.min(sections.length, 20); i++) {
    const raw = sections[i];
    if (!raw || !ALLOWED_SECTION_TYPES.includes(raw.type)) continue;
    const section: ProjectSection = {
      id: sanitizeId(raw.id || `sec-${i + 1}`, 'sec'),
      type: raw.type,
      title: clampString(raw.title, 100) || 'Section',
    };
    if (raw.type === 'description' || raw.type === 'cta') {
      const content = clampString(raw.content, 2000);
      if (content) section.content = content;
    }
    if (raw.type === 'highlights') {
      section.items = (raw.items || [])
        .map((item) => clampString(item, 240))
        .filter(Boolean)
        .slice(0, 15);
    }
    if (raw.type === 'specs') {
      const specs: ProjectSpecRow[] = (raw.specs || [])
        .map((row) => ({
          label: clampString(row.label, 80),
          value: clampString(row.value, 240),
        }))
        .filter((row) => row.label && row.value)
        .slice(0, 15);
      section.specs = specs;
    }
    if (raw.type === 'emi-calculator' || raw.type === 'fd-calculator') {
      const amount = Number(raw.defaultAmount);
      const rate = Number(raw.defaultRate);
      const tenure = Number(raw.defaultTenure);
      if (Number.isFinite(amount) && amount > 0) section.defaultAmount = amount;
      if (Number.isFinite(rate) && rate > 0) section.defaultRate = rate;
      if (Number.isFinite(tenure) && tenure > 0) section.defaultTenure = tenure;
    }
    if (raw.type === 'cta') {
      const btnLabel = clampString(raw.buttonLabel, 60);
      const btnUrl = clampString(raw.buttonUrl, 300);
      if (btnLabel) section.buttonLabel = btnLabel;
      if (btnUrl && isSafeWebUrl(btnUrl)) section.buttonUrl = btnUrl;
    }
    cleaned.push(section);
  }
  return cleaned;
}

function buildSanitizedProjectPayload(
  project: ProjectItem,
): Omit<ProjectItem, 'id'> & { id: string } {
  const id = sanitizeId(project.id || project.slug || project.title, 'proj');
  const slug = slugifyProjectName(project.slug || project.title) || id.toLowerCase();
  const title = clampString(project.title, 120) || 'Untitled Project';
  const summary = clampString(project.summary, 300);
  const details = clampString(project.details || summary, 4000) || summary;
  const category = clampString(project.category, 50) || 'Finance';
  const year = clampString(project.year, 12) || String(new Date().getFullYear());
  const number = clampString(project.number, 10) || '01';
  const imageAlt = clampString(project.imageAlt || title, 200) || title;

  const deliverables = (project.deliverables || [])
    .map((d) => clampString(d, 240))
    .filter(Boolean)
    .slice(0, 15);
  const tools = (project.tools || [])
    .map((t) => clampString(t, 60))
    .filter(Boolean)
    .slice(0, 15);

  const liveUrl = clampString(project.liveUrl, 300);
  const domainLabel = clampString(project.domainLabel, 120);
  const imageUrl = clampString(project.imageUrl, MAX_FIRESTORE_IMAGE_URL_CHARS);

  const visualScheme = ALLOWED_VISUAL_SCHEMES.includes(project.visualScheme)
    ? project.visualScheme
    : imageUrl
      ? 'photo'
      : 'ledger-schematic';

  const payload: Omit<ProjectItem, 'id'> & { id: string } = {
    id,
    slug: slug.slice(0, 120),
    number,
    title,
    category,
    year,
    summary,
    details,
    deliverables: deliverables.length > 0 ? deliverables : [summary.slice(0, 240)],
    tools,
    imageAlt,
    visualScheme,
    supportsCalculatorPreview: Boolean(project.supportsCalculatorPreview),
    pricing: sanitizePricing(project.pricing),
    sections: sanitizeSections(project.sections),
  };

  if (liveUrl && isSafeWebUrl(liveUrl)) {
    payload.liveUrl = liveUrl;
  }
  if (domainLabel) {
    payload.domainLabel = domainLabel;
  }
  if (imageUrl && isSafeAssetUrl(imageUrl)) {
    payload.imageUrl = imageUrl;
  }

  return payload;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

export interface PublicPortfolioData {
  projects: ProjectItem[];
  categories: string[];
  syncedProjectIds: string[];
  seededDefaults: boolean;
}

export async function fetchPublicPortfolio(): Promise<PublicPortfolioData> {
  let fetchedProjects: ProjectItem[] = [];
  let fetchedCategories: string[] = [...DEFAULT_CATEGORIES];
  let seededDefaults = false;

  try {
    const [projectsSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'projects'), orderBy('number', 'asc'), limit(50))),
      getDoc(doc(db, 'settings', 'portfolio')),
    ]);

    fetchedProjects = projectsSnap.docs.map((snap) => {
      const data = snap.data() as Partial<ProjectItem>;
      return {
        id: snap.id,
        slug: data.slug || snap.id,
        number: data.number || '01',
        title: data.title || 'Project',
        category: data.category || 'Finance',
        year: data.year || String(new Date().getFullYear()),
        summary: data.summary || '',
        details: data.details || data.summary || '',
        deliverables: Array.isArray(data.deliverables) ? data.deliverables : [],
        tools: Array.isArray(data.tools) ? data.tools : [],
        liveUrl: data.liveUrl || undefined,
        domainLabel: data.domainLabel || undefined,
        imageUrl: data.imageUrl || undefined,
        imageAlt: data.imageAlt || data.title || 'Project cover',
        visualScheme: data.visualScheme || (data.imageUrl ? 'photo' : 'ledger-schematic'),
        supportsCalculatorPreview: Boolean(data.supportsCalculatorPreview),
        pricing: data.pricing,
        sections: Array.isArray(data.sections) ? data.sections : [],
      };
    });

    if (settingsSnap.exists()) {
      const settingsData = settingsSnap.data() as {
        categories?: unknown;
        seededDefaults?: unknown;
      };
      if (Array.isArray(settingsData.categories)) {
        const cleanCats = settingsData.categories
          .filter((c): c is string => typeof c === 'string' && c.trim().length >= 2)
          .slice(0, 25);
        if (cleanCats.length > 0) {
          fetchedCategories = cleanCats;
        }
      }
      seededDefaults = Boolean(settingsData.seededDefaults);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (
      code === 'permission-denied' ||
      message.includes('Missing or insufficient permissions')
    ) {
      return {
        projects: [...DEFAULT_PROJECTS],
        categories: [...DEFAULT_CATEGORIES],
        syncedProjectIds: [],
        seededDefaults: false,
      };
    }
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }

  const syncedProjectIds = fetchedProjects.map((p) => p.id);
  const projects =
    fetchedProjects.length > 0 || seededDefaults ? fetchedProjects : [...DEFAULT_PROJECTS];

  return {
    projects,
    categories: fetchedCategories,
    syncedProjectIds,
    seededDefaults,
  };
}

export async function submitContactInquiry(input: ContactFormInput): Promise<void> {
  const id = sanitizeId(
    `inq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    'inq',
  );
  const payload = {
    name: clampString(input.name, 100),
    email: clampString(input.email, 160),
    phone: clampString(input.phone, 24),
    subject: clampString(input.subject, 160),
    message: clampString(input.message, 2000),
    read: false,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'inquiries', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

export async function fetchAdminInquiries(): Promise<InquiryItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100)),
    );
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        name: typeof data.name === 'string' ? data.name : '',
        email: typeof data.email === 'string' ? data.email : '',
        phone: typeof data.phone === 'string' ? data.phone : '',
        subject: typeof data.subject === 'string' ? data.subject : '',
        message: typeof data.message === 'string' ? data.message : '',
        read: Boolean(data.read),
        createdAt: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function updateInquiryReadStatus(id: string, read: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', id), { read: Boolean(read) });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
  }
}

export async function deleteInquiryDoc(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `inquiries/${id}`);
  }
}

export async function savePortfolioCategories(
  categories: string[],
  seededDefaults: boolean,
): Promise<string[]> {
  const unique = Array.from(
    new Set(categories.map((c) => clampString(c, 50)).filter((c) => c.length >= 2)),
  ).slice(0, 25);

  const safeCategories = unique.length > 0 ? unique : [...DEFAULT_CATEGORIES];

  try {
    await setDoc(doc(db, 'settings', 'portfolio'), {
      categories: safeCategories,
      seededDefaults: Boolean(seededDefaults),
      updatedAt: serverTimestamp(),
    });
    return safeCategories;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/portfolio');
  }
}

export async function syncStarterProjectsToFirestore(
  existingCategories: string[],
): Promise<PublicPortfolioData> {
  const batch = writeBatch(db);
  for (const starter of DEFAULT_PROJECTS) {
    const clean = buildSanitizedProjectPayload(starter);
    batch.set(doc(db, 'projects', clean.id), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const cleanCategories = Array.from(
    new Set(
      [...existingCategories, ...DEFAULT_CATEGORIES]
        .map((c) => clampString(c, 50))
        .filter((c) => c.length >= 2),
    ),
  ).slice(0, 25);

  batch.set(doc(db, 'settings', 'portfolio'), {
    categories: cleanCategories,
    seededDefaults: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'projects');
  }

  return fetchPublicPortfolio();
}

export async function saveProjectToFirestore(
  projectInput: Omit<ProjectItem, 'id' | 'number' | 'imageAlt' | 'visualScheme'> & {
    id?: string;
    number?: string;
    imageAlt?: string;
    visualScheme?: ProjectItem['visualScheme'];
  },
  options: {
    editingId: string | null;
    existingSyncedIds: string[];
    seededDefaults: boolean;
    currentProjects: ProjectItem[];
    categories: string[];
  },
): Promise<PublicPortfolioData> {
  const existingItem = options.editingId
    ? options.currentProjects.find((p) => p.id === options.editingId)
    : undefined;

  const nextNumber =
    projectInput.number ||
    existingItem?.number ||
    String(options.currentProjects.length + 1).padStart(2, '0');

  const projectId = options.editingId
    ? sanitizeId(options.editingId, 'proj')
    : sanitizeId(
        `${slugifyProjectName(projectInput.slug || projectInput.title) || 'project'}-${Math.random().toString(36).slice(2, 6)}`,
        'proj',
      );

  const cleanProject = buildSanitizedProjectPayload({
    ...projectInput,
    id: projectId,
    number: nextNumber,
    imageAlt: projectInput.imageAlt || `${projectInput.title} cover`,
    visualScheme: projectInput.imageUrl
      ? 'photo'
      : existingItem?.visualScheme && existingItem.visualScheme !== 'photo'
        ? existingItem.visualScheme
        : 'ledger-schematic',
  });

  // Ensure slug uniqueness among other projects
  const slugTaken = options.currentProjects.some(
    (p) => p.id !== cleanProject.id && p.slug.toLowerCase() === cleanProject.slug.toLowerCase(),
  );
  if (slugTaken) {
    throw new Error(`A project with URL /project/${cleanProject.slug} already exists.`);
  }

  const docRef = doc(db, 'projects', cleanProject.id);
  const existsInDb = options.existingSyncedIds.includes(cleanProject.id);

  // Preserve any unsynced starter projects in Firestore before flipping seededDefaults -> true
  const unsyncedOthers = !options.seededDefaults
    ? options.currentProjects.filter(
        (p) => p.id !== cleanProject.id && !options.existingSyncedIds.includes(p.id),
      )
    : [];

  const hasCategory = options.categories.some(
    (c) => c.toLowerCase() === cleanProject.category.toLowerCase(),
  );
  const nextCategories = Array.from(
    new Set(
      (hasCategory ? options.categories : [...options.categories, cleanProject.category])
        .map((c) => clampString(c, 50))
        .filter((c) => c.length >= 2),
    ),
  ).slice(0, 25);

  try {
    const batch = writeBatch(db);

    for (const starter of unsyncedOthers) {
      const cleanStarter = buildSanitizedProjectPayload(starter);
      batch.set(doc(db, 'projects', cleanStarter.id), {
        ...cleanStarter,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (existsInDb) {
      const { id: _ignoreId, ...updatableFields } = cleanProject;
      batch.update(docRef, {
        ...updatableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(docRef, {
        ...cleanProject,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'settings', 'portfolio'), {
      categories: nextCategories.length > 0 ? nextCategories : [...DEFAULT_CATEGORIES],
      seededDefaults: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      existsInDb ? OperationType.UPDATE : OperationType.CREATE,
      `projects/${cleanProject.id}`,
    );
  }

  return fetchPublicPortfolio();
}

export async function deleteProjectFromFirestore(
  id: string,
  options: {
    currentProjects: ProjectItem[];
    existingSyncedIds: string[];
    seededDefaults: boolean;
    categories: string[];
  },
): Promise<PublicPortfolioData> {
  const remaining = options.currentProjects.filter((p) => p.id !== id);
  const unsyncedRemaining = !options.seededDefaults
    ? remaining.filter((p) => !options.existingSyncedIds.includes(p.id))
    : [];
  const existsInDb = options.existingSyncedIds.includes(id);

  const safeCategories = Array.from(
    new Set(
      options.categories
        .map((c) => clampString(c, 50))
        .filter((c) => c.length >= 2),
    ),
  ).slice(0, 25);

  try {
    const batch = writeBatch(db);

    // Materialize all OTHER starter projects into Firestore so deleting 1 never wipes the rest
    for (const item of unsyncedRemaining) {
      const clean = buildSanitizedProjectPayload(item);
      batch.set(doc(db, 'projects', clean.id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (existsInDb) {
      batch.delete(doc(db, 'projects', id));
    }

    batch.set(doc(db, 'settings', 'portfolio'), {
      categories: safeCategories.length > 0 ? safeCategories : [...DEFAULT_CATEGORIES],
      seededDefaults: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${id}`);
  }
  return fetchPublicPortfolio();
}

/**
 * Compresses an uploaded cover image into a compact Data URL (<= 300 KB)
 * so it stores cleanly inside Firestore without requiring Firebase Storage.
 */
export async function compressImageForFirestore(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not decode image file.'));
      image.src = objectUrl;
    });

    const attempts: Array<{ maxDim: number; quality: number }> = [
      { maxDim: 960, quality: 0.78 },
      { maxDim: 840, quality: 0.68 },
      { maxDim: 720, quality: 0.6 },
      { maxDim: 600, quality: 0.52 },
    ];

    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Browser canvas unavailable.');
      }
      ctx.fillStyle = '#0B0B0C';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      if (dataUrl.length <= 320000) {
        return dataUrl;
      }
    }

    throw new Error('Image is too large even after compression. Please try a smaller photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
