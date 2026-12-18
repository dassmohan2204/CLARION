import { readFileSync, writeFileSync } from 'node:fs';
import pdfMake from 'pdfmake/build/pdfmake.js';
import fonts from 'pdfmake/build/vfs_fonts.js';
import samples from '../evaluation/dataset.js';
import { evaluate } from '../evaluation/metrics.js';

pdfMake.addVirtualFileSystem(fonts);
const report = evaluate(samples);
const pct = n => (100 * n).toFixed(1) + '%';
const rows = Object.entries(report.scores).map(([name, s]) =>
  [name[0].toUpperCase() + name.slice(1), s.tp + s.fn, pct(s.precision), pct(s.recall), pct(s.f1)]);
const pages = [
  ['Product overview', 'CLARION',
    'A project brief that changes with the client’s answers',
    'Freelancers often receive a mix of decisions, estimates and ideas in a single message. CLARION links requirements to the client’s words, identifies what still needs agreement and updates the brief as answers arrive.',
    '@image',
    'A four-page website',
    '“We need a website with 4 pages.” The request specifies scope but leaves the budget open. After the client replies “$950”, the budget moves from Missing to Confirmed. Content, hosting and deadline remain open.',
    'Team Phantom Coders',
    'Nithinvishnu V L  /  Team lead     •     Karthikheyan V  /  Frontend     •     Mohan Dass J V  /  Backend\nPari R  /  AI     •     Gopikrishna P  /  Testing     •     Dharun Nikhelesh K  /  Deployment'],
  ['Feature inventory', 'From request to handoff',
    '01    Bring in the request',
    'Paste text, choose a sample, browse or drop a TXT, Markdown, PDF, DOCX, JPG, JPEG or PNG file. Inspect the extracted text and character count before submitting. Inputs are limited to one file, 10 MB and 20,000 characters.',
    '02    Choose analysis',
    'Rules are the default. Users can opt into Grok for an individual request. A badge identifies the engine used. A fallback message explains when the rules took over. Users can cancel a pending analysis.',
    '03    Inspect the evidence',
    'Review Confirmed, Unclear, Missing, Optional, Tentative and Conflict groups. Select a highlight or finding to move between the original wording and its card. Inspect supporting sentences, explanations, confidence estimates, existing resources and exclusions.',
    '04    Resolve decisions',
    'Prioritized questions focus attention on conflicts and important gaps. Save an answer, compare the original and revised finding, update an uncertain reply or reopen a decision. Review counts show confirmed items, unresolved items and evidence coverage.',
    '05    Export the current brief',
    'The brief covers overview, objectives, scope, functional, design and technical requirements, budget, timeline, resources, missing information, optional features, risks, questions and deliverables. Copy it, download Markdown or export the full report as HTML or PDF.',
    '06    Return to work',
    'The latest review survives reloads in the same browser. Editing the source resets the review. Clear saved review removes the local copy. Responsive layouts, keyboard controls, light and dark themes and motion settings support different devices.'],
  ['Round 3 commitments', 'Three improvements delivered',
    '1    Labelled requests and measurement',
    'Forty synthetic requests cover websites, commerce, mobile apps, branding, UI/UX and copywriting. Each has a field-level answer key. The evaluation command runs the current rules and prints category scores and mismatches. JSON output supports repeat comparisons.',
    '2    Language and document support',
    'Keyword detection selects English or Spanish vocabulary. Spanish phrases map to rule inputs while source offsets preserve the original evidence. Unrecognized language falls back to English rules. Results remain in English.',
    'PDF.js reads up to 25 pages in order, shows progress and sends sparse pages to a shared English OCR worker. The browser scales images and adjusts grayscale and contrast. Results below 40 confidence are discarded. Page warnings flag omissions. DOCX extraction reads body paragraphs from up to 4 MB of document XML.',
    '3    Client answers and brief evolution',
    'The original analysis stays intact. Each answer is classified in its field context. The latest replies rebuild the review, questions, metrics and exports. A new project type can introduce new questions. A firm launch date can replace a tentative schedule.',
    'Try the same decision three ways',
    'Start with a website request without a budget. Enter “not sure” to leave the budget unclear, “around $950” for a tentative estimate or “$950” for confirmation. Reopen the budget to return to the original state.',
    'Supporting fixes after Round 2',
    'Clearer opt-in text, visible checkbox states, a fallback notice, instructions on review cards, bounded waits and repeatable browser tests support the same three commitments.'],
  ['Engineering', 'Technical architecture',
    'Browser   /   React 18 and Vite',
    'RequestInput handles paste and upload. PDF.js, Tesseract.js and fflate process documents in the browser. Files stay on the device. When the user selects Analyse, the browser sends the resulting text and consent flag to the application API.',
    'API   /   Node.js and Express',
    'POST /api/analyze validates input using Zod and applies a rate limit of 20 requests per minute. Helmet sets response headers. GET /api/health reports availability and whether xAI is configured. The English OCR model is served from the application origin.',
    'Classification   /   server/engine.js and server/language.js',
    'The rules identify project type, extract field observations, retain evidence positions, merge duplicates, distinguish exclusions and estimates, and add missing fields from a project-specific checklist. Classification and source coverage are shown separately.',
    'Optional inference   /   server/grok.js',
    'With consent, credentials and a configured model, the server sends request text to xAI and checks structured findings against the source. Failure or a 30-second provider timeout returns rule-based findings. Credentials stay server-side.',
    'Revision and output   /   client/evolution.js',
    'The browser applies field-specific rules to answers. The original request, initial review, replies and revised findings are stored in localStorage. Markdown, HTML and pdfmake exports use the revised findings. Consent is never restored.',
    'Deployment and data boundaries',
    'Express serves the production build locally. Vercel configuration maps static assets and API functions to the same origin. Storage is browser-specific and accessible to anyone using that profile. Clear reviews on shared devices.'],
  ['Measurement', 'How the rules performed',
    `${report.samples} requests    /    ${report.labelled} labelled findings    /    ${report.errors.length} field mismatches`,
    'A true positive requires the same request, field ID and category. A wrong category adds a false positive to the predicted class and a false negative to the expected class. Missing predictions reduce recall. Extra predictions reduce precision.',
    '@table',
    'How the benchmark changed',
    'The original 30 sets of labels were retained. Ten additional examples exposed problems with exclusions, dates and ranges. The rules now distinguish a copywriting project from extra editing work. All examples were available during development.',
    'How to interpret the scores',
    'Precision measures the share of predicted findings that match the labels. Recall measures the share of labels recovered. F1 is their harmonic mean. Missing fields dominate this small synthetic set. Several categories have only four examples.',
    'Limits of the evidence',
    'These are development-set scores for the rule engine. They do not measure OCR quality, live Grok accuracy or performance on unseen client work. Evidence coverage in the app measures how many findings have supporting text or confirmed replies.',
    'Reproduce the report',
    'Run npm run evaluate for the table and mismatches. Run npm run --silent evaluate -- --json for the complete machine-readable report. The dataset and metric implementation are in evaluation/.'],
  ['Verification', 'Testing and recovery',
    'Fresh installation    /    103 automated tests passed',
    'A separate temporary project copy installed dependencies from package-lock.json with npm ci. npm run check passed five Vitest suites and built the production client. The same copy ran the browser suite without a configured xAI account.',
    'Northstar Studio regression',
    'Checks cover the approximate $1,500 target, budget flexibility, undecided platforms, optional booking, provisional schedule, editing scope, SEO detail and project objectives. The browser imported the text fixture and checked budget and booking.',
    'Browser journeys    /    Edge at 1366 and 390 pixels',
    'Both widths passed keyboard and checkbox controls, theme changes, the rules path, provider fallback, simulated Grok success, saving a reply, refresh, reopening and clearing. PDF downloads had a valid signature. HTML and Markdown contained the revised amount. A second Markdown export succeeded.',
    'Document and failure cases    /    desktop',
    'Tests imported a Spanish DOCX body fixture, two-page generated PDF, synthetic English PNG through real OCR and Northstar text. They checked empty input, invalid file types, malformed DOCX, an empty text file, cancellation, a server error and retry.',
    'Reliability changes',
    'The interface blocks overlapping analyses, preserves the draft after failure and offers cancellation. Time limits cover analysis, document processing and PDF generation. Damaged JSON and unavailable storage are handled without blocking a new review.',
    'Coverage boundaries',
    'Mobile checks used an Edge viewport. Live xAI calls, physical phones and difficult real-world scans were outside this run. Vite reports large lazy-loaded PDF bundles.'],
  ['Roadmap', 'What comes next',
    'Current release boundaries',
    'Spanish support uses a limited vocabulary. OCR is English-only. The DOCX reader skips image content and headers. One browser profile retains one review. Users should check dates, mixed-language requests and low-quality scans before sharing.',
    'Next four weeks    /    Validate classification',
    'The AI and testing owners will collect permissioned, anonymized requests, have two reviewers label them independently and reserve a held-out test set. Publish per-class counts and scores alongside the current baseline.',
    'Months two and three    /    Improve document quality',
    'Frontend and testing owners will compare Spanish OCR and alternative image preprocessing on a fixed mix of photos, scans and digital PDFs. Track word errors, unreadable pages and import time on low-memory devices before releasing a new language model.',
    'Following quarter    /    Review history',
    'The team will prototype multiple locally stored briefs and dated revisions. Test recovery, deletion and export of an earlier version before considering shared workspaces. Any shared storage will require separate consent and access controls.',
    'Release checks',
    'Repeat the Northstar suite, browser journeys and field evaluation before each release. Verify the public build in a private browser, test the configured provider with consent and confirm that the repository can be installed from a clean checkout.',
    'Run locally',
    'Use Node.js 24. From the repository root run npm ci, then npm run dev. Open http://localhost:5173. The README includes optional provider setup, production commands and test instructions.'],
];

