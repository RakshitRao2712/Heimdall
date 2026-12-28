import { readFile } from 'node:fs/promises';

export const pages = JSON.parse(await readFile(new URL('../src/seo/pages.json', import.meta.url), 'utf8'));

// Cloudflare Pages serves directory indexes at /path/ and redirects /path.
export const publicPath = route => route === '/' ? '/' : route + '/';
export const publicUrls = origin => Object.keys(pages).map(route => origin + publicPath(route));
