import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { loadEnv } from 'vite';
import { articlePath, articlePublished, blogPosts, guides, publicModule, renderPublicPage } from '../.seo-render/prerender.js';
import { pages, publicPath, publicUrls } from './public-pages.mjs';

const revision = process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || '';
const brand = JSON.parse(await readFile('src/seo/brand.json', 'utf8'));
const workspace = JSON.parse(await readFile('src/seo/workspace.json', 'utf8'));
const env = { ...loadEnv('production', process.cwd(), ''), ...process.env };
const site = env.VITE_SITE_URL ? new URL(env.VITE_SITE_URL) : null;
if (site && (site.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(site.hostname) ||
    site.username || site.password || site.pathname !== '/' || site.search || site.hash)) {
  throw new Error('VITE_SITE_URL must be your public HTTPS origin without credentials or a path.');
}
const origin = site?.origin || '';
const home = origin + '/';
const absolute = route => origin + publicPath(route);
const template = await readFile('dist/index.html', 'utf8');
const esc = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const ref = id => ({ '@id': id });
const organization = ref(home + '#organization');
const website = ref(home + '#website');
const operator = ref(absolute('/about') + '#operator');
const service = ref(home + '#service');
const posts = new Map(blogPosts.map(post => [articlePath(post.slug), post]));
const collections = new Map([['/blog', [...posts.keys()]], ['/guides', guides]]);
const socialImage = origin + '/images/heimdall-social-v2.png';

