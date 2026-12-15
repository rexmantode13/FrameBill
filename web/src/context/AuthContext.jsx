import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
const LOCAL_USER_KEY = 'framebill_local_user';

function isBackendUnavailable(err) {
  return !err?.response || err.response.status >= 500 || err.code === 'ERR_NETWORK';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/me')
      .then((res) => {
        if (active) setUser(res.data);
      })
      .catch((err) => {
        if (!active) return;
        if (isBackendUnavailable(err)) {
          try {
            const cached = localStorage.getItem(LOCAL_USER_KEY);
            setUser(cached ? JSON.parse(cached) : null);
          } catch {
            setUser(null);
          }
        } else {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    try {
      const res = await api.post('/auth/login', credentials);
      setUser(res.data);
      return res.data;
    } catch (err) {
      if (isBackendUnavailable(err)) {
        const localUser = {
          id: 'local-user',
          name: credentials.email?.split('@')[0] || 'User',
          email: credentials.email,
          offlineMode: true,
        };
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
        setUser(localUser);
        return localUser;
      }
      throw err;
    }
  };

  const register = async (payload) => {
    try {
      const res = await api.post('/auth/register', payload);
      setUser(res.data);
      return res.data;
    } catch (err) {
      if (isBackendUnavailable(err)) {
        const localUser = {
          id: 'local-user',
          name: payload.name || payload.email?.split('@')[0] || 'User',
          email: payload.email,
          offlineMode: true,
        };
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
        setUser(localUser);
        return localUser;
      }
      throw err;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem(LOCAL_USER_KEY);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
