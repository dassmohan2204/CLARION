import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { defineConfig, loadEnv } from 'vite';

const require = createRequire(import.meta.url);

export default defineConfig(({ mode }) => {
  const { PORT } = loadEnv(mode, process.cwd(), 'PORT');
  return {
    esbuild: { jsx: 'automatic' },
    server: { proxy: { '/api': `http://localhost:${PORT || 5000}` } },
    plugins: [{
      name: 'clarion-ocr-data',
      apply: 'build',
      async generateBundle() {
        const source = await readFile(require.resolve('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'));
        this.emitFile({ type: 'asset', fileName: 'ocr/eng.traineddata.gz', source });
      },
    }],
  };
});
