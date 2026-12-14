import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PROFILE, PROJECTS } from '../content/portfolioData.ts';
import { getRouteSeoMetadata } from './seo.ts';
import {
  calculateEmiPreview,
  calculateFdMaturity,
  createVerificationChallenge,
  evaluateInquiryRateLimit,
  filterProjects,
  formatIndianCurrency,
  hasValidationErrors,
  slugifyProjectName,
  validateContactForm,
  verifyCaptchaAnswer,
} from './portfolioLogic.ts';
import {
  getPageTitle,
  getProjectSlugFromRoute,
  isAdminProtectedRoute,
  normalizeRoute,
} from './router.ts';
import {
  createSession,
  extractBearerToken,
  hashPassword,
  revokeSession,
  validateSessionToken,
  verifyAdminCredentials,
  verifyPasswordHash,
} from '../../server/auth.ts';
import { isSafeUrl, resolveSafeUploadPath } from '../../server/store.ts';

test('profile reflects full bank name, 3rd Rank in BBA in Gujarat, and Rajyapal Shri Acharya Devvrat', () => {
  assert.equal(PROFILE.bankShort, 'JCOM Bank');
  assert.equal(PROFILE.bankFull, 'The Junagadh Commercial Co-Operative Bank Limited');
  assert.match(PROFILE.rankHonor, /3rd Rank/i);
  assert.match(PROFILE.awardPresenter, /Acharya Devvrat/i);
  assert.equal(PROFILE.dob, '22/07/1980');
  assert.equal(PROFILE.shortName, 'Rahul Popat');
  assert.equal(PROFILE.fullName, 'Rahul Jashavantrai Popat');
});

test('normalizeRoute maps static, admin, and dynamic /project/{slug} routes cleanly', () => {
  assert.equal(normalizeRoute('/'), '/');
  assert.equal(normalizeRoute('/about'), '/about');
  assert.equal(normalizeRoute('/projects/'), '/projects');
  assert.equal(normalizeRoute('/project/rahul-popat-finance/'), '/project/rahul-popat-finance');
  assert.equal(getProjectSlugFromRoute('/project/rahul-popat-finance'), 'rahul-popat-finance');
  assert.equal(normalizeRoute('/project/bad slug!'), '/404');
  assert.equal(normalizeRoute('/contact'), '/contact');
  assert.equal(normalizeRoute('/login/admin/'), '/login/admin');
  assert.equal(normalizeRoute('/admin'), '/admin');
  assert.equal(normalizeRoute('/admin/inquiry/'), '/admin/inquiry');
  assert.equal(normalizeRoute('/admin/projects'), '/admin/projects');
  assert.equal(normalizeRoute('/unknown'), '/404');

  assert.equal(isAdminProtectedRoute('/admin'), true);
  assert.equal(isAdminProtectedRoute('/admin/inquiry'), true);
  assert.equal(isAdminProtectedRoute('/admin/projects'), true);
  assert.equal(isAdminProtectedRoute('/project/rahul-popat-finance'), false);

  assert.match(getPageTitle('/admin/inquiry', false), /404/);
  assert.match(getPageTitle('/admin/inquiry', true), /Inquiries/);
  assert.match(getPageTitle('/project/rahul-popat-finance', false, 'Rahul Popat Finance'), /Rahul Popat Finance/);
});

test('slugifyProjectName generates clean URL slugs', () => {
  assert.equal(slugifyProjectName('GST Advisory & Tax Pack!'), 'gst-advisory-tax-pack');
  assert.equal(slugifyProjectName('  Rahul Popat Finance  '), 'rahul-popat-finance');
});

test('filterProjects filters by default and custom categories cleanly', () => {
  const all = filterProjects(PROJECTS, 'All');
  assert.equal(all.length, PROJECTS.length);

  const finance = filterProjects(PROJECTS, 'Finance');
  assert.ok(finance.length >= 1);
  assert.ok(finance.every((p) => p.category === 'Finance'));
  assert.ok(finance.some((p) => p.liveUrl === 'https://finance.rahulpopat.in/'));

  const excel = filterProjects(PROJECTS, 'Excel & Office');
  assert.ok(excel.length >= 1);
  assert.ok(excel.every((p) => p.category === 'Excel & Office'));
});

test('validateContactForm enforces all required fields including phone strictly', () => {
  const invalid = validateContactForm({
    name: '',
    email: 'not-an-email',
    phone: '12345',
    subject: 'A',
    message: 'Short',
  });
  assert.equal(hasValidationErrors(invalid), true);
  assert.ok(invalid.phone);

  const valid = validateContactForm({
    name: 'Mahesh Shah',
    email: 'mahesh@example.com',
    phone: '+91 98250 12345',
    subject: 'Banking inquiry',
    message: 'Hello Rahul sir, I would like to connect regarding finance.',
  });
  assert.equal(hasValidationErrors(valid), false);
});

