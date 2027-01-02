import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { SiteNav } from '@/components/site-nav';
import { PublicPageFooter } from '@/components/public-page-footer';
import { articlePublished, blogPosts, articlePath, articleReadTime } from '@/content/blog-posts';
import '@/components/ui/blog-3.css';

export default function BlogArticlePage({ path }: { path: string }) {
  const post = blogPosts.find(post => articlePath(post.slug) === path);
  if (!post) return <div className="info-page"><SiteNav/><main className="blog-article"><h1>Article not found</h1><a href="/blog/">Back to the blog</a></main><PublicPageFooter/></div>;
  return <div className="info-page"><SiteNav/><main className="blog-article">
    <a className="blog-back" href="/blog/"><ArrowLeft size={16}/> All articles</a>
    <article>
      <header className="blog-article-header"><span className="blog-category">{post.category}</span><h1>{post.title}</h1><p className="blog-article-intro">{post.excerpt}</p>
        <div className="blog-article-meta"><div className="blog-byline"><img className="blog-avatar" src="/images/rakshit-rao.jpg" alt="Rakshit Rao"/><div><a href="/about/" rel="author"><strong>Rakshit Rao</strong></a><span>Heimdall · <time dateTime={articlePublished}>December 6, 2026</time></span></div></div><span><Clock size={14}/>{articleReadTime(post)}</span></div>
      </header>
      <img fetchPriority="high" className="blog-article-cover" src={post.image} alt="Independent local business interior"/>
      <div className="blog-article-layout">
      <nav className="blog-article-toc" aria-label="In this article"><strong>In this article</strong>{post.sections.map(([heading], i) => <a key={heading} href={`#section-${i + 1}`}>{heading}</a>)}</nav>
      <div className="blog-article-body">
      {post.sections.map(([heading, ...paragraphs], i) => <section className="blog-chapter" key={heading} id={`section-${i + 1}`}>
        <span className="blog-chapter-number" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
        <h2>{heading}</h2>{paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</section>)}
      {post.slug === 'businesses-without-websites' && <section className="blog-chapter" id="verification-example">
        <h2>Is this bakery really missing a website?</h2>
        <p>Suppose a listing for a bakery on Station Road has a phone number and a blank website field. Search for the exact trading name with the street, then check the business’s own profile for a domain. Compare the address and phone on the site with the branch you found.</p>
        <ul>
          <li><strong>Matching official site.</strong> Remove the bakery from your missing-site shortlist. A missing link in the directory is a separate issue.</li>
          <li><strong>Only a delivery marketplace.</strong> Check for a separate first-party site. A marketplace page alone leaves the question open.</li>
          <li><strong>Different branch.</strong> Check whether the brand’s location page covers Station Road before drawing a conclusion.</li>
        </ul>
        <p>If the evidence is inconclusive, record “no official website found during this check” and the date. See <a href="https://developers.google.com/maps/documentation/places/web-service/data-fields">Google’s listing fields</a> and <a href="/google-places/">how Heimdall filters Places records</a>.</p>
      </section>}
      <aside className="blog-article-next"><h2>Put your research into action</h2><p>Follow the setup guide for your chosen provider, then start a focused search in Heimdall.</p><div>{post.slug === 'find-local-business-opportunities'
        ? <a href="/guides/skip-duplicate-leads/">Skip leads already reviewed <ArrowRight size={15}/></a>
        : <a href="/guides/google-places-vs-foursquare/">Compare discovery methods <ArrowRight size={15}/></a>}
        <a href="/google-places-setup/">Google Places setup <ArrowRight size={15}/></a><a href="/foursquare-setup/">Foursquare setup <ArrowRight size={15}/></a><a href="/dashboard/">Open Heimdall <ArrowRight size={15}/></a></div></aside>
      </div>
      </div>
    </article>
    <nav className="blog-related" aria-label="Related articles"><h2>Keep reading</h2>{blogPosts.filter(other => other.slug !== post.slug).map(other => <a key={other.slug} href={articlePath(other.slug) + '/'}>{other.title}<ArrowRight size={16}/></a>)}</nav>
  </main><PublicPageFooter/></div>;
}
