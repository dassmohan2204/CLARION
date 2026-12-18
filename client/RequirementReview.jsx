import { VAGUE } from '../server/engine.js';
import { classificationOf, metricEntries, prioritizedQuestions } from './reports/analysis-insights.js';

const GROUPS = [
  ['confirmed', 'Confirmed requirements'],
  ['conflict', 'Contradictions'],
  ['unclear', 'Unclear requirements'],
  ['optional', 'Optional suggestions'],
  ['tentative', 'Tentative constraints'],
  ['missing', 'Missing information'],
];

export const findingTone = classificationOf;

function FindingCard({ finding, selected, reply, draft, onSelect, onDraft, onConfirm, onReopen }) {
  const tone = findingTone(finding);
  const canConfirm = draft?.trim();

  return <article id={`finding-${finding.id}`} className={`finding-card ${tone}${selected ? ' on' : ''}`}
    onPointerEnter={event => { if (event.pointerType === 'mouse') onSelect(finding.id); }}>
    <button className="title" onClick={() => onSelect(finding.id, 'source')} aria-pressed={selected}>
      {finding.label}<em>{tone}</em>
    </button>
    {finding.value && <p>{finding.value}</p>}
    <small>{finding.explanation}</small>
    {finding.existing && <small>Existing resource</small>}
    {finding.confidence != null && <small>Classification confidence estimate {Math.round(finding.confidence * 100)}%</small>}
    {!!finding.supportingSentences?.length && <details>
      <summary>Supporting text</summary>
      {finding.supportingSentences.map(sentence => <p key={sentence}>{sentence}</p>)}
    </details>}
    {reply && <button className="reopen-button" onClick={() => onReopen(finding.id)}>Reopen</button>}
    {finding.status !== 'confirmed' && <details className="resolve-finding">
      <summary>{reply ? 'Update reply' : 'Resolve'}</summary>
      {finding.question && <p>{finding.question}</p>}
      <div className="reply-controls">
        <input maxLength={1000} aria-label={`Client reply for ${finding.label}`} value={draft || ''} onChange={event => onDraft(finding.id, event.target.value)}/>
        <button disabled={!canConfirm} onClick={() => onConfirm(finding.id, draft.trim())}>Save and re-analyse</button>
      </div>
      {draft && VAGUE.test(draft) && <small>This reply is still vague. Ask for a specific answer.</small>}
    </details>}
  </article>;
}

export default function RequirementReview({ busy, done, items, metrics, engine, grokFallback, selected, replies, drafts, onSelect, onDraft, onConfirm, onReopen }) {
  if (!done) return <div className={`review-empty${busy ? ' reviewing' : ''}`} role="status">
    <div className="review-visual" aria-hidden="true"><span>✦</span><i/><i/><i/></div>
    <strong>{busy ? 'Reviewing your request…' : 'Ready to review'}</strong>
    <p>{busy ? 'Checking for confirmed, unclear, and missing details.' : 'Analyse a request to see what’s confirmed and what still needs a conversation.'}</p>
  </div>;

  const questions = prioritizedQuestions(items);

  return <>
    <div className="review-summary" aria-live="polite">
      <div className="metrics-heading">
        <h3>Analysis metrics</h3>
        <span className="engine-badge">{engine}</span>
      </div>
      {grokFallback && <small>Grok was unavailable. CLARION used its rule-based engine.</small>}
      <dl>{metricEntries(metrics).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <small>Evidence includes supplied text and confirmed replies. Classification accuracy requires verified examples.</small>
    </div>
    <div className="review-groups">
      {GROUPS.map(([status, label]) => {
        const findings = items.filter(finding => findingTone(finding) === status);
        return <section key={status} className={`review-group ${status}`} aria-label={label}>
          <h3><span aria-hidden="true"/>{label}<small>{findings.length}</small></h3>
          {findings.map(finding => <FindingCard key={finding.id} finding={finding} selected={selected === finding.id}
            reply={replies[finding.id]} draft={drafts[finding.id]} onSelect={onSelect} onDraft={onDraft} onConfirm={onConfirm} onReopen={onReopen}/>)}
        </section>;
      })}
    </div>
    <section className="review-questions">
      <h3>Suggested clarifying questions</h3>
      {questions.length ? <ul>{questions.map(finding => <li key={finding.id}>
        <button onClick={() => onSelect(finding.id, 'finding', true)}>{finding.question}</button>
      </li>)}</ul> : <p>No follow-up questions from this analysis.</p>}
    </section>
  </>;
}
