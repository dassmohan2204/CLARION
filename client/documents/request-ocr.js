import { createWorker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
export function filterOcr({ text, confidence }) {
  return confidence >= 40 ? text.trim() : '';
}

// Stretch faint text before any fixed contrast adjustment can clip it to white.
function enhanceScan(context, width, height) {
  const frame = context.getImageData(0, 0, width, height);
  const pixels = frame.data;
  const histogram = new Uint32Array(256);
  for (let i = 0; i < pixels.length; i += 4) histogram[pixels[i]]++;
  // Ignore isolated specks at both ends of the intensity range.
  const tail = width * height * 0.005;
  let low = 0, high = 255, count = 0;
  while (low < 255 && (count += histogram[low]) <= tail) low++;
  count = 0;
  while (high > 0 && (count += histogram[high]) <= tail) high--;
  const range = high - low;
  if (range < 8 || range >= 128) return;
  const invert = low + high < 255;
  for (let i = 0; i < pixels.length; i += 4) {
    const value = (pixels[i] - low) * 255 / range;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = invert ? 255 - value : value;
  }
  context.putImageData(frame, 0, 0);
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
    context.filter = 'grayscale(100%)';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    enhanceScan(context, canvas.width, canvas.height);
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
