import { FolderKanban, Inbox, LogOut } from 'lucide-react';
import type { PageRoute } from '../content/portfolioData';

interface AdminHeaderProps {
  currentRoute: PageRoute;
  username: string;
  onNavigate: (route: PageRoute) => void;
  onSignOut: () => void;
}

export function AdminHeader({
  currentRoute,
  username,
  onNavigate,
  onSignOut,
}: AdminHeaderProps) {
  const isInquiry = currentRoute === '/admin' || currentRoute === '/admin/inquiry';
  const isProjects = currentRoute === '/admin/projects';

  return (
    <div className="border-b border-[#222226] bg-[#111113]">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-3.5 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 font-mono text-xs uppercase tracking-wider text-[#71717A]">
            Admin · {username}
          </span>

          <button
            type="button"
            onClick={() => onNavigate('/admin/inquiry')}
            aria-current={isInquiry ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              isInquiry
                ? 'bg-white text-[#0B0B0C]'
                : 'border border-[#27272A] text-[#A1A1AA] hover:border-[#52525B] hover:text-white'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
            Inquiries
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/admin/projects')}
            aria-current={isProjects ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              isProjects
                ? 'bg-white text-[#0B0B0C]'
                : 'border border-[#27272A] text-[#A1A1AA] hover:border-[#52525B] hover:text-white'
            }`}
          >
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
            Projects
          </button>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] transition-colors hover:border-white hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