const content = [];
let md = '';
for (const [i, [section, title, ...blocks]] of pages.entries()) {
  content.push({ text: section.toUpperCase(), characterSpacing: 2, bold: true, color: '#6940bf', fontSize: 10, pageBreak: i ? 'before' : undefined },
    { text: title, fontSize: i ? 25 : 38, bold: true, color: '#211840', margin: [0, 6, 0, 9] });
  md += '# ' + title + '\n\n';
  if (i === 0) {
    for (const [label, url] of [['Application', 'https://clarion-phi-neon.vercel.app'], ['Repository', 'https://github.com/Nithinvishnu2007/CLARION']]) {
      content.push({ text: [{ text: label + '    ', bold: true }, { text: url, link: url, color: '#482596', decoration: 'underline' }], fontSize: 10, margin: [0, 2] });
      md += '[' + label + '](' + url + ')\n\n';
    }
  }
  for (const block of blocks) {
    if (block === '@image') {
      content.push({ image: 'data:image/png;base64,' + readFileSync('submission/review.png').toString('base64'), width: 495, margin: [0, 10, 0, 4] });
      md += '![Updated website review](review.png)\n\n';
    } else if (block === '@table') {
      const table = [['Category', 'Labels', 'Precision', 'Recall', 'F1'], ...rows];
      content.push({ margin: [0, 14, 0, 4], table: { widths: ['*', 60, 75, 75, 65], body: table.map((r, j) => r.map(value => ({
        text: String(value), bold: !j, color: j ? '#211840' : '#ffffff', fillColor: j ? j % 2 ? '#f0ecfb' : '#f9f8ff' : '#402380', margin: [4, 4],
      }))) }, layout: 'noBorders' });
      md += table.map(r => '| ' + r.join(' | ') + ' |').join('\n').replace('\n', '\n|---|---|---|---|---|\n') + '\n\n';
    } else {
      const heading = block.length < 100;
      content.push({ text: block, bold: heading, color: heading ? '#482596' : '#34334a', fontSize: heading ? 13 : 11, margin: heading ? [0, 13, 0, 4] : [0, 2, 0, 3] });
      md += (heading ? '## ' : '') + block + '\n\n';
    }
  }
}
const doc = pdfMake.createPdf({
  info: { title: 'CLARION • Round 3 product report', author: 'Phantom Coders' },
  pageMargins: [50, 60, 50, 54], defaultStyle: { lineHeight: 1.22 },
  header: { text: 'PHANTOM CODERS     /     CLARION                                                               ROUND 3     •     PRODUCT REPORT', fontSize: 9, bold: true, margin: [50, 24], color: '#615982' },
  footer: (n, total) => ({ text: 'CLARION     /     ' + n + ' of ' + total, alignment: 'right', margin: [50, 12], fontSize: 9, color: '#615982' }),
  content,
});
writeFileSync('submission/CLARION-Product.pdf', await new Promise(resolve => doc.getBuffer(resolve)));
writeFileSync('submission/CLARION-Product.md', md.trimEnd() + '\n');
writeFileSync('submission/evaluation.json', JSON.stringify(report, null, 2));
