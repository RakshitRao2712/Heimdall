import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { pages, publicPath, publicUrls } from './public-pages.mjs';

const json = async name => JSON.parse(await readFile('src/seo/' + name + '.json', 'utf8'));
const faq = await json('faq');
const help = await json('troubleshooting');
const review = await json('review');
const workspace = await json('workspace');
const privateLinks = new Set(Object.keys(workspace).map(publicPath));
const linkedPrivate = new Set();
const datedPages = new Set(['/google-places-setup', '/foursquare-setup', '/for-freelancers']);
const escapeHtml = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const htmlFor = route => readFile('dist' + publicPath(route) + 'index.html', 'utf8');
const robots = await readFile('dist/robots.txt', 'utf8');
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const origin = robots.match(/^Sitemap: (https:\/\/[^/]+)\/sitemap.xml$/m)?.[1];
const urls = origin ? publicUrls(origin) : [];
const titles = new Set();
const descriptions = new Set();
const links = new Map();
const routes = new Map(Object.keys(pages).map(route => [publicPath(route), route]));
const clean = html => html.replaceAll(/<[^>]*>/g, '').replaceAll('<!-- -->', '').trim();

assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]), urls, 'Sitemap must match the public URL set');
if (process.env.VITE_SITE_URL) assert.equal(origin, new URL(process.env.VITE_SITE_URL).origin);
if (origin) assert.match(robots, /^User-agent: \*\nAllow: \/\nDisallow: \/api\/\nSitemap: https:\/\/[^/]+\/sitemap.xml\n$/);
else assert.equal(robots.trim(), 'User-agent: *\nDisallow: /');
for (const [path, page] of Object.entries(pages)) {
  const html = await htmlFor(path);
  const check = (condition, message) => assert(condition, path + ': ' + message);
  check((html.match(/<title>/g)||[]).length === 1 && html.includes('<title>' + escapeHtml(page.title) + '</title>'), 'unique page title');
  check((html.match(/<h1[ >]/g)||[]).length === 1, 'one initial H1');
  check((html.match(/<meta name="description"/g)||[]).length === 1 && html.includes(escapeHtml(page.description)), 'description');
  check(!titles.has(page.title) && !descriptions.has(page.description), 'duplicate metadata');
  titles.add(page.title);
  descriptions.add(page.description);
  check(page.title.length <= 65 && page.description.length <= 160, 'metadata too long');
  check(html.includes('<html lang="en"'), 'document language');
  const body = html.split('<body>')[1];
  check(!body.includes('/cdn-cgi/l/email-protection'), 'broken Cloudflare email link');
  if (body.includes('support@heimdall.life')) {
    const outside = body.replace(/<!--email_off-->[\s\S]*?<!--\/email_off-->/g, '');
    check(!outside.includes('support@heimdall.life'), 'Cloudflare can rewrite a support address');
    check(body.includes('href="mailto:support@heimdall.life"'), 'support link');
  }
  check(body.includes('<main') && clean(body).length > 400, 'substantive prerendered content');
  for (const group of faq.pages[path] ?? []) for (const item of faq.groups[group].items) {
    check(body.includes('<summary>' + escapeHtml(item.question) + '</summary>') &&
      body.includes(escapeHtml(item.answer)) && body.includes('href="' + item.href + '"'), 'FAQ ' + item.question);
  }
  for (const item of help[path]?.items ?? []) for (const text of [item.question, ...item.steps]) {
    check(body.includes(escapeHtml(text)), 'missing troubleshooting content');
  }
  if (['/pricing','/how-it-works','/google-places-setup','/foursquare-setup'].includes(path)) {
    check(body.toLowerCase().includes('datetime="' + review.date + '"'), 'missing review date');
    for (const source of review.sources) check(body.includes(source.url), 'missing official source');
  }
  if (path.startsWith('/guides/')) {
    for (const [heading, answer] of page.sections) {
      check(body.includes(escapeHtml(heading)) && body.includes(escapeHtml(answer)), 'missing guide answer');
    }
  }
  if (origin) {
    const url = origin + publicPath(path);
    const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(canonical, [url], path + ': canonical must be the final Pages URL');
    check(html.includes('content="index,follow,max-image-preview:large"') && !html.includes('content="noindex'), 'indexing');
    check(html.includes('property="og:url" content="' + url + '"') && html.includes('og:image') && html.includes('twitter:card'), 'social metadata');
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
    const node = type => graph.find(v=>v['@type'] === type);
    const web = node('WebPage');
    check(web.url === url && web['@id'] === url + '#page', 'WebPage URL');
    const ids = new Set(graph.map(item=>item['@id']));
    check(ids.size === graph.length && !ids.has(undefined), 'graph IDs');
    for (const match of JSON.stringify(graph).matchAll(/"@id":"([^"]+)"/g)) check(ids.has(match[1]), 'unresolved graph reference');
    if (path !== '/') {
      const trail = node('BreadcrumbList').itemListElement;
      check(trail.at(-1).item === url && trail.every((v,i)=>v.position===i+1 && urls.includes(v.item)), 'breadcrumb trail');
    }
    if (['/', '/pricing', '/how-it-works'].includes(path)) {
      const service = node('Service');
      check(web.mainEntity['@id'] === service['@id'] && service.provider['@id'] === node('Organization')['@id'], 'service provider');
      check(service.offers.price==='0' && service.offers.priceCurrency==='INR' && service.offers.url===origin+'/pricing/', 'service offer');
      check(!node('SoftwareApplication'), 'app rich result requires reviews');
    }
    if (path.startsWith('/blog/') || path.startsWith('/guides/') || datedPages.has(path)) {
      const post = path.startsWith('/blog/');
      const article = node(post ? 'BlogPosting' : 'Article');
      check(article.url === url && web.mainEntity['@id'] === article['@id'] && article.mainEntityOfPage['@id'] === web['@id'], 'article relationship');
      check(clean(body.match(/<h1[^>]*>(.*?)<\/h1>/s)[1]) === escapeHtml(article.headline), 'visible headline');
      check(body.includes(node('Person').name) && article.author['@id'] === node('Person')['@id'], 'visible author');
      check(html.includes('property="og:type" content="article"'), 'article social card');
      check(/^\d{4}-\d{2}-\d{2}$/.test(article.datePublished) && Date.parse(article.datePublished) <= Date.now(), 'article publication date');
      check(body.toLowerCase().includes('datetime="' + article.datePublished + '"') &&
        html.includes('property="article:published_time" content="' + article.datePublished + '"'), 'visible and social publication date');
      if (post) check(body.includes('src="' + new URL(article.image).pathname + '"'), 'visible image');
    }
    if (path === '/guides' || path === '/blog') {
      const children = urls.filter(u=>u.startsWith(url) && u!==url);
      assert.deepEqual(node('ItemList').itemListElement.map(i=>i.url).sort(), children.sort());
      for (const child of children) check(body.includes('href="' + new URL(child).pathname + '"'), 'missing topic link');
    }
    check(!graph.some(v=>v.aggregateRating || v.review), 'unsupported reviews');
  } else {
    check(html.includes('content="noindex,follow"') && !html.includes('rel="canonical"') && !html.includes('application/ld+json'), 'preview protections');
  }
  const targets = new Set();
  for (const [, target, fragment] of html.matchAll(/(?:href|src|poster)="(\/[^"?#]*)(?:#([^"]+))?/g)) {
    if (/^\/(assets|images|fonts|videos)\//.test(target)) { await access('dist' + target); continue; }
    if (privateLinks.has(target)) { linkedPrivate.add(target); continue; }
    check(routes.has(target), 'unresolved or redirecting link ' + target);
    targets.add(routes.get(target));
    if (fragment) check((await htmlFor(routes.get(target))).includes('id="' + fragment + '"'), 'missing fragment ' + fragment);
  }
  links.set(path, targets);
}
const visited = new Set(['/']);
for (const path of visited) for (const child of links.get(path)) visited.add(child);
assert.deepEqual(visited, new Set(Object.keys(pages)), 'unreachable from homepage');
assert.deepEqual(linkedPrivate, privateLinks, 'missing direct workspace links');
for (const path of [...Object.keys(workspace), '/404']) {
  const html = await htmlFor(path);
  if (workspace[path]) {
    const {description} = workspace[path];
    assert(description.length >= 100 && description.length <= 160 && html.includes('name="description" content="' + escapeHtml(description) + '"'), path);
    assert(!descriptions.has(description), 'duplicate workspace description');
    descriptions.add(description);
    assert(clean(html.split('<body>')[1]).split(/\s+/).length >= 100, path + ' missing sign-in guidance');
  }
  assert(html.includes('noindex,follow') && !html.includes('rel="canonical"') && !html.includes('application/ld+json'), path);
}
assert.equal(await htmlFor('/404'), await readFile('dist/404.html', 'utf8'));
await access('dist/images/heimdall-social-v2.png');
await access('dist/images/heimdall-logo.svg');
console.log(`SEO checks passed for ${visited.size} public pages, links, assets, privacy and ${origin || 'non-indexable preview'}.`);
