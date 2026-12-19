const source = 'Hola, necesito una página web moderna para mi estudio de diseño. Quiero que tenga más o menos 5 páginas: Inicio, Servicios, Portafolio, Nosotros y Contacto. El presupuesto que tengo es de unos 1.500 dólares. Si cabe en el presupuesto, me gustaría incluir un sistema de reservas online. La necesito lista en aproximadamente un mes. No sé si es mejor hacerlo en WordPress o con un desarrollo personalizado. Ya tenemos algo de texto escrito para la página de Nosotros. Que se vea profesional y funcione bien en el móvil, por favor.';
import {analyzeRules} from '../server/engine.js';
import {revise} from '../client/evolution.js';
import {buildProjectBrief} from '../client/reports/analysis-insights.js';
import assert from 'node:assert/strict';
const replies={budget:'$2,000',booking:'No necesito reservas online.',platform:'WordPress'};
const runs=Array.from({length:3},()=>{
  const original=analyzeRules(source);
  const before=buildProjectBrief(original);
  const updated=revise(original,replies);
  return {original,before,updated,after:buildProjectBrief(updated)};
});
console.log(runs[0].after);
for(const [index,run] of runs.entries()){
  assert.deepEqual(run,runs[0]);
  assert.notEqual(run.before,run.after);
  for(const field of run.updated){
    if(Object.hasOwn(replies,field.id)){
      assert.equal(field.classification,'confirmed');
      assert.equal(field.excluded,field.id==='booking');
      assert.ok(field.supportingSentences.includes(replies[field.id]));
      assert.equal(field.confidence,0.95);
    } else assert.deepEqual(field,run.original.find(f=>f.id===field.id));
  }
  assert.equal(run.updated.filter(f=>Object.hasOwn(replies,f.id)).length,3);
  console.log('Passed run',index+1);
}
