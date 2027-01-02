import { ArticleDate } from '@/components/article-date';
import { ShinyButton } from '@/components/ui/shiny-button';
import { useSession } from '@/auth/session';
import { PublicPageFooter } from '@/components/public-page-footer';
import { usePublicPageFade } from '@/components/ui/public-page-fade';
import pages from '@/seo/pages.json';
import { SiteNav } from '@/components/site-nav';
import brand from '@/seo/brand.json';
import { GuideLinks, MatchExamples, RequestExample } from '@/components/research-guides';
export default function DiscoveryPage({path}:{path:string}) {
  usePublicPageFade(path);
  const { user } = useSession();
  const page=(pages as Record<string,{heading:string;description:string;sections?:string[][]}>)[path];
  return <div className="info-page"><SiteNav/><main className="info-main discovery-main"><a href="/" className="info-back">Home</a>
    {path.startsWith('/guides/') && <span> / <a className="info-back" href="/guides/">Guides</a></span>}
    <p className="info-eyebrow">Heimdall · Business discovery</p><h1>{page.heading}</h1><p className="info-intro">{page.description}</p>
    {page.sections && page.sections.length > 0 && <div className="info-grid">{page.sections.map(([title,text], index)=><section className="info-card numbered-info-card" key={title}
      id={title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}><span className="card-watermark" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><h2>{title}</h2><p>{text}</p></section>)}</div>}
    {path==='/guides/first-search'&&<section className="guide-screenshots" aria-labelledby="guide-screens"><h2 id="guide-screens">See the interface before you search</h2><p>Original screenshots of Heimdall’s public guides. These explain the workflow; they do not show live customer data or promise a result count.</p><figure><img src="/images/guides/google-setup.webp" width="1280" height="613" loading="lazy" decoding="async" alt="Heimdall Google Places setup guide with steps for connecting a provider key"/><figcaption>Follow the setup guide to create and connect your own provider key.</figcaption></figure><figure><img src="/images/guides/workflow.webp" width="1280" height="613" loading="lazy" decoding="async" alt="Heimdall workflow guide showing the steps from a search to reviewing and organizing leads"/><figcaption>Review results and permissions before saving or sharing a folder.</figcaption></figure></section>}

    {path === '/guides/skip-duplicate-leads' && <MatchExamples/>}
    {path === '/guides/google-places-vs-foursquare' && <RequestExample/>}
    <GuideLinks path={path}/>
    <div className="workspace-entry-action"><ShinyButton className="nav-start-button" href={user ? '/dashboard/' : '/login/'}>{user ? 'Dashboard' : 'Sign in'}</ShinyButton></div>
    <aside className="content-review">
      <p>Heimdall product guide maintained by <a href="/about/" rel="author">{brand.operator}</a>.<ArticleDate path={path}/> <a href="/contact/">Suggest a correction</a>.</p>
      <p>Heimdall is free to use. Your provider may charge for API requests. <a href="/pricing/">Review access and API costs</a>.</p>
    </aside>
  </main><PublicPageFooter/></div>;
}
