import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  DEFAULT_CATEGORIES,
  PROJECTS as DEFAULT_PROJECTS,
  type PageRoute,
  type ProjectItem,
} from './content/portfolioData';
import { auth, checkIsAdminUser } from './firebase';
import { fetchPublicPortfolio, type PublicPortfolioData } from './services/portfolioFirestore';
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
  getProjectSlugFromRoute,
  isAdminProtectedRoute,
  normalizeRoute,
} from './utils/router';
import { applyRouteSeoMetadata, getRouteSeoMetadata } from './utils/seo';

export default function App() {
  const [route, setRoute] = useState<PageRoute>(() =>
    normalizeRoute(typeof window !== 'undefined' ? window.location.pathname : '/'),
  );
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [categories, setCategories] = useState<string[]>([...DEFAULT_CATEGORIES]);
  const [syncedProjectIds, setSyncedProjectIds] = useState<string[]>([]);
  const [seededDefaults, setSeededDefaults] = useState(false);
  const [projectsLoaded, setProjectsLoaded] = useState(false);

  // Firebase Auth state & Admin verification gate
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  const navigate = useCallback((nextRoute: PageRoute) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== nextRoute) {
        window.history.pushState({}, '', nextRoute);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const applyPortfolioData = useCallback((data: PublicPortfolioData) => {
    setProjects(data.projects);
    setCategories(data.categories);
    setSyncedProjectIds(data.syncedProjectIds);
    setSeededDefaults(data.seededDefaults);
  }, []);

  // Subscribe to Firebase Auth state once
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);
      if (user) {
        const allowed = await checkIsAdminUser(user);
        if (active) {
          setIsAdminAuthenticated(allowed);
          setAuthReady(true);
        }
      } else {
        setIsAdminAuthenticated(false);
        setAuthReady(true);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // One-time Firestore read for public projects & categories
  useEffect(() => {
    let cancelled = false;
    fetchPublicPortfolio()
      .then((data) => {
        if (!cancelled) {
          applyPortfolioData(data);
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
  }, [applyPortfolioData]);

  const projectSlug = getProjectSlugFromRoute(route);
  const activeProject = useMemo(
    () => (projectSlug ? projects.find((p) => p.slug === projectSlug) ?? null : null),
    [projectSlug, projects],
  );

  const isMissingProject = Boolean(projectSlug && projectsLoaded && !activeProject);
  const adminWaitingAuth = isAdminProtectedRoute(route) && !authReady;

  const effectiveRoute: PageRoute = adminWaitingAuth
    ? route
    : isAdminProtectedRoute(route) && !isAdminAuthenticated
      ? '/404'
      : isMissingProject
        ? '/404'
        : route === '/admin' && isAdminAuthenticated
          ? '/admin/inquiry'
          : route;

  useEffect(() => {
    applyRouteSeoMetadata(
      getRouteSeoMetadata(effectiveRoute, isAdminAuthenticated, activeProject),
    );
  }, [effectiveRoute, isAdminAuthenticated, activeProject]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Clear local admin state regardless
    }
    setIsAdminAuthenticated(false);
    setAuthUser(null);
    navigate('/login/admin');
  }, [navigate]);

  const adminLabel = authUser?.displayName || authUser?.email || 'Admin';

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
            {adminWaitingAuth ? (
              <section className="flex-1 flex items-center justify-center bg-[#0B0B0C] py-20">
                <p className="text-sm text-[#71717A]">Verifying access…</p>
              </section>
            ) : (
              <>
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
                    authReady={authReady}
                    authUser={authUser}
                    isAdminAuthenticated={isAdminAuthenticated}
                    onSignOut={handleSignOut}
                    onNavigate={navigate}
                  />
                )}
                {effectiveRoute === '/admin/inquiry' && isAdminAuthenticated && (
                  <AdminInquiryPage
                    username={adminLabel}
                    onNavigate={navigate}
                    onSignOut={handleSignOut}
                  />
                )}
                {effectiveRoute === '/admin/projects' && isAdminAuthenticated && (
                  <AdminProjectsPage
                    username={adminLabel}
                    projects={projects}
                    categories={categories}
                    syncedProjectIds={syncedProjectIds}
                    seededDefaults={seededDefaults}
                    onPortfolioSynced={applyPortfolioData}
                    onCategoriesUpdated={setCategories}
                    onNavigate={navigate}
                    onSignOut={handleSignOut}
                  />
                )}
                {effectiveRoute === '/404' && <NotFoundPage onNavigate={navigate} />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
