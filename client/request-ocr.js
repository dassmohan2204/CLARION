import { createWorker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
export function filterOcr({ text, confidence }) {
  return confidence >= 40 ? text.trim() : '';
}

async function prepare(image) {
  const bitmap = image instanceof Blob ? await createImageBitmap(image) : image;
  try {
    const scale = Math.min(2, 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.filter = 'grayscale(100%) contrast(130%)';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    bitmap.close?.();
  }
}

export async function createRequestOcr(signal) {
  signal?.throwIfAborted();
  let worker;
  let rejectJob;
  const workerFailure = new Promise((_, reject) => { rejectJob = reject; });
  try {
    worker = await Promise.race([
      createWorker('eng', 1, { workerPath, corePath, langPath: '/api/ocr', workerBlobURL: false, errorHandler: rejectJob }),
      workerFailure,
    ]);
  } catch {
    throw new Error('Could not start English text recognition.');
  }
  const close = () => worker.terminate();
  if (signal?.aborted) {
    await close();
    signal.throwIfAborted();
  }
  signal?.addEventListener('abort', close, { once: true });
  return {
    async read(image) {
      const result = await Promise.race([worker.recognize(await prepare(image)), workerFailure]);
      return filterOcr(result.data);
    },
    close() {
      signal?.removeEventListener('abort', close);
      return close();
    },
  };
}
