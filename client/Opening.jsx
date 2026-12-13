import { useEffect, useState } from 'react';
import Background from './Background.jsx';
import phantomCoderLogo from './phantom-coder-logo.png';

const TEAM = [
  ['Nithinvishnu V L', 'Team Lead'],
  ['Karthikheyan V', 'Frontend Developer'],
  ['Mohan Dass J V', 'Backend Developer'],
  ['Pari R', 'AI Developer'],
  ['Gopikrishna P', 'Tester'],
  ['Dharun Nikhelesh K', 'Deployer'],
];

export const OPENING_KEY = 'clarion-opening-seen';
const OPENING_DURATION = 5500;

export default function Opening({ onEnter }) {
  const [status, setStatus] = useState('Initialising connection');

  useEffect(() => {
    const connection = new AbortController();
    const timeout = setTimeout(onEnter, OPENING_DURATION);
    let statusTimeout;
    const startedAt = performance.now();
    const showStatus = message => {
      if (connection.signal.aborted) return;
      statusTimeout = setTimeout(() => setStatus(message), Math.max(0, 850 - (performance.now() - startedAt)));
    };
    fetch('/api/health', { signal: connection.signal })
      .then(response => {
        if (!response.ok) throw new Error('Connection unavailable');
        return response.json();
      })
      .then(health => showStatus(health.ok ? 'Connection established' : 'Opening workspace'))
      .catch(() => showStatus('Opening workspace'));
    return () => {
      clearTimeout(timeout);
      clearTimeout(statusTimeout);
      connection.abort();
    };
  }, [onEnter]);

  return <main className="opening" style={{ '--opening-duration': `${OPENING_DURATION}ms` }}>
    <Background/>
    <div className="opening-content">
      <img className="opening-logo" src={phantomCoderLogo} width="420" height="321" alt="Phantom Coders logo"/>
      <div className="opening-status" role="status"><span aria-hidden="true"/>{status}</div>
      <h1>CLARION</h1>
      <p className="motto">Clear Requirement,Better Projecct,Smarter Decision</p>

      <div className="opening-team">
        <h2>Phantom Coders</h2>
        <ul>{TEAM.map(([name, role]) => <li key={name}>
          <strong>{name}</strong>
          <span>{role}</span>
        </li>)}</ul>
      </div>

      <div className="opening-controls">
        <div className="opening-progress" aria-hidden="true"><span/></div>
        <button type="button" onClick={onEnter}>Enter CLARION <span aria-hidden="true">→</span></button>
      </div>
    </div>
  </main>;
}
