import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { api, isBackendConfigured } from '@/api/client';
import {
  ACTIVITY_WRITE_INTERVAL_MS,
  clearLastActive,
  idleTierForPath,
  isExpired,
  readLastActive,
  resolveLastActivity,
  writeLastActive,
} from '@/lib/session';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadUser = useCallback(async () => {
    if (!isBackendConfigured()) {
      setUser(null);
      setAuthError({ type: 'backend_not_configured', message: 'Backend is not configured.' });
      setIsLoading(false);
      return;
    }
    try {
      const current = await api.auth.me();
      setUser(current);
      setAuthError(null);
    } catch (error) {
      setUser(null);
      // 401 = simply signed out (not an error to surface); anything else is unexpected.
      if (error?.status && error.status !== 401) {
        setAuthError({ type: 'unknown', message: error.message });
      } else {
        setAuthError(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
    const unsubscribe = api.auth.onAuthStateChange(() => loadUser());
    return unsubscribe;
  }, [loadUser]);

  const logout = useCallback(async (shouldRedirect = true) => {
    clearLastActive();
    await api.auth.logout(shouldRedirect ? `${window.location.origin}/login` : undefined);
    setUser(null);
  }, []);

  // Idle-session cap. Supabase refreshes the token silently forever, so without
  // this a KinCare tab left open on a shared kitchen laptop stays signed in to a
  // child's medication and court record indefinitely. The window is scoped to
  // what is on screen (see src/lib/session.js): 15 minutes on any child-record
  // route, 30 on the settings/legal shelf. The route is read at tick time from
  // window.location because AuthProvider sits ABOVE <Router/> in App.jsx and so
  // has no useLocation available.
  // The activity anchor is SHARED through localStorage (see readLastActive). A
  // per-tab ref would let a background tab hit its deadline while the carer is
  // working in another one and sign them out of both — sign-out revokes the
  // session, not the tab. The ref below is only this tab's own view, folded in
  // so the throttled write window can't expire us a few seconds early.
  const isAuthenticated = Boolean(user);
  const lastActiveRef = useRef(Date.now());
  const lastWriteRef = useRef(0);
  const expiringRef = useRef(false);
  useEffect(() => {
    if (!isAuthenticated) {
      expiringRef.current = false;
      return undefined;
    }
    const bump = () => {
      const at = Date.now();
      lastActiveRef.current = at;
      if (at - lastWriteRef.current < ACTIVITY_WRITE_INTERVAL_MS) return;
      lastWriteRef.current = at;
      writeLastActive(at);
    };
    // Deliberate interaction only. `visibilitychange` was in this list and had to
    // come out: it fires on every tab switch in BOTH directions, so walking away
    // and coming back two hours later RESET the clock instead of tripping it, and
    // a tab merely flipping to hidden kept the session alive on its own. Coming
    // back to a tab is arriving, not activity — treating it as activity turned
    // the idle cap off for anyone who uses more than one tab.
    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));

    const check = async () => {
      const tier = idleTierForPath(window.location.pathname);
      const lastActive = resolveLastActivity({
        stored: readLastActive(),
        fallback: lastActiveRef.current,
      });
      if (!isExpired(lastActive, Date.now(), tier)) return;
      if (expiringRef.current) return;
      expiringRef.current = true;
      try {
        // signOut() is the authoritative revoke; clearing React state is not.
        await logout();
      } catch {
        // Offline, or GoTrue unreachable. The previous shape killed the interval
        // BEFORE awaiting this, so one failed sign-out left the session live on
        // the shared laptop indefinitely — the exact outcome the watcher exists
        // to prevent. Re-arm and let the next tick try again instead.
        expiringRef.current = false;
      }
    };

    // A backgrounded tab has its timers throttled and a bfcache restore can
    // freeze them for hours, so re-check the moment it is looked at again rather
    // than waiting on the interval. This READS the clock; it never bumps it.
    const onVisible = () => { if (!document.hidden) check(); };
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(check, 30_000);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      events.forEach((e) => window.removeEventListener(e, bump));
    };
  }, [isAuthenticated, logout]);

  const navigateToLogin = () => api.auth.redirectToLogin(window.location.href);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        authError,
        logout,
        navigateToLogin,
        refresh: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
