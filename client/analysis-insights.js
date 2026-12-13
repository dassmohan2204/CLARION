export function classificationOf(finding) {
  return finding.classification || (finding.conflict ? 'conflict' : finding.status);
}

export function prioritizedQuestions(findings) {
  const open = findings.filter(finding => classificationOf(finding) !== 'confirmed' && finding.question);
  const ordered = open.sort((left, right) => Number(Boolean(right.conflict)) - Number(Boolean(left.conflict))
    || (right.priority || 0) - (left.priority || 0));
  const unique = new Map();
  for (const finding of ordered) {
    const key = finding.question.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!unique.has(key)) unique.set(key, finding);
  }
  return [...unique.values()];
}

export function analysisMetrics(findings) {
  const extracted = findings.filter(finding => classificationOf(finding) !== 'missing');
  const confirmed = extracted.filter(finding => classificationOf(finding) === 'confirmed' && !finding.existing);
  const evidenceBacked = extracted.filter(finding => finding.resolvedByClient || finding.evidence?.length).length;

  return {
    extracted: extracted.length,
    confirmed: confirmed.length,
    unclear: extracted.filter(finding => classificationOf(finding) === 'unclear').length,
    optional: extracted.filter(finding => classificationOf(finding) === 'optional').length,
    tentative: extracted.filter(finding => classificationOf(finding) === 'tentative').length,
    unresolved: findings.filter(finding => classificationOf(finding) !== 'confirmed').length,
    missing: findings.length - extracted.length,
    conflicts: extracted.filter(finding => classificationOf(finding) === 'conflict').length,
    evidenceBacked,
    evidenceRate: extracted.length ? Math.round(100 * evidenceBacked / extracted.length) : null,
  };
}

export function metricEntries(metrics) {
  return [
    ['Requirements extracted', metrics.extracted],
    ['Confirmed requirements', metrics.confirmed],
    ['Unclear requirements', metrics.unclear],
    ['Optional requirements', metrics.optional],
    ['Tentative constraints', metrics.tentative],
    ['Missing information', metrics.missing],
    ['Conflicts', metrics.conflicts],
    ['Evidence-backed classifications', metrics.evidenceRate === null ? 'No extracted requirements' : `${metrics.evidenceRate}%`],
    ['Correctly classified', 'Not measured for this request'],
  ];
}

function cleanLine(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

export function buildProjectBrief(findings) {
  const confirmed = findings.filter(finding => classificationOf(finding) === 'confirmed');
  const commitments = confirmed.filter(finding => !finding.existing && !finding.excluded);
  const pending = findings.filter(finding => classificationOf(finding) !== 'confirmed');
  const select = (items, ...ids) => items.filter(item => ids.includes(item.id));
  const show = finding => {
    const state = finding.resolvedByClient ? 'confirmed by client reply' : finding.approximate && classificationOf(finding) === 'confirmed'
      ? 'confirmed planning target, approximate amount' : classificationOf(finding);
    return `${cleanLine(finding.label)}: ${cleanLine(finding.value) || 'To be confirmed'} (${state})`;
  };
  const list = items => items.map(show);
  const functional = ['contact form', 'testimonials', 'portfolio', 'booking', 'blog', 'checkout', 'login', 'search', 'app-scope', 'push notifications', 'product catalog', 'editable'];
  const technical = ['platform', 'app-platforms', 'hosting', 'seo', 'seo-scope', 'performance', 'payment gateway', 'formats', 'booking-tool'];
  const design = ['design', 'responsive', 'design-scope', 'name'];
  const sections = [
    ['Project Overview', list(select(findings, 'type', 'audience'))],
    ['Business Objectives', list(select(findings, 'objective'))],
    ['Scope of Work', list([...select(findings.filter(item => classificationOf(item) !== 'optional' && !item.existing && !item.excluded), 'pages', 'page-list', 'writing-scope', 'writing-help', 'writing-scope-detail', 'revisions', 'content'), ...confirmed.filter(item => item.excluded)])],
    ['Functional Requirements', list(select(findings.filter(item => !item.existing && !item.excluded && classificationOf(item) !== 'optional'), ...functional))],
    ['Design Requirements', list(select(findings.filter(item => !item.existing && !item.excluded), ...design))],
    ['Technical Requirements', list(select(findings.filter(item => !item.excluded), ...technical))],
    ['Budget and Constraints', list(select(findings, 'budget', 'budget-flexibility'))],
    ['Timeline', list(select(findings, 'deadline', 'launch-date', 'draft-deadline'))],
    ['Existing Resources', list(findings.filter(item => item.existing))],
    ['Missing Information', list(pending.filter(item => ['missing', 'unclear'].includes(classificationOf(item))))],
    ['Optional Features', list(pending.filter(item => classificationOf(item) === 'optional'))],
    ['Risks and Dependencies', pending.filter(item => item.conflict || ['budget', 'budget-flexibility', 'deadline', 'launch-date', 'content', 'platform', 'booking', 'hosting-access'].includes(item.id))
      .map(item => `${cleanLine(item.label)} needs confirmation before scope, cost, or schedule are committed.`)],
    ['Clarification Questions', prioritizedQuestions(findings).map(item => cleanLine(item.question))],
    ['Final Deliverables', list(commitments.filter(item => !['budget', 'budget-flexibility', 'deadline', 'launch-date', 'draft-deadline', 'audience', 'objective', 'hosting', 'hosting-access', 'approval-contact', 'revisions', 'team-email', 'current-url', 'booking-tool'].includes(item.id)))],
  ];

  return '# Project brief\n\n' + sections.map(([heading, lines]) =>
    `## ${heading}\n${lines.length ? lines.map(line => `- ${line}`).join('\n') : 'No details recorded.'}`).join('\n\n');
}
