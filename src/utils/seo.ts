import type { PageRoute, ProjectItem } from '../content/portfolioData';
import { getPageTitle, getProjectSlugFromRoute, isAdminProtectedRoute } from './router';

export interface RouteSeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: 'index,follow' | 'noindex,nofollow';
}

const SITE_ORIGIN = 'https://rahulpopat.in';

const DEFAULT_DESCRIPTION =
  'Official website of Rahul Popat (Rahul Jashavantrai Popat) — Senior Officer at JCOM Bank, Junagadh, 3rd Rank in BBA in Gujarat & creator of Rahul Popat Finance.';

export function getRouteSeoMetadata(
  route: PageRoute,
  isAdminAuthenticated = false,
  project?: Pick<ProjectItem, 'slug' | 'title' | 'summary'> | null,
): RouteSeoMetadata {
  const title = getPageTitle(route, isAdminAuthenticated, project?.title);

  if (
    route === '/404' ||
    route === '/login/admin' ||
    isAdminProtectedRoute(route)
  ) {
    return {
      title,
      description: DEFAULT_DESCRIPTION,
      canonicalUrl: `${SITE_ORIGIN}/`,
      robots: 'noindex,nofollow',
    };
  }

  const projectSlug = getProjectSlugFromRoute(route);
  if (projectSlug && project) {
    return {
      title: `${project.title} — Rahul Popat | rahulpopat.in`,
      description: project.summary || DEFAULT_DESCRIPTION,
      canonicalUrl: `${SITE_ORIGIN}/project/${project.slug}`,
      robots: 'index,follow',
    };
  }

  switch (route) {
    case '/about':
      return {
        title: 'About Rahul Jashavantrai Popat — JCOM Bank Senior Officer | rahulpopat.in',
        description:
          'Biography of Rahul Jashavantrai Popat (Rahul Popat), Senior Officer at The Junagadh Commercial Co-Operative Bank Limited (JCOM Bank), 3rd Rank in BBA in Gujarat awarded by Rajyapal Shri Acharya Devvrat.',
        canonicalUrl: `${SITE_ORIGIN}/about`,
        robots: 'index,follow',
      };
    case '/projects':
      return {
        title: 'Projects — Rahul Popat | Rahul Popat Finance & Excel Tools',
        description:
          'Explore projects by Rahul Popat including Rahul Popat Finance, co-operative banking credit appraisal workbooks, branch MIS sheets, and deposit planners.',
        canonicalUrl: `${SITE_ORIGIN}/projects`,
        robots: 'index,follow',
      };
    case '/contact':
      return {
        title: 'Contact Rahul Popat — Senior Officer, JCOM Bank | rahulpopat.in',
        description:
          'Get in touch with Rahul Jashavantrai Popat (Senior Officer at JCOM Bank, Junagadh, Gujarat) for banking, Excel, or personal finance inquiries.',
        canonicalUrl: `${SITE_ORIGIN}/contact`,
        robots: 'index,follow',
      };
    case '/':
    default:
      return {
        title: 'Rahul Popat — Senior Officer, JCOM Bank | rahulpopat.in',
        description: DEFAULT_DESCRIPTION,
        canonicalUrl: `${SITE_ORIGIN}/`,
        robots: 'index,follow',
      };
  }
}

function upsertMetaTag(attrName: 'name' | 'property', attrValue: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyRouteSeoMetadata(meta: RouteSeoMetadata): void {
  if (typeof document === 'undefined') return;
  document.title = meta.title;
  upsertCanonicalLink(meta.canonicalUrl);
  upsertMetaTag('name', 'robots', meta.robots);
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
}
