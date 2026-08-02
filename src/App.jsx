import { lazy, Suspense } from 'react'
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import RequireMfa from '@/components/auth/RequireMfa';
import Layout from './components/Layout';

// Route-level code splitting keeps the initial bundle small (each screen loads on demand).
const Home = lazy(() => import('./pages/Home'));
const LifeStory = lazy(() => import('./pages/LifeStory'));
const Care = lazy(() => import('./pages/Care'));
const CourtCase = lazy(() => import('./pages/CourtCase'));
const Network = lazy(() => import('./pages/Network'));
const Settings = lazy(() => import('./pages/Settings'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const About = lazy(() => import('./pages/About'));
const Help = lazy(() => import('./pages/Help'));
const ContactSupport = lazy(() => import('./pages/ContactSupport'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Login = lazy(() => import('./pages/Login'));
const Landing = lazy(() => import('./pages/Landing'));
const PageNotFound = lazy(() => import('./lib/PageNotFound'));

const Spinner = () => (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
  </div>
);

// Gate the authenticated app. A signed-out visitor landing on the ROOT gets the
// public landing page (otherwise /welcome is unreachable and the front door of
// the product is a bare login form); a signed-out deep link goes to /login with
// the target preserved.
function RequireAuth({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <Spinner />;
  if (!isAuthenticated) {
    if (location.pathname === '/') {
      return <Navigate to="/welcome" replace />;
    }
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return children;
}

const AppRoutes = () => (
  <Suspense fallback={<Spinner />}>
    <Routes>
      {/* Public marketing / auth / legal routes */}
      <Route path="/welcome" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/legal/terms" element={<TermsOfService />} />
      <Route path="/legal/privacy" element={<PrivacyPolicy />} />

      {/* Authenticated app. RequireMfa sits INSIDE RequireAuth and OUTSIDE
          Layout so it covers both auth reads in this app — the AuthContext one
          and Layout's own api.auth.me() — and so an OAuth callback, which lands
          on an app route rather than /login, still hits the step-up prompt. */}
      <Route element={<RequireAuth><RequireMfa><Layout /></RequireMfa></RequireAuth>}>
        <Route path="/" element={<Home />} />
        <Route path="/life-story" element={<LifeStory />} />
        <Route path="/care" element={<Care />} />
        <Route path="/court-case" element={<CourtCase />} />
        <Route path="/network" element={<Network />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/settings/terms" element={<TermsOfService />} />
        <Route path="/settings/privacy" element={<PrivacyPolicy />} />
        <Route path="/settings/about" element={<About />} />
        <Route path="/settings/help" element={<Help />} />
        <Route path="/settings/contact" element={<ContactSupport />} />
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  </Suspense>
);

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            {/* PRISM: geometric background mounted once behind all routes */}
            <div className="prism-bg" aria-hidden="true" />
            <AppRoutes />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
