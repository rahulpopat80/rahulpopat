import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, RefreshCw, ShieldCheck } from 'lucide-react';
import { PROFILE } from '../content/portfolioData';
import {
  type ContactFormErrors,
  type ContactFormInput,
  type VerificationChallenge,
  createVerificationChallenge,
  evaluateInquiryRateLimit,
  hasValidationErrors,
  validateContactForm,
  verifyCaptchaAnswer,
} from '../utils/portfolioLogic';
import { submitContactInquiry } from '../services/portfolioFirestore';

const INITIAL_FORM: ContactFormInput = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
};

const RATE_LIMIT_STORAGE_KEY = 'rp_inquiry_timestamps_v1';
const MIN_HUMAN_DWELL_MS = 2500;

function readSubmissionHistory(): number[] {
  try {
    const raw = window.localStorage.getItem(RATE_LIMIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function recordSubmissionTimestamp(nowMs: number): void {
  try {
    const windowMs = 15 * 60 * 1000;
    const recent = readSubmissionHistory().filter((ts) => nowMs - ts < windowMs);
    recent.push(nowMs);
    window.localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(recent));
  } catch {
    // Ignore storage unavailability
  }
}

export function ContactPage() {
  const [form, setForm] = useState<ContactFormInput>(INITIAL_FORM);
  const [honeypot, setHoneypot] = useState('');
  const [challenge, setChallenge] = useState<VerificationChallenge>(() =>
    createVerificationChallenge(),
  );
  const [captchaInput, setCaptchaInput] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    return evaluateInquiryRateLimit(readSubmissionHistory(), Date.now()).waitSeconds;
  });
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<ContactFormInput | null>(null);

  const mountedAtRef = useRef<number>(Date.now());
  const captchaCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawCaptchaCanvas = useCallback((questionText: string) => {
    const canvas = captchaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Classic dark ledger paper background
    ctx.fillStyle = '#0B0B0C';
    ctx.fillRect(0, 0, width, height);

    // Subtle monochrome ledger rule lines & noise
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 14; x < width; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 4, height);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(6, 10 + i * 11);
      ctx.bezierCurveTo(width * 0.35, 6 + i * 13, width * 0.65, height - 8 - i * 8, width - 6, 12 + i * 9);
      ctx.stroke();
    }

    // Draw each glyph with slight monochrome angle jitter
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    const chars = questionText.split('');
    const startX = 16;
    const stepX = (width - 32) / Math.max(1, chars.length);

    chars.forEach((ch, idx) => {
      ctx.save();
      const x = startX + idx * stepX + stepX * 0.35;
      const y = height / 2 + ((idx % 2 === 0 ? -1 : 1) * 1.8);
      const angle = ((idx % 3) - 1) * 0.08;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#D4D4D8';
      ctx.fillText(ch, -5, 0);
      ctx.restore();
    });
  }, []);

  useEffect(() => {
    drawCaptchaCanvas(challenge.question);
  }, [challenge, drawCaptchaCanvas, submitted]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const check = evaluateInquiryRateLimit(readSubmissionHistory(), Date.now());
      setCooldownSeconds(check.waitSeconds);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const regenerateChallenge = () => {
    setChallenge(createVerificationChallenge());
    setCaptchaInput('');
    if (errors.captcha) {
      setErrors((prev) => ({ ...prev, captcha: undefined }));
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    // Layer 1: Silent Honeypot trap for automated bots
    if (honeypot.trim().length > 0) {
      setSubmitted({ ...form });
      setForm(INITIAL_FORM);
      return;
    }

    // Layer 2: Minimum human interaction time
    if (Date.now() - mountedAtRef.current < MIN_HUMAN_DWELL_MS) {
      setSubmitError('Please take a moment to review your details before submitting.');
      return;
    }

    // Layer 3: Sliding-window rate limit & cooldown
    const nowMs = Date.now();
    const rateCheck = evaluateInquiryRateLimit(readSubmissionHistory(), nowMs);
    if (!rateCheck.allowed) {
      setCooldownSeconds(rateCheck.waitSeconds);
      setSubmitError(rateCheck.reason || 'Please wait before sending another inquiry.');
      return;
    }

    // Layer 4: Field + Captcha verification
    const validation = validateContactForm(form);
    if (!verifyCaptchaAnswer(captchaInput, challenge.expectedAnswer)) {
      validation.captcha = 'Incorrect verification answer. Please solve the security check.';
    }

    if (hasValidationErrors(validation)) {
      setErrors(validation);
      if (validation.captcha) {
        regenerateChallenge();
      }
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await submitContactInquiry(form);
      recordSubmissionTimestamp(Date.now());
      setCooldownSeconds(60);
      setSubmitted({ ...form });
      setForm(INITIAL_FORM);
      setCaptchaInput('');
      setChallenge(createVerificationChallenge());
    } catch {
      setSubmitError('Could not send message. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="contact-page-heading" className="flex-1 bg-[#0B0B0C] py-12 lg:py-20">
      <div className="mx-auto max-w-[1520px] px-6 sm:px-8 lg:px-12 xl:px-16">
        <h1
          id="contact-page-heading"
          className="text-3xl sm:text-5xl font-semibold tracking-tight text-white"
        >
          Contact
        </h1>

        <div className="mt-10 lg:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <dl className="divide-y divide-[#222226] border-t border-b border-[#222226]">
              <div className="py-4">
                <dt className="text-xs text-[#71717A]">Email</dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="font-mono text-sm text-white hover:underline underline-offset-4"
                  >
                    {PROFILE.email}
                  </a>
                </dd>
              </div>

              <div className="py-4">
                <dt className="text-xs text-[#71717A]">Bank</dt>
                <dd className="mt-1 text-sm text-[#E4E4E7]">{PROFILE.bankFull}</dd>
                <dd className="mt-0.5 text-xs text-[#71717A]">
                  {PROFILE.role} · {PROFILE.location}
                </dd>
              </div>

              <div className="py-4">
                <dt className="text-xs text-[#71717A]">Websites</dt>
                <dd className="mt-1.5 flex flex-col gap-2">
                  <a
                    href={`https://${PROFILE.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-sm text-[#D4D4D8] hover:text-white w-fit"
                  >
                    <span>{PROFILE.domain}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={PROFILE.financeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-sm text-[#D4D4D8] hover:text-white w-fit"
                  >
                    <span>{PROFILE.financeDomain}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-lg border border-[#222226] bg-[#111113] p-6 sm:p-8">
              {submitted ? (
                <div className="py-4 space-y-5" role="status" aria-live="polite">
                  <div className="flex items-center gap-2.5 text-white">
                    <Check className="h-5 w-5" aria-hidden="true" />
                    <h2 className="text-xl font-semibold">Message Received</h2>
                  </div>
                  <p className="text-sm leading-relaxed text-[#A1A1AA]">
                    Thank you, <span className="text-white">{submitted.name}</span>. Your inquiry
                    about <span className="text-white">{submitted.subject}</span> has been saved
                    for Rahul Popat.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setSubmitted(null)}
                      className="inline-flex items-center justify-center rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
                    >
                      Send Another
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Invisible Honeypot Field (Anti-Bot) */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="contact-company-website">Website</label>
                    <input
                      id="contact-company-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  {submitError && (
                    <p
                      role="alert"
                      className="rounded-md border border-[#3F3F46] bg-[#18181B] px-4 py-3 text-xs text-white"
                    >
                      {submitError}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        maxLength={100}
                        value={form.name}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, name: e.target.value }));
                          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'contact-name-error' : undefined}
                        placeholder="Your name"
                        className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white transition-colors"
                      />
                      {errors.name && (
                        <p id="contact-name-error" className="mt-1.5 text-xs text-[#E4E4E7]" role="alert">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                      >
                        Phone Number
                      </label>
                      <input
                        id="contact-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={24}
                        value={form.phone}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, phone: e.target.value }));
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                        placeholder="+91 98250 12345"
                        className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-[#52525B] focus:border-white transition-colors"
                      />
                      {errors.phone && (
                        <p id="contact-phone-error" className="mt-1.5 text-xs text-[#E4E4E7]" role="alert">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        maxLength={160}
                        value={form.email}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, email: e.target.value }));
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'contact-email-error' : undefined}
                        placeholder="you@example.com"
                        className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white transition-colors"
                      />
                      {errors.email && (
                        <p id="contact-email-error" className="mt-1.5 text-xs text-[#E4E4E7]" role="alert">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                      >
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        name="subject"
                        type="text"
                        maxLength={160}
                        value={form.subject}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, subject: e.target.value }));
                          if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                        }}
                        aria-invalid={Boolean(errors.subject)}
                        aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                        placeholder="Inquiry subject"
                        className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white transition-colors"
                      />
                      {errors.subject && (
                        <p id="contact-subject-error" className="mt-1.5 text-xs text-[#E4E4E7]" role="alert">
                          {errors.subject}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      maxLength={2000}
                      value={form.message}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, message: e.target.value }));
                        if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                      }}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      placeholder="Write your message..."
                      className="w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white transition-colors resize-y"
                    />
                    {errors.message && (
                      <p id="contact-message-error" className="mt-1.5 text-xs text-[#E4E4E7]" role="alert">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {/* Anti-Spam / Anti-DDoS Verification Captcha */}
                  <div className="rounded-md border border-[#222226] bg-[#0B0B0C] p-4">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <label
                        htmlFor="contact-captcha"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4D4D8]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                        <span>Security Verification</span>
                      </label>
                      <button
                        type="button"
                        onClick={regenerateChallenge}
                        aria-label="Refresh security challenge"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#71717A] hover:text-white transition-colors"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        <span>New code</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <canvas
                        ref={captchaCanvasRef}
                        width={156}
                        height={42}
                        aria-label={`Solve ${challenge.question}`}
                        className="w-[156px] h-[42px] self-start sm:self-auto rounded border border-[#27272A] bg-[#0B0B0C] shrink-0"
                      />
                      <input
                        id="contact-captcha"
                        name="captcha"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={6}
                        value={captchaInput}
                        onChange={(e) => {
                          setCaptchaInput(e.target.value);
                          if (errors.captcha) {
                            setErrors((prev) => ({ ...prev, captcha: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(errors.captcha)}
                        aria-describedby={errors.captcha ? 'contact-captcha-error' : undefined}
                        placeholder="Enter answer"
                        className="w-full sm:w-44 rounded-md border border-[#27272A] bg-[#111113] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-[#52525B] focus:border-white transition-colors"
                      />
                    </div>

                    {errors.captcha && (
                      <p id="contact-captcha-error" className="mt-2 text-xs text-[#E4E4E7]" role="alert">
                        {errors.captcha}
                      </p>
                    )}
                  </div>

                  <div className="pt-1 flex flex-wrap items-center gap-4">
                    <button
                      type="submit"
                      disabled={submitting || cooldownSeconds > 0}
                      className="inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {submitting
                        ? 'Sending...'
                        : cooldownSeconds > 0
                          ? `Wait ${cooldownSeconds}s`
                          : 'Send Message'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
