import { intake, downloads } from './journeys.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import { chromium } from 'playwright-core';
import app from '../server/app.js';

// Isolated local server with no external inference, even with credentials in the shell.
delete process.env.XAI_API_KEY;
app.use('/api/ocr', express.static('client/dist/ocr'));
app.use(express.static('client/dist'));
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
  for (const width of [1366, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => sessionStorage.setItem('clarion-opening-seen', '1'));
    await page.goto('http://127.0.0.1:' + server.address().port);
    const box = page.getByRole('checkbox', { name: /Analyse with Grok/ });
    const badge = page.locator('.engine-badge');
    const checkWidth = async () => assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow at ' + width);
    async function capture(locator, name) {
      if (process.env.CAPTURE === '1') {
        await locator.screenshot({ path: join(tmpdir(), 'clarion-' + name + width + '.png') });
      }
    }
    await box.waitFor();
    for (const theme of ['dark', 'light']) {
      assert.equal(await box.isChecked(), false);
      await page.getByText(/Leave off to use/).waitFor();
      await capture(page.locator('.consent-option'), theme + '-off');
      await box.focus();
      await box.press('Space');
      assert.ok(await box.isChecked());
      await page.getByText(/will send this request/).waitFor();
      assert.ok(await box.evaluate(el => getComputedStyle(el, '::before').content !== 'none'
        && getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)'));
      await checkWidth();
      await capture(page.locator('.consent-option'), theme + '-on');
      await page.getByText('Analyse with Grok (xAI)').click();
      assert.equal(await box.isChecked(), false);
      if (theme === 'dark') await page.getByRole('button', { name: /Light theme/ }).click();
    }
    if (width === 1366) await intake(page);
    for (const mode of ['rules', 'fallback', 'grok']) {
      assert.equal(await box.isChecked(), false);
      if (mode !== 'rules') await box.check();
      if (mode === 'grok') await page.route('**/api/analyze', async route => {
        const response = await route.fetch();
        await route.fulfill({ json: { ...await response.json(), engine: 'Grok' } });
      });
      await page.getByRole('textbox', { name: 'Client request' }).fill('We need a website with 4 pages.');
      const request = page.waitForRequest('**/api/analyze');
      await page.getByRole('button', { name: 'Analyse request' }).click();
      assert.equal((await request).postDataJSON().consent, mode !== 'rules');
      await badge.waitFor();
      assert.equal(await badge.textContent(), mode === 'grok' ? 'Grok AI engine' : 'rule-based engine');
      assert.equal(await page.getByText(/Grok was unavailable/).count(), Number(mode === 'fallback'));
      await checkWidth();
      await capture(page.locator('.review-summary'), mode);
      if (mode === 'rules') {
        const budget = page.locator('#finding-budget');
        await budget.locator('.resolve-finding summary').click();
        await budget.locator('input').fill('not sure');
        await budget.getByText('Save and re-analyse').click();
        await page.locator('#finding-budget.unclear').waitFor();
        const update = budget.locator('.resolve-finding');
        if (!await update.evaluate(el => el.open)) await update.locator('summary').click();
        await budget.locator('input').fill('$950');
        await budget.getByText('Save and re-analyse').click();
        await page.locator('.evolution').getByText(/missing → confirmed/).waitFor();
        await page.reload();
        await page.locator('.brief-section pre').getByText(/\$950/).waitFor();
        if (width === 1366 && process.env.CAPTURE === '1') {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({ path: join(tmpdir(), 'clarion-review.png'), animations: 'disabled' });
        }
        await downloads(page);
      }
      await page.getByText('Clear saved review').click();
      await box.waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(width + 'px passed: themes, consent, rules, fallback, simulated Grok, saved answer');
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
