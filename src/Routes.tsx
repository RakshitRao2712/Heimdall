import { LeadExclusionPreview } from './components/ui/lead-exclusion-picker';
import { AnalyticsConsent } from './analytics';
import { WorkspaceConnection } from './components/workspace-connection';
import { SeoMetadata } from "./seo/metadata";
import { SiteIntro } from './components/ui/site-intro';
import { lazy, Suspense, useEffect, useState } from 'react';
const Onboarding = lazy(() => import('./pages/Onboarding'));
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
import { SessionProvider, useSession } from './auth/session';
function DashboardEntry() {
  const { profile, profileError, retryProfile } = useSession();
  const [reveal, setReveal] = useState(() => {
    try { return sessionStorage.getItem('heimdall-login-intro') === 'pending'; } catch { return false; }
  });
  useEffect(() => { try { sessionStorage.removeItem('heimdall-login-intro'); } catch { /* Optional transition marker. */ } }, []);
  if (profileError) return <main className="onboarding-page"><div className="onboarding-card"><p role="alert">{profileError}</p><button className="onboarding-continue" onClick={retryProfile}>Retry</button></div></main>;
  if (!profile) return <WorkspaceConnection />;
  if (!profile.completed) return <Onboarding onComplete={() => setReveal(true)} />;
  return <SiteIntro play={reveal}><Dashboard /></SiteIntro>;
}
function Route() {
  const { user, loading } = useSession(); const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (import.meta.env.DEV && path === '/dashboard-preview') return <Dashboard />;

  if (import.meta.env.DEV && path === '/skip-leads-preview') return <LeadExclusionPreview />;
  if (import.meta.env.DEV && path === '/connection-preview') return <WorkspaceConnection immediate />;
  if (path !== '/login' && path !== '/dashboard') return <main className="info-main"><h1>Page not found</h1><p>This page does not exist.</p><a href="/">Back to Heimdall</a></main>;
  if (loading && path !== '/login') return <WorkspaceConnection />;
  if (path === '/dashboard' && !user) { window.location.replace('/login/'); return null; }
  if (path === '/login' && user) { if (new URLSearchParams(window.location.search).get('google') === 'success') { try { sessionStorage.setItem('heimdall-login-intro', 'pending'); } catch { /* Optional intro. */ } } window.location.replace('/dashboard/'); return null; }
  return path === '/login' ? <Login /> : <DashboardEntry />;
}
export default function App({ publicPage }: { publicPage: React.ReactNode }) { return <SessionProvider><AnalyticsConsent/><SeoMetadata/><Suspense fallback={<div className="route-loading" role="status">Loading Heimdall…</div>}>{publicPage ?? <Route />}</Suspense></SessionProvider>; }
