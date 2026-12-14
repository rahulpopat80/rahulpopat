export type StaticPageRoute =
  | '/'
  | '/about'
  | '/projects'
  | '/contact'
  | '/login/admin'
  | '/admin'
  | '/admin/inquiry'
  | '/admin/projects'
  | '/404';

export type PageRoute = StaticPageRoute | `/project/${string}`;

export const DEFAULT_CATEGORIES = ['Finance', 'Excel & Office', 'Banking'] as const;

export interface InquiryItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface SocialLinkItem {
  id: 'email' | 'instagram' | 'youtube' | 'facebook' | 'github';
  label: string;
  handle: string;
  href: string;
  external: boolean;
}

export interface PricingOption {
  id: string;
  name: string;
  price: number;
  note?: string;
}

export interface ProjectPricing {
  enabled: boolean;
  mode: 'single' | 'selection';
  amount?: number;
  label?: string;
  options?: PricingOption[];
}

export type ProjectSectionType =
  | 'description'
  | 'highlights'
  | 'specs'
  | 'emi-calculator'
  | 'fd-calculator'
  | 'cta';

export interface ProjectSpecRow {
  label: string;
  value: string;
}

export interface ProjectSection {
  id: string;
  type: ProjectSectionType;
  title: string;
  content?: string;
  items?: string[];
  specs?: ProjectSpecRow[];
  defaultAmount?: number;
  defaultRate?: number;
  defaultTenure?: number;
  buttonLabel?: string;
  buttonUrl?: string;
}

export interface ProjectItem {
  id: string;
  slug: string;
  number: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  details: string;
  deliverables: string[];
  tools: string[];
  liveUrl?: string;
  domainLabel?: string;
  imageUrl?: string;
  imageAlt: string;
  visualScheme: 'photo' | 'ledger-schematic' | 'deposit-ladder' | 'office-curriculum';
  supportsCalculatorPreview?: boolean;
  pricing?: ProjectPricing;
  sections?: ProjectSection[];
}

export const PORTRAIT_SRC = '/src/assets/images/rahul_popat_portrait_clean.jpg';

export const PROFILE = {
  fullName: 'Rahul Jashavantrai Popat',
  shortName: 'Rahul Popat',
  domain: 'rahulpopat.in',
  financeDomain: 'finance.rahulpopat.in',
  financeTitle: 'Rahul Popat Finance',
  financeUrl: 'https://finance.rahulpopat.in/',
  dob: '22/07/1980',
  dobLong: '22 July 1980',
  email: 'rahuljcombank@gmail.com',
  role: 'Senior Officer',
  bankShort: 'JCOM Bank',
  bankFull: 'The Junagadh Commercial Co-Operative Bank Limited',
  location: 'Junagadh, Gujarat',
  degree: 'BBA Graduate',
  rankHonor: '3rd Rank in BBA, Gujarat',
  awardPresenter: 'Rajyapal Shri Acharya Devvrat',
};

export const SOCIAL_LINKS: readonly SocialLinkItem[] = [
  {
    id: 'email',
    label: 'Email',
    handle: 'rahuljcombank@gmail.com',
    href: 'mailto:rahuljcombank@gmail.com',
    external: false,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@rahul_jnd',
    href: 'https://www.instagram.com/rahul_jnd/',
    external: true,
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handle: '@rahulpopat3347',
    href: 'https://www.youtube.com/@rahulpopat3347',
    external: true,
  },
  {
    id: 'facebook',
    label: 'Facebook',
    handle: 'Rahul Popat · Junagadh',
    href: 'https://www.facebook.com/search/top?q=Rahul%20Popat%20Junagadh',
    external: true,
  },
  {
    id: 'github',
    label: 'GitHub',
    handle: 'rahulpopat80',
    href: 'https://github.com/rahulpopat80',
    external: true,
  },
] as const;

export const ABOUT_FACTS = [
  { label: 'Name', value: 'Rahul Jashavantrai Popat' },
  { label: 'Date of Birth', value: '22/07/1980' },
  { label: 'Position', value: 'Senior Officer, JCOM Bank' },
  { label: 'Bank', value: 'The Junagadh Commercial Co-Operative Bank Limited' },
  { label: 'Education', value: 'Bachelor of Business Administration (BBA)' },
  { label: 'Recognition', value: '3rd Rank in BBA in Gujarat · Awarded by Rajyapal Shri Acharya Devvrat' },
  { label: 'Expertise', value: 'Microsoft Excel, Microsoft Office & Co-Operative Banking' },
  { label: 'Location', value: 'Junagadh, Gujarat, India' },
];

