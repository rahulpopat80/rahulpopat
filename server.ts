import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  createSession,
  extractBearerToken,
  getEnvAdminConfig,
  hashPassword,
  revokeSession,
  validateSessionToken,
  verifyAdminCredentials,
} from './server/auth.ts';
import {
  isSafeUrl,
  readStore,
  resolveSafeUploadPath,
  saveUploadedImage,
  writeStore,
} from './server/store.ts';
import type {
  PricingOption,
  ProjectItem,
  ProjectPricing,
  ProjectSection,
  ProjectSectionType,
  ProjectSpecRow,
} from './src/content/portfolioData.ts';
import { slugifyProjectName } from './src/utils/portfolioLogic.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_SECTION_TYPES = new Set<ProjectSectionType>([
  'description',
  'highlights',
  'specs',
  'emi-calculator',
  'fd-calculator',
  'cta',
]);

interface AuthenticatedRequest extends Request {
  adminUsername?: string;
  sessionToken?: string;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  const session = validateSessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.adminUsername = session.username;
  req.sessionToken = token;
  next();
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function sanitizeStringArray(value: unknown, maxItems = 12, maxLen = 160): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => sanitizeString(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizePricing(raw: unknown): ProjectPricing {
  if (!raw || typeof raw !== 'object') {
    return { enabled: false, mode: 'single' };
  }
  const obj = raw as Record<string, unknown>;
  const enabled = Boolean(obj.enabled);
  const mode = obj.mode === 'selection' ? 'selection' : 'single';

  if (!enabled) {
    return { enabled: false, mode };
  }

  if (mode === 'single') {
    const amount = sanitizeNumber(obj.amount, 0, 100000000, 0);
    const label = sanitizeString(obj.label, 60) || undefined;
    return { enabled: true, mode: 'single', amount, label };
  }

  const rawOptions = Array.isArray(obj.options) ? obj.options : [];
  const options: PricingOption[] = rawOptions
    .slice(0, 8)
    .map((entry, idx) => {
      const o = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
      const name = sanitizeString(o.name, 80);
      const price = sanitizeNumber(o.price, 0, 100000000, 0);
      const note = sanitizeString(o.note, 140) || undefined;
      return {
        id: sanitizeString(o.id, 48) || `opt-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
        name,
        price,
        note,
      };
    })
    .filter((o) => o.name.length > 0);

  return {
    enabled: true,
    mode: 'selection',
    label: sanitizeString(obj.label, 60) || undefined,
    options,
  };
}

function sanitizeSections(raw: unknown): { sections: ProjectSection[] } | { error: string } {
  if (!Array.isArray(raw)) {
    return { sections: [] };
  }

  const sections: ProjectSection[] = [];
  for (const entry of raw.slice(0, 16)) {
    if (!entry || typeof entry !== 'object') continue;
    const s = entry as Record<string, unknown>;
    const type = sanitizeString(s.type, 32) as ProjectSectionType;
    if (!ALLOWED_SECTION_TYPES.has(type)) continue;

    const id = sanitizeString(s.id, 60) || `sec-${crypto.randomUUID().slice(0, 8)}`;
    const title = sanitizeString(s.title, 120) || 'Section';

    if (type === 'description') {
      sections.push({
        id,
        type,
        title,
        content: sanitizeString(s.content, 4000),
      });
    } else if (type === 'highlights') {
      sections.push({
        id,
        type,
        title,
        items: sanitizeStringArray(s.items, 16, 200),
      });
    } else if (type === 'specs') {
      const rawSpecs = Array.isArray(s.specs) ? s.specs : [];
      const specs: ProjectSpecRow[] = rawSpecs
        .slice(0, 16)
        .map((row) => {
          const r = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>;
          return {
            label: sanitizeString(r.label, 80),
            value: sanitizeString(r.value, 200),
          };
        })
        .filter((r) => r.label.length > 0 && r.value.length > 0);
      sections.push({ id, type, title, specs });
    } else if (type === 'emi-calculator') {
      sections.push({
        id,
        type,
        title,
        defaultAmount: sanitizeNumber(s.defaultAmount, 10000, 100000000, 1000000),
        defaultRate: sanitizeNumber(s.defaultRate, 0.5, 36, 9),
        defaultTenure: sanitizeNumber(s.defaultTenure, 3, 360, 60),
      });
    } else if (type === 'fd-calculator') {
      sections.push({
        id,
        type,
        title,
        defaultAmount: sanitizeNumber(s.defaultAmount, 1000, 100000000, 500000),
        defaultRate: sanitizeNumber(s.defaultRate, 0.5, 25, 7.25),
        defaultTenure: sanitizeNumber(s.defaultTenure, 1, 30, 3),
      });
    } else if (type === 'cta') {
      const buttonUrl = sanitizeString(s.buttonUrl, 300);
      if (buttonUrl && !isSafeUrl(buttonUrl)) {
        return { error: 'Section links must use http:// or https://.' };
      }
      sections.push({
        id,
        type,
        title,
        content: sanitizeString(s.content, 1000),
        buttonLabel: sanitizeString(s.buttonLabel, 60) || undefined,
        buttonUrl: buttonUrl || undefined,
      });
    }
  }

  return { sections };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '7mb' }));

  // Serve validated uploaded project images safely
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    const filePath = resolveSafeUploadPath(filename);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath);
  });

  // Public: Fetch all portfolio projects & categories
  app.get('/api/projects', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ projects: store.projects, categories: store.categories });
  });

  // Public: Submit contact inquiry
  app.post('/api/inquiries', (req: Request, res: Response) => {
    const name = sanitizeString(req.body?.name, 100);
    const email = sanitizeString(req.body?.email, 160);
    const subject = sanitizeString(req.body?.subject, 160);
    const message = sanitizeString(req.body?.message, 2500);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (subject.length < 3) {
      res.status(400).json({ error: 'Please include a subject.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Please write a message of at least 10 characters.' });
      return;
    }

    const store = readStore();
    const record = {
      id: crypto.randomUUID(),
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    };
    store.inquiries.unshift(record);
    writeStore(store);

    res.status(201).json({ inquiry: record });
  });

  // Admin: Status check
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const store = readStore();
    const envConfigured = Boolean(getEnvAdminConfig());
    const configured = envConfigured || Boolean(store.adminCredential);
    const token = extractBearerToken(req.headers.authorization);
    const session = validateSessionToken(token);

    res.json({
      configured,
      authenticated: Boolean(session),
      username: session?.username ?? null,
    });
  });

  // Admin: One-time first-run credential setup
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const store = readStore();
    if (getEnvAdminConfig() || store.adminCredential) {
      res.status(409).json({ error: 'Admin access is already configured. Please sign in.' });
      return;
    }

    const username = sanitizeString(req.body?.username, 60);
    const password = sanitizeString(req.body?.password, 120);

    if (username.length < 2 || password.length < 4) {
      res.status(400).json({
        error: 'Username must be at least 2 characters and password at least 4 characters.',
      });
      return;
    }

    const { salt, passwordHash } = hashPassword(password);
    store.adminCredential = {
      username,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    writeStore(store);

    const token = createSession(username);
    res.status(201).json({ token, username });
  });

  // Admin: Sign in
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const store = readStore();
    const configured = Boolean(getEnvAdminConfig()) || Boolean(store.adminCredential);
    if (!configured) {
      res.status(400).json({ error: 'Please complete first-time admin setup.' });
      return;
    }

    const username = sanitizeString(req.body?.username, 60);
    const password = sanitizeString(req.body?.password, 120);

    if (!verifyAdminCredentials(username, password, store.adminCredential)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const token = createSession(username);
    res.json({ token, username });
  });

  // Admin: Sign out
  app.post('/api/admin/logout', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    revokeSession(req.sessionToken);
    res.json({ ok: true });
  });

  // Admin: List inquiries
  app.get('/api/admin/inquiries', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    res.json({ inquiries: store.inquiries });
  });

  // Admin: Mark inquiry read/unread
  app.patch('/api/admin/inquiries/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const store = readStore();
    const target = store.inquiries.find((item) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    if (typeof req.body?.read === 'boolean') {
      target.read = req.body.read;
    }
    writeStore(store);
    res.json({ inquiry: target });
  });

  // Admin: Delete inquiry
  app.delete('/api/admin/inquiries/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const store = readStore();
    const next = store.inquiries.filter((item) => item.id !== id);
    if (next.length === store.inquiries.length) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    store.inquiries = next;
    writeStore(store);
    res.json({ ok: true });
  });

  // Admin: Manage custom project categories
  app.post('/api/admin/categories', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const name = sanitizeString(req.body?.name, 40);
    if (name.length < 2) {
      res.status(400).json({ error: 'Category name must be at least 2 characters.' });
      return;
    }
    const store = readStore();
    const exists = store.categories.some((c) => c.toLowerCase() === name.toLowerCase());
    if (!exists) {
      store.categories.push(name);
      writeStore(store);
    }
    res.status(201).json({ categories: store.categories });
  });

  app.delete('/api/admin/categories/:name', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const target = decodeURIComponent(String(req.params.name || '')).trim();
    const store = readStore();
    const inUse = store.projects.some((p) => p.category.toLowerCase() === target.toLowerCase());
    if (inUse) {
      res.status(400).json({ error: 'Cannot remove a category still assigned to a project.' });
      return;
    }
    if (store.categories.length <= 1) {
      res.status(400).json({ error: 'At least one category must remain.' });
      return;
    }
    store.categories = store.categories.filter((c) => c.toLowerCase() !== target.toLowerCase());
    writeStore(store);
    res.json({ categories: store.categories });
  });

  // Admin: Upload project image
  app.post('/api/admin/upload', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const result = saveUploadedImage(dataUrl);
    if ('error' in result) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json(result);
  });

  // Admin: Create project
  app.post('/api/admin/projects', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const title = sanitizeString(req.body?.title, 120);
    const rawSlug = sanitizeString(req.body?.slug, 80);
    const category = sanitizeString(req.body?.category, 40);
    const year = sanitizeString(req.body?.year, 20) || String(new Date().getFullYear());
    const summary = sanitizeString(req.body?.summary, 400);
    const details = sanitizeString(req.body?.details, 3000) || summary;
    const liveUrl = sanitizeString(req.body?.liveUrl, 300);
    const domainLabel = sanitizeString(req.body?.domainLabel, 120);
    const imageUrl = sanitizeString(req.body?.imageUrl, 300);
    const deliverables = sanitizeStringArray(req.body?.deliverables);
    const tools = sanitizeStringArray(req.body?.tools);
    const pricing = sanitizePricing(req.body?.pricing);
    const sectionsResult = sanitizeSections(req.body?.sections);

    if (title.length < 2) {
      res.status(400).json({ error: 'Project title is required.' });
      return;
    }
    if (category.length < 2) {
      res.status(400).json({ error: 'Choose or add a category.' });
      return;
    }
    if (summary.length < 6) {
      res.status(400).json({ error: 'Please enter a short summary.' });
      return;
    }
    if (!isSafeUrl(liveUrl) || !isSafeUrl(imageUrl)) {
      res.status(400).json({ error: 'Links and image paths must use http://, https://, or uploaded paths.' });
      return;
    }
    if ('error' in sectionsResult) {
      res.status(400).json({ error: sectionsResult.error });
      return;
    }

    const store = readStore();
    const baseSlug = slugifyProjectName(rawSlug || title);
    if (!baseSlug) {
      res.status(400).json({ error: 'Please enter a valid project URL name (letters, numbers, hyphens).' });
      return;
    }

    let finalSlug = baseSlug;
    if (rawSlug) {
      if (store.projects.some((p) => p.slug === finalSlug)) {
        res.status(409).json({ error: `A project with URL /project/${finalSlug} already exists.` });
        return;
      }
    } else {
      let suffix = 2;
      while (store.projects.some((p) => p.slug === finalSlug)) {
        finalSlug = `${baseSlug}-${suffix++}`;
      }
    }

    if (!store.categories.some((c) => c.toLowerCase() === category.toLowerCase())) {
      store.categories.push(category);
    }

    const hasEmiSection = sectionsResult.sections.some((s) => s.type === 'emi-calculator');
    const nextNumber = String(store.projects.length + 1).padStart(2, '0');
    const newProject: ProjectItem = {
      id: `${finalSlug}-${crypto.randomUUID().slice(0, 6)}`,
      slug: finalSlug,
      number: nextNumber,
      title,
      category,
      year,
      summary,
      details,
      deliverables: deliverables.length > 0 ? deliverables : [summary],
      tools: tools.length > 0 ? tools : [category],
      liveUrl: liveUrl || undefined,
      domainLabel: domainLabel || (liveUrl ? liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : undefined),
      imageUrl: imageUrl || undefined,
      imageAlt: title,
      visualScheme: imageUrl ? 'photo' : category === 'Finance' ? 'deposit-ladder' : 'ledger-schematic',
      supportsCalculatorPreview: hasEmiSection || Boolean(req.body?.supportsCalculatorPreview),
      pricing,
      sections: sectionsResult.sections,
    };

    store.projects.push(newProject);
    writeStore(store);
    res.status(201).json({
      project: newProject,
      projects: store.projects,
      categories: store.categories,
    });
  });

  // Admin: Update project
  app.put('/api/admin/projects/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const store = readStore();
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const title = sanitizeString(req.body?.title, 120);
    const rawSlug = sanitizeString(req.body?.slug, 80);
    const category = sanitizeString(req.body?.category, 40);
    const year = sanitizeString(req.body?.year, 20) || store.projects[idx].year;
    const summary = sanitizeString(req.body?.summary, 400);
    const details = sanitizeString(req.body?.details, 3000) || summary;
    const liveUrl = sanitizeString(req.body?.liveUrl, 300);
    const domainLabel = sanitizeString(req.body?.domainLabel, 120);
    const imageUrl = sanitizeString(req.body?.imageUrl, 300);
    const deliverables = sanitizeStringArray(req.body?.deliverables);
    const tools = sanitizeStringArray(req.body?.tools);
    const pricing = sanitizePricing(req.body?.pricing);
    const sectionsResult = sanitizeSections(req.body?.sections);

    if (title.length < 2) {
      res.status(400).json({ error: 'Project title is required.' });
      return;
    }
    if (category.length < 2) {
      res.status(400).json({ error: 'Choose or add a category.' });
      return;
    }
    if (summary.length < 6) {
      res.status(400).json({ error: 'Please enter a short summary.' });
      return;
    }
    if (!isSafeUrl(liveUrl) || !isSafeUrl(imageUrl)) {
      res.status(400).json({ error: 'Links and image paths must use http://, https://, or uploaded paths.' });
      return;
    }
    if ('error' in sectionsResult) {
      res.status(400).json({ error: sectionsResult.error });
      return;
    }

    const finalSlug = slugifyProjectName(rawSlug || store.projects[idx].slug || title);
    if (!finalSlug) {
      res.status(400).json({ error: 'Please enter a valid project URL name.' });
      return;
    }
    if (store.projects.some((p, i) => i !== idx && p.slug === finalSlug)) {
      res.status(409).json({ error: `Another project already uses /project/${finalSlug}.` });
      return;
    }

    if (!store.categories.some((c) => c.toLowerCase() === category.toLowerCase())) {
      store.categories.push(category);
    }

    const hasEmiSection = sectionsResult.sections.some((s) => s.type === 'emi-calculator');
    const updated: ProjectItem = {
      ...store.projects[idx],
      slug: finalSlug,
      title,
      category,
      year,
      summary,
      details,
      deliverables: deliverables.length > 0 ? deliverables : [summary],
      tools: tools.length > 0 ? tools : [category],
      liveUrl: liveUrl || undefined,
      domainLabel: domainLabel || (liveUrl ? liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : undefined),
      imageUrl: imageUrl || undefined,
      imageAlt: title,
      visualScheme: imageUrl ? 'photo' : category === 'Finance' ? 'deposit-ladder' : 'ledger-schematic',
      supportsCalculatorPreview: hasEmiSection || Boolean(req.body?.supportsCalculatorPreview),
      pricing,
      sections: sectionsResult.sections,
    };

    store.projects[idx] = updated;
    writeStore(store);
    res.json({ project: updated, projects: store.projects, categories: store.categories });
  });

  // Admin: Delete project
  app.delete('/api/admin/projects/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const store = readStore();
    const filtered = store.projects.filter((p) => p.id !== id);
    if (filtered.length === store.projects.length) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    store.projects = filtered.map((proj, index) => ({
      ...proj,
      number: String(index + 1).padStart(2, '0'),
    }));
    writeStore(store);
    res.json({ projects: store.projects, categories: store.categories });
  });

  // Mount Vite middleware in dev or static dist in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
