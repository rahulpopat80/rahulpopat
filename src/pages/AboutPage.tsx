import { ArrowRight } from 'lucide-react';
import { ABOUT_FACTS, CORE_AREAS, PROFILE, type PageRoute } from '../content/portfolioData';

interface AboutPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <section aria-labelledby="about-page-heading" className="flex-1 bg-[#0B0B0C] py-12 lg:py-20">
      <div className="mx-auto max-w-[1520px] px-6 sm:px-8 lg:px-12 xl:px-16">
        <h1
          id="about-page-heading"
          className="text-3xl sm:text-5xl font-semibold tracking-tight text-white"
        >
          About
        </h1>

        <div className="mt-10 lg:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Concise biography featuring his full name Rahul Jashavantrai Popat */}
          <div className="lg:col-span-6 space-y-5 text-[15px] sm:text-base leading-relaxed text-[#D4D4D8]">
            <p>
              I am <strong className="font-semibold text-white">{PROFILE.fullName}</strong>, a
              Senior Officer at {PROFILE.bankFull} ({PROFILE.bankShort}) in {PROFILE.location}.
            </p>
            <p>
              A Bachelor of Business Administration (BBA) graduate, I earned{' '}
              <strong className="font-semibold text-white">3rd Rank in BBA in Gujarat</strong> and
              was awarded by{' '}
              <strong className="font-semibold text-white">{PROFILE.awardPresenter}</strong>.
              Alongside banking, I specialize in Microsoft Excel and Microsoft Office, turning
              financial records and everyday planning into clear, dependable systems.
            </p>

            <div className="pt-3">
              <button
                type="button"
                onClick={() => onNavigate('/projects')}
                className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
              >
                <span>Projects</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <dl className="divide-y divide-[#222226] border-t border-b border-[#222226]">
              {ABOUT_FACTS.map((fact) => (
                <div
                  key={fact.label}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 py-3.5 text-sm"
                >
                  <dt className="sm:col-span-4 text-xs text-[#71717A]">{fact.label}</dt>
                  <dd className="sm:col-span-8 font-medium text-[#F4F4F5] tabular-nums">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="mt-14 border-t border-[#222226] pt-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {CORE_AREAS.map((area) => (
              <div key={area.index}>
                <p className="font-mono text-xs text-[#71717A] tabular-nums">{area.index}</p>
                <h2 className="mt-2 text-lg font-semibold text-white">{area.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{area.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
