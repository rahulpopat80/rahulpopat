import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { PROFILE, type PageRoute, type ProjectItem } from '../content/portfolioData';
import { filterProjects, formatIndianCurrency } from '../utils/portfolioLogic';
import { ProjectArtwork } from '../components/ProjectArtwork';

interface ProjectsPageProps {
  projects: ProjectItem[];
  categories: string[];
  onNavigate: (route: PageRoute) => void;
}

export function ProjectsPage({ projects, categories, onNavigate }: ProjectsPageProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const filterTabs = useMemo(() => {
    const unique = new Set<string>(['All', ...categories]);
    for (const project of projects) {
      if (project.category) unique.add(project.category);
    }
    return Array.from(unique);
  }, [categories, projects]);

  const visibleProjects = useMemo(
    () => filterProjects(projects, activeCategory),
    [projects, activeCategory],
  );

  const getPriceBadge = (project: ProjectItem): string | null => {
    if (!project.pricing?.enabled) return null;
    if (project.pricing.mode === 'single') {
      return formatIndianCurrency(project.pricing.amount ?? 0);
    }
    const opts = project.pricing.options || [];
    if (opts.length === 0) return null;
    const lowest = Math.min(...opts.map((o) => o.price));
    return `From ${formatIndianCurrency(lowest)}`;
  };

  return (
    <section
      aria-labelledby="projects-page-heading"
      className="flex-1 bg-[#0B0B0C] py-12 lg:py-20"
    >
      <div className="mx-auto max-w-[1520px] px-6 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#222226]">
          <div>
            <h1
              id="projects-page-heading"
              className="text-3xl sm:text-5xl font-semibold tracking-tight text-white"
            >
              Projects
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#71717A]">
              <p className="tabular-nums" data-testid="project-count-label">
                {visibleProjects.length} of {projects.length}
              </p>
              <span aria-hidden="true" className="text-[#3F3F46]">·</span>
              <a
                href={PROFILE.financeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#D4D4D8] hover:text-white underline underline-offset-4 decoration-[#3F3F46] hover:decoration-white transition-colors"
              >
                <span>{PROFILE.financeTitle}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-md border border-[#27272A] bg-[#141416] p-1 self-start md:self-auto"
            role="group"
            aria-label="Filter projects"
          >
            {filterTabs.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  aria-pressed={isActive}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-[#0B0B0C]'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {visibleProjects.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#71717A]">
            No projects in this category yet.
          </div>
        ) : (
          <div
            className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            data-testid="project-grid"
          >
            {visibleProjects.map((project, index) => {
              const isPrimary = index === 0 && activeCategory === 'All';
              const priceLabel = getPriceBadge(project);
              const projectRoute: PageRoute = `/project/${project.slug}`;

              return (
                <article
                  key={project.id}
                  className={`group flex flex-col rounded-lg border border-[#222226] bg-[#111113] overflow-hidden transition-colors hover:border-[#52525B] ${
                    isPrimary ? 'md:col-span-2 lg:col-span-2' : ''
                  }`}
                >
                  <a
                    href={projectRoute}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(projectRoute);
                    }}
                    className="block"
                  >
                    <ProjectArtwork
                      project={project}
                      className={`${
                        isPrimary ? 'aspect-[16/9]' : 'aspect-[4/3]'
                      } w-full border-b border-[#222226]`}
                    />
                  </a>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#71717A] tabular-nums">
                        <div className="flex items-center gap-2">
                          <span className="text-white">{project.number}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans">{project.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.year}</span>
                        </div>
                        {priceLabel && (
                          <span className="text-white font-medium">{priceLabel}</span>
                        )}
                      </div>

                      <h2 className="mt-3 text-xl font-semibold text-white">
                        <a
                          href={projectRoute}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(projectRoute);
                          }}
                          className="hover:underline underline-offset-4"
                        >
                          {project.title}
                        </a>
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                        {project.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#1D1D20] pt-4">
                      <a
                        href={projectRoute}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(projectRoute);
                        }}
                        aria-label={`Open ${project.title}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>View Project</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>

                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-[#D4D4D8] hover:text-white transition-colors whitespace-nowrap"
                        >
                          <span>{project.domainLabel}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
