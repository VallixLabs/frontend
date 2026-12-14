import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import Home from './site/Home';
import SignInPage from './signin/SignInPage';
import StudioPage from './studio/StudioPage';
import Playground from './site/Playground';
import Research from './site/Research';
import Benchmarks from './site/Benchmarks';
import WhoWeAre from './site/WhoWeAre';
import BlogPost from './site/BlogPost';

/** The chart library's gallery, on the dev server only (not in the production build). */
const ChartGallery = import.meta.env.DEV ? lazy(() => import('./site/charts/Gallery')) : null;

/**
 * The landing page, "Who we are", research and its blog posts (/blog/<slug>), benchmarks, the playground, the sign-in page at /login ("Get access") and the Studio behind it.
 * The backend returns to /workbench after Google sign-in (its only allowed return path): on to the Studio, or back to /login
 * with ?auth=<reason> when it refused. Anything else falls back to the landing page.
 */
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/who-we-are" element={<WhoWeAre />} />
        <Route path="/research" element={<Research />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/benchmarks" element={<Benchmarks />} />
        <Route path="/playground" element={<Playground />} />
        <Route path="/login" element={<SignInPage />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/workbench" element={<AfterSignIn />} />
        {ChartGallery && <Route path="/charts" element={<Suspense fallback={null}><ChartGallery /></Suspense>} />}
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
}

/** Where the backend's sign-in redirect lands: the Studio, or the sign-in page with the backend's reason. */
function AfterSignIn() {
  const auth = new URLSearchParams(useLocation().search).get('auth');
  return <Navigate to={auth ? `/login?auth=${encodeURIComponent(auth)}` : '/studio'} replace />;
}
