import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import pages from '@/seo/pages.json';
import { guides } from '@/seo/discovery';
import './research-guides.css';

const examples = [
  { name: 'North Mill', address: '8 Oak St', phone: '555-0101', decision: 'Skip', reason: 'Name and address match after punctuation is removed.' },
  { name: 'North Mill', address: '16 Elm St', phone: '555-0170', decision: 'Keep', reason: 'Another branch shares only the name.' },
  { name: 'North Mill', address: 'Missing', phone: '555-0101', decision: 'Skip', reason: 'Name and phone match even without an address.' },
  { name: 'North Mill', address: '16 Elm St', phone: '555-0101', decision: 'Skip', reason: 'A shared switchboard can hide a different branch. Check the location manually.' },
];

export function MatchExamples() {
  return <section className="research-panel" aria-labelledby="match-example">
    <h2 id="match-example">Would Heimdall skip this branch?</h2>
    <p>Suppose your file contains <strong>North Mill, 8 Oak St., 555-0101</strong>. These fictional listings have no provider ID. Each row is a separate comparison with that saved record.</p>
    <table><caption>Example matches using the same business name</caption>
      <thead><tr><th scope="col">Candidate</th><th scope="col">Decision</th><th scope="col">Reason</th></tr></thead>
      <tbody>{examples.map(row => <tr key={row.reason}>
        <th scope="row">{row.name}<br/>{row.address}<br/>{row.phone}</th><td>{row.decision}</td><td>{row.reason}</td>
      </tr>)}</tbody>
    </table>
    <p>Heimdall removes punctuation and ignores capitalization in names and addresses. A phone comparison uses digits only and needs at least seven digits. A country code can change the match.</p>
  </section>;
}

export function RequestExample() {
  const [matches, setMatches] = useState(4);
  return <section className="research-panel" aria-labelledby="request-example">
    <h2 id="request-example">How many calls could ten leads take?</h2>
    <p>Suppose a Google Places search for “bakeries in Pune” returns 20 candidates per page. If four new listings per page qualify, reaching ten takes three requests. Foursquare makes one request and can return fewer than ten matches.</p>
    <label htmlFor="per-page">New qualifying listings per page <strong>{matches}</strong></label>
    <input id="per-page" type="range" min="1" max="10" value={matches} onChange={e=>setMatches(Number(e.target.value))}/>
    <output htmlFor="per-page" aria-live="polite">Google Places · {Math.ceil(10/matches)} {matches === 10 ? 'request' : 'requests'} for 10 leads</output>
    <p>This example assumes enough pages or related queries and a constant number of new matches. Actual coverage varies. Moving the slider never calls a provider.</p>
    <p><a href="https://developers.google.com/maps/documentation/places/web-service/text-search">Google Text Search fields and pagination</a> · <a href="https://docs.foursquare.com/fsq-developers-places/reference/place-search">Foursquare Place Search fields</a> · <a href="https://developers.google.com/maps/documentation/places/web-service/policies">Google Places data policies</a></p>
  </section>;
}

type Topic = keyof typeof pages;
const related: Record<string, Topic[]> = {
  '/google-places': ['/blog/businesses-without-websites', '/google-places-setup'],
  '/foursquare': ['/foursquare-setup', '/guides/google-places-vs-foursquare'],
  '/for-web-designers': ['/blog/businesses-without-websites', '/google-places'],
  '/for-freelancers': ['/blog/find-local-business-opportunities', '/guides/first-search'],
  '/for-agencies': ['/guides/skip-duplicate-leads', '/blog/local-business-lead-discovery'],
  '/guides/first-search': ['/google-places-setup', '/foursquare-setup'],
  '/guides/google-places-vs-foursquare': ['/google-places-setup', '/foursquare-setup'],
  '/guides/skip-duplicate-leads': ['/guides/first-search', '/for-agencies'],
};
export function GuideLinks({ path }: { path: string }) {
  const hub = path === '/guides';
  const links = hub ? guides : related[path];
  if (!links) return null;
  return <nav className="research-links" aria-label={hub ? 'Practical guides' : 'Related reading'}>
    {links.map(route => <a key={route} href={route + '/'}>
      <span><strong>{pages[route].heading}</strong>{hub && <span>{pages[route].description}</span>}</span>
      <ArrowUpRight size={20} aria-hidden="true"/>
    </a>)}
  </nav>;
}