test('captcha verification and sliding-window inquiry rate limiter block spam/DDoS bursts', () => {
  const challenge = createVerificationChallenge();
  assert.equal(verifyCaptchaAnswer(String(challenge.expectedAnswer), challenge.expectedAnswer), true);
  assert.equal(verifyCaptchaAnswer(String(challenge.expectedAnswer + 1), challenge.expectedAnswer), false);
  assert.equal(verifyCaptchaAnswer('abc', challenge.expectedAnswer), false);

  const now = 1_700_000_000_000;
  assert.equal(evaluateInquiryRateLimit([], now).allowed, true);
  // 20s after last inquiry -> blocked by 60s cooldown
  const cooldown = evaluateInquiryRateLimit([now - 20_000], now);
  assert.equal(cooldown.allowed, false);
  assert.equal(cooldown.waitSeconds, 40);
  // 3 inquiries in last 10 minutes -> blocked by 15-min window cap
  const capped = evaluateInquiryRateLimit([now - 600_000, now - 400_000, now - 120_000], now);
  assert.equal(capped.allowed, false);
  assert.ok(capped.waitSeconds > 0);
});

test('calculateEmiPreview, calculateFdMaturity, and formatIndianCurrency compute accurate INR figures', () => {
  const emi = calculateEmiPreview(1000000, 9, 60);
  assert.equal(emi.monthlyEmi, 20758);
  assert.equal(formatIndianCurrency(1000000), '₹10,00,000');

  const fd = calculateFdMaturity(500000, 7.25, 3, 4);
  assert.equal(fd.maturityAmount, 620273);
  assert.equal(fd.totalInterest, 120273);
  assert.equal(fd.effectiveYieldPercent, 7.45);
});

test('server auth hashes passwords with scrypt, verifies credentials, and manages Bearer sessions', () => {
  const { salt, passwordHash } = hashPassword('sample-pass-987');
  assert.equal(verifyPasswordHash('sample-pass-987', salt, passwordHash), true);
  assert.equal(verifyPasswordHash('wrong-pass', salt, passwordHash), false);

  const stored = {
    username: 'OWNER',
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  assert.equal(verifyAdminCredentials('OWNER', 'sample-pass-987', stored), true);
  assert.equal(verifyAdminCredentials('OWNER', 'wrong-pass', stored), false);
  assert.equal(verifyAdminCredentials('OTHER', 'sample-pass-987', stored), false);

  const token = createSession('OWNER');
  assert.equal(extractBearerToken(`Bearer ${token}`), token);
  assert.equal(validateSessionToken(token)?.username, 'OWNER');
  revokeSession(token);
  assert.equal(validateSessionToken(token), null);
});

test('server store URL validator and upload path resolver block unsafe schemes and traversal', () => {
  assert.equal(isSafeUrl('https://finance.rahulpopat.in'), true);
  assert.equal(isSafeUrl('/uploads/abc123.png'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeUrl('/uploads/../secret.png'), false);

  assert.equal(resolveSafeUploadPath('../store.json'), null);
  assert.equal(resolveSafeUploadPath('malicious.svg'), null);
  assert.ok(resolveSafeUploadPath('123e4567-e89b-12d3-a456-426614174000.png'));
});

test('SEO metadata sets per-route canonicals, blocks admin/404 indexing, and sitemap excludes admin routes', () => {
  const home = getRouteSeoMetadata('/');
  assert.equal(home.canonicalUrl, 'https://rahulpopat.in/');
  assert.equal(home.robots, 'index,follow');

  const about = getRouteSeoMetadata('/about');
  assert.equal(about.canonicalUrl, 'https://rahulpopat.in/about');
  assert.equal(about.robots, 'index,follow');
  assert.match(about.title, /Rahul Jashavantrai Popat/);

  const projectSeo = getRouteSeoMetadata('/project/rahul-popat-finance', false, PROJECTS[0]);
  assert.equal(projectSeo.canonicalUrl, 'https://rahulpopat.in/project/rahul-popat-finance');
  assert.equal(projectSeo.robots, 'index,follow');

  assert.equal(getRouteSeoMetadata('/admin/inquiry', true).robots, 'noindex,nofollow');
  assert.equal(getRouteSeoMetadata('/login/admin').robots, 'noindex,nofollow');
  assert.equal(getRouteSeoMetadata('/404').robots, 'noindex,nofollow');

  const sitemap = fs.readFileSync(path.resolve('public/sitemap.xml'), 'utf8');
  assert.match(sitemap, /https:\/\/rahulpopat\.in\//);
  assert.match(sitemap, /https:\/\/rahulpopat\.in\/about/);
  assert.match(sitemap, /https:\/\/rahulpopat\.in\/projects/);
  assert.match(sitemap, /https:\/\/rahulpopat\.in\/contact/);
  assert.doesNotMatch(sitemap, /\/admin|\/login/);

  const robots = fs.readFileSync(path.resolve('public/robots.txt'), 'utf8');
  assert.match(robots, /Disallow:\s*\/admin/);
  assert.match(robots, /Sitemap:\s*https:\/\/rahulpopat\.in\/sitemap\.xml/);
});
