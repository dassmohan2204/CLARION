import { analyzeRules, APPROXIMATE, OPTIONAL, UNCERTAIN, VAGUE, isExcluded } from '../server/engine.js';
import { normalizeRequest } from '../server/language.js';

const prefixes = { budget: 'Budget is ', deadline: 'Launch by ', 'draft-deadline': 'Draft due by ' };

function classify(id, answer, match) {
  if (match?.conflict) return 'conflict';
  if (UNCERTAIN.test(answer) || /\?$|^(unknown|no idea|unsure|idk|pending|tbc)\b/i.test(answer)) return 'unclear';
  if (id === 'type' && !match) return 'unclear';
  if (id === 'pages' && /\d+\s*(?:to|or|[-–])\s*\d+/i.test(answer)) return 'unclear';
  if (id === 'pages' && !/\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|home)\b/i.test(answer)) return 'unclear';
  if (id === 'budget' && (!match || !/\d/.test(answer) || /\b(?:pages?|weeks?|days?|months?|screens?)\b/i.test(answer))) return 'unclear';
  if (id.endsWith('deadline') && !match) return 'unclear';
  if (id.endsWith('deadline') && !/\d/.test(answer)) return 'unclear';
  if (match?.classification === 'unclear') return 'unclear';
  if (APPROXIMATE.test(answer) || match?.classification === 'tentative') return 'tentative';
  if (OPTIONAL.test(answer)) return 'optional';
  if (VAGUE.test(answer) || !/[\p{L}\p{N}]/u.test(answer)) return 'unclear';
  return 'confirmed';
}

// Rebuild from the immutable baseline so reopening an answer cannot leave stale findings.
export function revise(original, replies) {
  const fields = new Map(original.map(item => [item.id, item]));
  // A newly supplied project type can introduce an entire scope checklist.
  // Never use offsets from a reply to highlight the original message.
  if (replies.type) {
    const scope = analyzeRules(replies.type);
    if (scope.some(f => f.id === 'type' && f.classification === 'confirmed')) {
      for (const item of scope) {
        if (fields.has(item.id)) continue;
        fields.set(item.id, { ...item, evidence: [], resolvedByClient: item.status === 'confirmed' });
      }
    }
  }
  const updated = Array.from(fields.values(), field => {
    const value = Object.hasOwn(replies, field.id) ? replies[field.id].trim() : '';
    if (!value) return field;
    const answer = normalizeRequest(value).text;
    const id = field.id === 'launch-date' ? 'deadline' : field.id;
    const match = analyzeRules((prefixes[id] || '') + answer)
      .find(item => item.id === id && item.classification !== 'missing');
    const classification = classify(id, answer, match);
    const confirmed = classification === 'confirmed';
    const excluded = confirmed && (/^no[.!]?$/i.test(answer) || isExcluded(answer));
    return {
      ...field, classification, status: confirmed ? 'confirmed' : 'unclear',
      conflict: classification === 'conflict', existing: false, excluded,
      approximate: APPROXIMATE.test(answer), resolvedByClient: confirmed,
      confidence: confirmed ? 0.95 : classification === 'conflict' ? 0.9 : 0.8,
      supportingSentences: [...new Set([...(field.supportingSentences || []), value])],
      value: excluded ? 'Excluded: ' + value : value,
      explanation: confirmed ? 'Confirmed by client reply.' : 'Client reply still needs clarification.',
      question: confirmed ? '' : field.question || 'Please clarify ' + field.label + '.',
    };
  });
  // A firm launch date supersedes the tentative schedule and its follow-up.
  const launch = updated.find(item => item.id === 'launch-date' && item.resolvedByClient);
  if (launch) return updated.filter(item => item.id !== 'deadline' || item.classification !== 'tentative');
  if (updated.some(item => item.id === 'deadline' && item.resolvedByClient)) {
    return updated.filter(item => item.id !== 'launch-date' || item.classification !== 'missing');
  }
  return updated;
}

export const storageKey = 'clarion.review.v1';
export function validAnalysis(result, text) {
  if (typeof result?.engine !== 'string' || !Array.isArray(result.findings) || !result.findings.length) return false;
  return result.findings.every(f =>
    typeof f?.id === 'string' && typeof f.label === 'string'
    && [f.value, f.explanation, f.question].every(v => v == null || typeof v === 'string')
    && ['confirmed', 'missing', 'unclear', 'tentative', 'optional', 'conflict'].includes(f.classification || f.status)
    && Array.isArray(f.evidence) && f.evidence.every(e =>
      Number.isInteger(e?.start) && Number.isInteger(e.end) && e.start >= 0 && e.end <= text.length && e.start < e.end)
    && (!f.supportingSentences || (Array.isArray(f.supportingSentences) && f.supportingSentences.every(v => typeof v === 'string'))));
}

export function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (typeof saved?.text === 'string' && validAnalysis(saved.result, saved.text)
      && saved.replies && typeof saved.replies === 'object' && !Array.isArray(saved.replies) && Object.values(saved.replies).every(v => typeof v === 'string')) return saved;
  } catch { /* Storage can be unavailable or contain invalid JSON. */ }
  return {};
}
