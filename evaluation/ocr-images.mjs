import {chromium} from 'playwright-core';
import express from 'express';
import {once} from 'node:events';
import {readdirSync} from 'node:fs';
const app=express();
app.use('/api/ocr',express.static('client/dist/ocr'));
app.get('/',(_,res)=>res.send('<html></html>'));
app.use(express.static('client/dist'));
const server=app.listen(0,'127.0.0.1');
await once(server,'listening');
let browser;
try {
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port);
  const moduleName=readdirSync('client/dist/assets').find(x=>/^request-ocr-.*\.js$/.test(x));
  const results=await page.evaluate(async name=>{
    const ocr=await (await import('/assets/'+name)).createRequestOcr();
    const lines=['We need about 5 pages for our studio.', 'Budget is around $1,500. Launch by 12 May.', 'Online booking would be nice.'];
    const results=[];
    try {
      for(const [label,bg,ink] of [['plain',255,0],['faint',250,232],['dark',18,210],['dim',26,42]]){
        const canvas=document.createElement('canvas');
        canvas.width=520;
        canvas.height=146;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='rgb('+[bg,bg,bg]+')';
        ctx.fillRect(0,0,520,146);
        ctx.fillStyle='rgb('+[ink,ink,ink]+')';
        ctx.font='21px Arial';
        lines.forEach((line,i)=>ctx.fillText(line,16,38+i*36));
        const actual=(await ocr.read(canvas)).replace(/\s+/g,' ');
        results.push({label,exact:actual===lines.join(' '),actual});
      }
    } finally {await ocr.close();}
    return results;
  },moduleName);
  console.table(results);
  if(results.some(r=>!r.exact)) process.exitCode=1;
} finally {await browser?.close();server.close();}
