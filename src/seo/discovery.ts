import pages from './pages.json';

export const guides = [
  '/guides/first-search',
  '/guides/google-places-vs-foursquare',
  '/guides/skip-duplicate-leads',
] as const;

// Prerender, the browser and Vite resource hints must agree on the same route.
export function publicModule(path: string) {
  if (!Object.hasOwn(pages, path)) return null;
  if (path === '/') return 'src/App.tsx';
  if (path === '/blog') return 'src/pages/BlogPage.tsx';
  if (path.startsWith('/blog/')) return 'src/pages/BlogArticlePage.tsx';
  if (path === '/about') return 'src/pages/AboutPage.tsx';
  if (['/contact', '/privacy', '/terms', '/refund'].includes(path)) return 'src/pages/PolicyPage.tsx';
  if (['/pricing', '/how-it-works', '/google-places-setup', '/foursquare-setup'].includes(path)) return 'src/pages/InfoPage.tsx';
  return 'src/pages/DiscoveryPage.tsx';
}
