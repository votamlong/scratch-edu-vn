import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getBackendState, getStoredToken, initBackendMode, setStoredToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [badgeCatalog, setBadgeCatalog] = useState({});
  const [profileData, setProfileData] = useState({ lessonProgress: [], submissions: [], bestScores: [] });
  const [backendInfo, setBackendInfo] = useState(() => getBackendState());
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const info = await initBackendMode();
    setBackendInfo(info);
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/api/auth/me');
      setUser(data.user);
      setBadgeCatalog(data.badgeCatalog || {});
      setProfileData({
        lessonProgress: data.lessonProgress || [],
        submissions: data.submissions || [],
        bestScores: data.bestScores || []
      });
    } catch {
      setStoredToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (username, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    setStoredToken(data.token);
    setUser(data.user);
    setBadgeCatalog(data.badgeCatalog || {});
    await refreshMe();
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setStoredToken(data.token);
    setUser(data.user);
    setBadgeCatalog(data.badgeCatalog || {});
    await refreshMe();
    return data.user;
  };

  const logout = () => {
    setStoredToken('');
    setUser(null);
    setProfileData({ lessonProgress: [], submissions: [], bestScores: [] });
  };

  return (
    <AuthContext.Provider
      value={{ user, badgeCatalog, profileData, backendInfo, loading, login, register, logout, refreshMe }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
