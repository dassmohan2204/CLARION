import { analyzeRules } from '../server/engine.js';
import { detectLanguage } from '../server/language.js';

const source = 'Hola, necesito una página web moderna para mi estudio de diseño. Quiero que tenga más o menos 5 páginas: Inicio, Servicios, Portafolio, Nosotros y Contacto. El presupuesto que tengo es de unos 1.500 dólares. Si cabe en el presupuesto, me gustaría incluir un sistema de reservas online. La necesito lista en aproximadamente un mes. No sé si es mejor hacerlo en WordPress o con un desarrollo personalizado. Ya tenemos algo de texto escrito para la página de Nosotros. Que se vea profesional y funcione bien en el móvil, por favor.';
const expected = {
  type: 'confirmed', design: 'confirmed', pages: 'tentative',
  budget: 'tentative', booking: 'optional', deadline: 'tentative',
  platform: 'unclear', 'existing-content': 'confirmed', responsive: 'confirmed'
};
function review(text) {
  const fields = analyzeRules(text);
  return Object.entries(expected).map(([id, target]) => {
    const field = fields.find(f => f.id === id);
    return {id, target, actual: field?.classification ?? 'undetected',
      value: field?.value, quote: field?.supportingSentences?.[0]};
  });
}
const english = review('Hi, I need a modern website for my design studio. It should have about 5 pages – Home, Services, Portfolio, About and Contact. My budget is around $1,500. I might want an online booking system if it fits the budget. I need it ready in about one month. Not sure if we should use WordPress or a custom build. We already have some written content for the About page. Please make it look professional and mobile-friendly.');
const spanish = review(source);
console.log('Language',detectLanguage(source));
console.table(spanish.map(({id,target,actual},i)=>({id,target,spanish:actual,english:english[i].actual})));
const quoted = spanish.filter(row=>row.quote);
console.log('Exact source excerpts',quoted.filter(row=>source.includes(row.quote)).length,'of',quoted.length);
for(const rows of [spanish,english]) console.log('Label matches',rows.filter(r=>r.target===r.actual).length,'of',rows.length);
if(detectLanguage(source)!=='es' || spanish.some(r=>r.target!==r.actual || !r.quote || !source.includes(r.quote))) process.exitCode=1;
