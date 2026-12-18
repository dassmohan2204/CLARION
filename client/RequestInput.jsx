import { useRef, useState } from 'react';

const EXAMPLES = [
  ['Vague website request', 'Build a modern website quickly for my business.'],
  ['E-commerce brief', 'I need an e-commerce website with five pages, a payment gateway and a budget of ₹50,000.'],
  ['Conflicting deadlines', 'The website must launch on 10 May 2027. The launch date is 20 May 2027.'],
  ['Excluded and tentative features', 'Do not include checkout. Maybe add a blog.'],
  ['Logo design request', 'Design a minimalist logo for my bakery.'],
];

export const REQUEST_EXTENSIONS = ['txt', 'md', 'pdf', 'docx', 'jpg', 'jpeg', 'png'];

export default function RequestInput({ text, setText, maxLength, busy, importing, progress, onImport, consent, setConsent, analyse, cancel }) {
  const fileInput = useRef(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const disabled = busy || importing;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return <>
    <small>English and Spanish · Analyses and answers are saved in this browser.</small>
    <div className="request-editor">
      <textarea aria-label="Client request" aria-describedby="request-count" value={text} maxLength={maxLength} disabled={disabled}
        onChange={event => setText(event.target.value)}
        onKeyDown={event => {
          if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !disabled) {
            event.preventDefault();
            analyse();
          }
        }} placeholder="Paste the client’s message here…"/>
      <div className="editor-meta">
        <small id="request-count">{text.length.toLocaleString()} / {maxLength.toLocaleString()} characters · {wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'}</small>
        <select aria-label="Example request" value="" disabled={disabled} onChange={event => setText(event.target.value)}>
          <option value="" disabled>Choose an example</option>
          {EXAMPLES.map(([label, example]) => <option key={label} value={example}>{label}</option>)}
        </select>
      </div>
    </div>
    <div className={`request-upload${dragging ? ' dragging' : ''}`} aria-busy={importing}
      onDragEnter={event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        dragDepth.current++;
        setDragging(!disabled);
      }}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setDragging(false);
      }}
      onDrop={event => {
        event.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        if (!disabled) onImport(event.dataTransfer.files);
      }}>
      <span className="upload-icon" aria-hidden="true">↑</span>
      <div className="upload-copy">
        <strong>Drop a request file here</strong>
        <small id="request-file-help">TXT, Markdown, PDF, DOCX, JPG or PNG · 10 MB max. Imports replace the text above.</small>
        <small>PDFs up to 25 pages. Images and scans use English text recognition.</small>
        {importing && <small role="status">{progress || 'Reading request file…'}</small>}
      </div>
      <input ref={fileInput} type="file" hidden accept={REQUEST_EXTENSIONS.map(ext => `.${ext}`).join(',')}
        onChange={event => {
          onImport(event.currentTarget.files);
          event.currentTarget.value = '';
        }}/>
      <button type="button" aria-describedby="request-file-help" disabled={disabled} onClick={() => fileInput.current.click()}>Browse files</button>
    </div>
    <div className="request-footer">
      <label className="consent-option"><input type="checkbox" checked={consent} disabled={busy} onChange={event => setConsent(event.target.checked)}/>
        <span><strong>Analyse with Grok (xAI)</strong>
          <small>{consent ? 'Analysing will send this request to xAI.' : 'Leave off to use CLARION’s rule-based engine.'}</small></span>
      </label>
      <div className="panel-actions">
        <button className="primary analyse-button" disabled={disabled} onClick={analyse}>
          <span className={busy ? 'spinner' : 'button-star'} aria-hidden="true">{busy ? '' : '✦'}</span>
          {busy ? 'Analysing…' : 'Analyse request'}
        </button>
        {busy && <button onClick={cancel}>Cancel</button>}
      </div>
    </div>
  </>;
}
