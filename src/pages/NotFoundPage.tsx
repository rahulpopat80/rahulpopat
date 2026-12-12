import { ArrowLeft } from 'lucide-react';
import type { PageRoute } from '../content/portfolioData';

interface NotFoundPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="flex-1 flex items-center bg-[#0B0B0C] py-14 sm:py-20"
      data-testid="commerce-404-page"
    >
      <div className="mx-auto w-full max-w-[780px] px-6 lg:px-8">
        {/* Classic Ruled Ledger Header */}
        <div className="flex items-center justify-between border-b border-[#27272A] pb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#71717A]">
          <span>Ledger Folio · 404</span>
          <span>Double-Entry System</span>
        </div>

        {/* Display 404 + Subtle Monochrome Rubber-Stamp Mark */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-baseline gap-5">
            <span className="font-mono text-6xl sm:text-8xl font-semibold tracking-tighter text-white leading-none tabular-nums">
              404
            </span>
            <span
              aria-hidden="true"
              className="inline-block -rotate-3 border border-[#52525B] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#A1A1AA]"
            >
              Not Tallied
            </span>
          </div>
        </div>

        <h1
          id="not-found-heading"
          className="mt-6 text-2xl sm:text-4xl font-semibold tracking-tight text-white"
        >
          Balance Sheet didn&apos;t tally.
        </h1>

        <p className="mt-2.5 text-sm sm:text-base text-[#A1A1AA] max-w-xl">
          Checked the Journal, Cash Book, and Ledger twice — this page has a ₹0.00 balance.
        </p>

        {/* Authentic Indian Accountancy T-Account (Dr. | Cr.) drawn with crisp ledger rules */}
        <div className="mt-10">
          <div className="flex items-baseline justify-between pb-2 border-b-2 border-[#3F3F46] font-mono text-xs">
            <span className="text-white font-medium">Dr.</span>
            <span className="text-sm font-sans font-semibold tracking-wide text-white">
              Page A/c
            </span>
            <span className="text-white font-medium">Cr.</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 font-mono text-xs sm:text-[13px] tabular-nums">
            {/* Debit Side */}
            <div className="sm:border-r sm:border-[#3F3F46] sm:pr-5 py-4 flex flex-col justify-between gap-4 border-b sm:border-b-0 border-[#222226]">
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-3 text-[11px] uppercase tracking-wider text-[#71717A] border-b border-[#1D1D20] pb-1.5">
                  <span>Particulars</span>
                  <span>Amt (₹)</span>
                </div>
                <div className="flex items-baseline justify-between gap-3 text-[#E4E4E7]">
                  <span className="font-sans">To URL Requested A/c</span>
                  <span>404.00</span>
                </div>
              </div>

              <div className="accounting-double-underline flex items-baseline justify-between pt-2 pb-1.5 font-semibold text-white">
                <span className="font-sans text-xs font-medium text-[#A1A1AA]">Total</span>
                <span>404.00</span>
              </div>
            </div>

            {/* Credit Side */}
            <div className="sm:pl-5 py-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-3 text-[11px] uppercase tracking-wider text-[#71717A] border-b border-[#1D1D20] pb-1.5">
                  <span>Particulars</span>
                  <span>Amt (₹)</span>
                </div>
                <div className="flex items-baseline justify-between gap-3 text-[#A1A1AA]">
                  <span className="font-sans">By Page Found</span>
                  <span>Nil</span>
                </div>
                <div className="flex items-baseline justify-between gap-3 text-[#E4E4E7]">
                  <span className="font-sans">By Suspense A/c (Bal. c/d)</span>
                  <span>404.00</span>
                </div>
              </div>

              <div className="accounting-double-underline flex items-baseline justify-between pt-2 pb-1.5 font-semibold text-white">
                <span className="font-sans text-xs font-medium text-[#A1A1AA]">Total</span>
                <span>404.00</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions + Golden Rule Footnote */}
        <div className="mt-9 flex flex-wrap items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#E4E4E7]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return Home
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/projects')}
              className="inline-flex items-center rounded-md border border-[#27272A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white"
            >
              Projects
            </button>
          </div>

          <p className="font-mono text-[11px] text-[#71717A]">
            Debit what comes in, Credit what goes out — this link went out.
          </p>
        </div>
      </div>
    </section>
  );
}
