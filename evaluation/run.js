import samples from './dataset.js';
import { evaluate } from './metrics.js';

const report = evaluate(samples);
if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
else {
  console.log(report.exact + '/' + report.samples, 'exact requests,', report.labelled, 'labelled fields,', report.errors.length, 'field mismatches');
  console.table(report.scores);
  if (report.errors.length) console.table(report.errors);
}
