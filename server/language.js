// Normalize only known project vocabulary. Map replacement boundaries back to UTF-16 source offsets.
const phrases = {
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
  for (const match of source.matchAll(pattern)) {
    append(source.slice(cursor, match.index), match.index);
    append(phrases[match[0].toLowerCase()], match.index + match[0].length);
  }
  append(source.slice(cursor), source.length);
  offsets.push(source.length);
  return { text, offsets };
}
