import { detectLanguage, normalizeRequest } from './language.js';
export const VAGUE = /\b(modern|simple|quickly|soon|asap|affordable|user-friendly|professional|minimalist|clean|nice|flexible|maybe|around|approximately|not sure|undecided|open to suggestions)\b/i;
export const OPTIONAL = /\b(maybe|if possible|ideally|considering|might (?:need|want|add|include)|could (?:add|include|use)|optional|nice[- ]to[- ]have|would be (?:great|nice|good)|perhaps|possibly)\b/i;
export const UNCERTAIN = /\b(not sure|unknown|undecided|haven['’]t (?:decided|defined)|have not (?:decided|defined)|don['’]t (?:really )?know|do not (?:really )?know|open to suggestions|to be decided|to be confirmed|unsure|tbd)\b/i;
export const APPROXIMATE = /\b(about|around|roughly|approximately|approx\.?|estimated|tentative|ballpark)\b|~/i;
const FLEXIBILITY = /\b(?:flexib(?:le|ility)|negotiable|room to (?:increase|move|adjust)|wiggle room)\b/i;
const VALUE_QUALIFIER = /(?:\b(?:about|around|roughly|approximately|approx\.?|estimated|under|up to|at most|at least|no more than|no less than)|~)\s*$/i;
const PLATFORM_IDEAS = /\b(?:heard of|such as|for example|e\.g\.|examples?|recommend|like)\b/i;
const SEO_TASKS = /\b(?:meta (?:titles|descriptions|tags)|xml sitemap|keyword research|redirect mapping|structured data|schema markup|search console|seo audit|technical seo|local seo)\b/gi;
const EXISTING = /\b(already (?:have|own|use)|currently (?:have|own|use)|existing|we own|we have (?:an?|some|our))\b/i;
const METADATA = /^\s*(?:(?:date\s+)?(?:received|submitted|sent)(?:\s+(?:date|on))?\b|(?:document|request|brief|submission|receipt)\s+date\b|date\s*[:–-])/i;
const REPLACEMENT = /\b(instead|revised|updated|correction|rather than|no longer|changed (?:to|from))\b/i;
const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const NUMBER = '(?:\\d+|' + NUMBERS.slice(1).join('|') + ')';
const PAGE_COUNT = new RegExp('\\b' + NUMBER + '[- ](?:requested |named |required )?pages?\\b', 'gi');
const PAGE_RANGE = new RegExp('\\b' + NUMBER + '\\s*(?:[-–]|to|or)\\s*' + NUMBER + ' pages?\\b', 'gi');
const DURATION = new RegExp('\\b(?:(?:' + NUMBER + '|an?)\\s*[- ]\\s*)(?:business days?|days?|weeks?|months?)\\b', 'gi');
const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
const DATE = new RegExp('\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}(?:st|nd|rd|th)? ' + MONTH + '\\.?[,]?(?: \\d{4})?|' + MONTH + '\\.? \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?|\\d{1,2}/\\d{1,2}/\\d{2,4})\\b', 'gi');
const MONEY = /(?:\b(?:USD|INR|EUR|GBP|CAD|AUD|Rs\.?)|[$₹€£])\s*\d[\d,]*(?:\.\d+)?\s*(?:k\b)?|\b\d[\d,]*(?:\.\d+)?\s*(?:USD|INR|EUR|GBP|CAD|AUD|euros?|dollars?|rupees?)\b/gi;
const TIMELINE = /\b(deadline|launch|delivery|deliver|complete|finish|timeline|turnaround|go live|due|ready|within|by|take)\b/i;
const URL = /(?:https?:\/\/|www\.)[^\s,;<>]+/gi;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PLATFORMS = /\b(WordPress|Webflow|Wix|Squarespace|Shopify|WooCommerce|Drupal|React Native|Flutter|iOS|Android|custom(?:[- ]built| development| solution))\b/gi;
const TYPE = /\b(?:website redesign|(?:redesign(?:ing)?|revamp(?:ing)?|refresh(?:ing)?) (?:of )?(?:our |the |my |an? )?(?:existing |company |business |outdated )*(?:website|site)|e[- ]?commerce (?:website|site|store|platform)|online store|mobile (?:application|app)|app(?= for (?:Android|iOS)\b)|web (?:application|app)|ui\s*[/&-]\s*ux design|user interface design|content writing|website copywriting|copywriting|brand identity|branding|website|logo)\b/gi;

