import { withTimeout } from '../client/operation.js';
import { expect, test, vi } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import samples from '../evaluation/dataset.js';
import { evaluate } from '../evaluation/metrics.js';
import { analyzeRules } from '../server/engine.js';
import { detectLanguage } from '../server/language.js';
import { revise, restore, validAnalysis } from '../client/evolution.js';
import { buildProjectBrief } from '../client/reports/analysis-insights.js';
import { buildAnalysisReport } from '../client/reports/analysis-report.js';
import { documentXml } from '../client/documents/docx.js';
import { filterOcr } from '../client/documents/request-ocr.js';

test('all categories have ground truth and distinct requests', () => {
  expect(new Set(samples.map(s => s.text)).size).toBe(40);
  for (const row of Object.values(evaluate(samples).scores)) expect(row.tp + row.fn).toBeGreaterThan(0);
});

test('wrong, omitted and extra fields count independently', () => {
  const { scores } = evaluate([{ text: '', labels: { a: 'missing', b: 'confirmed', c: 'confirmed' } }],
    () => ['a', 'b', 'd'].map(id => ({ id, classification: 'confirmed' })));
  expect(scores.missing.fn).toBe(1);
  expect(scores.confirmed).toMatchObject({ tp: 1, fp: 2, fn: 1, precision: 1/3, recall: .5, f1: .4 });
});

test('Spanish evidence uses source offsets, including after emoji', () => {
  const text = '🌙 Necesito un sitio web con 4 páginas. Quizás un blog.';
  expect(detectLanguage(text)).toBe('es');
  expect(detectLanguage('We need a logo')).toBe('en');
  expect(detectLanguage('你好')).toBe('und');
  const items = analyzeRules(text);
  expect(items.find(f => f.id === 'blog').classification).toBe('optional');
  expect(items.find(f => f.id === 'type').evidence[0].text).toBe('sitio web');
  for (const span of items.flatMap(f => f.evidence)) expect(text.slice(span.start, span.end)).toBe(span.text);
});

test.each([['$950', 'confirmed'], ['around $900', 'tentative'], ['not sure', 'unclear'], ['no sé', 'unclear'],
  ['$200. Budget is $400.', 'conflict']])('budget answer %s → %s', (budget, expected) => {
  const original = analyzeRules('We need a website.');
  const revised = revise(original, { budget });
  expect(revised.find(f => f.id === 'budget').classification).toBe(expected);
  expect(revise(original, {}).find(f => f.id === 'budget').classification).toBe('missing');
  const brief = buildProjectBrief(revised);
  expect(brief).toContain(budget);
  const html = buildAnalysisReport({ findings: revised, brief, request: 'Website', engine: 'Rules', replies: { budget } });
  expect(html.includes('Confirmed by client reply.')).toBe(expected === 'confirmed');
});

test('saved type introduces app questions without false source offsets', () => {
  const result = { engine: 'Rules', findings: analyzeRules('Please help.') };
  const saved = { text: 'Please help.', result, replies: { type: 'mobile app', 'app-platforms': 'Android' } };
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(saved) });
  try {
    const state = restore();
    const items = revise(state.result.findings, state.replies);
    expect(items.find(f => f.id === 'app-platforms')).toMatchObject({ value: 'Android', evidence: [], status: 'confirmed' });
    expect(items.find(f => f.id === 'app-scope').status).toBe('missing');
  } finally { vi.unstubAllGlobals(); }
});

test('DOCX reads the body only and refuses missing content', () => {
  const body = '<w:p>Presupuesto</w:p>';
  expect(documentXml(zipSync({ 'word/document.xml': strToU8(body), 'other': strToU8('ignore') }))).toBe(body);
  expect(() => documentXml(zipSync({}))).toThrow();
});

test('low confidence OCR output is suppressed', () => {
  expect(filterOcr({ text: 'noise', confidence: 12 })).toBe('');
  expect(filterOcr({ text: ' logo ', confidence: 90 })).toBe('logo');
});

test('a firm launch date supersedes the tentative deadline once', () => {
  const original = analyzeRules('We need a website. We hope to launch by June 15, 2027.');
  for (const id of ['launch-date', 'deadline']) {
    const updated = revise(original, { [id]: 'July 20, 2027' });
    const dates = updated.filter(item => ['deadline', 'launch-date'].includes(item.id));
    expect(dates).toHaveLength(1);
    expect(dates[0].classification).toBe('confirmed');
  }
});

test('a stalled job times out and a later job can finish', async () => {
  await expect(withTimeout(new Promise(() => {}), 5, 'timeout')).rejects.toThrow('timeout');
  expect(await withTimeout(Promise.resolve('retry'), 100, 'timeout')).toBe('retry');
});

test('damaged storage does not prevent starting a new brief', () => {
  vi.stubGlobal('localStorage', { getItem: () => '{broken' });
  try { expect(restore()).toEqual({}); }
  finally { vi.unstubAllGlobals(); }
});

test('all labelled development cases remain aligned', () => {
  expect(evaluate(samples).errors).toEqual([]);
});

test('duplicate predictions reduce precision', () => {
  const prediction = { id: 'budget', classification: 'confirmed' };
  const report = evaluate([{ text: 'Budget $20', labels: { budget: 'confirmed' } }], () => [prediction, prediction]);
  expect(report.scores.confirmed.precision).toBe(0.5);
});

test('invalid evidence cannot break a restored workspace', () => {
  const findings = analyzeRules('Website');
  findings[0].evidence = [null];
  expect(validAnalysis({ engine: 'Rules', findings }, 'Website')).toBe(false);
});

test.each([['budget', '$300 to $500'], ['budget', '5 pages'], ['deadline', '2027-02-29'], ['deadline', '12345'], ['pages', '5 to 7']])(
  'an ambiguous or invalid %s reply stays open: %s', (id, value) => {
    const findings = revise(analyzeRules('Build a website.'), { [id]: value });
    expect(findings.find(f => f.id === id).classification).toBe('unclear');
  });
