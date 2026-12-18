import { test, expect, vi } from 'vitest';
import { readRequestFile } from '../client/documents/request-file.js';

test('mixed PDF retains page order, reuses OCR and flags unreadable scans', async () => {
  const scan = { read: vi.fn().mockResolvedValueOnce('Second').mockResolvedValueOnce(''), close: vi.fn() };
  const createRequestOcr = vi.fn(() => scan);
  const destroy = vi.fn();
  const cleanup = vi.fn();
  const pdf = {
    numPages: 4,
    getPage(number) {
      return {
        getTextContent: () => ({ items: [{ str: ['First', '2', '', 'Last'][number - 1] }] }),
        getViewport: () => ({ width: 800, height: 600 }),
        render: () => ({ promise: Promise.resolve() }),
        cleanup,
      };
    },
  };
  vi.doMock('pdfjs-dist', () => ({ GlobalWorkerOptions: {}, getDocument: () => ({ promise: pdf, destroy }) }));
  vi.doMock('../client/documents/request-ocr.js', () => ({ createRequestOcr }));
  vi.stubGlobal('document', { createElement: () => ({}) });
  try {
    const progress = vi.fn(), warn = vi.fn();
    const text = await readRequestFile(new Blob(), 'pdf', 20000, progress, warn);
    expect(text).toBe('First\n\nSecond\n\nLast');
    expect(progress).toHaveBeenCalledTimes(4);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('3'));
    expect(createRequestOcr).toHaveBeenCalledOnce();
    expect(cleanup).toHaveBeenCalledTimes(4);
    expect(scan.close).toHaveBeenCalledOnce();
    expect(destroy).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
    vi.doUnmock('pdfjs-dist');
    vi.doUnmock('../client/documents/request-ocr.js');
  }
});
