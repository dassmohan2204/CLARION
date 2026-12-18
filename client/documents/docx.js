import { Unzip, UnzipInflate } from 'fflate';

// Stream only the document body. Never extract archive paths to disk.
export function documentXml(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunks = [];
  let size = 0, complete = false;
  const zip = new Unzip(entry => {
    if (entry.name !== 'word/document.xml') return;
    entry.ondata = (error, data, final) => {
      if (error) throw error;
      size += data.length;
      if (size > 4 * 1024 * 1024) throw new Error('DOCX body exceeds 4 MB of XML.');
      chunks.push(data);
      complete = final;
    };
    entry.start();
  });
  zip.register(UnzipInflate);
  for (let i = 0; i < bytes.length; i += 4096) {
    zip.push(bytes.subarray(i, i + 4096), i + 4096 >= bytes.length);
  }
  if (!complete) throw new Error('Cannot find a readable DOCX body.');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  return chunks.map(chunk => decoder.decode(chunk, { stream: true })).join('') + decoder.decode();
}

export function readDocx(buffer) {
  const xml = documentXml(buffer);
  if (/<!DOCTYPE/i.test(xml)) throw new Error('Unsupported DOCX declarations.');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Invalid DOCX document.');
  return Array.from(doc.getElementsByTagNameNS('*', 'p'), paragraph =>
    Array.from(paragraph.getElementsByTagNameNS('*', '*'), node =>
      node.localName === 't' ? node.textContent : ['tab', 'br'].includes(node.localName) ? ' ' : ''
    ).join('')
  ).join('\n').trim();
}
