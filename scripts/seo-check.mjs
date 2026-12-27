import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
const pages=JSON.parse(await readFile('src/seo/pages.json','utf8'));
const faqContent=JSON.parse(await readFile('src/seo/faq.json','utf8'));
const escapeHtml=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const helpContent=JSON.parse(await readFile('src/seo/troubleshooting.json','utf8'));
const review=JSON.parse(await readFile('src/seo/review.json','utf8'));
const titles=new Set();const descriptions=new Set();
const robots=await readFile('dist/robots.txt','utf8');
const origin=robots.match(/^Sitemap: (https:\/\/[^/]+)\/sitemap\.xml$/m)?.[1];
const canonicalUrls=[];
for(const [path,page] of Object.entries(pages)){
 const html=await readFile(`dist${path==='/'?'':path}/index.html`,'utf8');
 assert.equal((html.match(/<title>/g)||[]).length,1,`${path}: one title`);
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1,`${path}: one initial H1`);
 assert.equal((html.match(/<meta name="description"/g)||[]).length,1,`${path}: one description`);
 assert(!titles.has(page.title),`${path}: duplicate title`);titles.add(page.title);
 assert(!descriptions.has(page.description),`${path}: duplicate description`);descriptions.add(page.description);
 assert(page.title.length<=65&&page.description.length<=165,`${path}: metadata too long`);
 assert(html.includes('<html lang="en"'),`${path}: document language`);
 for(const group of faqContent.pages[path]??[])for(const item of faqContent.groups[group].items){assert(html.includes(`<summary>${escapeHtml(item.question)}</summary>`),`${path}: missing initial FAQ question`);assert(html.includes(escapeHtml(item.answer)),`${path}: missing FAQ answer`);assert(html.includes(`href="${item.href}"`),`${path}: missing FAQ guide link`);}
 if(helpContent[path])for(const item of helpContent[path].items){assert(html.includes(escapeHtml(item.question)),`${path}: missing troubleshooting question`);for(const step of item.steps)assert(html.includes(escapeHtml(step)),`${path}: missing troubleshooting step`);}
 if(['/pricing','/how-it-works','/google-places-setup','/foursquare-setup'].includes(path)){assert(html.toLowerCase().includes(`datetime="${review.date}"`),`${path}: missing review date`);for(const source of review.sources)assert(html.includes(source.url),`${path}: missing official source`);}
 const canonical=[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(match=>match[1]);
 if(origin){
  const expected=origin+(path==='/'?'/':path+'/');
  assert.deepEqual(canonical,[expected],path+': expected one canonical at the final directory URL');
  canonicalUrls.push(canonical[0]);
  assert(html.includes('index,follow,max-image-preview:large'));
  assert(html.includes('og:image'));assert(html.includes('twitter:card'));
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert(schema['@graph'].some(v=>v['@type']==='WebPage'&&v.url===expected),path+': WebPage URL must match canonical');
  if(['/', '/pricing', '/how-it-works'].includes(path)){
   const app=schema['@graph'].find(v=>v['@type']==='SoftwareApplication');
   assert(app&&app.offers.price==='0'&&app.isAccessibleForFree===true&&app.offers.priceCurrency==='INR',path+': product offer schema');
  }
  assert(!schema['@graph'].some(v=>v.aggregateRating||v.review),'No invented reviews');
 }else{
  assert.equal(canonical.length,0,path+': no preview canonical');
  assert(html.includes('noindex,follow'),path+': unconfigured sites must not index');
 }
 // Match the actual directory URLs, including links with fragments or query strings.
 const base=new URL(path==='/'?'/':path+'/',origin||'https://preview.invalid');
 for(const [,href] of html.matchAll(/\shref="([^"]+)"/g)){
  const url=new URL(href,base);
  if(url.origin!==base.origin)continue;
  const target=url.pathname;
  if(/^\/(assets|images|fonts)\//.test(target))await access('dist'+target);
  else if(!['/login','/dashboard','/login/','/dashboard/'].includes(target)){
   const route=target.replace(/\/$/,'')||'/';
   assert(Object.hasOwn(pages,route),`${path}: unresolved internal link ${href}`);
   assert.equal(target,route==='/'?'/':route+'/',`${path}: use the final directory URL for ${href}`);
  }
 }
}
const sitemap=await readFile('dist/sitemap.xml','utf8');
assert(!sitemap.includes('/dashboard')&&!sitemap.includes('/login')&&!sitemap.includes('/api/'),'Private routes in sitemap');
const locations=[...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(match=>match[1]);
assert.equal(new Set(locations).size,locations.length,'Duplicate sitemap locations');
assert.deepEqual(locations.sort(),canonicalUrls.sort(),'Sitemap must contain exactly the public canonical URLs');
if(origin)assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`));else assert(robots.includes('Disallow: /'));
for(const path of ['/login','/dashboard','/404']){const html=await readFile(`dist${path}/index.html`,'utf8');assert(html.includes('noindex,follow'),`${path}: private/error index protection`);assert(!html.includes('rel="canonical"'),`${path}: private/error canonical`);}
await access('dist/images/heimdall-social-v2.png');await access('dist/images/heimdall-logo.svg');
console.log(`SEO checks passed: ${Object.keys(pages).length} public routes, unique metadata, initial headings, links, schema, assets, sitemap and noindex rules. ${origin?'Origin: '+origin:'Staging indexing intentionally disabled.'}`);
