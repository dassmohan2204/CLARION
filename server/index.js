import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import express from 'express';
import app from './app.js';

const englishOcrData = fileURLToPath(new URL('./4.0.0_best_int/eng.traineddata.gz', import.meta.resolve('@tesseract.js-data/eng')));
const clientDist = fileURLToPath(new URL('../client/dist/', import.meta.url));

app.get('/api/ocr/eng.traineddata.gz', (_req, res) => res.sendFile(englishOcrData, { maxAge: '1d' }));
app.use(express.static(clientDist));
app.listen(process.env.PORT || 5000, () => console.log('CLARION API ready'));
