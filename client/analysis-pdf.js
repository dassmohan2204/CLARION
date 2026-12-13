import pdfMake from 'pdfmake/build/pdfmake.js';
import fonts from 'pdfmake/build/vfs_fonts.js';
import { analysisMetrics, classificationOf, metricEntries } from './analysis-insights.js';

pdfMake.addVirtualFileSystem(fonts);

export function createAnalysisPdf({ request, engine, findings, metrics = analysisMetrics(findings), brief, replies }) {
  const review = findings.flatMap(finding => {
    const status = classificationOf(finding);
    const explanation = replies[finding.id] ? 'Confirmed by the client’s reply.' : finding.explanation;
    return [
      { text: `${finding.label} · ${status}`, style: 'finding' },
      ...(finding.existing ? [{ text: 'Existing resource', italics: true }] : []),
      ...(finding.confidence == null ? [] : [{ text: `Classification confidence estimate ${Math.round(finding.confidence * 100)}%`, italics: true }]),
      ...[finding.value, explanation].filter(Boolean).map(text => ({ text, margin: [0, 0, 0, 4] })),
      ...(finding.supportingSentences || []).map(text => ({ text, italics: true, margin: [10, 0, 0, 4] })),
      ...(status !== 'confirmed' && finding.question ? [{
        text: [{ text: 'Follow-up  ', bold: true }, finding.question],
        margin: [0, 0, 0, 4],
      }] : []),
    ];
  });

  return pdfMake.createPdf({
    info: { title: 'CLARION Analysis Report', creator: 'CLARION' },
    pageSize: 'A4',
    pageMargins: [44, 42, 44, 48],
    defaultStyle: { fontSize: 10, color: '#20233a', lineHeight: 1.2 },
    styles: {
      title: { fontSize: 27, bold: true, color: '#4931bc', margin: [0, 0, 0, 12] },
      heading: { fontSize: 16, bold: true, color: '#392987', margin: [0, 17, 0, 7] },
      finding: { fontSize: 11, bold: true, margin: [0, 9, 0, 3] },
    },
    pageBreakBefore: (node, followingOnPage) => Boolean(node.headlineLevel && !followingOnPage.length),
    footer: (page, total) => ({ text: `${page} / ${total}`, alignment: 'right', margin: [44, 12, 44, 0], color: '#595670', fontSize: 9 }),
    content: [
      { text: 'CLARION Analysis Report', style: 'title' },
      { text: `Analysis engine: ${engine}` },
      { text: 'Analysis metrics', style: 'heading', headlineLevel: 1 },
      ...metricEntries(metrics).map(([label, value]) => ({ text: `${label}: ${value}` })),
      { text: 'Client request', style: 'heading', headlineLevel: 1 },
      { text: request },
      { text: 'Requirement review', style: 'heading', headlineLevel: 1 },
      ...review,
      { text: 'Project brief', style: 'heading', headlineLevel: 1 },
      ...brief.slice('# Project brief\n\n'.length).split('\n\n').flatMap(section => {
        const [heading, ...lines] = section.split('\n');
        return heading?.startsWith('## ')
          ? [{ text: heading.slice(3), style: 'finding', headlineLevel: 2 }, { text: lines.join('\n') }]
          : [{ text: section }];
      }),
    ],
  });
}
