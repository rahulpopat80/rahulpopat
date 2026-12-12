import type { ProjectItem } from '../content/portfolioData';

export interface ContactFormInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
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
  const trimmedSubject = input.subject.trim();
  const trimmedMessage = input.message.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (trimmedSubject.length < 3) {
    errors.subject = 'Please include a brief subject for your inquiry.';
  }

  if (trimmedMessage.length < 10) {
    errors.message = 'Please share a short message (at least 10 characters).';
  }

  return errors;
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
