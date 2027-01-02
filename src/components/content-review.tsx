import { ArticleDate } from './article-date';
import brand from '@/seo/brand.json';
import review from '@/seo/review.json';
export function ContentReview({ path }: { path: string }) {
  return <aside className="content-review"><p>Written and maintained by <a href="/about/">{brand.operator}</a>.<ArticleDate path={path}/> Provider pricing checked <time dateTime={review.date}>{review.label}</time></p><p>Provider pricing and access can change. Google’s published global Text Search Enterprise free cap is 1,000 monthly billable events. One search can use several events. India eligibility and other SKUs have different pricing. Foursquare publishes 500 free Pro calls. Check your account’s applicable plan and allowance. Your provider bills any charges separately.</p><nav aria-label="Official provider sources">{review.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>)}</nav></aside>;
}