const FIELDS = {
  type: ['Project type', 'What exactly should be delivered?', 100],
  pages: ['Page count', 'How many pages are required, and which ones?', 91],
  'page-list': ['Named pages', 'Which pages should be included?', 90],
  platform: ['Platform selection', 'What is your preferred website platform?', 90],
  budget: ['Budget', 'What is the confirmed project budget and currency?', 98],
  'budget-flexibility': ['Budget flexibility', 'How much can the budget change if the scope expands?', 91],
  deadline: ['Deadline', 'What is the exact expected launch or delivery date?', 97],
  'launch-date': ['Exact launch date', 'What is the exact expected launch or delivery date?', 97],
  'draft-deadline': ['Draft deadline', 'When is the first draft due?', 82],
  'current-url': ['Current website URL', 'Can you share your existing website URL?', 85],
  content: ['Final content', 'Which copy and assets will you supply, and which need to be created?', 89],
  hosting: ['Hosting provider', 'Which hosting provider currently manages your website?', 73],
  'hosting-access': ['Domain and hosting access', 'Who can provide access to the domain and hosting accounts?', 75],
  'brand-assets': ['Brand source files', 'Can you share the logo source files and brand guidelines?', 74],
  'approval-contact': ['Approval contact', 'Who has final approval on the design and launch?', 69],
  'final-copy': ['Final page copy', 'Who supplies and approves the final page copy?', 88],
  'team-email': ['Team email', 'Which team email should be used for project communication?', 46],
  revisions: ['Revision rounds', 'How many revision rounds do you expect?', 65],
  design: ['Design direction', 'Can you share design references and the visual style you want?', 78],
  formats: ['Logo file formats', 'Which logo formats and intended uses do you need?', 74],
  name: ['Brand name', 'What exact name and tagline should the logo show?', 87],
  audience: ['Target audience', 'Who is the intended audience?', 83],
  'app-platforms': ['App platforms', 'Should the app support iOS, Android, or both?', 94],
  'app-scope': ['Core app workflows', 'What are the main tasks users need to complete in the app?', 92],
  'design-scope': ['Design scope', 'Which screens and user journeys should the design cover?', 91],
  'writing-scope': ['Writing scope', 'Which deliverables, topics, and target lengths do you need?', 91],
  objective: ['Project objectives', 'Which outcomes should this project achieve?', 84],
  responsive: ['Responsive design', 'Which devices and breakpoints must be supported?', 80],
  editable: ['Editable content', 'Which areas must your team be able to edit?', 83],
  'contact form': ['Contact form', 'What fields and routing should the contact form use?', 70],
  seo: ['SEO', 'What SEO work is in scope?', 76],
  'seo-scope': ['Detailed SEO scope', 'What should SEO include beyond basic search visibility?', 79],
  performance: ['Performance', 'What performance targets should the site meet?', 74],
  testimonials: ['Testimonials', 'Who will supply the testimonials?', 60],
  portfolio: ['Portfolio showcase', 'Which projects should the portfolio showcase?', 66],
  booking: ['Booking integration', 'Is appointment booking mandatory or optional?', 90],
  'booking-tool': ['Booking tool', 'If booking is in scope, which scheduling tool should be used?', 63],
  domain: ['Domain ownership', 'Which domain will be used?', 70],
  'existing-logo': ['Existing logo', 'Can you supply the existing logo files?', 60],
  'existing-content': ['Existing content', 'What content is available for reuse?', 75],
  'writing-help': ['Writing assistance', 'Which pages or materials need writing assistance?', 87],
  'writing-scope-detail': ['Content-writing scope', 'Which pages need editing, and which need new copy?', 88],
};
const FEATURES = {
  responsive: /\b(responsive(?: design| layout)?|mobile[- ]friendly|(?:work|look good) (?:well )?on (?:all )?(?:mobile|phones|devices)(?: and desktops?)?)\b/gi,
  editable: /\b(editable(?: content)?|(?:easy|able|ability) to (?:edit|update)(?: (?:our|the|site|website))? content|(?:edit|update|manage) (?:our|the|website|site|page|own) content(?: ourselves)?|(?:edit|update) (?:text and images|it ourselves|content)|content management)\b/gi,
  'contact form': /\b(?:contact|enquiry|inquiry) forms?\b/gi,
  seo: /\b(?:basic search visibility|visibility in search results|search visibility|(?:easy to find|visible) on Google|seo(?:[- ]friendly)?|search engine optimi[sz]ation)\b/gi,
  performance: /\b(?:performance(?: optimi[sz]ation)?|(?:fast|quick|faster) (?:page )?load(?:ing| times?)?|load(?:s)? (?:fast|quickly|faster)|page speed|speed optimi[sz]ation)\b/gi,
  testimonials: /\b(?:client |customer )?testimonials?\b/gi,
  portfolio: /\b(?:portfolio(?: showcase| section)?|showcase (?:our |past |previous )?(?:work|projects)|case stud(?:y|ies))\b/gi,
  booking: /\b(?:(?:appointment |online |calendar )?(?:booking|scheduling)(?: (?:integration|system|feature|tool))?|(?:book|schedule) (?:an? )?(?:(?:introductory|discovery|consultation) )?(?:appointment|call|consultation|meeting))\b/gi,
  'payment gateway': /\b(?:payment gateways?|online payments?)\b/gi,
  checkout: /\bcheckout\b/gi,
  blog: /\bblog\b/gi,
  login: /\b(?:login|log in|authentication|sign[- ]in)\b/gi,
  search: /\b(?:site search|product search|search function(?:ality)?|search)(?! (?:engine|visibility|results|ranking))\b/gi,
  'push notifications': /\bpush notifications?\b/gi,
  'product catalog': /\bproduct catalog(?:ue)?\b/gi,
};
const SCOPE = {
  website: ['pages', 'budget', 'deadline', 'content', 'hosting'],
  redesign: ['pages', 'budget', 'deadline', 'content', 'hosting', 'current-url', 'team-email', 'platform', 'design', 'revisions', 'approval-contact'],
  mobile: ['app-platforms', 'app-scope', 'budget', 'deadline'],
  commerce: ['product catalog', 'payment gateway', 'pages', 'budget', 'deadline', 'content', 'hosting'],
  design: ['design-scope', 'audience', 'budget', 'deadline'],
  branding: ['name', 'formats', 'budget', 'deadline'],
  writing: ['writing-scope', 'audience', 'budget', 'deadline'],
  general: ['type', 'budget', 'deadline'],
};

