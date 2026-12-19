import { expect, test } from 'vitest';
import { analyzeRules } from '../server/engine.js';
import { revise } from '../client/evolution.js';

test.each([
  ['Presupuesto: €1.500,50.', 'budget', 'confirmed', '€1,500.50', '€1.500,50'],
  ['Presupuesto: 1.500,50 €.', 'budget', 'confirmed', '€1,500.50', '1.500,50 €'],
  ['Presupuesto de unos 850,75€.', 'budget', 'tentative', 'around €850.75', 'unos 850,75€'],
  ['Budget is €1,500.50.', 'budget', 'confirmed', '€1,500.50', '€1,500.50'],
  ['Presupuesto de unos 2.450,50 euros.', 'budget', 'tentative', 'around 2,450.50 euros', 'unos 2.450,50 euros'],
  ['Presupuesto de 850,75 dólares.', 'budget', 'confirmed', '850.75 dollars', '850,75 dólares'],
  ['Quiero unas seis páginas.', 'pages', 'tentative', 'around 6 pages', 'unas seis páginas'],
  ['La necesito lista en aproximadamente tres semanas.', 'deadline', 'tentative', 'approximately 3 weeks', 'aproximadamente tres semanas'],
  ['Si el presupuesto lo permite, incluir reservas en línea.', 'booking', 'optional', 'online booking', 'reservas en línea'],
  ['Necesito un sitio web compatible con móviles.', 'responsive', 'confirmed', 'mobile-friendly', 'compatible con móviles'],
  ['Ya tenemos algo de texto escrito.', 'existing-content', 'confirmed', 'Ya tenemos algo de texto escrito.', 'Ya tenemos algo de texto escrito.'],
])('%s', (source, id, classification, value, quote) => {
  const field = analyzeRules(source).find(item => item.id === id);
  expect(field).toMatchObject({ classification, value, supportingSentences: [source] });
  const span = field.evidence[0];
  expect(source.slice(span.start, span.end)).toBe(quote);
});

test('revision retains original evidence and quotes only the current answer', () => {
  const source = 'Presupuesto de unos 1.500 euros.';
  const fields = analyzeRules(source);
  const budget = replies => revise(fields, replies).find(f => f.id === 'budget');
  const original = budget({});
  const final = budget({ budget: '1.800,50 €' });
  expect(final).toMatchObject({ classification: 'confirmed', confidence: 0.95,
    supportingSentences: [source, '1.800,50 €'], evidence: original.evidence });
  expect(budget({ budget: 'unos €2.000,50' })).toMatchObject({
    classification: 'tentative', confidence: 0.8, supportingSentences: [source, 'unos €2.000,50']
  });
  expect(budget({})).toMatchObject({ confidence: 0.8, supportingSentences: [source] });
});
