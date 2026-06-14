import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { api, isBackendConfigured } from '@/api/client';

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

  const logout = async (shouldRedirect = true) => {
    await api.auth.logout(shouldRedirect ? `${window.location.origin}/login` : undefined);
    setUser(null);
  };

  const navigateToLogin = () => api.auth.redirectToLogin(window.location.href);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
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
