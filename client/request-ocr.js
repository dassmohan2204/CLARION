import { createWorker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
export async function createRequestOcr() {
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
  return {
    async read(image) {
      const result = await Promise.race([worker.recognize(image), workerFailure]);
      return result.data.text.trim();
    },
    close: () => worker.terminate(),
  };
}