export const CORE_AREAS = [
  {
    index: '01',
    title: 'Banking',
    text: 'Senior Officer at The Junagadh Commercial Co-Operative Bank Limited (JCOM Bank) handling commercial co-operative operations, credit scrutiny, and customer advisory.',
  },
  {
    index: '02',
    title: 'Microsoft Excel',
    text: 'Financial models, PivotTables, automated reconciliation sheets, loan schedules, and branch MIS.',
  },
  {
    index: '03',
    title: 'Microsoft Office',
    text: 'Formal banking proposals, audit documentation, mail-merge notices, and management presentations.',
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'rahul-popat-finance',
    slug: 'rahul-popat-finance',
    number: '01',
    title: 'Rahul Popat Finance',
    category: 'Finance',
    year: '2025',
    summary: 'Personal finance portal for clear loan EMI planning, deposit calculations, and banking guidance.',
    details:
      'Built at finance.rahulpopat.in to help families and business owners understand loan commitments, fixed deposits, and everyday banking decisions in simple terms.',
    deliverables: [
      'Live subdomain at finance.rahulpopat.in',
      'Loan EMI and deposit maturity calculators',
      'Plain-language co-operative banking guides',
    ],
    tools: ['Personal Finance', 'EMI Modeling', 'Web Portal'],
    liveUrl: 'https://finance.rahulpopat.in/',
    domainLabel: 'Rahul Popat Finance',
    imageUrl: '/src/assets/images/project_finance_portal_1797080520981.jpg',
    imageAlt: 'Financial workspace with laptop and ledger notebook',
    visualScheme: 'photo',
    supportsCalculatorPreview: true,
    pricing: { enabled: false, mode: 'single' },
    sections: [
      {
        id: 'rpf-desc',
        type: 'description',
        title: 'Overview',
        content:
          'Built at finance.rahulpopat.in to help families and business owners understand loan commitments, fixed deposits, and everyday banking decisions without complicated financial jargon.',
      },
      {
        id: 'rpf-highlights',
        type: 'highlights',
        title: 'Key Features',
        items: [
          'Live subdomain at finance.rahulpopat.in',
          'Loan EMI and deposit maturity calculators',
          'Plain-language co-operative banking guides',
        ],
      },
      {
        id: 'rpf-emi',
        type: 'emi-calculator',
        title: 'Loan EMI Estimator',
        defaultAmount: 1000000,
        defaultRate: 9.0,
        defaultTenure: 60,
      },
      {
        id: 'rpf-fd',
        type: 'fd-calculator',
        title: 'Fixed Deposit Maturity Estimator',
        defaultAmount: 500000,
        defaultRate: 7.25,
        defaultTenure: 3,
      },
    ],
  },
  {
    id: 'credit-appraisal-sheet',
    slug: 'credit-appraisal-workbook',
    number: '02',
    title: 'Credit Appraisal Workbook',
    category: 'Banking',
    year: '2024',
    summary: 'Structured Excel model automating borrower ratio checks, DSCR, and collateral coverage.',
    details:
      'A practical Excel credit review workbook used to verify balance sheets, compute debt-service ratios, and print one-page committee summaries.',
    deliverables: [
      'DSCR, Current Ratio and security margin formulas',
      'Repayment stress-test schedules',
      'Print-ready sanction summary sheet',
    ],
    tools: ['Microsoft Excel', 'Credit Analysis', 'Ratio Modeling'],
    imageUrl: '/src/assets/images/project_banking_credit_1797080522988.jpg',
    imageAlt: 'Classic commercial bank architectural hall',
    visualScheme: 'photo',
    supportsCalculatorPreview: true,
    pricing: { enabled: false, mode: 'single' },
    sections: [
      {
        id: 'caw-desc',
        type: 'description',
        title: 'Overview',
        content:
          'A practical Excel credit review workbook used to verify balance sheets, compute debt-service coverage ratios (DSCR), evaluate working capital limits, and print crisp one-page sanction summaries.',
      },
      {
        id: 'caw-specs',
        type: 'specs',
        title: 'Workbook Specifications',
        specs: [
          { label: 'Format', value: 'Microsoft Excel (.xlsx)' },
          { label: 'Key Ratios', value: 'DSCR, Current Ratio, TOL/TNW, Security Margin' },
          { label: 'Output', value: 'Print-ready A4 Sanction Committee Sheet' },
        ],
      },
      {
        id: 'caw-emi',
        type: 'emi-calculator',
        title: 'Repayment Stress-Test Estimator',
        defaultAmount: 2500000,
        defaultRate: 10.25,
        defaultTenure: 84,
      },
    ],
  },
  {
    id: 'branch-mis-reconciliation',
    slug: 'branch-mis-reconciliation',
    number: '03',
    title: 'Branch MIS & Reconciliation',
    category: 'Excel & Office',
    year: '2024',
    summary: 'Multi-sheet Excel ledger consolidating daily deposits, advances, and variance flags.',
    details:
      'Uses structured tables, lookups, and PivotTables to reconcile opening and closing balances cleanly without manual re-entry.',
    deliverables: [
      'Automated mismatch flags across ledgers',
      'PivotTable deposit and advance summaries',
      'Zero-plugin standard Microsoft Excel build',
    ],
    tools: ['Microsoft Excel', 'PivotTables', 'MIS'],
    imageAlt: 'Branch MIS reconciliation ledger schematic',
    visualScheme: 'ledger-schematic',
    pricing: { enabled: false, mode: 'single' },
    sections: [
      {
        id: 'bmis-desc',
        type: 'description',
        title: 'Overview',
        content:
          'Uses structured tables, lookups, and PivotTables to reconcile opening and closing balances cleanly across branch registers without manual re-entry.',
      },
      {
        id: 'bmis-highlights',
        type: 'highlights',
        title: 'Included Components',
        items: [
          'Automated mismatch flags across daily ledgers',
          'PivotTable deposit and advance summaries',
          'Zero-macro standard Microsoft Excel build',
        ],
      },
    ],
  },
  {
    id: 'deposit-maturity-planner',
    slug: 'deposit-maturity-planner',
    number: '04',
    title: 'Deposit Maturity Planner',
    category: 'Finance',
    year: '2025',
    summary: 'Side-by-side comparator for cumulative fixed deposits, quarterly payouts, and savings ladders.',
    details:
      'Designed as part of finance.rahulpopat.in so depositors can compare quarterly income vs. cumulative maturity across 1 to 5 year horizons.',
    deliverables: [
      'Quarterly vs. cumulative yield comparison',
      'Staggered deposit ladder schedules',
      'Clear INR compounding breakdown',
    ],
    tools: ['Compounding Math', 'Excel', 'Depositor Planning'],
    liveUrl: 'https://finance.rahulpopat.in',
    domainLabel: 'finance.rahulpopat.in',
    imageAlt: 'Deposit maturity ladder diagram',
    visualScheme: 'deposit-ladder',
    supportsCalculatorPreview: true,
    pricing: { enabled: false, mode: 'single' },
    sections: [
      {
        id: 'dmp-desc',
        type: 'description',
        title: 'Overview',
        content:
          'Designed as part of finance.rahulpopat.in so depositors can compare quarterly interest income against cumulative maturity across 1 to 10 year deposit horizons.',
      },
      {
        id: 'dmp-fd',
        type: 'fd-calculator',
        title: 'Deposit Maturity Calculator',
        defaultAmount: 500000,
        defaultRate: 7.5,
        defaultTenure: 5,
      },
    ],
  },
  {
    id: 'office-audit-templates',
    slug: 'audit-office-templates',
    number: '05',
    title: 'Audit & Office Templates',
    category: 'Excel & Office',
    year: '2023',
    summary: 'Standardized Microsoft Word and PowerPoint packs for board reviews and formal correspondence.',
    details:
      'Clean document templates covering quarterly review decks, compliance checklists, and formal banking circulars.',
    deliverables: [
      'Board presentation slides linked to Excel charts',
      'Mail-merge Word notice templates',
      'Audit verification checklists',
    ],
    tools: ['Microsoft Word', 'Microsoft PowerPoint', 'Compliance'],
    imageUrl: '/src/assets/images/project_office_suite_1797080525244.jpg',
    imageAlt: 'Bound corporate audit reports stacked neatly',
    visualScheme: 'photo',
    pricing: { enabled: false, mode: 'single' },
    sections: [
      {
        id: 'aot-desc',
        type: 'description',
        title: 'Overview',
        content:
          'Clean document templates covering quarterly review decks, compliance checklists, and formal banking circulars designed for everyday branch clarity.',
      },
      {
        id: 'aot-highlights',
        type: 'highlights',
        title: 'Included Templates',
        items: [
          'Board presentation slides linked to Excel charts',
          'Mail-merge Word notice templates',
          'Audit verification checklists',
        ],
      },
    ],
  },
];
