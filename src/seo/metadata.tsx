import { useEffect } from 'react';
import pages from './pages.json';
import workspace from './workspace.json';

const metadata: Record<string, { title: string; description: string }> = { ...pages, ...workspace };

export function SeoMetadata() {
  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const page = metadata[path];
    document.title = page?.title ?? 'Page Not Found | Heimdall';
    const set = (name: string, content: string) => {
      let node = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (!node) {
        node = document.createElement('meta');
        node.name = name;
        document.head.appendChild(node);
      }
      node.content = content;
    };
    set('description', page?.description ?? 'This page could not be found. Return to Heimdall’s home page.');
    set('robots', Object.hasOwn(pages, path) && import.meta.env.VITE_SITE_URL
      ? 'index,follow,max-image-preview:large' : 'noindex,follow');
  }, []);
  return null;
}