export function fieldInfo(id) {
  return FIELDS[id] || [id, `Is ${id} in the agreed scope, and what should it include?`, 62];
}

export function sourceSentences(text) {
  const blocks = [];
  const structuralLine = /^\s*(?:[#•*-]\s*|\d+[.)]\s+|[\w][\w /-]{0,28}:)/;
  let previous;
  for (const line of text.matchAll(/[^\r\n]+/g)) {
    if (/^\s*(?:CLARION sample input .*\bPage \d+|Additional notes supplied by the client|What the client expects from the freelancer)\s*$/i.test(line[0])) {
      previous = undefined;
      continue;
    }
    const previousEnd = previous && previous.index + previous[0].length;
    const separate = !previous || /(?:\r\n|\n|\r){2}/.test(text.slice(previousEnd, line.index))
      || METADATA.test(previous[0]) || METADATA.test(line[0]) || structuralLine.test(line[0]);
    if (separate) blocks.push({ start: line.index, end: line.index + line[0].length });
    else blocks.at(-1).end = line.index + line[0].length;
    previous = line;
  }
  return blocks.flatMap(block =>
    [...text.slice(block.start, block.end).matchAll(/(?:[^.!?]|[.!?](?!\s|$)|(?<=\b(?:Rs|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec))\.(?=\s+\d))+[.!?]?/gi)].map(match => {
      const sentence = match[0].trim();
      return { text: sentence, start: block.start + match.index + match[0].indexOf(sentence) };
    }).filter(sentence => sentence.text));
}

export function requestSource(text) {
  const appendix = /^\s*Suggested evaluation checklist\s*\(for the website tester\)\s*$/im.exec(text);
  const testingNote = appendix && /^\s*Important testing note\s*$/im.exec(text.slice(0, appendix.index));
  const end = testingNote?.index ?? appendix?.index ?? text.length;
  const opening = /^[ \t]*Original client message[ \t]*\r?\n/im.exec(text.slice(0, end));
  const offset = opening ? opening.index + opening[0].length : 0;
  return { text: text.slice(offset, end), offset };
}

export function requestSentences(text) {
  const source = requestSource(text);
  return sourceSentences(source.text).map(sentence => ({ ...sentence, start: sentence.start + source.offset }));
}

function clauses(sentence) {
  const separator = /,\s*(?=(?:(?:our|the) )?(?:budget|deadline|timeline)\b)|;\s*|(?:,\s*)?\s*\b(?:but|however|whereas)\b\s*[:,]?\s*|(?:,\s*|\s+\band\b\s+)(?=(?:maybe|if possible|ideally|it would be (?:great|nice|good)|we (?:are considering|are not sure|might|already)|(?:we )?(?:may|might|could|don['’]t|do not))\b)/gi;
  const chunks = [];
  let start = 0;
  for (const match of sentence.text.matchAll(separator)) {
    chunks.push({ text: sentence.text.slice(start, match.index), start: sentence.start + start });
    start = match.index + match[0].length;
  }
  chunks.push({ text: sentence.text.slice(start), start: sentence.start + start });
  return chunks;
}

export function isExcluded(text) {
  return /\b(?:do not|don['’]t|must not|should not|no need (?:for|to)|without|exclude|not required|no(?=\s+|$)(?!\s+(?:idea|later|more|less)\b))\b/i.test(text) && !UNCERTAIN.test(text);
}

function intent(text, id, value) {
  if (/\?\s*$/.test(text)) return 'unclear';
  if (UNCERTAIN.test(text)) return 'unclear';
  if (id === 'pages' && APPROXIMATE.test(value)) return 'tentative';
  if ((id === 'budget' || id.endsWith('deadline')) && (APPROXIMATE.test(value) || OPTIONAL.test(text))) return 'tentative';
  if (id.endsWith('deadline') && /\b(?:hope|hoping|aim|aiming|target(?:ing)?)\b/i.test(text)) return 'tentative';
  if (id === 'booking' && /\b(?:advise on|explore|evaluate|look into)\b/i.test(text)) return 'optional';
  if (OPTIONAL.test(text)) return id === 'platform' ? 'unclear' : 'optional';
  if (id === 'design' && VAGUE.test(value) && !/\b(?:make it look|(?:need|want) (?:a |an |una? )?(?:website )?(?:modern|professional))\b/i.test(text)) return 'unclear';
  return 'confirmed';
}

function projectKind(value) {
  if (/redesign|revamp|refresh/i.test(value)) return 'redesign';
  if (/commerce|online store/i.test(value)) return 'commerce';
  if (/mobile|^app$/i.test(value)) return 'mobile';
  if (/ui\s*[/&-]\s*ux|interface design/i.test(value)) return 'design';
  if (/writing/i.test(value)) return 'writing';
  if (/logo|brand/i.test(value)) return 'branding';
  return 'website';
}

// Reject impossible dates instead of letting JavaScript roll them into the next month.
function validCalendarDate(value) {
  if (value.includes('/')) return false; // Day/month order is ambiguous.
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const parts = value.match(/\d+/g);
  const name = value.match(/[a-z]{3,}/i)?.[0].slice(0, 3).toLowerCase();
  const month = iso ? Number(iso[2]) : 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(name) + 1;
  const day = Number(iso ? iso[3] : parts[0]);
  const year = Number(iso ? iso[1] : parts[1] || 2000);
  return month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function normalize(id, value) {
  const clean = value.toLowerCase().trim().replace(/,/g, '');
  if (id === 'pages' && /^\S+[- ](?:requested |named |required )?pages?$/i.test(value.trim())) {
    const number = clean.split(/[- ]/)[0];
    return NUMBERS.includes(number) ? String(NUMBERS.indexOf(number)) : number;
  }
  if (id === 'budget') {
    const amount = clean.match(/\d+(?:\.\d+)?/);
    if (amount) {
      const currency = /₹|\binr\b|\brs\.?|rupees?/.test(clean) ? 'inr'
        : /€|\beur(?:os?)?\b/.test(clean) ? 'eur' : /£|\bgbp\b/.test(clean) ? 'gbp'
          : /\bcad\b/.test(clean) ? 'cad' : /\baud\b/.test(clean) ? 'aud'
            : /\$|\busd\b|dollars?/.test(clean) ? 'usd' : '';
      return currency + Number(amount[0]) * (/\d\s*k\b/.test(clean) ? 1000 : 1);
    }
  }
  if (id.endsWith('deadline') && /[a-z]/.test(clean) && /\b\d{4}\b/.test(clean)) {
    const date = Date.parse(clean.replace(/(\d)(?:st|nd|rd|th)\b/g, '$1') + ' UTC');
    if (Number.isFinite(date)) return new Date(date).toISOString().slice(0, 10);
  }
  return clean.replace(/\s+/g, ' ');
}

function incompatibleBudgets(entries) {
  const options = entries.map(({ value }) => {
    const normalized = normalize('budget', value);
    const match = /^([a-z]*)(\d+(?:\.\d+)?)$/.exec(normalized);
    const bound = /\b(?:up to|under|at most|no more than)\b/i.test(value) ? 'maximum'
      : /\b(?:at least|no less than)\b/i.test(value) ? 'minimum' : 'exact';
    return match && { currency: match[1], amount: Number(match[2]), bound };
  }).filter(Boolean);
  return options.some((left, index) => options.slice(index + 1).some(right => {
    if (left.currency !== right.currency) return false;
    const low = Math.max(...[left, right].filter(item => item.bound !== 'maximum').map(item => item.amount));
    const high = Math.min(...[left, right].filter(item => item.bound !== 'minimum').map(item => item.amount));
    return low > high;
  }));
}

function mergeFinding(id, observations) {
  const [label, followUp, priority] = fieldInfo(id);
  const revisedIndex = observations.findLastIndex(item => item.replacement);
  const current = revisedIndex < 0 ? observations : observations.slice(revisedIndex);
  const firm = current.filter(item => item.classification === 'confirmed');
  const included = firm.filter(item => !item.excluded);
  const excluded = firm.length > 0 && included.length === 0;
  const values = new Map(included.map(item => [normalize(id, item.value), item.value]));
  const budgetRange = id === 'budget' && included.length === 2
    && /^\s*to\s*$/i.test(included[0].sentence.slice(
      included[0].evidence.end - included[0].sentenceStart,
      included[1].evidence.start - included[1].sentenceStart));
  const sameSentenceAlternatives = included.length > 1 && included.every(item => item.sentence === included[0].sentence)
    && (budgetRange || /\b(?:or|between)\b|\d\s*[-–]\s*[$₹€£]?\s*\d/i.test(included[0].sentence));
  const comparable = (id === 'pages' || id.endsWith('deadline'))
    && !(id.endsWith('deadline') && included.some(item => /\b(?:days?|weeks?|months?)\b/i.test(item.value))
      && included.some(item => !/\b(?:days?|weeks?|months?)\b/i.test(item.value)));
  const conflict = Boolean(included.length && firm.some(item => item.excluded))
    || (!sameSentenceAlternatives && (id === 'budget' ? incompatibleBudgets(included.filter(item => !item.approximate)) : comparable && values.size > 1));
  const classification = conflict ? 'conflict' : sameSentenceAlternatives ? 'unclear' : firm.length ? 'confirmed'
    : current.some(item => item.classification === 'tentative') ? 'tentative'
      : current.some(item => item.classification === 'unclear') ? 'unclear' : 'optional';
  const selected = conflict || classification === 'confirmed' ? firm : classification === 'tentative'
    ? current.filter(item => item.classification === 'tentative') : current;
  const displayed = id === 'platform' && selected.some(item => item.specific) ? selected.filter(item => item.specific) : selected;
  const distinct = new Map(displayed.map(item => [normalize(id, item.value), item.value]));
  const evidence = [...new Map(observations.map(item => [item.evidence.start + ':' + item.evidence.end, item.evidence])).values()];
  const supportingSentences = [...new Set(observations.map(item => item.sentence))];
  const existing = displayed.every(item => item.existing);
  const approximate = displayed.some(item => item.approximate);
  const explanation = {
    confirmed: existing ? 'The client describes an existing resource.' : excluded ? 'The client explicitly excluded this item.'
      : approximate ? 'The client stated an approximate planning target. The exact amount is flexible.' : 'The client stated this directly.',
    unclear: 'The source mentions this item but leaves its details or commitment open.',
    optional: 'The client suggested this without committing to it.',
    tentative: 'The client gave a provisional estimate or target. The exact figure or date is open.',
    conflict: 'Explicit statements disagree. Confirm which one takes precedence.',
  }[classification];
  return {
    id, label, classification, status: ['conflict', 'optional', 'tentative'].includes(classification) ? 'unclear' : classification,
    value: (excluded ? 'Excluded: ' : '') + [...distinct.values()].join(' / '),
    conflict, excluded, existing, approximate, evidence, supportingSentences,
    confidence: classification === 'confirmed' ? 0.95 : classification === 'conflict' ? 0.9 : 0.8,
    explanation, priority, question: classification === 'confirmed' ? '' : followUp,
  };
}

export function analyzeRules(source) {
  if (!source.includes('\r\n') && !source.includes('€') && detectLanguage(source) !== 'es') return analyzeEnglish(source);
  const { text, offsets } = normalizeRequest(source);
  const sentences = requestSentences(text);
  return analyzeEnglish(text).map(finding => {
    const evidence = finding.evidence.map(span => {
      const start = offsets[span.start], end = offsets[span.end];
      return { start, end, text: source.slice(start, end) };
    });
    const supportingSentences = sentences.filter(sentence => evidence.some(span =>
      span.start >= offsets[sentence.start] && span.start < offsets[sentence.start + sentence.text.length]))
      .map(s => source.slice(offsets[s.start], offsets[s.start + s.text.length]));
    const content = ['content', 'existing-content'].includes(finding.id);
    const value = content && finding.evidence.length === 1 && finding.value === finding.evidence[0].text
      ? evidence[0].text : finding.value;
    return { ...finding, value, evidence, supportingSentences };
  });
}

function analyzeEnglish(text) {
  const found = new Map();
  const explicitlyMissing = new Set();
  let kind = 'general';
  let previousBudget = false;

  for (const sentence of requestSentences(text)) {
    if (METADATA.test(sentence.text)) continue;
    const mentionsBudget = /\b(?:budget|cost ceiling|price limit)\b/i.test(sentence.text);
    const financialSentence = mentionsBudget || (previousBudget && /^(?:it['’]s|it (?:is|can be)|that (?:amount|figure)|we (?:can be|are|have))\b/i.test(sentence.text));
    previousBudget = mentionsBudget;
    for (const clause of clauses(sentence)) {
      const context = clause.text.replace(/[\r\n]/g, ' ');
      const existingContext = EXISTING.test(context) && !/\b(?:reuse|use|include|add|need)\b.*\b(?:existing|already)\b/i.test(context);
      const add = (id, match, options = {}) => {
        const value = options.value ?? match[0].trim();
        const start = clause.start + match.index;
        const end = start + match[0].length;
        const evidence = { start, end, text: text.slice(start, end) };
        const classification = options.classification || intent(context, id, value);
        const items = found.get(id) || [];
        const prefix = context.slice(0, match.index);
        const suffix = context.slice(match.index + match[0].length);
        const negative = isExcluded(prefix) || /^\s+(?:is |are )?(?:not (?:needed|required)|out of scope)\b/i.test(suffix);
        items.push({ value, classification, evidence, sentenceStart: sentence.start, sentence: sentence.text, existing: options.existing ?? false,
          approximate: options.approximate ?? ((id === 'pages' || id === 'budget' || id.endsWith('deadline')) && APPROXIMATE.test(value)), specific: options.specific ?? false,
          excluded: options.excluded ?? negative, replacement: REPLACEMENT.test(context) });
        found.set(id, items);
      };
      const addMatches = (id, pattern, options) => {
        for (const match of context.matchAll(pattern)) add(id, match, options);
      };
      const addQualified = (id, match, options) => {
        const qualifier = VALUE_QUALIFIER.exec(context.slice(0, match.index));
        if (!qualifier) return add(id, match, options);
        const value = context.slice(qualifier.index, match.index + match[0].length).trimEnd();
        add(id, { 0: value, index: qualifier.index }, options);
      };
      const addContext = (id, options) => {
        const match = /\S.*\S|\S/.exec(context);
        if (match) add(id, match, options);
      };

      for (const match of context.matchAll(TYPE)) {
        const matchedKind = projectKind(match[0]);
        const projectHeading = /^\s*(?:project(?: type)?|scope)\s*:/i.test(context);
        const requestVerb = /\b(?:need|want|looking for|create|build|design|develop|redesign|revamp|refresh|launch|deliver)\b/i.test(context.slice(0, match.index));
        const isLogo = /^logo$/i.test(match[0]);
        if (isLogo && (existingContext || /\b(?:existing|current|our|their|provided) logo\b/i.test(context) || /\b(?:use|reuse|retain|keep)\b.*\blogo\b/i.test(context))) {
          addContext('existing-logo', { existing: true, excluded: false });
          continue;
        }
        if (isExcluded(context.slice(0, match.index)) || (existingContext && !requestVerb) || (isLogo && !requestVerb && !projectHeading && !/^\s*logo\s*\.?\s*$/i.test(context))) continue;
        if (matchedKind === 'branding' && ['website', 'redesign', 'commerce', 'mobile'].includes(kind)) continue;
        if (matchedKind === 'website' && /\b(?:redesign|revamp|refresh)\b/i.test(context) && requestVerb) {
          if (kind === 'website') found.delete('type');
          addContext('type', { value: 'Website redesign' });
          kind = 'redesign';
          continue;
        }
        if (found.has('type') && matchedKind !== kind && !projectHeading && !(kind === 'website' && matchedKind !== 'website')) continue;
        if (matchedKind === 'website' && /\b(?:current|existing) website\b/i.test(context)) continue;
        if (matchedKind !== kind && found.has('type')) found.delete('type');
        add('type', match, matchedKind === 'redesign' ? { value: 'Website redesign' } : {});
        kind = matchedKind;
      }

      const pageRanges = [...context.matchAll(PAGE_RANGE)];
      for (const range of pageRanges) add('pages', range, { classification: 'unclear' });
      for (const match of context.matchAll(PAGE_COUNT)) {
        if (!pageRanges.some(range => range.index <= match.index && range.index + range[0].length >= match.index + match[0].length)) addQualified('pages', match);
      }
      const namedPages = /\b(?:home\s?page)(?:\s*,\s*|\s+and\s+)(?:an?\s+)?about(?:\s+us)?\s+page\s*,?\s*(?:an?\s+)?services\s+page\s*,?\s*and\s+(?:an?\s+)?contact(?:\s+us)?\s+page\b/i.exec(context);
      if (namedPages && /\b(?:need|want|include|build|design)\b/i.test(context)) {
        add('pages', namedPages, { value: '4 pages' });
        add('page-list', namedPages, { value: 'Home, About, Services, Contact' });
      }
      if (financialSentence && FLEXIBILITY.test(context) && !/\b(?:timeline|schedule|design direction)\b/i.test(context)) {
        addContext('budget-flexibility', { classification: /\b(?:may|might|if|some)\b/i.test(context) ? 'tentative' : undefined });
      }
      for (const match of context.matchAll(MONEY)) {
        const before = context.slice(0, match.index);
        if (existingContext || /\b(?:paid|spent|cost of|current bill|revenue|sales|income)\b/i.test(before) && !/\bbudget\b/i.test(context)) continue;
        const approximate = APPROXIMATE.test(VALUE_QUALIFIER.exec(before)?.[0] ?? '');
        const declaredTarget = approximate && /\b(?:our|the) budget\s+is\b/i.test(before)
          && FLEXIBILITY.test(sentence.text) && !UNCERTAIN.test(context);
        addQualified('budget', match, declaredTarget ? { value: match[0].trim(), classification: 'confirmed', approximate: true } : undefined);
      }
      if (!found.has('budget') && /\bbudget\b/i.test(context) && (UNCERTAIN.test(context) || APPROXIMATE.test(context) || /\d/.test(context))) addContext('budget', { classification: 'unclear' });

      const durationTarget = /^\s*(?:ideally|preferably|hopefully|target(?:ing)?)\s+(?:in|within)\b/i.test(context)
        || /\b(?:need|want|would like)\b.*\b(?:in|within) (?:about|around|approximately)\b/i.test(context);
      if ((TIMELINE.test(context) || durationTarget) && !/\b(?:last updated|received on|submitted on|sent on|published on|originally launched)\b/i.test(context)
        && !(existingContext && !/\b(?:need|must|want|should|deadline|timeline|expected)\b/i.test(context))) {
        const milestone = /\b(?:draft|prototype|mockup)\b/i.test(context) && !/\b(?:final|launch|go live)\b/i.test(context) ? 'draft-deadline' : 'deadline';
        for (const date of context.matchAll(DATE)) {
          add(milestone, date, { classification: validCalendarDate(date[0]) ? undefined : 'unclear' });
        }
        for (const match of context.matchAll(DURATION)) {
          addQualified(milestone, match, { classification: (durationTarget || (/\b(?:within|in|from|after|before)\b/i.test(context) && !/\b(?:from|after|of)\s+(?:project )?(?:kickoff|approval|signoff|sign-off)\b/i.test(context))) ? 'tentative' : undefined });
        }
        addMatches(milestone, /\b(?:quickly|soon|asap|urgently|next (?:week|month)|end of (?:the )?(?:week|month))\b/gi, { classification: 'unclear' });
        if (UNCERTAIN.test(context) && !found.has(milestone)) addContext(milestone, { classification: 'unclear' });
      } else if (/\b(?:need|want|build|develop|create|redesign|finish)\b/i.test(context)) {
        addMatches('deadline', /\b(?:quickly|asap|soon|urgently)\b/gi, { classification: 'unclear' });
      }

      for (const [id, pattern] of Object.entries(FEATURES)) addMatches(id, pattern, { existing: existingContext });
      addMatches('seo-scope', SEO_TASKS);
      if (/\b(?:book|booking|schedule|scheduling|Calendly)\b/i.test(sentence.text)) {
        addMatches('booking-tool', /\b(?:Calendly|Acuity Scheduling|Microsoft Bookings|Cal\.com)\b/gi, {
          classification: OPTIONAL.test(context) || /\bor something similar\b/i.test(context) ? 'unclear' : undefined,
        });
      }
      if (/\b(?:design (?:direction|style|references?|suggestions)|look and feel|visual style)\b/i.test(context)) {
        addContext('design', { classification: UNCERTAIN.test(context) || VAGUE.test(context) || /\b(?:direction|style)\s*[:.]?\s*$/i.test(context) ? 'unclear' : undefined });
      } else addMatches('design', /\b(?:modern|minimalist|clean|professional|user-friendly)\b/gi);
      const platforms = [...context.matchAll(PLATFORMS)];
      if (/\b(?:platform|cms)\b/i.test(context) && !platforms.length) {
        addContext('platform', { classification: 'unclear' });
      }
      for (const platform of platforms) {
        const id = /^(?:iOS|Android)$/i.test(platform[0]) ? 'app-platforms' : 'platform';
        const examples = PLATFORM_IDEAS.test(context) || (platforms.length > 1 && /\bor\b|\//i.test(context))
          || (id === 'platform' && (OPTIONAL.test(context) || /\bwhich (?:one|platform) (?:is|would be) better\b/i.test(sentence.text)));
        add(id, platform, { existing: existingContext, specific: true, classification: examples ? 'unclear' : undefined });
      }
      if (/\b(?:hosting(?: provider| company)?|web host)\b/i.test(context) && !UNCERTAIN.test(context) && !/\b(?:unknown|tbd|not provided|not specified)\b/i.test(context)) {
        if (/\b(?:hosted (?:by|with|on)|(?:provider|hosting)\s*(?::|is|with)\s*\w|use\s+\w+\s+for hosting)\b/i.test(context)) addContext('hosting', { existing: existingContext || /hosted/i.test(context) });
      }
      if (/\b(?:share|provide) access once\b|\b(?:hosting|domain) access\b.*\b(?:missing|unknown|not (?:included|provided))\b/i.test(context)) explicitlyMissing.add('hosting-access');
      if (/\b(?:brand assets|source files|brand guide)\b.*\b(?:missing|not (?:yet )?(?:been )?(?:located|supplied|provided))\b/i.test(context)) explicitlyMissing.add('brand-assets');
      if (/\b(?:approval contact\s*:|(?:final approval|sign[- ]off)\s+(?:is|comes) from)\s*\S/i.test(context)) addContext('approval-contact');
      if (/\b(?:domain(?: name)?|URL)\b/i.test(context) && /\b(?:own|already have|registered|purchased|existing)\b/i.test(context)) addContext('domain', { existing: true });
      if (!/\b(?:example|reference|inspiration|competitor)\b/i.test(context)) {
        addMatches('current-url', URL, { existing: true });
        addMatches('team-email', EMAIL);
      }
      if (/\b(?:revisions?|revision rounds?|rounds? of (?:edits|changes))\b/i.test(context) && !/\b(?:tbd|unknown|not specified)\b/i.test(context)) {
        if (/\d|\b(?:one|two|three|four|five|unlimited)\b/i.test(context)) addContext('revisions');
      }
      if (/\bcontent|\bcopy\b|\bwebsite text\b/i.test(context) && !/\b(?:editable content|content management|content writing)\b/i.test(context)) {
        const partial = /\b(?:some|partial|draft|rough|a few|incomplete|remaining|rest)\b/i.test(context);
        if (existingContext || /\bwe (?:have|can supply|will provide)\b/i.test(context)) addContext('existing-content', { existing: true });
        if (partial || /\b(?:we (?:will provide|can supply)|final content|client provides)\b/i.test(context)) addContext('content', { classification: partial ? 'unclear' : undefined });
      }
      const roughContent = /\b(?:can|will) (?:provide|supply|share) (?:our |some )?(?:rough|draft|initial) (?:notes|copy|text|content)\b/i.exec(context);
      if (roughContent) {
        add('existing-content', roughContent, { existing: true });
        add('content', roughContent, { classification: 'unclear' });
        explicitlyMissing.add('final-copy');
      }
      const editing = /\b(?:edit(?:ing)? (?:the |those |our )?(?:notes|wording|copy|text)|make (?:the |our )?wording sound better|polish (?:the |our )?(?:wording|copy|text))\b/i.exec(context);
      const writingRequested = /\b(?:help|assist(?:ance)?|support|need|require)\b/i.test(context);
      if (editing && writingRequested) {
        add('writing-help', editing);
        if (!/\b(?:edit|editing) (?:all|each)\b/i.test(context)) add('writing-scope-detail', editing, { classification: 'unclear', value: '' });
      } else if ((kind !== 'writing' || /\b(?:rewriting|editing|rewrite)\b/i.test(context)) && /\b(?:writing|rewriting|editing|copywriting|write|rewrite)\b/i.test(context) && writingRequested) {
        const confirmation = UNCERTAIN.test(context) ? 'unclear' : /\b(?:may|might) need\b/i.test(context) ? 'optional' : undefined;
        addContext(confirmation === 'unclear' ? 'writing-scope-detail' : 'writing-help', { classification: confirmation });
      }
      const refresh = /\b(?:redesign|revamp|refresh) (?:our |the |my )?(?:(?:existing|company|business|outdated|old) )*(?:website|site)\b/i.exec(context);
      const enquiries = /\b(?:(?:more|increase|improve|generate|drive|get more|bring in more) (?:client |customer )?(?:enquir|inquir)ies|(?:doesn['’]t|does not) (?:bring in|get|generate) enough (?:enquir|inquir)ies)\b/i.exec(context);
      if (refresh) add('objective', refresh, { value: /\b(?:old|outdated)\b/i.test(context) ? 'Refresh the outdated website' : 'Refresh the website' });
      if (enquiries) add('objective', enquiries, { value: 'Generate more enquiries' });
      if (!refresh && !enquiries && /\b(?:goals?|objectives?)\s*[:–-]|\b(?:to|help us) (?:increase|improve|generate|drive|reduce|attract)\b/i.test(context)) addContext('objective');
      if (/\b(?:audience|target users|aimed at|for an audience of)\b/i.test(context)) addContext('audience');
      if (kind === 'mobile' && /\b(?:users?|customers?|members?)\s+(?:can|must|should|will|need to)\b/i.test(context)) addContext('app-scope');
      if (kind === 'design' && /\b(?:screens?|flows?|journeys?)\b/i.test(context)) addContext('design-scope');
      if (kind === 'writing' && /\b(?:articles?|posts?|words?|pages?|topics?)\b/i.test(context)) addContext('writing-scope');
      if (kind === 'branding' && /\b(?:svg|png|eps|vector|pdf)\b/i.test(context)) addContext('formats');
      if (kind === 'branding' && /\b(?:brand(?: name)? (?:is|called)\b|name\s*:)/i.test(context)) addContext('name');
    }
  }

  const expected = new Set([...SCOPE[kind], ...explicitlyMissing]);
  if (found.has('existing-content') && found.has('writing-help')) {
    const details = [...found.get('existing-content'), ...found.get('writing-help')];
    found.set('content', details.map(item => ({ ...item, classification: 'unclear', existing: false })));
  }
  const seo = found.get('seo')?.filter(item => item.classification === 'confirmed' && !item.existing && !item.excluded);
  if (seo?.length && !found.has('seo-scope')) {
    found.set('seo-scope', seo.map(item => ({ ...item, classification: 'unclear', value: '' })));
  }
  const findings = [...found].map(([id, observations]) => mergeFinding(id, observations));
  const deadline = findings.find(finding => finding.id === 'deadline');
  if (deadline?.classification === 'tentative') {
    expected.add('launch-date');
    deadline.question = '';
  }
  for (const id of expected) {
    if (found.has(id)) continue;
    const [label, question, priority] = fieldInfo(id);
    findings.push({ id, label, classification: 'missing', status: 'missing', conflict: false, excluded: false,
      existing: false, value: '', evidence: [], supportingSentences: [], confidence: null, priority,
      explanation: 'Required details were not provided.', question });
  }
  return findings;
}

export const score = findings => findings.length ? Math.round(100 * findings.filter(finding => finding.status === 'confirmed').length / findings.length) : 0;
