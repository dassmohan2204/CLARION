import express from 'express';
import { chromium } from 'playwright-core';
import { readdirSync } from 'node:fs';
import { once } from 'node:events';
const app = express();
app.use('/api/ocr', express.static('client/dist/ocr'));
app.use('/pdf', express.static('node_modules/pdfjs-dist/build'));
for (const file of ['submission/CLARION-Product.pdf','client/evolution.js','server/engine.js','server/language.js'])
  app.get('/'+file, (_,res)=>res.sendFile(file,{root:process.cwd()}));
app.get('/',(_,res)=>res.send('<html></html>'));
app.use(express.static('client/dist'));
const server=app.listen(0,'127.0.0.1');
await once(server,'listening');
let browser;
try {
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'});
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port);
  // Replay the save payload used in main.jsx with the actual revision and restore functions.
  for(const budget of ['$1,500','$2,000']){
    await page.evaluate(async budget=>{
      const {restore,revise,storageKey}=await import('/client/evolution.js');
      const {analyzeRules}=await import('/server/engine.js');
      const text='I need a website. My budget is around $1,000.';
      const result=restore().result || {engine:'rules',findings:analyzeRules(text)};
      const replies={budget};
      localStorage.setItem(storageKey,JSON.stringify({text,result,replies,revised:revise(result.findings,replies)}));
    },budget);
    await page.reload();
    console.log(await page.evaluate(async()=>{
      const saved=(await import('/client/evolution.js')).restore();
      return {latest:saved.revised.find(x=>x.id==='budget').value,original:saved.text,intermediate:JSON.stringify(saved).includes('$1,500')};
    }));
  }
  const moduleName=readdirSync('client/dist/assets').find(x=>/^request-ocr-.*\.js$/.test(x));
  console.log(await page.evaluate(async name=>{
    const pdf=await import('/pdf/pdf.mjs');
    pdf.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs';
    const doc=await pdf.getDocument({url:location.origin+'/submission/CLARION-Product.pdf'}).promise;
    const sheet=await doc.getPage(2);
    const reference=(await sheet.getTextContent()).items.map(x=>x.str).join(' ');
    const ocr=await (await import('/assets/'+name)).createRequestOcr();
    const words=s=>s.trim().split(/\s+/);
    const a=words(reference), results=[];
    try {
      for(const scale of [2,1]){
        const viewport=sheet.getViewport({scale});
        const canvas=document.createElement('canvas');
        canvas.width=Math.ceil(viewport.width);
        canvas.height=Math.ceil(viewport.height);
        await sheet.render({viewport,canvasContext:canvas.getContext('2d')}).promise;
        const b=words(await ocr.read(canvas));
        let row=[...Array(b.length+1).keys()];
        for(const w of a){
          const next=[row[0]+1];
          b.forEach((v,i)=>next.push(Math.min(next[i]+1,row[i+1]+1,row[i]+Number(w!==v))));
          row=next;
        }
        results.push({dpi:72*scale,referenceWords:a.length,errors:row.at(-1),wer:row.at(-1)/a.length});
      }
    } finally {await ocr.close();}
    return results;
  },moduleName));
} finally {await browser?.close();server.close();}
