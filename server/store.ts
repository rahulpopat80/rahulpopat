import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { ProjectItem } from '../src/content/portfolioData.ts';
import { DEFAULT_CATEGORIES, PROJECTS as DEFAULT_PROJECTS } from '../src/content/portfolioData.ts';
import { slugifyProjectName } from '../src/utils/portfolioLogic.ts';

export interface AdminCredentialRecord {
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface StoreData {
  adminCredential: AdminCredentialRecord | null;
  categories: string[];
  projects: ProjectItem[];
  inquiries: InquiryRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function getInitialStore(): StoreData {
  return {
    adminCredential: null,
    categories: [...DEFAULT_CATEGORIES],
    projects: DEFAULT_PROJECTS.map((item) => ({ ...item })),
    inquiries: [],
  };
}

function normalizeStoredProjects(projects: ProjectItem[]): ProjectItem[] {
  const seenSlugs = new Set<string>();
  return projects.map((project, index) => {
    let baseSlug = slugifyProjectName(project.slug || project.title || project.id || `project-${index + 1}`);
    if (!baseSlug) baseSlug = `project-${index + 1}`;
    let candidate = baseSlug;
    let suffix = 2;
    while (seenSlugs.has(candidate)) {
      candidate = `${baseSlug}-${suffix++}`;
    }
    seenSlugs.add(candidate);
    return {
      ...project,
      slug: candidate,
    };
  });
}

export function readStore(): StoreData {
  ensureDirectories();
  if (!fs.existsSync(STORE_PATH)) {
    const initial = getInitialStore();
    writeStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const projects = normalizeStoredProjects(
      Array.isArray(parsed.projects) ? parsed.projects : getInitialStore().projects,
    );
    const categoriesSet = new Set<string>(
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
        : [...DEFAULT_CATEGORIES],
    );
    for (const p of projects) {
      if (p.category) categoriesSet.add(p.category);
    }
    return {
      adminCredential: parsed.adminCredential ?? null,
      categories: Array.from(categoriesSet),
      projects,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    };
  } catch {
    const fallback = getInitialStore();
    writeStore(fallback);
    return fallback;
  }
}

export function writeStore(data: StoreData): void {
  ensureDirectories();
  const tempPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function isSafeUrl(url: string | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function saveUploadedImage(dataUrl: string): { imageUrl: string } | { error: string } {
  ensureDirectories();
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return { error: 'Please upload a valid JPG, PNG, or WebP image.' };
  }

  const mime = match[1];
  const base64Body = match[2];
  const buffer = Buffer.from(base64Body, 'base64');

  const MAX_BYTES = 4 * 1024 * 1024;
  if (buffer.length === 0 || buffer.length > MAX_BYTES) {
    return { error: 'Image must be under 4 MB.' };
  }

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (mime === 'image/jpeg' && !isJpeg) ||
    (mime === 'image/png' && !isPng) ||
    (mime === 'image/webp' && !isWebp)
  ) {
    return { error: 'File contents do not match the declared image format.' };
  }

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const filename = `${crypto.randomUUID()}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);

  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return { error: 'Invalid upload destination.' };
  }

  fs.writeFileSync(resolved, buffer);
  return { imageUrl: `/uploads/${filename}` };
}

export function resolveSafeUploadPath(filename: string): string | null {
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(filename)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}
