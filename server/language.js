// Normalize only known project vocabulary. Map replacement boundaries back to UTF-16 source offsets.
const phrases = {
  'más o menos': 'about', 'mas o menos': 'about', 'cerca de': 'around',
  unos: 'around', unas: 'around', dólares: 'dollars', dolares: 'dollars',
  'si cabe en el presupuesto': 'if possible', 'si entra en el presupuesto': 'if possible',
  'si el presupuesto lo permite': 'if possible', 'me gustaría incluir': 'would like to include',
  'sistema de reservas online': 'online booking system', 'reservas en línea': 'online booking',
  'reservas online': 'online booking', 'sistema de reservas': 'booking system',
  'desarrollo personalizado': 'custom development', 'o con un': 'or',
  'lista en': 'ready in', 'listo en': 'ready in', 'un mes': 'one month',
  'una semana': 'one week', meses: 'months',
  'ya tenemos': 'we already have', 'algo de': 'some', 'texto escrito': 'written content',
  'que se vea': 'make it look', 'funcione bien en el móvil': 'mobile-friendly',
  'funcione bien en el movil': 'mobile-friendly', 'adaptado a móviles': 'mobile-friendly',
  'compatible con móviles': 'mobile-friendly', moderna: 'modern', moderno: 'modern',
  profesional: 'professional', quiero: 'want',
  'sitio web': 'website', 'página web': 'website', 'pagina web': 'website',
  'aplicación móvil': 'mobile app', 'aplicacion movil': 'mobile app', 'app móvil': 'mobile app',
  'tienda en línea': 'online store', 'tienda online': 'online store',
  'diseño ui/ux': 'UI/UX design', 'identidad de marca': 'brand identity',
  'los usuarios pueden': 'users can', 'iniciar sesión': 'log in',
  'formulario de contacto': 'contact form', 'pagos en línea': 'online payments',
  'catálogo de productos': 'product catalog', 'fecha límite': 'deadline',
  'antes del': 'by', 'sin decidir': 'undecided', 'no sé': 'unknown',
  'si es posible': 'if possible', 'alrededor de': 'around', 'tal vez': 'maybe',
  necesito: 'need', necesitamos: 'need', queremos: 'want', crear: 'create',
  presupuesto: 'budget', páginas: 'pages', paginas: 'pages', quizás: 'maybe',
  opcional: 'optional', aproximadamente: 'approximately', logotipo: 'logo',
  pantallas: 'screens', audiencia: 'audience', buscar: 'search', alojamiento: 'hosting',
  contenido: 'content', plazo: 'deadline', semanas: 'weeks', días: 'days',
};
for (const [index, word] of 'dos tres cuatro cinco seis siete ocho nueve diez once doce'.split(' ').entries()) {
  for (const [unit, translated] of Object.entries({ semanas: 'weeks', meses: 'months', días: 'days', páginas: 'pages' })) {
    phrases[word + ' ' + unit] = (index + 2) + ' ' + translated;
  }
}
const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const englishMonths = 'January February March April May June July August September October November December'.split(' ');
months.forEach((month, index) => {
  phrases['de ' + month + ' de'] = englishMonths[index];
  phrases['de ' + month] = englishMonths[index];
});

const pattern = new RegExp('(?<![\\p{L}\\p{N}])(' + Object.keys(phrases).join('|') + ')(?![\\p{L}\\p{N}])', 'giu');

export function detectLanguage(text) {
  if (text.search(pattern) >= 0) return 'es';
  return /\b(we|i|the|our|for|need|website|budget|build|design|mobile|app|please|logo|deadline|store|want)\b/i.test(text) ? 'en' : 'und';
}

export function normalizeRequest(source) {
  const offsets = [];
  let text = '', cursor = 0;
  function append(value, end) {
    for (let i = 0; i < value.length; i++) offsets.push(cursor + Math.floor(i * (end - cursor) / value.length));
    text += value;
    cursor = end;
  }
  // A Windows newline is one logical space between wrapped words.
  // Preserve its original width in the offset map, just like translated phrases.
  // Only interpret Spanish thousands separators in monetary amounts.
  const amount = /(?<![\d.,])(?:\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+,\d{1,2})(?=\s*(?:d[oó]lares|euros?|USD|EUR)\b)/;
  // Match the whole price so a trailing symbol can move without splitting its evidence span.
  const euro = /€\s*\d+(?:[.,]\d+)*|(?<![\d.,])\d+(?:[.,]\d+)*\s*€/;
  const tokens = new RegExp(pattern.source + '|\\r\\n|' + euro.source + (detectLanguage(source) === 'es' ? '|' + amount.source : ''), pattern.flags);
  for (const match of source.matchAll(tokens)) {
    append(source.slice(cursor, match.index), match.index);
    const token = match[0];
    let value = token === '\r\n' ? '\n' : phrases[token.toLowerCase()];
    if (/^[€\d]/.test(token)) {
      const number = token.replace('€', '').trim();
      const european = /,\d{1,2}$/.test(number) || /^\d{1,3}(?:\.\d{3})+$/.test(number);
      value = (token.includes('€') ? '€' : '') + (european
        ? number.replace(/\./g, ',').replace(/,(\d{1,2})$/, '.$1') : number);
    }
    append(value, match.index + token.length);
  }
  append(source.slice(cursor), source.length);
  offsets.push(source.length);
  return { text, offsets };
}
