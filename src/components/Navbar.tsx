import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PROFILE, type PageRoute } from '../content/portfolioData';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
}

const NAV_ITEMS: { label: string; route: PageRoute }[] = [
  { label: 'Home', route: '/' },
  { label: 'About', route: '/about' },
  { label: 'Projects', route: '/projects' },
  { label: 'Contact', route: '/contact' },
];

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: PageRoute) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#222226] bg-[#0B0B0C]">
      <div className="mx-auto flex h-16 max-w-[1520px] items-center justify-between gap-8 px-6 sm:px-8 lg:px-12 xl:px-16">
        {/* Zone 1: Single wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          {PROFILE.shortName}
        </a>

        {/* Zone 2: 4 dedicated page navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentRoute === item.route ||
              (item.route === '/projects' && currentRoute.startsWith('/project/'));
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => handleLinkClick(e, item.route)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 transition-colors duration-200 whitespace-nowrap shrink-0 ${
                  isActive ? 'font-medium text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-white"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary link on desktop + animated monochrome menu toggle on mobile */}
        <div className="flex items-center shrink-0">
          <a
            href={PROFILE.financeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-semibold text-[#0B0B0C] transition-colors duration-200 hover:bg-[#E4E4E7] whitespace-nowrap shrink-0"
          >
            <span>{PROFILE.financeTitle}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="relative inline-flex md:hidden h-11 w-11 items-center justify-center rounded-md border border-[#27272A] text-white hover:bg-[#18181B] transition-colors duration-200"
          >
            <span className="sr-only">{mobileOpen ? 'Close menu' : 'Open menu'}</span>
            <span className="relative flex h-4 w-5 flex-col items-center justify-center">
              <motion.span
                aria-hidden="true"
                animate={
                  mobileOpen
                    ? { rotate: 45, y: 0, width: 18 }
                    : { rotate: 0, y: -4, width: 18 }
                }
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-[1.5px] rounded-full bg-white"
              />
              <motion.span
                aria-hidden="true"
                animate={
                  mobileOpen
                    ? { opacity: 0, scaleX: 0 }
                    : { opacity: 1, scaleX: 1, width: 13 }
                }
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0.5 h-[1.5px] rounded-full bg-[#A1A1AA]"
              />
              <motion.span
                aria-hidden="true"
                animate={
                  mobileOpen
                    ? { rotate: -45, y: 0, width: 18 }
                    : { rotate: 0, y: 4, width: 18 }
                }
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-[1.5px] rounded-full bg-white"
              />
            </span>
          </button>
        </div>
      </div>

      {/* Smooth animated mobile menu drawer */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden border-t border-[#222226] bg-[#0B0B0C] px-6 py-5"
          >
            <div className="flex flex-col">
              {NAV_ITEMS.map((item, idx) => {
                const isActive =
              currentRoute === item.route ||
              (item.route === '/projects' && currentRoute.startsWith('/project/'));
                return (
                  <motion.a
                    key={item.route}
                    href={item.route}
                    onClick={(e) => handleLinkClick(e, item.route)}
                    aria-current={isActive ? 'page' : undefined}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: idx * 0.04,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`py-3.5 text-base border-b border-[#1D1D20] last:border-b-0 transition-colors ${
                      isActive ? 'font-semibold text-white' : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </motion.a>
                );
              })}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.22, delay: 0.16 }}
                className="pt-4"
              >
                <a
                  href={PROFILE.financeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-white px-4 py-3 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] transition-colors"
                >
                  <span>{PROFILE.financeTitle}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </motion.div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
