import { PROFILE, type PageRoute } from '../content/portfolioData';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const go = (e: React.MouseEvent<HTMLAnchorElement>, route: PageRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="border-t border-[#222226] bg-[#0B0B0C] py-7">
      <div className="mx-auto flex max-w-[1200px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-6 lg:px-8 text-xs text-[#71717A]">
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
    </footer>
  );
}
