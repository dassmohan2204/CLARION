async function readPdf(file, maxLength, progress, warn, signal) {
  const [{ getDocument, GlobalWorkerOptions }, { default: pdfWorkerUrl }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const task = getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  let ocr;
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 25) throw new Error('Choose a PDF with 25 pages or fewer.');

    let request = '';
    const uncertain = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      signal?.throwIfAborted();
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      let text = items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim();
      progress('Reading page ' + number + ' of ' + pdf.numPages);
      // A page number or punctuation alone is often a scan with a text footer.
      if (!/\p{L}{3}/u.test(text)) {
        ocr ??= await (await import('./request-ocr.js')).createRequestOcr(signal);
        const original = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(3, 2200 / Math.max(original.width, original.height)) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        try {
          const scan = await ocr.read(canvas);
          if (!scan) uncertain.push(number);
          text = scan || text;
        } finally {
          canvas.width = canvas.height = 0;
        }
      }
      request += (request && text ? '\n\n' : '') + text;
      page.cleanup();
      if (request.length > maxLength) return request;
    }
    if (uncertain.length) warn('Check pages with no reliable OCR text: ' + uncertain.join(', '));
    return request;
  } finally {
    await Promise.all([task.destroy(), ocr?.close()]);
  }
}

export async function readRequestFile(file, extension, maxLength, progress = () => {}, warn = () => {}, signal) {
  if (extension === 'pdf') return readPdf(file, maxLength, progress, warn, signal);
  if (extension === 'docx') return (await import('./docx.js')).readDocx(await file.arrayBuffer());
  if (extension === 'txt' || extension === 'md') {
    return new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()).replace(/\r\n?/g, '\n');
  }
  const ocr = await (await import('./request-ocr.js')).createRequestOcr(signal);
  try {
    return await ocr.read(file);
  } finally {
    await ocr.close();
  }
}
