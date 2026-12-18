import { once } from 'node:events';
import { afterAll, beforeAll, expect, test } from 'vitest';
import app from '../server/app.js';

let server, url;
beforeAll(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/api/analyze';
});
afterAll(() => server.close());

function post(body) {
  return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
}

test.each(['{', '{}', '{"text":"  "}', '{"text":"test","consent":"yes"}'])('reject invalid input %s', async body => {
  const response = await post(body);
  expect(response.status).toBe(400);
  expect(await response.json()).toHaveProperty('error');
});

test('character and body limits return JSON errors', async () => {
  for (const [length, status] of [[20001, 400], [150000, 413]]) {
    const response = await post(JSON.stringify({ text: 'a'.repeat(length) }));
    expect(response.status).toBe(status);
    expect(await response.json()).toHaveProperty('error');
  }
});

test('default rules retain exclusions and the requested project type', async () => {
  const response = await post(JSON.stringify({ text: 'Build a website with a contact form and no blog.' }));
  const { engine, findings } = await response.json();
  expect(engine).toBe('Rule-based engine');
  expect(findings.find(f => f.id === 'type').value).toBe('website');
  expect(findings.find(f => f.id === 'blog').excluded).toBe(true);
  expect(findings.find(f => f.id === 'contact form').excluded).toBe(false);
});

test('translated dates and amounts map back to exact Spanish evidence across Windows lines', async () => {
  const text = 'Necesitamos un sitio web.\r\nPresupuesto de 1200 euros.\r\nFecha límite: 15 de junio de 2027.';
  const { language, findings } = await (await post(JSON.stringify({ text }))).json();
  expect(language).toBe('es');
  for (const [id, value] of [['deadline', '15 de junio de 2027'], ['budget', '1200 euros']]) {
    const field = findings.find(f => f.id === id);
    expect(field.classification).toBe('confirmed');
    const span = field.evidence[0];
    expect(text.slice(span.start, span.end)).toBe(value);
    expect(span.text).toBe(value);
  }
});
