/** The studio's five services: the homepage list, and the choices on the contact form. */
export const services = [
  { name: 'Product Design', image: 'product-design', tint: '#fffacf', summary: 'Research, UX flows and interfaces for apps and dashboards.', includes: ['Research', 'UX flows', 'UI design', 'Prototyping', 'Design systems'] },
  { name: 'Development', image: 'development', tint: '#c8fdce', summary: 'Websites and apps built from the designs, ready to ship.', includes: ['Websites', 'Web apps', 'Mobile apps', 'CMS'] },
  { name: 'Branding & Identity', image: 'branding', tint: '#ffd5bf', summary: 'Logos, type and colour that hold up everywhere.', includes: ['Logo', 'Visual identity', 'Guidelines'] },
  { name: 'Graphic Design', image: 'graphic-design', tint: '#dfe7ff', summary: 'Campaigns, social posts and print that stay on brand.', includes: ['Social', 'Campaigns', 'Print'] },
  { name: 'Motion & Animation', image: 'motion', tint: '#e5dfef', summary: 'Product films, launch reels and micro-interactions.', includes: ['Product films', 'Launch reels', 'Micro-interactions'] },
]

/** The contact form with a service already chosen. */
export const contactPath = (service: string) => `/contact?service=${encodeURIComponent(service)}`