function graphFor(path, info, url) {
  const post = posts.get(path);
  const guide = guides.includes(path);
  const page = {
    '@type': 'WebPage', '@id': url + '#page', url, name: info.title,
    description: info.description, inLanguage: 'en', isPartOf: website,
    about: organization,
  };
  const graph = [
    { '@type': 'Organization', ...organization, name: brand.name, url: home,
      logo: origin + '/images/heimdall-logo.svg', sameAs: ['https://www.linkedin.com/company/heimdall-linkedin/'],
      description: brand.description, contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: brand.supportEmail } },
    { '@type': 'WebSite', ...website, url: home, name: brand.name, publisher: organization, inLanguage: 'en' },
    { '@type': 'Person', ...operator, name: brand.operator, url: absolute('/about'), worksFor: organization },
    page,
  ];
  if (path !== '/') {
    const parent = post ? '/blog' : guide ? '/guides' : null;
    const trail = ['/', ...(parent ? [parent] : []), path];
    page.breadcrumb = ref(url + '#breadcrumb');
    graph.push({ '@type': 'BreadcrumbList', ...page.breadcrumb, itemListElement: trail.map((route, index) => ({
      '@type': 'ListItem', position: index + 1, item: absolute(route),
      name: ({ '/': 'Home', '/blog': 'Blog', '/guides': 'Guides' })[route] || pages[route].title.split('|')[0].trim(),
    })) });
  }
  if (['/', '/pricing', '/how-it-works'].includes(path)) {
    // A SoftwareApplication rich result requires genuine public ratings or reviews.
    page.mainEntity = service;
    graph.push({ '@type': 'Service', ...service, name: brand.name, url: home,
      serviceType: 'Local business discovery and lead management',
      description: brand.description, provider: organization,
      offers: { '@type': 'Offer', url: absolute('/pricing'), price: '0', priceCurrency: 'INR',
        description: 'Free Heimdall access. Provider API fees are billed separately.' } });
  }
  if (collections.has(path)) {
    page.mainEntity = ref(url + '#items');
    graph.push({ '@type': 'ItemList', ...page.mainEntity,
      itemListElement: collections.get(path).map((route, index) => ({
        '@type': 'ListItem', position: index + 1, name: pages[route].heading, url: absolute(route),
      })) });
  }
  if (post || info.datePublished) {
    page.mainEntity = ref(url + '#article');
    graph.push({ '@type': post ? 'BlogPosting' : 'Article', ...page.mainEntity,
      headline: post?.title ?? info.heading, description: post?.excerpt ?? info.description,
      author: operator, publisher: organization, mainEntityOfPage: ref(page['@id']),
      inLanguage: 'en', isAccessibleForFree: true, url,
      datePublished: post ? articlePublished : info.datePublished,
      ...(post && { articleSection: post.category, image: origin + post.image }),
      ...(path === '/guides/first-search' && { image: ['google-setup','workflow'].map(name => origin + '/images/guides/' + name + '.webp') }),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

// Link only the selected page's code and styles, including shared chunks.
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
await unlink('dist/.vite/manifest.json');
function routeAssets(path) {
  const links = new Set();
  const seen = new Set(['index.html']);
  function link(rel, file) {
    if (!template.includes('href="/' + file + '"')) {
      links.add('<link rel="' + rel + '" crossorigin href="/' + file + '"/>');
    }
  }
  function include(key) {
    if (!key || seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error('Missing browser chunk ' + key);
    for (const dependency of chunk.imports ?? []) include(dependency);
    for (const css of chunk.css ?? []) link('stylesheet', css);
    link('modulepreload', chunk.file);
  }
  include(publicModule(path));
  return [...links];
}

function buildHead(path, info) {
  const { title, description } = info ?? workspace[path] ?? {
    title: 'Page Not Found | Heimdall',
    description: 'This page could not be found. Return to Heimdall’s home page.',
  };
  const indexable = Boolean(info && origin);
  const head = [
    ...routeAssets(path),
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}"/>`,
    `<meta name="robots" content="${indexable ? 'index,follow,max-image-preview:large' : 'noindex,follow'}"/>`,
  ];
  if (path === '/') for (const font of ['Anton-Regular', 'Yellowtail-Regular']) {
    head.push(`<link rel="preload" href="/fonts/${font}.woff2" as="font" type="font/woff2" crossorigin/>`);
  }
  if (indexable) {
    const url = absolute(path);
    const post = posts.get(path);
    const published = post ? articlePublished : info.datePublished;
    const properties = {
      'og:type': published ? 'article' : 'website', 'og:site_name': brand.name, 'og:url': url,
      'og:title': title, 'og:description': description, 'og:image': socialImage,
      'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': 'Heimdall — Your next customer, waiting to be found.',
      ...(published && { 'article:published_time': published }),
      ...(post && { 'article:section': post.category }),
      'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description,
      'twitter:image': socialImage, 'twitter:image:alt': 'Heimdall — Your next customer, waiting to be found.',
    };
    head.push(`<link rel="canonical" href="${url}"/>`);
    for (const [key, value] of Object.entries(properties)) {
      head.push(`<meta ${key.startsWith('twitter:') ? 'name' : 'property'}="${key}" content="${esc(value)}"/>`);
    }
    const graph = JSON.stringify(graphFor(path, info, url)).replaceAll('<', '\\u003c');
    head.push(`<script type="application/ld+json">${graph}</script>`);
  }
  return head.join('\n');
}

// Cloudflare otherwise turns public mailto links into /cdn-cgi/l/email-protection
// URLs which return 404 without the browser decoder. Keep the support address usable.
function publicContent(path) {
  const content = renderPublicPage(path);
  return content.includes(brand.supportEmail) ? '<!--email_off-->' + content + '<!--/email_off-->' : content;
}

function workspaceFallback(path) {
  const login = path === '/login';
  const instructions = login
    ? `<h2>Signing in for the first time</h2>
       <p>Choose Google sign-in or create an account with your email address and a password of at least ten characters. If you choose email, enter the verification code sent to your inbox. Check your spam folder if it does not arrive.</p>
       <p>Already have an account? Use the same sign-in method you chose when you registered. If you need help recovering access, <a href="/contact/">contact support</a> from your account email. Never share a password or verification code.</p>`
    : `<h2>Accessing your workspace</h2>
       <p>If your session has ended, <a href="/login/">sign in again</a> with the account you used to save your leads. Look in your lead files for saved searches and check your team workspace for shared results.</p>
       <p>Before running a new search, reconnect your own provider key if prompted. Follow the <a href="/google-places-setup/">Google Places setup guide</a> or the <a href="/foursquare-setup/">Foursquare setup guide</a>. Keep your keys private. Your provider may charge for requests separately.</p>`;
  return `<main><h1>${login ? 'Sign in to Heimdall' : 'Heimdall dashboard'}</h1>
    <p>Enable JavaScript and reload this page to open your private workspace.</p>
    <noscript>${instructions}<p>You can still read the <a href="/guides/first-search/">first search guide</a> and <a href="/pricing/">check provider costs</a> without signing in.</p></noscript>
    <a href="/">Back to home</a></main>`;
}

for (const path of [...Object.keys(pages), ...Object.keys(workspace), '/404']) {
  const info = pages[path];
  const content = info ? publicContent(path) : path === '/404'
    ? '<main><h1>Page not found</h1><a href="/">Back to Heimdall</a></main>'
    : workspaceFallback(path);
  const html = template.replace(/<title>.*?<\/title>/s, '').replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', () => buildHead(path, info) + '</head>')
    .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
  const directory = path === '/' ? 'dist' : 'dist' + path;
  await mkdir(directory, { recursive: true });
  await writeFile(directory + '/index.html', html);
  if (path === '/404') await writeFile('dist/404.html', html);
}
await writeFile('dist/robots.txt', origin
  ? `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
  : 'User-agent: *\nDisallow: /\n');
await writeFile('dist/release.json', JSON.stringify({ revision }));
const urls = origin ? publicUrls(origin) : [];
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${esc(url)}</loc></url>`).join('\n')}
</urlset>\n`);
console.log(`SEO: ${Object.keys(pages).length} public pages. ${origin || 'Indexing disabled.'}`);
