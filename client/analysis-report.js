const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, char => entities[char]);

export function buildAnalysisReport({ request, engine, findings, metrics = analysisMetrics(findings), brief, replies }) {
  const summary = metricEntries(metrics).map(([label, value]) => `<li>${escapeHtml(label)}: ${escapeHtml(value)}</li>`).join('');
  const rows = findings.map(finding => `
    <tr>
      <th scope="row">${escapeHtml(finding.label)}</th>
      <td>${escapeHtml(classificationOf(finding))}${finding.existing ? ' · existing resource' : ''}${finding.confidence == null ? '' : ` · estimated confidence ${Math.round(finding.confidence * 100)}%`}</td>
      <td>${escapeHtml(finding.value)}</td>
      <td>${escapeHtml(replies[finding.id] ? 'Confirmed by the client’s reply.' : finding.explanation)}${finding.supportingSentences?.map(sentence => `<blockquote>${escapeHtml(sentence)}</blockquote>`).join('') || ''}</td>
      <td>${finding.status === 'confirmed' ? '' : escapeHtml(finding.question)}</td>
    </tr>`).join('');

  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CLARION Analysis Report</title>
<style>
  body { max-width: 68rem; margin: 2rem auto; padding: 0 1rem; color: #172039; font: 1rem/1.55 system-ui, sans-serif; }
  h1 { color: #4931bc; line-height: 1.1; }
  table { width: 100%; border-collapse: collapse; font-size: .9rem; }
  th, td { padding: .6rem; border: 1px solid #d9dcec; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
  thead { background: #ebe7ff; }
  .request { white-space: pre-wrap; overflow-wrap: anywhere; }
  @media print { tr { break-inside: avoid; } h2 { break-after: avoid; } }
</style>
<h1>CLARION Analysis Report</h1>
<p>Analysis engine: ${escapeHtml(engine)}</p>
<h2>Analysis metrics</h2>
<ul>${summary}</ul>
<h2>Client request</h2>
<p class="request">${escapeHtml(request)}</p>
<h2>Requirement review</h2>
<table>
  <thead><tr><th>Requirement</th><th>Status</th><th>Finding</th><th>Explanation</th><th>Follow-up question</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<h2>Project brief</h2>
${brief.slice('# Project brief\n\n'.length).split('\n\n').map(section => {
    const [heading, ...lines] = section.split('\n');
    return heading?.startsWith('## ')
      ? `<h3>${escapeHtml(heading.slice(3))}</h3><p class="request">${escapeHtml(lines.join('\n'))}</p>`
      : `<p class="request">${escapeHtml(section)}</p>`;
  }).join('')}
</html>`;
}

export function downloadFile(contents, type, name) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
import { analysisMetrics, classificationOf, metricEntries } from './analysis-insights.js';
