import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import type { PageRoute, ProjectItem, ProjectSection } from '../content/portfolioData';
import {
  calculateEmiPreview,
  calculateFdMaturity,
  formatIndianCurrency,
} from '../utils/portfolioLogic';
import { ProjectArtwork } from '../components/ProjectArtwork';

interface ProjectDetailPageProps {
  project: ProjectItem;
  allProjects: ProjectItem[];
  onNavigate: (route: PageRoute) => void;
}

function EmiSectionBlock({ section }: { section: ProjectSection }) {
  const [principal, setPrincipal] = useState<number>(section.defaultAmount ?? 1000000);
  const [rate, setRate] = useState<number>(section.defaultRate ?? 9);
  const [tenureMonths, setTenureMonths] = useState<number>(section.defaultTenure ?? 60);

  const emi = calculateEmiPreview(principal, rate, tenureMonths);

  return (
    <div
      className="rounded-lg border border-[#222226] bg-[#111113] p-6 sm:p-8"
      data-testid="section-emi-calculator"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-[#222226]">
        <h2 className="text-lg sm:text-xl font-semibold text-white">{section.title}</h2>
        <span className="font-mono text-xs text-[#71717A]">INR · Monthly Reducing</span>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <label className="block">
          <span className="block text-xs text-[#A1A1AA] mb-2">Loan Amount (₹)</span>
          <input
            type="number"
            min={10000}
            max={100000000}
            step={50000}
            value={principal}
            onChange={(e) => setPrincipal(Number(e.target.value) || 0)}
            className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:border-white focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="block text-xs text-[#A1A1AA] mb-2">Interest Rate (% p.a.)</span>
          <input
            type="number"
            min={0.5}
            max={36}
            step={0.25}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value) || 0)}
            className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:border-white focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="block text-xs text-[#A1A1AA] mb-2">Tenure (Months)</span>
          <input
            type="number"
            min={3}
            max={360}
            step={6}
            value={tenureMonths}
            onChange={(e) => setTenureMonths(Number(e.target.value) || 12)}
            className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:border-white focus:outline-none"
          />
        </label>
      </div>

      <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-[#222226] pt-6">
        <div>
          <dt className="text-xs text-[#71717A]">Monthly EMI</dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatIndianCurrency(emi.monthlyEmi)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#71717A]">Total Interest</dt>
          <dd className="mt-1.5 font-mono text-lg text-[#D4D4D8] tabular-nums">
            {formatIndianCurrency(emi.totalInterest)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#71717A]">Total Payable</dt>
          <dd className="mt-1.5 font-mono text-lg text-[#D4D4D8] tabular-nums">
            {formatIndianCurrency(emi.totalPayment)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function FdSectionBlock({ section }: { section: ProjectSection }) {
  const [deposit, setDeposit] = useState<number>(section.defaultAmount ?? 500000);
  const [rate, setRate] = useState<number>(section.defaultRate ?? 7.25);
  const [years, setYears] = useState<number>(section.defaultTenure ?? 3);

  const result = calculateFdMaturity(deposit, rate, years, 4);

  return (
    <div
      className="rounded-lg border border-[#222226] bg-[#111113] p-6 sm:p-8"
      data-testid="section-fd-calculator"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-[#222226]">
        <h2 className="text-lg sm:text-xl font-semibold text-white">{section.title}</h2>
        <span className="font-mono text-xs text-[#71717A]">INR · Quarterly Compounding</span>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <label className="block">
          <span className="block text-xs text-[#A1A1AA] mb-2">Deposit Principal (₹)</span>
          <input
            type="number"
            min={1000}
            max={100000000}
            step={25000}
            value={deposit}
            onChange={(e) => setDeposit(Number(e.target.value) || 0)}
            className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:border-white focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="block text-xs text-[#A1A1AA] mb-2">Interest Rate (% p.a.)</span>
          <input
            type="number"
            min={0.5}
            max={25}
            step={0.1}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value) || 0)}
            className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:border-white focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="block text-xs text-[#A1A1AA] mb-2">Tenure (Years)</span>
          <input
            type="number"
            min={1}
            max={30}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value) || 1)}
            className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:border-white focus:outline-none"
          />
        </label>
      </div>

      <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-[#222226] pt-6">
        <div>
          <dt className="text-xs text-[#71717A]">Maturity Value</dt>
          <dd className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatIndianCurrency(result.maturityAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#71717A]">Interest Earned</dt>
          <dd className="mt-1.5 font-mono text-lg text-[#D4D4D8] tabular-nums">
            {formatIndianCurrency(result.totalInterest)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#71717A]">Effective Yield</dt>
          <dd className="mt-1.5 font-mono text-lg text-[#D4D4D8] tabular-nums">
            {result.effectiveYieldPercent}% p.a.
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function ProjectDetailPage({
  project,
  allProjects,
  onNavigate,
}: ProjectDetailPageProps) {
  const pricingOptions =
    project.pricing?.enabled && project.pricing.mode === 'selection'
      ? project.pricing.options || []
      : [];
  const [selectedOptionId, setSelectedOptionId] = useState<string>(
    pricingOptions[0]?.id ?? '',
  );

  const activeOption =
    pricingOptions.find((o) => o.id === selectedOptionId) ?? pricingOptions[0] ?? null;

  const sections: ProjectSection[] =
    project.sections && project.sections.length > 0
      ? project.sections
      : [
          {
            id: 'default-desc',
            type: 'description',
            title: 'Overview',
            content: project.details,
          },
          ...(project.deliverables.length > 0
            ? [
                {
                  id: 'default-highlights',
                  type: 'highlights' as const,
                  title: 'Highlights',
                  items: project.deliverables,
                },
              ]
            : []),
          ...(project.supportsCalculatorPreview
            ? [
                {
                  id: 'default-emi',
                  type: 'emi-calculator' as const,
                  title: 'EMI Estimator',
                },
              ]
            : []),
        ];

  const currentIdx = allProjects.findIndex((p) => p.id === project.id);
  const prevProject = currentIdx > 0 ? allProjects[currentIdx - 1] : null;
  const nextProject =
    currentIdx >= 0 && currentIdx < allProjects.length - 1 ? allProjects[currentIdx + 1] : null;

  return (
    <article
      aria-labelledby="project-detail-heading"
      className="flex-1 bg-[#0B0B0C] py-10 sm:py-14 lg:py-20"
      data-testid="project-detail-page"
    >
      <div className="mx-auto max-w-[1040px] px-6 lg:px-8">
        {/* Top back bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[#222226]">
          <button
            type="button"
            onClick={() => onNavigate('/projects')}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Projects
          </button>

          <div className="flex items-center gap-2 text-xs font-mono text-[#71717A] tabular-nums">
            <span className="text-white">{project.number}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">{project.category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.year}</span>
          </div>
        </div>

        {/* Full-screen Project Hero */}
        <header className="mt-10">
          <h1
            id="project-detail-heading"
            className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.1]"
          >
            {project.title}
          </h1>

          <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-[#A1A1AA]">
            {project.summary}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-[#71717A]">
            {project.tools.map((tool, idx) => (
              <span key={`${tool}-${idx}`} className="inline-flex items-center gap-4">
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span className="text-[#D4D4D8]">{tool}</span>
              </span>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
              >
                <span>Open {project.domainLabel || 'Project'}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className={`inline-flex items-center justify-center rounded-md px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                project.liveUrl
                  ? 'border border-[#27272A] text-white hover:border-white'
                  : 'bg-white font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7]'
              }`}
            >
              Inquire
            </button>
          </div>
        </header>

        {/* Full-width Artwork */}
        <div className="mt-10 overflow-hidden rounded-lg border border-[#222226]">
          <ProjectArtwork project={project} className="aspect-[16/9] w-full" />
        </div>

        {/* Optional Pricing / Selection Price Block */}
        {project.pricing?.enabled && (
          <section
            aria-label="Pricing"
            className="mt-10 rounded-lg border border-[#27272A] bg-[#111113] p-6 sm:p-8"
            data-testid="project-pricing-section"
          >
            {project.pricing.mode === 'single' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#71717A]">
                    {project.pricing.label || 'Price'}
                  </p>
                  <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
                    {formatIndianCurrency(project.pricing.amount ?? 0)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="inline-flex items-center justify-center rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] transition-colors self-start sm:self-auto"
                >
                  Request Details
                </button>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5 border-b border-[#222226]">
                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      {project.pricing.label || 'Select Option'}
                    </h2>
                  </div>
                  {activeOption && (
                    <p
                      className="font-mono text-2xl font-semibold text-white tabular-nums"
                      data-testid="selected-option-price"
                    >
                      {formatIndianCurrency(activeOption.price)}
                    </p>
                  )}
                </div>

                <div
                  className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                  role="radiogroup"
                  aria-label="Pricing options"
                >
                  {pricingOptions.map((option) => {
                    const isSelected = activeOption?.id === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedOptionId(option.id)}
                        className={`text-left rounded-md border p-4 transition-colors ${
                          isSelected
                            ? 'border-white bg-[#18181B]'
                            : 'border-[#27272A] bg-[#0B0B0C] hover:border-[#52525B]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-white">{option.name}</span>
                          {isSelected && <Check className="h-4 w-4 text-white shrink-0" />}
                        </div>
                        <p className="mt-2 font-mono text-lg font-semibold text-white tabular-nums">
                          {formatIndianCurrency(option.price)}
                        </p>
                        {option.note && (
                          <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                            {option.note}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeOption && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#222226] pt-5">
                    <p className="text-xs text-[#A1A1AA]">
                      Selected: <span className="font-medium text-white">{activeOption.name}</span>{' '}
                      ({formatIndianCurrency(activeOption.price)})
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('/contact')}
                      className="inline-flex items-center justify-center rounded-md bg-white px-5 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] transition-colors"
                    >
                      Inquire About This Option
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Modular Dynamic Sections */}
        <div className="mt-12 space-y-10" data-testid="project-sections-container">
          {sections.map((section) => {
            if (section.type === 'description') {
              return (
                <section key={section.id} className="border-t border-[#222226] pt-8">
                  <h2 className="text-xl sm:text-2xl font-semibold text-white">{section.title}</h2>
                  <p className="mt-4 whitespace-pre-line text-sm sm:text-base leading-relaxed text-[#D4D4D8] max-w-3xl">
                    {section.content}
                  </p>
                </section>
              );
            }

            if (section.type === 'highlights') {
              return (
                <section key={section.id} className="border-t border-[#222226] pt-8">
                  <h2 className="text-xl sm:text-2xl font-semibold text-white">{section.title}</h2>
                  <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(section.items || []).map((item, idx) => (
                      <li
                        key={`${section.id}-item-${idx}`}
                        className="flex items-start gap-3 rounded-md border border-[#222226] bg-[#111113] px-4 py-3.5 text-sm text-[#D4D4D8]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-white"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            }

            if (section.type === 'specs') {
              return (
                <section key={section.id} className="border-t border-[#222226] pt-8">
                  <h2 className="text-xl sm:text-2xl font-semibold text-white">{section.title}</h2>
                  <dl className="mt-5 divide-y divide-[#222226] border-t border-b border-[#222226]">
                    {(section.specs || []).map((row, idx) => (
                      <div
                        key={`${section.id}-spec-${idx}`}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 py-3.5 text-sm"
                      >
                        <dt className="sm:col-span-4 text-xs font-mono text-[#71717A]">
                          {row.label}
                        </dt>
                        <dd className="sm:col-span-8 text-[#F4F4F5]">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            }

            if (section.type === 'emi-calculator') {
              return <EmiSectionBlock key={section.id} section={section} />;
            }

            if (section.type === 'fd-calculator') {
              return <FdSectionBlock key={section.id} section={section} />;
            }

            if (section.type === 'cta') {
              return (
                <section
                  key={section.id}
                  className="rounded-lg border border-[#27272A] bg-[#111113] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                >
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold text-white">{section.title}</h2>
                    {section.content && (
                      <p className="mt-2 text-sm text-[#A1A1AA] max-w-xl">{section.content}</p>
                    )}
                  </div>
                  {section.buttonUrl ? (
                    <a
                      href={section.buttonUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] transition-colors shrink-0 self-start sm:self-auto"
                    >
                      <span>{section.buttonLabel || 'Open Link'}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('/contact')}
                      className="inline-flex items-center justify-center rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] transition-colors shrink-0 self-start sm:self-auto"
                    >
                      {section.buttonLabel || 'Get in Touch'}
                    </button>
                  )}
                </section>
              );
            }

            return null;
          })}
        </div>

        {/* Previous / Next Full-Page Project Navigation */}
        {(prevProject || nextProject) && (
          <nav
            aria-label="Adjacent projects"
            className="mt-16 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#222226] pt-8"
          >
            <div>
              {prevProject && (
                <button
                  type="button"
                  onClick={() => onNavigate(`/project/${prevProject.slug}`)}
                  className="group w-full text-left rounded-md border border-[#222226] bg-[#111113] p-4 hover:border-[#52525B] transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#71717A]">
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                    Previous
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-white group-hover:underline underline-offset-4">
                    {prevProject.title}
                  </p>
                </button>
              )}
            </div>

            <div>
              {nextProject && (
                <button
                  type="button"
                  onClick={() => onNavigate(`/project/${nextProject.slug}`)}
                  className="group w-full text-right rounded-md border border-[#222226] bg-[#111113] p-4 hover:border-[#52525B] transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#71717A]">
                    Next
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-white group-hover:underline underline-offset-4">
                    {nextProject.title}
                  </p>
                </button>
              )}
            </div>
          </nav>
        )}
      </div>
    </article>
  );
}
