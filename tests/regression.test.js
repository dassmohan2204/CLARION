import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { analyzeRules } from '../server/engine.js';
import { mergeGrokFindings } from '../server/grok.js';
import { analysisMetrics, buildProjectBrief, prioritizedQuestions } from '../client/reports/analysis-insights.js';
import { buildAnalysisReport } from '../client/reports/analysis-report.js';
import { createAnalysisPdf } from '../client/reports/analysis-pdf.js';

const redesign = readFileSync(new URL('./fixtures/website-redesign.txt', import.meta.url), 'utf8');
// Extracted directly from the original two-page Northstar Studio PDF.
const northstar = readFileSync(new URL('./fixtures/northstar-studio.txt', import.meta.url), 'utf8');
const byId = findings => Object.fromEntries(findings.map(finding => [finding.id, finding]));
const analyse = text => byId(analyzeRules(text));

describe('website redesign regression', () => {
  const findings = analyzeRules(redesign);
  const indexed = byId(findings);

  test.each([
    ['type', 'confirmed', /website redesign/i], ['pages', 'confirmed', /four pages/i],
    ['responsive', 'confirmed'], ['editable', 'confirmed'], ['contact form', 'confirmed'],
    ['seo', 'confirmed'], ['performance', 'confirmed'], ['testimonials', 'confirmed'], ['portfolio', 'confirmed'],
    ['design', 'unclear'], ['platform', 'unclear'], ['booking', 'optional'], ['budget', 'tentative', /approximately \$1,500/i],
    ['deadline', 'tentative', /approximately one month/i], ['current-url', 'missing'], ['team-email', 'missing'],
    ['hosting', 'missing'], ['content', 'unclear'], ['revisions', 'missing'], ['writing-help', 'confirmed'],
  ])('%s is classified as %s', (id, classification, value) => {
    expect(indexed[id]?.classification).toBe(classification);
    if (value) expect(indexed[id].value).toMatch(value);
  });

  test('does not promote the received date or existing assets into project deliverables', () => {
    expect(indexed.deadline.value).not.toContain('10 May 2027');
    for (const id of ['domain', 'existing-logo', 'existing-content']) expect(indexed[id].existing).toBe(true);
    const brief = buildProjectBrief(findings);
    const deliverables = brief.split('## Final Deliverables')[1];
    expect(deliverables).not.toMatch(/existing logo|booking integration|\$1,500|one month/i);
    expect(brief).toContain('## Existing Resources');
    expect(brief).toContain('## Risks and Dependencies');
  });

  test('retains verbatim source offsets and dependable metrics', () => {
    for (const finding of findings) {
      for (const citation of finding.evidence) expect(redesign.slice(citation.start, citation.end)).toBe(citation.text);
      for (const sentence of finding.supportingSentences) expect(redesign).toContain(sentence);
    }
    expect(analysisMetrics(findings)).toMatchObject({ confirmed: 11, missing: 6, tentative: 2, conflicts: 0, evidenceRate: 100 });
    expect(new Set(findings.map(finding => finding.id)).size).toBe(findings.length);
    const questions = prioritizedQuestions(findings).map(finding => finding.question);
    expect(questions[0]).toMatch(/budget/);
    expect(questions).toContain('Is appointment booking mandatory or optional?');
    expect(questions).toContain('Can you share your existing website URL?');
    expect(new Set(questions).size).toBe(questions.length);
  });
});

