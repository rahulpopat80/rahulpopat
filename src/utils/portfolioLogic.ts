import type { ProjectItem } from '../content/portfolioData';

export interface ContactFormInput {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
  captcha?: string;
}

export interface VerificationChallenge {
  question: string;
  expectedAnswer: number;
}

export interface RateLimitResult {
  allowed: boolean;
  waitSeconds: number;
  reason?: string;
}

export interface EmiPreviewResult {
  monthlyEmi: number;
  totalPayment: number;
  totalInterest: number;
}

export interface FdMaturityResult {
  maturityAmount: number;
  totalInterest: number;
  effectiveYieldPercent: number;
}

export function slugifyProjectName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function filterProjects(projects: ProjectItem[], category: string): ProjectItem[] {
  if (!category || category === 'All') {
    return projects;
  }
  return projects.filter((project) => project.category === category);
}

export function getNextProjectIndex(
  currentIndex: number,
  total: number,
  direction: 'next' | 'prev',
): number {
  if (total <= 0) return 0;
  if (direction === 'next') {
    return (currentIndex + 1) % total;
  }
  return (currentIndex - 1 + total) % total;
}

export function validateContactForm(input: ContactFormInput): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const trimmedName = input.name.trim();
  const trimmedEmail = input.email.trim();
  const trimmedPhone = input.phone.trim();
  const trimmedSubject = input.subject.trim();
  const trimmedMessage = input.message.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  const phoneAllowedChars = /^[0-9+\-()\s]{7,24}$/;
  const digitCount = trimmedPhone.replace(/\D/g, '').length;
  if (!phoneAllowedChars.test(trimmedPhone) || digitCount < 10 || digitCount > 15) {
    errors.phone = 'Please enter a valid phone number (10 to 15 digits).';
  }

  if (trimmedSubject.length < 3) {
    errors.subject = 'Please include a brief subject for your inquiry.';
  }

  if (trimmedMessage.length < 10) {
    errors.message = 'Please share a short message (at least 10 characters).';
  }

  return errors;
}

export function createVerificationChallenge(): VerificationChallenge {
  const useSubtraction = Math.random() < 0.4;
  if (useSubtraction) {
    const a = Math.floor(Math.random() * 14) + 12; // 12..25
    const b = Math.floor(Math.random() * 9) + 2; // 2..10
    return { question: `${a} - ${b} = ?`, expectedAnswer: a - b };
  }
  const a = Math.floor(Math.random() * 15) + 4; // 4..18
  const b = Math.floor(Math.random() * 9) + 2; // 2..10
  return { question: `${a} + ${b} = ?`, expectedAnswer: a + b };
}

export function verifyCaptchaAnswer(input: string, expectedAnswer: number): boolean {
  const trimmed = input.trim();
  if (!/^-?\d+$/.test(trimmed)) return false;
  return Number(trimmed) === expectedAnswer;
}

export function evaluateInquiryRateLimit(
  historyTimestamps: number[],
  nowMs: number,
): RateLimitResult {
  const COOLDOWN_MS = 60 * 1000; // 60 seconds between inquiries
  const WINDOW_MS = 15 * 60 * 1000; // 15-minute sliding window
  const MAX_PER_WINDOW = 3;

  const recent = historyTimestamps
    .filter((ts) => Number.isFinite(ts) && ts <= nowMs && nowMs - ts < WINDOW_MS)
    .sort((a, b) => a - b);

  if (recent.length > 0) {
    const lastTs = recent[recent.length - 1];
    const elapsed = nowMs - lastTs;
    if (elapsed < COOLDOWN_MS) {
      const waitSeconds = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
      return {
        allowed: false,
        waitSeconds,
        reason: `Please wait ${waitSeconds}s before sending another inquiry.`,
      };
    }
  }

  if (recent.length >= MAX_PER_WINDOW) {
    const oldestInWindow = recent[0];
    const waitSeconds = Math.max(1, Math.ceil((WINDOW_MS - (nowMs - oldestInWindow)) / 1000));
    const waitMinutes = Math.ceil(waitSeconds / 60);
    return {
      allowed: false,
      waitSeconds,
      reason: `Submission limit reached. Please try again in about ${waitMinutes} minute${waitMinutes > 1 ? 's' : ''}.`,
    };
  }

  return { allowed: true, waitSeconds: 0 };
}

export function hasValidationErrors(errors: ContactFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function calculateEmiPreview(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
): EmiPreviewResult {
  const safePrincipal = Math.max(0, principal);
  const safeTenure = Math.max(1, Math.round(tenureMonths));
  const monthlyRate = Math.max(0, annualRatePercent) / 12 / 100;

  if (safePrincipal === 0) {
    return { monthlyEmi: 0, totalPayment: 0, totalInterest: 0 };
  }

  if (monthlyRate === 0) {
    const emi = Math.round(safePrincipal / safeTenure);
    return {
      monthlyEmi: emi,
      totalPayment: Math.round(safePrincipal),
      totalInterest: 0,
    };
  }

  const factor = Math.pow(1 + monthlyRate, safeTenure);
  const rawEmi = (safePrincipal * monthlyRate * factor) / (factor - 1);
  const monthlyEmi = Math.round(rawEmi);
  const totalPayment = Math.round(rawEmi * safeTenure);
  const totalInterest = Math.max(0, totalPayment - Math.round(safePrincipal));

  return {
    monthlyEmi,
    totalPayment,
    totalInterest,
  };
}

export function calculateFdMaturity(
  deposit: number,
  annualRatePercent: number,
  tenureYears: number,
  compoundingPerYear = 4,
): FdMaturityResult {
  const safeDeposit = Math.max(0, deposit);
  const safeYears = Math.max(0.25, tenureYears);
  const rate = Math.max(0, annualRatePercent) / 100;
  const n = Math.max(1, compoundingPerYear);

  if (safeDeposit === 0) {
    return { maturityAmount: 0, totalInterest: 0, effectiveYieldPercent: 0 };
  }

  const rawMaturity = safeDeposit * Math.pow(1 + rate / n, n * safeYears);
  const maturityAmount = Math.round(rawMaturity);
  const totalInterest = Math.max(0, maturityAmount - Math.round(safeDeposit));
  const effectiveYieldPercent = Number(
    ((Math.pow(1 + rate / n, n) - 1) * 100).toFixed(2),
  );

  return {
    maturityAmount,
    totalInterest,
    effectiveYieldPercent,
  };
}

export function formatIndianCurrency(amount: number): string {
  const rounded = Math.round(amount);
  const isNegative = rounded < 0;
  const digits = Math.abs(rounded).toString();
  if (digits.length <= 3) {
    return `${isNegative ? '-' : ''}₹${digits}`;
  }
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const formattedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${isNegative ? '-' : ''}₹${formattedRest},${lastThree}`;
}
