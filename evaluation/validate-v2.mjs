import { analyzeRules } from '../server/engine.js';
import { revise } from '../client/evolution.js';

// Focused acceptance checks against the v2 prompt, separate from the legacy dataset.
const studio = 'Hi, I need a modern website for my design studio. It should have about 5 pages – Home, Services, Portfolio, About and Contact. My budget is around $1,500. I might want an online booking system if it fits the budget. I need it ready in about one month. Not sure if we should use WordPress or a custom build. We already have some written content for the About page. Please make it look professional and mobile-friendly.';
const original = analyzeRules(studio);
const replies = { budget: '$2,000', booking: 'Do not include online booking.', platform: 'WordPress' };
const updated = revise(original, replies);
let total = 0, failed = 0;
function check(name, actual, expected) {
  total++;
  if (actual === expected) return;
  failed++;
  console.error(name, 'expected', expected, 'received', actual);
}
function labels(name, fields, expected) {
  for (const [id, label] of Object.entries(expected))
    check(name + ' ' + id, fields.find(f => f.id === id)?.classification, label);
}
labels('Studio', original, {
  type: 'confirmed', design: 'confirmed', pages: 'tentative', budget: 'tentative',
  booking: 'optional', deadline: 'tentative', platform: 'unclear',
  'existing-content': 'confirmed', responsive: 'confirmed'
});
const stated = original.filter(f => f.classification !== 'missing');
check('Original quotes', stated.every(f => f.supportingSentences?.length &&
  f.supportingSentences.every(s => studio.includes(s))), true);
labels('Revision', updated, { budget: 'confirmed', platform: 'confirmed', deadline: 'tentative' });
check('Booking excluded', updated.find(f => f.id === 'booking')?.excluded, true);
const budget = updated.find(f => f.id === 'budget');
check('Updated budget', budget?.value, replies.budget);
check('Updated confidence', budget?.confidence, 0.95);
check('Updated supporting quote', budget?.supportingSentences?.includes(replies.budget), true);
labels('Spanish', analyzeRules('Necesito un sitio web. Mi presupuesto es de unos 1500 euros.'),
  { type: 'confirmed', budget: 'tentative' });
console.log(total - failed, 'of', total, 'checks passed');
process.exitCode = failed ? 1 : 0;
