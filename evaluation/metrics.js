import { analyzeRules } from '../server/engine.js';

export function evaluate(samples, analyze = analyzeRules) {
  const categories = ['confirmed', 'unclear', 'missing', 'optional', 'tentative', 'conflict'];
  const scores = Object.fromEntries(categories.map(c => [c, { tp: 0, fp: 0, fn: 0 }]));
  const errors = [];
  for (const { text, labels } of samples) {
    const actual = new Map();
    for (const { id, classification } of analyze(text)) {
      if (!Object.hasOwn(scores, classification)) throw new Error('Unknown category for ' + id);
      if (actual.has(id)) {
        scores[classification].fp++;
        errors.push({ text, id, predicted: classification, reason: 'duplicate prediction' });
      } else actual.set(id, classification);
    }
    for (const id of new Set([...Object.keys(labels), ...actual.keys()])) {
      const expected = labels[id], predicted = actual.get(id);
      if (expected === predicted) scores[expected].tp++;
      else {
        if (expected) scores[expected].fn++;
        if (predicted) scores[predicted].fp++;
        errors.push({ text, id, expected, predicted });
      }
    }
  }
  for (const row of Object.values(scores)) {
    const { tp, fp, fn } = row;
    row.precision = tp / (tp + fp || 1);
    row.recall = tp / (tp + fn || 1);
    row.f1 = 2 * tp / (2 * tp + fp + fn || 1);
  }
  const labelled = samples.reduce((sum, sample) => sum + Object.keys(sample.labels).length, 0);
  const exact = samples.length - new Set(errors.map(e => e.text)).size;
  return { samples: samples.length, labelled, exact, scores, errors };
}
