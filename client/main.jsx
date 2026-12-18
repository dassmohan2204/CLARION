import { withTimeout } from './operation.js';
import { restore, revise, storageKey, validAnalysis } from './evolution.js';
import { useEffect, useMemo, useCallback, useState, useRef } from 'react';
import Background from './Background.jsx';
import { createRoot } from 'react-dom/client';
import Opening, { OPENING_KEY } from './Opening.jsx';
import phantomCoderLogo from './phantom-coder-logo.png';
import { buildAnalysisReport, downloadFile } from './reports/analysis-report.js';
import { analysisMetrics, buildProjectBrief } from './reports/analysis-insights.js';
import RequestInput, { REQUEST_EXTENSIONS } from './RequestInput.jsx';
import RequirementReview, { findingTone } from './RequirementReview.jsx';
import './style.css';

const MAX_REQUEST_LENGTH = 20000;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function App() {
  const [showOpening, setShowOpening] = useState(() => {
    try { return !sessionStorage.getItem(OPENING_KEY); }
    catch { return true; }
  });
  const enter = useCallback(() => {
    try { sessionStorage.setItem(OPENING_KEY, '1'); }
    catch { /* The opening still works when session storage is unavailable. */ }
    setShowOpening(false);
  }, []);

  function moveGalaxy(event) {
    if (event.pointerType === 'touch') return;
    const x = event.clientX / window.innerWidth;
    const y = event.clientY / window.innerHeight;
    const style = event.currentTarget.style;
    style.setProperty('--galaxy-x', `${(x - .5) * 26}px`);
    style.setProperty('--galaxy-y', `${(y - .5) * 20}px`);
    style.setProperty('--glow-x', `${event.clientX}px`);
    style.setProperty('--glow-y', `${event.clientY}px`);
  }

  return <div className="galaxy-scene" onPointerMove={moveGalaxy} onPointerLeave={event => {
    const style = event.currentTarget.style;
    for (const property of ['--galaxy-x', '--galaxy-y', '--glow-x', '--glow-y']) style.removeProperty(property);
  }}>
    {showOpening ? <Opening onEnter={enter}/> : <Workspace/>}
  </div>;
}

