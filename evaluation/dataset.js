// Independent annotation checklist. Explicit labels override absent required fields.
const required = {
  site: 'pages budget deadline content hosting',
  store: 'product_catalog payment_gateway pages budget deadline content hosting',
  app: 'app-platforms app-scope budget deadline',
  brand: 'name formats budget deadline',
  ux: 'design-scope audience budget deadline',
  copy: 'writing-scope audience budget deadline',
};

function sample(kind, text, confirmed = '', other = {}) {
  const labels = {};
  for (const [category, fields] of Object.entries({ missing: required[kind], confirmed: 'type ' + confirmed, ...other })) {
    for (const field of fields.trim().split(/ +/)) labels[field.replaceAll('_', ' ')] = category;
  }
  return { text, labels };
}

export const baseline = [
  sample('site', 'Our bakery needs a website with 4 pages. Budget is $900.', 'pages budget'),
  sample('site', 'Build a website for my ceramics studio. Maybe include a blog.', '', { optional: 'blog' }),
  sample('site', 'We need a website for the clinic. Budget is $800. Budget is $1200.', '', { conflict: 'budget' }),
  sample('site', 'Please build a website for our choir. We need 5 to 7 pages.', '', { unclear: 'pages' }),
  sample('site', 'Our library needs a website. Budget is around $2500.', '', { tentative: 'budget' }),
  sample('site', 'Necesitamos un sitio web para el museo con 6 páginas. Presupuesto de $3000.', 'pages budget'),
  sample('site', 'Build a website for our farm. We need 3 pages. We need 8 pages.', '', { conflict: 'pages' }),
  sample('app', 'Build a mobile app for Android. Users can log in.', 'app-platforms app-scope login'),
  sample('app', 'Our yoga studio needs a mobile app. Push notifications would be nice.', '', { optional: 'push_notifications' }),
  sample('app', 'We need a mobile app for runners. Budget is TBD.', '', { unclear: 'budget' }),
  sample('app', 'Create an iOS mobile app for our guides. Budget is about $6000.', 'app-platforms', { tentative: 'budget' }),
  sample('app', 'Necesito una aplicación móvil para Android. Los usuarios pueden reservar clases.', 'app-platforms app-scope'),
  sample('brand', 'Design a logo for a florist. Deliver SVG and PNG.', 'formats'),
  sample('brand', 'Create a brand identity for our cafe. Brand name is Ember. Budget is $450.', 'name budget'),
  sample('brand', 'I need branding for a cycling club. Budget is roughly $700.', '', { tentative: 'budget' }),
  sample('brand', 'We need a logo for our hostel. Budget is undecided.', '', { unclear: 'budget' }),
  sample('brand', 'Design a logo for my newsletter. Budget is $200. Budget is $350.', '', { conflict: 'budget' }),
  sample('ux', 'Need UI/UX design for 8 screens. Target users are teachers.', 'design-scope audience'),
  sample('ux', 'We need user interface design for our kiosk. Budget is $1500.', 'budget'),
  sample('ux', 'Create UI/UX design for onboarding flows. Budget is unknown.', 'design-scope', { unclear: 'budget' }),
  sample('ux', 'Our fintech team needs UI/UX design. Audience: students. Budget is around $900.', 'audience', { tentative: 'budget' }),
  sample('store', 'Build an online store for tea with a product catalog and checkout.', 'product_catalog checkout'),
  sample('store', 'Our bookshop needs an e-commerce website. Ideally add search.', '', { optional: 'search' }),
  sample('store', 'Build an online store for our pottery. Include online payments. Budget is $3100.', 'payment_gateway budget'),
  sample('store', 'Necesitamos una tienda en línea para vender libros. Quizás incluir un blog.', '', { optional: 'blog' }),
  sample('store', 'Create an online store for plants. We need 6 pages. We need 9 pages.', '', { conflict: 'pages' }),
  sample('copy', 'We need copywriting for 3 articles. Audience: architects.', 'writing-scope audience'),
  sample('copy', 'Looking for content writing for a travel journal. Budget is $600.', 'budget'),
  sample('copy', 'Need copywriting for 12 posts. Budget is not sure yet.', 'writing-scope', { unclear: 'budget' }),
  sample('site', 'Our rescue needs a website. Launch by June 15, 2027. Include a contact form.', 'deadline contact_form'),
];


// Additional review cases use the same checklist. Keep the original set intact.
export const reviewCases = [
  sample('site', 'We need a website without a blog.', 'blog'),
  sample('site', 'I need a website, budget TBD.', '', { unclear: 'budget' }),
  sample('site', 'Our shelter needs a website. Budget is $500 to $800.', '', { unclear: 'budget' }),
  sample('site', 'We need a website. Launch by February 31, 2027.', '', { unclear: 'deadline' }),
  sample('site', 'Necesitamos un sitio web. Presupuesto de 1200 euros. Fecha límite: 15 de junio de 2027.', 'budget deadline'),
  sample('app', 'Build an app for Android. Users can log in. Maybe add push notifications.', 'app-platforms app-scope login', { optional: 'push_notifications' }),
  sample('brand', 'We need a logo. Deliver SVG. Our budget is $1,000. Budget is $1,500.', 'formats', { conflict: 'budget' }),
  sample('store', 'Our store needs an online store with checkout. About $3200 is available.', 'checkout', { tentative: 'budget' }),
  sample('ux', 'We need UI/UX design for 6 screens. Audience: nurses. Deadline TBD.', 'design-scope audience', { unclear: 'deadline' }),
  sample('copy', 'We need content writing for 4 articles. Target users are parents. Budget is around $800.', 'writing-scope audience', { tentative: 'budget' }),
];

export default [...baseline, ...reviewCases];
