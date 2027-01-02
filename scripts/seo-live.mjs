import {writeFile} from 'node:fs/promises';
const origin='https://heimdall.life';
import {pages, publicPath, publicUrls} from './public-pages.mjs';
const results=[];
for(const path of [...Object.keys(pages),'/robots.txt','/sitemap.xml','/login','/dashboard','/missing-seo-audit-page']){
 const url=origin+(pages[path]||['/login','/dashboard'].includes(path)?publicPath(path):path);
 const response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(90000)});const html=await response.text();
 const expected=path==='/missing-seo-audit-page'?404:200;
 const problems=[];if(response.status!==expected)problems.push(`expected ${expected}`);
 if(path==='/sitemap.xml' && publicUrls(origin).some(link=>!html.includes('<loc>'+link+'</loc>')))problems.push('missing canonical URL');
 if(pages[path]){if(!html.includes(`<link rel="canonical" href="${url}"`))problems.push('canonical mismatch');if(!html.includes('content="index,follow,'))problems.push('not indexable');}
 if (pages[path]) {
   if (html.includes('/cdn-cgi/l/email-protection')) problems.push('Cloudflare rewrote support email');
   if (/href="(?:https:\/\/heimdall\.life)?\/(login|dashboard)(?:[?#"])/.test(html)) problems.push('workspace link redirects');
   if (pages[path].datePublished && !html.includes('"datePublished":"' + pages[path].datePublished + '"')) problems.push('missing article date');
   if (['/', '/pricing', '/how-it-works'].includes(path) && !html.includes('"@type":"Service"')) problems.push('missing service data');
 }
 if(['/login','/dashboard'].includes(path)&&!html.includes('noindex'))problems.push('missing noindex');
 results.push({path,status:response.status,finalUrl:response.url,problems});
}
for (const url of ['http://heimdall.life/', 'https://www.heimdall.life/', 'http://www.heimdall.life/', 'http://www.heimdall.life/guides/?ref=check']) {
 const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
 const { pathname, search } = new URL(url);
 const location = r.headers.get('location');
 const problems = [];
 if (![301, 308].includes(r.status) || location !== origin + pathname + search) problems.push('expected one permanent redirect to canonical HTTPS URL');
 results.push({path:url,status:r.status,location,problems});
}
await writeFile('/tmp/heimdall-seo-live.json',JSON.stringify({checkedAt:new Date().toISOString(),results},null,2));
console.table(results.map(({path,status,problems})=>({path,status,problems:problems.join('; ')})));
if(results.some(r=>r.problems.length))process.exitCode=1;
