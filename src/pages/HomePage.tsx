import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PORTRAIT_SRC, PROFILE, type PageRoute } from '../content/portfolioData';

interface HomePageProps {
  onNavigate: (route: PageRoute) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [showColor, setShowColor] = useState(false);

  return (
    <section
      aria-label="Introduction"
      className="relative flex flex-1 items-center bg-[#0B0B0C] overflow-hidden"
    >
      {/* Desktop flush-right portrait: blends directly onto #0B0B0C via mix-blend-lighten (no stacking-context z-index barrier) */}
      <div className="hidden lg:flex pointer-events-none absolute inset-y-0 right-0 items-end justify-end">
        <button
          type="button"
          onClick={() => setShowColor((prev) => !prev)}
          aria-pressed={showColor}
          aria-label="Toggle portrait colour"
          data-testid="portrait-toggle"
          data-color-mode={showColor ? 'color' : 'bw'}
          className="pointer-events-auto relative block h-full w-auto cursor-pointer appearance-none border-0 bg-transparent p-0 shadow-none outline-none focus:outline-none focus-visible:outline-none select-none mix-blend-lighten"
        >
          <div className="relative h-full flex items-end">
            <img
              src={PORTRAIT_SRC}
              alt="Side profile portrait of Rahul Popat"
              referrerPolicy="no-referrer"
              draggable={false}
              className="block h-[94%] max-h-[820px] w-auto object-contain object-right-bottom grayscale"
            />

            <img
              src={PORTRAIT_SRC}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className={`portrait-color-transition pointer-events-none absolute bottom-0 right-0 block h-[94%] max-h-[820px] w-auto object-contain object-right-bottom ${
                showColor ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        </button>
      </div>

      {/* No z-index on outer container so mobile portrait mix-blend-lighten blends directly against section bg-[#0B0B0C] */}
      <div className="pointer-events-none relative mx-auto w-full max-w-[1200px] px-6 lg:px-8 pt-2 pb-8 sm:py-10 lg:py-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-center">
          {/* Mobile flush-right portrait: zero black bg box, zero border, nothing cut */}
          <div className="pointer-events-auto lg:hidden flex justify-end -mr-6">
            <button
              type="button"
              onClick={() => setShowColor((prev) => !prev)}
              aria-pressed={showColor}
              aria-label="Toggle portrait colour"
              data-testid="portrait-toggle-mobile"
              data-color-mode={showColor ? 'color' : 'bw'}
              className="relative block w-[76%] max-w-[330px] cursor-pointer appearance-none border-0 bg-transparent p-0 shadow-none outline-none focus:outline-none focus-visible:outline-none select-none mix-blend-lighten"
            >
              <div className="portrait-bottom-fade relative w-full">
                <img
                  src={PORTRAIT_SRC}
                  alt="Side profile portrait of Rahul Popat"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="block w-full h-auto grayscale"
                />
                <img
                  src={PORTRAIT_SRC}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className={`portrait-color-transition pointer-events-none absolute inset-0 block w-full h-auto ${
                    showColor ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            </button>
          </div>

          {/* Text column: isolated z-10 only on text column so it sits crisply above desktop portrait */}
          <div className="pointer-events-auto relative z-10 lg:col-span-7 text-left">
            <h1 className="font-[family-name:var(--font-display)] text-[3.1rem] sm:text-6xl lg:text-[5rem] font-medium tracking-[-0.015em] leading-[1.02] text-white">
              {PROFILE.shortName}
            </h1>

            <p className="mt-3 sm:mt-4 text-base sm:text-xl font-medium text-[#E4E4E7]">
              {PROFILE.role}, {PROFILE.bankShort}
            </p>
            <p className="mt-1 text-xs sm:text-base text-[#A1A1AA]">
              {PROFILE.bankFull}
            </p>

            <p className="mt-5 sm:mt-7 text-xs sm:text-sm text-[#A1A1AA] flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#222226] pt-4 sm:pt-5 max-w-lg">
              <span>{PROFILE.degree}</span>
              <span aria-hidden="true" className="text-[#52525B]">·</span>
              <span className="text-[#E4E4E7]">{PROFILE.rankHonor}</span>
              <span aria-hidden="true" className="text-[#52525B]">·</span>
              <span>MS Excel &amp; Office</span>
            </p>

            <div className="mt-6 sm:mt-9 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('/projects')}
                className="inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 text-sm font-semibold text-[#0B0B0C] transition-colors duration-200 hover:bg-[#E4E4E7] whitespace-nowrap shrink-0"
              >
                <span>Projects</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="inline-flex items-center justify-center rounded-md border border-[#2E2E33] px-6 py-3 text-sm font-medium text-white transition-colors duration-200 hover:border-[#71717A] hover:bg-[#141416] whitespace-nowrap shrink-0"
              >
                About
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
