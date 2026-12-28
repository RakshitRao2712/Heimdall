import { useState } from 'react';
import { ArrowRight, Bookmark, Clock } from 'lucide-react';
import './blog-3.css';
import { blogPosts, articlePath, articleReadTime } from '@/content/blog-posts';

const categories = ['All', 'Finding leads', 'Getting started', 'Team workflows'] as const;
const posts = blogPosts.map(post => ({...post, href: articlePath(post.slug) + '/', readTime: articleReadTime(post)}));

function Byline() { return <div className="blog-byline"><img className="blog-avatar" src="/images/rakshit-rao.jpg" alt="Rakshit Rao"/><div><strong>Rakshit Rao</strong><span>Heimdall · Product guides</span></div></div>; }

export default function BlogBlock() {
  const [active, setActive] = useState<(typeof categories)[number]>('All');
  const featured = posts[0];
  const visible = active === 'All' ? posts : posts.filter(post => post.category === active);
  return <section className="heimdall-blog" aria-label="Heimdall blog">
    <header className="blog-heading"><span className="blog-eyebrow"><Bookmark size={14}/> The Heimdall journal</span><h1><span className="hero-script">Small discoveries.</span>{' '}<span className="hero-anton">New possibilities.</span></h1><p>Practical ideas for finding local businesses, reviewing opportunities, and making your next connection.</p></header>
    <article className="blog-featured blog-card"><a className="blog-feature-image" href={featured.href}><img src={featured.image} alt="An independent local restaurant"/><span className="blog-read-time"><Clock size={13}/>{featured.readTime}</span><span className="blog-image-caption">LOCAL BUSINESSES. REAL POSSIBILITIES.</span></a><div className="blog-feature-copy"><span className="blog-category">{featured.category}</span><h2><a href={featured.href}>{featured.title}</a></h2><p>{featured.excerpt}</p><Byline/><a className="blog-read-link" href={featured.href}>Read article <ArrowRight size={18}/></a></div></article>
    <div className="blog-feed-top"><h2>The latest from Heimdall</h2></div>
    <div className="blog-filters" aria-label="Filter articles by topic">{categories.map(category=><button key={category} type="button" aria-pressed={active===category} onClick={()=>setActive(category)}>{category}</button>)}</div>
    <div className="blog-grid">{visible.map(post=><article className="blog-card blog-post" key={post.href}><a className="blog-post-image" href={post.href}><img src={post.image} alt="" loading="lazy"/><span className="blog-read-time"><Clock size={12}/>{post.readTime}</span></a><div className="blog-post-copy"><span className="blog-category">{post.category}</span><h3><a href={post.href}>{post.title}</a></h3><p>{post.excerpt}</p><Byline/><a className="blog-post-link" href={post.href}>Read article <ArrowRight size={16}/></a></div></article>)}</div>
  </section>;
}
