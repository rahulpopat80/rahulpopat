import { type FormEvent, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { PROFILE } from '../content/portfolioData';
import {
  type ContactFormErrors,
  type ContactFormInput,
  hasValidationErrors,
  validateContactForm,
} from '../utils/portfolioLogic';

const INITIAL_FORM: ContactFormInput = {
  name: '',
  email: '',
  subject: '',
  message: '',
};

export function ContactPage() {
  const [form, setForm] = useState<ContactFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<ContactFormInput | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const validation = validateContactForm(form);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setSubmitError(data.error || 'Could not send message. Please try again.');
        return;
      }
      setSubmitted({ ...form });
      setForm(INITIAL_FORM);
    } catch {
      setSubmitError('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="contact-page-heading" className="flex-1 bg-[#0B0B0C] py-12 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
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

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {submitting ? 'Sending...' : 'Send Message'}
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
