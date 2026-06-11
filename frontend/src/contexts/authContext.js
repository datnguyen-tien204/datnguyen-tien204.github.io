import { createContext, createElement, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { authMe, setToken, clearToken, getToken } from '../services/api';

export const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));
  const navigate = useNavigate();

  useEffect(() => {
    if (!getToken()) {
      return;
    }

    authMe()
      .then(setUser)
      .catch(() => {
        clearToken();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // Listen for unauthorized events from API
  useEffect(() => {
    const handleUnauthorized = (e) => {
      const fromPath = e.detail?.path || '/';
      navigate('/auth', { state: { from: fromPath } });
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [navigate]);

  const login = useCallback((token, userData) => {
    setToken(token);
    setUser(userData);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setLoading(false);
  }, []);

  const refreshUser = useCallback(() => {
    return authMe().then(setUser).catch(() => {});
  }, []);

  return createElement(
    AuthContext.Provider,
    { value: { user, loading, login, logout, refreshUser } },
    children,
  );
}
