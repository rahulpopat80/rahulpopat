import type { PageRoute, StaticPageRoute } from '../content/portfolioData';

const KNOWN_STATIC_ROUTES: readonly StaticPageRoute[] = [
  '/',
  '/about',
  '/projects',
  '/contact',
  '/login/admin',
  '/admin',
  '/admin/inquiry',
  '/admin/projects',
];

const PROJECT_SLUG_PATTERN = /^\/project\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

export function normalizeRoute(pathname: string): PageRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if ((KNOWN_STATIC_ROUTES as readonly string[]).includes(cleaned)) {
    return cleaned as StaticPageRoute;
  }
  const decoded = decodeURIComponent(cleaned).toLowerCase();
  if (PROJECT_SLUG_PATTERN.test(decoded)) {
    return decoded as `/project/${string}`;
  }
  return '/404';
}

export function getProjectSlugFromRoute(route: PageRoute): string | null {
  const match = route.match(PROJECT_SLUG_PATTERN);
  return match ? match[1] : null;
}

export function isAdminProtectedRoute(route: PageRoute): boolean {
  return route === '/admin' || route === '/admin/inquiry' || route === '/admin/projects';
}

export function getPageTitle(
  route: PageRoute,
  isAdminAuthenticated = false,
  projectTitle?: string,
): string {
  if (isAdminProtectedRoute(route) && !isAdminAuthenticated) {
    return '404 — Balance Sheet Mismatch · rahulpopat.in';
  }
  if (getProjectSlugFromRoute(route)) {
    return projectTitle ? `${projectTitle} — Rahul Popat` : 'Project — Rahul Popat';
  }
  switch (route) {
    case '/about':
      return 'About — Rahul Jashavantrai Popat';
    case '/projects':
      return 'Projects — Rahul Popat';
    case '/contact':
      return 'Contact — Rahul Popat';
    case '/login/admin':
      return 'Admin Sign In — rahulpopat.in';
    case '/admin':
    case '/admin/inquiry':
      return 'Inquiries — Admin · rahulpopat.in';
    case '/admin/projects':
      return 'Projects Manager — Admin · rahulpopat.in';
    case '/404':
      return '404 — Balance Sheet Mismatch · rahulpopat.in';
    case '/':
    default:
      return 'Rahul Popat — Senior Officer, JCOM Bank | rahulpopat.in';
  }
}
