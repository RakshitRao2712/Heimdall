import { renderToStaticMarkup } from 'react-dom/server';
import { publicModule } from './discovery';

const views = import.meta.glob<{ default: React.ComponentType<{path: string}> }>(
  ['/src/App.tsx', '/src/pages/*Page.tsx'], { eager: true },
);

export function renderPublicPage(path: string) {
  const source = publicModule(path);
  if (!source || !views['/' + source]) throw new Error('Missing public page for ' + path);
  const Page = views['/' + source].default;
  // Preserve layout, especially the hero image geometry, but never hide text for an entrance animation.
  return renderToStaticMarkup(<Page path={path}/>).replace(/ style="[^"]*"/g, style =>
    /(?:opacity:0(?:;|")|visibility:hidden)/.test(style) ? '' : style);
}

export { articlePublished, blogPosts, articlePath } from '../content/blog-posts';
export { guides, publicModule } from './discovery';
