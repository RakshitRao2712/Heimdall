import pages from '@/seo/pages.json';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function ArticleDate({ path }: { path: string }) {
  const page = pages[path as keyof typeof pages];
  if (!page || !('datePublished' in page)) return null;
  return <> Published <time dateTime={page.datePublished}>{dateFormat.format(new Date(page.datePublished))}</time>.</>;
}
