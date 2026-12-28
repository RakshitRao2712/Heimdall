import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './Routes';
import { publicModule } from './seo/discovery';
import './styles.css';
import './workspace.css';

const views = import.meta.glob<{ default: React.ComponentType<{path: string}> }>(
  ['/src/App.tsx', '/src/pages/*Page.tsx'],
);

async function start() {
  const requested = window.location.pathname.replace(/\/+$/, '') || '/';
  const path = ['/brave-search-setup', '/serpapi-setup'].includes(requested) ? '/foursquare-setup' : requested;
  const source = publicModule(path);
  // Leave the prerendered page visible until its code and styles are ready.
  const Page = source ? (await views['/' + source]()).default : null;
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode><App publicPage={Page && <Page path={path} />}/></React.StrictMode>,
  );
}
void start();
