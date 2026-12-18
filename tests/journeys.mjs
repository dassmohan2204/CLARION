import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { zipSync, strToU8 } from 'fflate';
import pdfMake from 'pdfmake/build/pdfmake.js';
import fonts from 'pdfmake/build/vfs_fonts.js';

pdfMake.addVirtualFileSystem(fonts);

export async function intake(page) {
  const input = page.getByRole('textbox', { name: 'Client request' });
  const analyse = page.getByRole('button', { name: 'Analyse request' });
  const upload = async (name, buffer, mimeType = 'application/octet-stream') => {
    await page.locator('input[type=file]').setInputFiles({ name, buffer, mimeType });
    await page.locator('.request-upload[aria-busy=false]').waitFor({ timeout: 45000 });
  };
  await input.fill('  ');
  await analyse.click();
  await page.getByText(/Enter a client message/).waitFor();
  await input.fill('Keep my draft');
  for (const name of ['bad.exe', 'bad.docx', 'empty.txt']) {
    await upload(name, Buffer.alloc(0));
    await page.getByRole('alert').waitFor();
    assert.equal(await input.inputValue(), 'Keep my draft');
  }
  const xml = '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Necesitamos un sitio web con 5 páginas.</w:t></w:r></w:p></w:body></w:document>';
  await upload('brief.docx', Buffer.from(zipSync({ 'word/document.xml': strToU8(xml) })));
  assert.match(await input.inputValue(), /5 páginas/);
  await analyse.click();
  await page.getByText(/Language · Spanish/).waitFor();
  await page.locator('#finding-pages.confirmed').waitFor();
  await page.getByText('Clear saved review').click();

  const pdf = await new Promise(resolve => pdfMake.createPdf({ content: [
    'We need a website.', { text: 'Budget is $750.', pageBreak: 'before' },
  ] }).getBuffer(resolve));
  await upload('brief.pdf', pdf, 'application/pdf');
  assert.match(await input.inputValue(), /website[\s\S]*750/);
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 900, 160);
    ctx.fillStyle = 'black';
    ctx.font = '48px Arial';
    ctx.fillText('We need a website for our bakery.', 24, 96);
    return canvas.toDataURL().split(',')[1];
  });
  await upload('scan.png', Buffer.from(png, 'base64'), 'image/png');
  assert.match(await input.inputValue(), /bakery/i, await page.getByRole('alert').first().textContent({timeout: 200}).catch(() => 'OCR failed'));
  const northstar = await readFile('tests/fixtures/northstar-studio.txt');
  await upload('northstar.txt', northstar);
  await analyse.click();
  await page.locator('#finding-budget').getByText(/1,500/).first().waitFor();
  await page.locator('#finding-booking.optional').waitFor();
  await page.getByText('Clear saved review').click();
  await input.fill('We need a website.');
  const pending = page.waitForRequest('**/api/analyze');
  await page.route('**/api/analyze', async route => {
    await new Promise(resolve => setTimeout(resolve, 400));
    await route.abort().catch(() => {});
  }, { times: 1 });
  await analyse.click();
  await pending;
  await page.getByRole('button', { name: 'Cancel' }).click();
  await analyse.waitFor();
  assert.equal(await input.inputValue(), 'We need a website.');
  await page.route('**/api/analyze', route => route.fulfill({ status: 503, body: 'unavailable' }), { times: 1 });
  await analyse.click();
  await page.getByRole('alert').waitFor();
  assert.equal(await input.inputValue(), 'We need a website.');
  console.log('Passed empty and invalid input, Spanish DOCX, two-page PDF, English OCR, Northstar and API failure');
}

export async function downloads(page) {
  for (const label of ['Export Markdown', 'Download HTML report', 'Download PDF report', 'Export Markdown']) {
    const download = page.waitForEvent('download', { timeout: 15000 });
    await page.getByRole('button', { name: label }).click();
    const bytes = await readFile(await (await download).path());
    if (label.includes('PDF')) assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    else assert.match(bytes.toString(), /\$950/);
  }
  await page.locator('#finding-budget').getByText('Reopen').click();
  await page.locator('#finding-budget.missing').waitFor();
  await page.reload();
  await page.locator('#finding-budget.missing').waitFor();
  console.log('Passed all downloads, repeated export and reopen across refresh');
}
