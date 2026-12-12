import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  DEFAULT_CATEGORIES,
  PROJECTS as DEFAULT_PROJECTS,
  type PageRoute,
  type ProjectItem,
} from './content/portfolioData';
import { AboutPage } from './pages/AboutPage';
import { AdminInquiryPage } from './pages/AdminInquiryPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminProjectsPage } from './pages/AdminProjectsPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ProjectsPage } from './pages/ProjectsPage';
import {
  getPageTitle,
  getProjectSlugFromRoute,
  isAdminProtectedRoute,
  normalizeRoute,
} from './utils/router';

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() =>
    normalizeRoute(typeof window !== 'undefined' ? window.location.pathname : '/'),
  );
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [categories, setCategories] = useState<string[]>([...DEFAULT_CATEGORIES]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);

  // Hold admin Bearer token strictly in memory (never in localStorage or sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);

  const navigate = useCallback((nextRoute: PageRoute) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== nextRoute) {
        window.history.pushState({}, '', nextRoute);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/projects')
      .then((res) =>
        res.ok && res.headers.get('content-type')?.includes('application/json') ? res.json() : null,
      )
      .then((data: { projects?: ProjectItem[]; categories?: string[] } | null) => {
        if (!cancelled && data) {
          if (Array.isArray(data.projects)) {
            setProjects(data.projects);
          }
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            setCategories(data.categories);
          }
        }
      })
      .catch(() => {
        // Retain initial bundled projects if offline
      })
      .finally(() => {
        if (!cancelled) setProjectsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const projectSlug = getProjectSlugFromRoute(route);
  const activeProject = useMemo(
    () => (projectSlug ? projects.find((p) => p.slug === projectSlug) ?? null : null),
    [projectSlug, projects],
  );

  const isAuthenticated = Boolean(adminToken && adminUsername);
  const isMissingProject = Boolean(projectSlug && projectsLoaded && !activeProject);

  const effectiveRoute: PageRoute =
    isAdminProtectedRoute(route) && !isAuthenticated
      ? '/404'
      : isMissingProject
        ? '/404'
        : route === '/admin' && isAuthenticated
          ? '/admin/inquiry'
          : route;

  useEffect(() => {
    document.title = getPageTitle(effectiveRoute, isAuthenticated, activeProject?.title);
  }, [effectiveRoute, isAuthenticated, activeProject?.title]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleLoginSuccess = useCallback((token: string, username: string) => {
    setAdminToken(token);
    setAdminUsername(username);
  }, []);

  const handleSignOut = useCallback(async () => {
    const currentToken = adminToken;
    setAdminToken(null);
    setAdminUsername(null);
    if (currentToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      } catch {
        // Session cleared client-side regardless
      }
    }
    navigate('/login/admin');
  }, [adminToken, navigate]);

  const handleUnauthorized = useCallback(() => {
    setAdminToken(null);
    setAdminUsername(null);
  }, []);

  const handleProjectsChange = useCallback(
    (nextProjects: ProjectItem[], nextCategories?: string[]) => {
      setProjects(nextProjects);
      if (nextCategories && nextCategories.length > 0) {
        setCategories(nextCategories);
      }
    },
    [],
  );

  return (
    <div
      className="min-h-screen flex flex-col bg-[#0B0B0C] text-white"
      data-route={effectiveRoute}
    >
      <Navbar currentRoute={effectiveRoute} onNavigate={navigate} />

      <main className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={effectiveRoute}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex-1 flex flex-col"
          >
            {effectiveRoute === '/' && <HomePage onNavigate={navigate} />}
            {effectiveRoute === '/about' && <AboutPage onNavigate={navigate} />}
            {effectiveRoute === '/projects' && (
              <ProjectsPage
                projects={projects}
                categories={categories}
                onNavigate={navigate}
              />
            )}
            {projectSlug && activeProject && effectiveRoute !== '/404' && (
              <ProjectDetailPage
                project={activeProject}
                allProjects={projects}
                onNavigate={navigate}
              />
            )}
            {effectiveRoute === '/contact' && <ContactPage />}
            {effectiveRoute === '/login/admin' && (
              <AdminLoginPage
                isAuthenticated={isAuthenticated}
                onLoginSuccess={handleLoginSuccess}
                onNavigate={navigate}
              />
            )}
            {effectiveRoute === '/admin/inquiry' && adminToken && adminUsername && (
              <AdminInquiryPage
                token={adminToken}
                username={adminUsername}
                onNavigate={navigate}
                onSignOut={handleSignOut}
                onUnauthorized={handleUnauthorized}
              />
            )}
            {effectiveRoute === '/admin/projects' && adminToken && adminUsername && (
              <AdminProjectsPage
                token={adminToken}
                username={adminUsername}
                projects={projects}
                categories={categories}
                onProjectsChange={handleProjectsChange}
                onNavigate={navigate}
                onSignOut={handleSignOut}
                onUnauthorized={handleUnauthorized}
              />
            )}
            {effectiveRoute === '/404' && <NotFoundPage onNavigate={navigate} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
