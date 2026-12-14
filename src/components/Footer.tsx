import { useState } from 'react';
import { PROFILE, SOCIAL_LINKS, type PageRoute, type SocialLinkItem } from '../content/portfolioData';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
}

const TILE_TILT_CLASSES = [
  '-rotate-3',
  'rotate-2',
  '-rotate-1',
  'rotate-3',
  '-rotate-2',
] as const;

function SocialBrandIcon({ id }: { id: SocialLinkItem['id'] }) {
  switch (id) {
    case 'email':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-[22px] sm:w-[22px]" fill="none" aria-hidden="true">
          <rect
            x="3"
            y="5"
            width="18"
            height="14"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <path
            d="M4.2 6.8L12 12.6L19.8 6.8"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-[22px] sm:w-[22px]" fill="none" aria-hidden="true">
          <rect
            x="3.5"
            y="3.5"
            width="17"
            height="17"
            rx="5"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="17.2" cy="6.8" r="1.15" fill="currentColor" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-[22px] sm:w-[22px]" fill="none" aria-hidden="true">
          <rect
            x="2.5"
            y="5.2"
            width="19"
            height="13.6"
            rx="4.2"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <path d="M10.2 9.2L15.4 12L10.2 14.8V9.2Z" fill="currentColor" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-[22px] sm:w-[22px]" fill="currentColor" aria-hidden="true">
          <path d="M13.6 21V12.8H16.4L16.85 9.55H13.6V7.5C13.6 6.56 13.87 5.92 15.22 5.92H17V3.02C16.69 2.98 15.63 2.88 14.41 2.88C11.85 2.88 10.1 4.44 10.1 7.31V9.55H7.25V12.8H10.1V21H13.6Z" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-[22px] sm:w-[22px]" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12C2.5 16.2 5.22 19.76 8.99 21.02C9.47 21.11 9.64 20.81 9.64 20.56C9.64 20.33 9.63 19.57 9.63 18.77C6.99 19.34 6.43 17.65 6.43 17.65C6 16.55 5.38 16.26 5.38 16.26C4.52 15.67 5.44 15.68 5.44 15.68C6.39 15.75 6.89 16.66 6.89 16.66C7.74 18.11 9.11 17.69 9.66 17.45C9.74 16.84 9.99 16.42 10.26 16.18C8.15 15.94 5.93 15.13 5.93 11.49C5.93 10.45 6.3 9.61 6.91 8.94C6.81 8.7 6.48 7.73 7 6.42C7 6.42 7.8 6.16 9.62 7.39C10.38 7.18 11.19 7.07 12 7.07C12.81 7.07 13.62 7.18 14.38 7.39C16.2 6.16 17 6.42 17 6.42C17.52 7.73 17.19 8.7 17.09 8.94C17.7 9.61 18.07 10.45 18.07 11.49C18.07 15.14 15.85 15.94 13.73 16.17C14.07 16.46 14.37 17.04 14.37 17.92C14.37 19.19 14.36 20.21 14.36 20.56C14.36 20.82 14.53 21.12 15.02 21.02C18.78 19.76 21.5 16.2 21.5 12C21.5 6.75 17.25 2.5 12 2.5Z"
          />
        </svg>
      );
  }
}

export function Footer({ onNavigate }: FooterProps) {
  const [activeSocial, setActiveSocial] = useState<SocialLinkItem | null>(null);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, route: PageRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="border-t border-[#222226] bg-[#0B0B0C] pt-10 pb-8">
      <div className="mx-auto max-w-[1520px] px-6 sm:px-8 lg:px-12 xl:px-16 space-y-8">
        {/* Classic Monochrome Social Banner Container */}
        <div className="rounded-2xl border border-[#222226] bg-[#101012] px-5 py-5 sm:px-7 sm:py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <span className="font-classic text-2xl sm:text-[26px] leading-none font-medium tracking-tight text-white">
                  Connect
                </span>
                <span className="h-px w-8 bg-[#3F3F46]" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#71717A]">
                  {activeSocial ? activeSocial.label : PROFILE.shortName}
                </span>
              </div>
              <p className="font-mono text-xs text-[#A1A1AA] min-h-[18px] transition-colors">
                {activeSocial ? activeSocial.handle : PROFILE.domain}
              </p>
            </div>

            <nav aria-label="Social media links" className="flex items-center gap-2.5 sm:gap-3">
              {SOCIAL_LINKS.map((item, idx) => (
                <a
                  key={item.id}
                  href={item.href}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noopener noreferrer' : undefined}
                  aria-label={`${item.label} (${item.handle})`}
                  title={`${item.label} — ${item.handle}`}
                  onMouseEnter={() => setActiveSocial(item)}
                  onMouseLeave={() => setActiveSocial(null)}
                  onFocus={() => setActiveSocial(item)}
                  onBlur={() => setActiveSocial(null)}
                  className={`group relative flex h-11 w-11 sm:h-13 sm:w-13 items-center justify-center rounded-xl border-2 border-[#E4E4E7]/85 bg-[#111113] text-[#F4F4F5] shadow-[0_6px_18px_rgba(0,0,0,0.6)] ring-1 ring-inset ring-white/10 transition-all duration-300 ease-out ${TILE_TILT_CLASSES[idx % TILE_TILT_CLASSES.length]} hover:rotate-0 hover:-translate-y-1 hover:border-white hover:bg-white hover:text-[#0B0B0C] focus-visible:rotate-0 focus-visible:-translate-y-1 focus-visible:bg-white focus-visible:text-[#0B0B0C]`}
                >
                  <SocialBrandIcon id={item.id} />
                </a>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom Copyright & Site Links */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[#1C1C20] pt-6 text-xs text-[#71717A]">
          <p className="tabular-nums">
            © {new Date().getFullYear()} {PROFILE.fullName} · {PROFILE.domain}
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="/" onClick={(e) => go(e, '/')} className="hover:text-white transition-colors">
              Home
            </a>
            <a href="/about" onClick={(e) => go(e, '/about')} className="hover:text-white transition-colors">
              About
            </a>
            <a href="/projects" onClick={(e) => go(e, '/projects')} className="hover:text-white transition-colors">
              Projects
            </a>
            <a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-white transition-colors">
              Contact
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
