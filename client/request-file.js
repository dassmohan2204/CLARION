async function readPdf(file, maxLength) {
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
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      let text = items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim();
      if (!text) {
        ocr ??= await (await import('./request-ocr.js')).createRequestOcr();
        const original = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(3, 2200 / Math.max(original.width, original.height)) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        text = await ocr.read(canvas);
        canvas.width = canvas.height = 0;
      }
      request += (request && text ? '\n\n' : '') + text;
      if (request.length > maxLength) return request;
      page.cleanup();
    }
    return request;
  } finally {
    await Promise.all([task.destroy(), ocr?.close()]);
  }
}

export async function readRequestFile(file, extension, maxLength) {
  if (extension === 'pdf') return readPdf(file, maxLength);
  if (extension === 'txt' || extension === 'md') {
    return new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()).replace(/\r\n?/g, '\n');
  }
  const ocr = await (await import('./request-ocr.js')).createRequestOcr();
  try {
    return await ocr.read(file);
  } finally {
    await ocr.close();
  }
}