function Workspace() {
  const [saved] = useState(restore);
  const [progress, setProgress] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [text,setText]=useState(saved.text || ''), [result,setResult]=useState(saved.result || null), [replies,setReplies]=useState(saved.replies || {}), [drafts,setDrafts]=useState({});
  const [sel,setSel]=useState(''), [error,setError]=useState(''), [consent,setConsent]=useState(false), [motion,setMotion]=useState(true), [light,setLight]=useState(false);
  const abort=useRef();
  const [importing, setImporting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const importingFile = useRef(false);

  async function importRequest(files) {
    if (!files.length || importingFile.current || abort.current) return;
    if (files.length !== 1) return setError('Choose one request file at a time.');
    const [file] = files;

    setError('');
    const extension = file.name.match(/\.([^.]+)$/)?.[1].toLowerCase();
    if (!REQUEST_EXTENSIONS.includes(extension)) return setError('Choose a TXT, Markdown, PDF, DOCX, JPG, or PNG file.');
    if (file.size > MAX_FILE_BYTES) return setError('Choose a file of 10 MB or less.');

    importingFile.current = true;
    setProgress(''); setImporting(true);
    const job = new AbortController();
    try {
      const { readRequestFile } = await import('./documents/request-file.js');
      const contents = await withTimeout(readRequestFile(file, extension, MAX_REQUEST_LENGTH,
        value => { if (!job.signal.aborted) setProgress(value); },
        value => { if (!job.signal.aborted) setError(value); }, job.signal),
        120000, 'Import timed out. Try a smaller document or paste the text.');
      if (!contents.trim()) return setError('No readable request text was found in the file.');
      if (contents.length > MAX_REQUEST_LENGTH) return setError('The request file must contain 20,000 characters or fewer.');
      setText(contents);
    } catch (failure) {
      setError(failure.message || 'Could not read the request file.');
    } finally {
      job.abort();
      importingFile.current = false;
      setImporting(false);
    }
  }

  async function analyse() {
    if (abort.current || importingFile.current) return;
    if (!text.trim()) return setError('Enter a client message or upload a request file first.');
    abort.current = new AbortController();
    setError('');
    setResult('busy');
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, consent }),
        signal: AbortSignal.any([abort.current.signal, AbortSignal.timeout(45000)]),
      });
      if (response.status === 429) {
        setResult(null);
        setError('Too many requests. Wait one minute and try again.');
        return;
      }
      const analysis = await response.json();
      if (!response.ok || !validAnalysis(analysis, text)) throw new Error('Invalid analysis response');
      setReplies({});
      setDrafts({});
      setSel('');
      setCopyStatus('');
      setResult({ ...analysis, grokFallback: consent && analysis.engine !== 'Grok' });
    } catch (failure) {
      setResult(null);
      if (failure.name !== 'AbortError') setError('Analysis failed. Your message is unchanged, so you can try again.');
    } finally {
      abort.current = undefined;
    }
  }
  const busy=result==='busy', done=result&&!busy;
  const items = useMemo(() => done ? revise(result.findings, replies) : [], [done, result, replies]);
  useEffect(() => {
    if (!done) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ text, result, replies, revised: items }));
      setStorageError(false);
    } catch { setStorageError(true); }
  }, [done, text, result, replies, items]);

  function resetReview(clear) {
    try { localStorage.removeItem(storageKey); setStorageError(false); }
    catch { setStorageError(true); }
    if (clear) setText('');
    setResult(null);
    setReplies({});
    setDrafts({});
    setConsent(false);
    setError('');
  }
  const metrics = analysisMetrics(items);
  const spans=items.flatMap(f=>f.evidence.map(e=>({...e,f})));
  const cuts=[...new Set([0,text.length,...spans.flatMap(s=>[s.start,s.end])])].sort((a,b)=>a-b);
  function pick(id, target, resolve = false) {
    setSel(id);
    if (!target) return;
    const finding = document.getElementById(`finding-${id}`);
    const reducedMotion = !motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const destination = target === 'finding' ? finding : document.querySelector(`[data-evidence~="${CSS.escape(id)}"]`);
    if (resolve) {
      const details = finding?.querySelector('.resolve-finding');
      if (details) details.open = true;
      details?.querySelector('input')?.focus({ preventScroll: true });
    }
    destination?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
  }
  const brief = done ? buildProjectBrief(items) : '';
  const engine = done && (result.engine.toLowerCase()==='grok'?'Grok AI engine':'rule-based engine');
  const downloadReport = () => {
    const report = buildAnalysisReport({ request: text, engine, findings: items, metrics, brief, replies });
    downloadFile(report, 'text/html;charset=utf-8', 'clarion-analysis-report.html');
  };
  async function downloadPdfReport() {
    if (exportingPdf) return;
    setExportingPdf(true);
    setError('');
    try {
      const { createAnalysisPdf } = await import('./reports/analysis-pdf.js');
      const pdf = createAnalysisPdf({ request: text, engine, findings: items, metrics, brief, replies });
      const blob = await withTimeout(new Promise(resolve => pdf.getBlob(resolve)), 30000, 'PDF generation timed out.');
      downloadFile(blob, 'application/pdf', 'clarion-analysis-report.pdf');
    } catch {
      setError('Could not create the PDF report. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief);
      setCopyStatus('Brief copied.');
    } catch {
      setCopyStatus('Could not copy the brief. You can download it as Markdown.');
    }
  }

  return <div className={`app${light ? ' light' : ''}${motion ? '' : ' still'}`}>
    <Background/>
    <div className="workspace-shell">
      <header className="workspace-header">
        <b className="brand"><img src={phantomCoderLogo} width="420" height="321" alt="Phantom Coders logo"/> CLARION</b>
        <div className="workspace-controls" role="group" aria-label="Display preferences">
          <button aria-pressed={motion} onClick={() => setMotion(!motion)}>
            <span aria-hidden="true">✦</span> Motion {motion ? 'on' : 'off'}
          </button>
          <button aria-pressed={light} onClick={() => setLight(!light)}>
            <span aria-hidden="true">{light ? '☾' : '☀'}</span> {light ? 'Dark' : 'Light'} theme
          </button>
        </div>
      </header>
      <div className="workspace-hero">
        <h1>Turn vague requests into <span>crystal-clear project briefs.</span></h1>
        <p>Paste or import a client request to find gaps, resolve requirements, and build a brief you can share.</p>
      </div>
      <main className="workspace-grid">
        <section className="panel request-panel" aria-labelledby="request-heading">
          <div className="panel-heading"><h2 id="request-heading">Client request</h2></div>
          {done ? <>
            <small>Language · {{ en: 'English', es: 'Spanish · limited vocabulary' }[result.language] || 'Uncertain · English fallback'}</small>
            <p className="source">{cuts.slice(0, -1).map((start, index) => {
              const end = cuts[index + 1];
              const hit = spans.filter(span => span.start <= start && span.end >= end);
              const fragment = text.slice(start, end);
              if (!hit.length) return fragment;
              const match = hit.find(span => span.f.id === sel) || hit[0];
              const active = match.f.id === sel;
              return <mark key={start} role="button" tabIndex={0} aria-pressed={active}
                data-evidence={hit.map(span => span.f.id).join(' ')}
                className={`${findingTone(match.f)}${active ? ' on' : ''}`}
                onClick={() => pick(match.f.id, 'finding')}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    pick(match.f.id, 'finding');
                  }
                }}>{fragment}</mark>;
            })}</p>
            <button onClick={() => resetReview(false)}>Edit message and reset review</button>
            <button onClick={() => resetReview(true)}>Clear saved review</button>
            <p><small>Review and answers are saved in this browser. Clear after use on shared devices.</small></p>
          </> : <RequestInput text={text} setText={value => { setText(value); setError(''); }} maxLength={MAX_REQUEST_LENGTH} busy={busy} importing={importing}
            progress={progress} onImport={importRequest} consent={consent} setConsent={setConsent} analyse={analyse} cancel={() => abort.current?.abort()}/>}
          {storageError && <p role="alert">Cannot update browser storage. Export before leaving.</p>}
          {error && <p role="alert">{error}</p>}
        </section>
        <section className="panel review-panel" aria-labelledby="review-heading" aria-busy={busy}>
          <div className="panel-heading"><h2 id="review-heading">Requirement review</h2></div>
          {done && Object.keys(replies).length > 0 && <section className="evolution" aria-live="polite">
            <h3>Brief evolution</h3>
            <p>{items.filter(f => f.resolvedByClient).length} newly confirmed · {metrics.unresolved} still open</p>
            {items.map(item => {
              const before = result.findings.find(f => f.id === item.id);
              if (before === item) return null;
              return <p key={item.id}><strong>{item.label}</strong> · {before ? findingTone(before) : 'new'} → {findingTone(item)}
                <br/>{before?.value || 'Unspecified'} → {item.value}</p>;
            })}
          </section>}
          {done && metrics.unresolved > 0 && <p className="review-hint">Choose a question below or open <strong>Resolve</strong> on a card. Save a client reply to update the brief.</p>}
          <RequirementReview busy={busy} done={done} items={items} metrics={metrics} engine={engine} grokFallback={result?.grokFallback} selected={sel} replies={replies}
            drafts={drafts} onSelect={pick} onDraft={(id, value) => setDrafts(current => ({ ...current, [id]: value }))}
            onConfirm={(id, value) => { setCopyStatus(''); setReplies(current => ({ ...current, [id]: value })); }}
            onReopen={id => {
              setCopyStatus('');
              setReplies(({ [id]: removed, ...current }) => id === 'type'
                ? Object.fromEntries(Object.entries(current).filter(([key]) => result.findings.some(f => f.id === key)))
                : current);
            }}/>
          {done && <section className="brief-section">
            <h3>{Object.keys(replies).length ? 'Updated project brief' : 'Project brief'}</h3>
            <pre>{brief}</pre>
            <div className="panel-actions">
              <button className="primary" disabled={exportingPdf} onClick={downloadPdfReport}>{exportingPdf ? 'Preparing PDF…' : 'Download PDF report'}</button>
              <button onClick={downloadReport}>Download HTML report</button>
              <button onClick={copyBrief}>Copy brief</button>
              <button onClick={() => downloadFile(brief, 'text/markdown;charset=utf-8', 'clarion-brief.md')}>Export Markdown</button>
            </div>
            {copyStatus && <small role="status">{copyStatus}</small>}
          </section>}
        </section>
      </main>
    </div>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