describe('original Northstar Studio PDF evaluation checklist', () => {
  const findings = analyzeRules(northstar);
  const result = byId(findings);

  test.each([
    ['type', 'confirmed', 'Website redesign'], ['pages', 'confirmed', 'four requested pages'],
    ['page-list', 'confirmed', 'Home, About, Services, Contact'], ['responsive', 'confirmed'],
    ['editable', 'confirmed'], ['contact form', 'confirmed'], ['seo', 'confirmed'], ['performance', 'confirmed'],
    ['budget', 'confirmed', '$1,500'], ['budget-flexibility', 'tentative'],
    ['platform', 'unclear', 'WordPress / Webflow'], ['booking', 'optional'], ['booking-tool', 'unclear', 'Calendly'],
    ['deadline', 'tentative', 'about a month'], ['design', 'unclear'], ['existing-content', 'confirmed'],
    ['writing-help', 'confirmed', 'make the wording sound better'], ['writing-scope-detail', 'unclear'],
    ['seo-scope', 'unclear'], ['objective', 'confirmed', 'Refresh the outdated website / Generate more enquiries'],
    ['current-url', 'missing'], ['hosting', 'missing'], ['hosting-access', 'missing'], ['team-email', 'missing'],
    ['final-copy', 'missing'], ['brand-assets', 'missing'], ['launch-date', 'missing'], ['approval-contact', 'missing'],
  ])('%s is classified as %s', (id, classification, value) => {
    expect(result[id]?.classification).toBe(classification);
    if (value) expect(result[id].value).toBe(value);
  });

  test('retains approximate budget wording and ignores document metadata and the evaluation appendix', () => {
    expect(result.budget).toMatchObject({ approximate: true, status: 'confirmed' });
    expect(result.budget.evidence[0].text).toContain('around $1,500');
    expect(result.deadline.status).toBe('unclear');
    expect(result.deadline.value).not.toContain('12 December 2026');
    const appendixStart = northstar.indexOf('Important testing note');
    expect(appendixStart).toBeGreaterThan(0);
    for (const finding of findings) for (const quote of finding.evidence) {
      expect(quote.end).toBeLessThan(appendixStart);
      expect(northstar.slice(quote.start, quote.end)).toBe(quote.text);
    }
  });

  test('renders goals, partial scope, optional features, and unresolved questions without claiming accuracy', () => {
    const brief = buildProjectBrief(findings);
    expect(brief).toMatch(/## Business Objectives\n- .*Generate more enquiries/);
    expect(brief).toMatch(/## Optional Features\n- Booking integration:/);
    expect(brief).toContain('confirmed planning target, approximate amount');
    expect(brief).toContain('Which pages need editing, and which need new copy?');
    expect(brief).toContain('What should SEO include beyond basic search visibility?');
    expect(brief.match(/What is the exact expected launch or delivery date\?/g)).toHaveLength(1);
    expect(brief.split('## Final Deliverables')[1]).not.toMatch(/booking integration|content-writing scope/i);
    expect(analysisMetrics(findings)).toMatchObject({ optional: 1, tentative: 2, conflicts: 0, missing: 9 });
  });
});

describe('request variants', () => {
  test.each([
    ['website', 'Build a website with four pages and a contact form.', { type: 'confirmed', pages: 'confirmed', 'contact form': 'confirmed' }],
    ['mobile app', 'Develop a mobile app for iOS and Android. Users must sign in. Include push notifications.', { type: 'confirmed', 'app-platforms': 'confirmed', 'app-scope': 'confirmed', 'push notifications': 'confirmed' }],
    ['e-commerce', 'Build an online store with a product catalogue and online payments.', { type: 'confirmed', 'product catalog': 'confirmed', 'payment gateway': 'confirmed' }],
    ['UI/UX', 'We need UI/UX design for 12 screens and the onboarding journey.', { type: 'confirmed', 'design-scope': 'confirmed', audience: 'missing' }],
    ['branding', 'Design a logo. Brand name: Oak & Pine. Deliver SVG and PNG.', { type: 'confirmed', name: 'confirmed', formats: 'confirmed' }],
    ['writing', 'We need content writing for five articles. Budget: $800.', { type: 'confirmed', 'writing-scope': 'confirmed', budget: 'confirmed' }],
    ['very vague', 'We need something nice soon.', { type: 'missing', deadline: 'unclear', budget: 'missing' }],
  ])('%s', (_name, request, expected) => {
    const received = analyse(request);
    for (const [id, classification] of Object.entries(expected)) expect(received[id]?.classification).toBe(classification);
  });

  test('distinguishes optional, uncertain, excluded, and required features', () => {
    const result = analyse('Build a website with a contact form, if possible add a blog. We are considering booking. We are not sure about testimonials. Do not include checkout.');
    expect(result['contact form'].classification).toBe('confirmed');
    expect(result.blog.classification).toBe('optional');
    expect(result.booking.classification).toBe('optional');
    expect(result.testimonials.classification).toBe('unclear');
    expect(result.checkout).toMatchObject({ classification: 'confirmed', excluded: true });
    const splitScope = analyse('We need a contact form without checkout. Do we need a blog?');
    expect(splitScope['contact form'].excluded).toBe(false);
    expect(splitScope.checkout.excluded).toBe(true);
    expect(splitScope.blog.classification).toBe('unclear');
    expect(analyse('Booking integration would be nice.').booking.classification).toBe('optional');
  });

  test('preserves intent and verbatim evidence across PDF line wrapping', () => {
    const request = 'Project: Website redesign\nDeadline: approximately\none month.\nIf possible, add appointment\nbooking integration.';
    const findings = analyse(request);
    expect(findings.deadline.classification).toBe('tentative');
    expect(findings.booking.classification).toBe('optional');
    const quote = findings.booking.evidence[0];
    expect(quote.text).toBe('appointment\nbooking integration');
    expect(request.slice(quote.start, quote.end)).toBe(quote.text);
  });

  test('distinguishes conflicting, equivalent, subsequently revised, and ambiguous dates', () => {
    expect(analyse('Launch on 10 May 2027. Launch on 20 May 2027.').deadline.classification).toBe('conflict');
    expect(analyse('Launch on 10 May 2027. Deadline: 2027-05-10.').deadline.classification).toBe('confirmed');
    expect(analyse('Launch on 10 May 2027. Revised launch date: 20 May 2027.').deadline.value).toBe('20 May 2027');
    expect(analyse('Launch on 05/06/2027.').deadline.classification).toBe('unclear');
    expect(analyse('Submitted on 12 May 2027. Build a website.').deadline.classification).toBe('missing');
    const milestones = analyse('Draft due on 2 May 2027. Launch on 20 May 2027.');
    expect(milestones['draft-deadline'].value).toBe('2 May 2027');
    expect(milestones.deadline.classification).toBe('confirmed');
  });

  test('extracts currency amounts and does not confuse alternatives or past costs with confirmed budgets', () => {
    expect(analyse('Budget: Rs. 25,000.').budget.value).toContain('25,000');
    expect(analyse('Budget: approximately $1.5k.').budget.classification).toBe('tentative');
    expect(analyse('Our budget is around $1,500.').budget.classification).toBe('tentative');
    const flexible = analyse('Our budget is $1,500, but it is flexible if scope changes.');
    expect(flexible.budget).toMatchObject({ classification: 'confirmed', value: '$1,500', approximate: false });
    expect(flexible['budget-flexibility'].classification).toBe('tentative');
    expect(analyse('Our budget is $1,500. It’s flexible if the plan makes sense.')['budget-flexibility'].classification).toBe('tentative');
    expect(analyse('Ideally in about a month.').deadline.classification).toBe('tentative');
    expect(analyse('Budget: $1,000 or $1,500.').budget.classification).toBe('unclear');
    expect(analyse('Budget: $1,000-$1,500.').budget.classification).toBe('unclear');
    expect(analyse('Budget: up to $1,500.').budget.value).toBe('up to $1,500');
    expect(analyse('Budget is up to $1,500. Our budget is $1,200.').budget.classification).toBe('confirmed');
    expect(analyse('Budget is up to $1,500. Our budget is $1,800.').budget.classification).toBe('conflict');
    expect(analyse('Build a website with three to five pages.').pages.classification).toBe('unclear');
    expect(analyse('Budget: $1,000. The budget is $1,500.').budget.classification).toBe('conflict');
    expect(analyse('We paid $500 last year. We need a new website.').budget.classification).toBe('missing');
    expect(analyse('Budget: $1500. Budget: USD 1,500.').budget.classification).toBe('confirmed');
  });
});

test('Grok adds grounded statements without overwriting contradictions or treating missing details as evidence', () => {
  const request = 'We need a website. We need audit logs. Maybe add a blog. Launch on 10 May 2027. Launch on 20 May 2027.';
  const item = (label, quote, status = 'confirmed') => ({ label, quotes: [quote], status, conflict: false, excluded: false, explanation: '', question: '' });
  const result = byId(mergeGrokFindings(request, [
    item('Audit logs', 'audit logs'), item('Audit logs', 'audit logs'), item('Blog', 'blog'),
    item('Timeline', 'unverified'), item('Launch date', '10 May 2027'), item('Admin permissions', 'website'),
  ]));
  expect(Object.values(result).filter(finding => finding.label === 'Audit logs')).toHaveLength(1);
  expect(result.g0.classification).toBe('confirmed');
  expect(result.blog.classification).toBe('optional');
  expect(result.deadline.classification).toBe('conflict');
  expect(Object.values(result).some(finding => finding.label === 'Admin permissions')).toBe(false);
});

test('Grok validation preserves the Northstar intent and rejects the tester appendix as evidence', () => {
  const item = (label, quote) => ({ label, quotes: [quote], status: 'confirmed', conflict: false, excluded: false, explanation: '', question: '' });
  const result = byId(mergeGrokFindings(northstar, [
    item('Platform selection', 'WordPress and Webflow'), item('Booking integration', 'book an introductory call'),
    item('Exact launch date', 'about a month'), item('Constraints', 'Approx. $1,500 budget'),
  ]));
  expect(result.platform.classification).toBe('unclear');
  expect(result.booking.classification).toBe('optional');
  expect(result['launch-date'].classification).toBe('missing');
  expect(Object.values(result).some(finding => finding.label === 'Constraints')).toBe(false);
});

test('HTML and PDF exports accept the structured brief and classification data', async () => {
  const findings = analyzeRules(redesign);
  const report = { request: redesign, engine: 'Rule-based engine', findings, brief: buildProjectBrief(findings), replies: {} };
  const html = buildAnalysisReport(report);
  expect(html).toContain('<h3>Final Deliverables</h3>');
  expect(html).toContain('Evidence-backed classifications');
  expect(html).toContain('Not measured for this request');
  const buffer = await new Promise(resolve => createAnalysisPdf(report).getBuffer(resolve));
  expect(Buffer.from(buffer).subarray(0, 5).toString()).toBe('%PDF-');
});

test('Northstar classifications survive Windows and Unix line endings', () => {
  const summary = source => analyzeRules(source).map(f => [f.id, f.classification]);
  const unix = northstar.replace(/\r\n/g, '\n');
  expect(summary(unix.replaceAll('\n', '\r\n'))).toEqual(summary(unix));
});
