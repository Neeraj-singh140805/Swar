import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, MusicianProfile } from '../../../shared/types';
import { api, tokenStorage } from '../lib/api';

export interface AuthContextType {
  user: User | null;
  profile: MusicianProfile | null;
  loading: boolean;
  login: (emailOrUsername: string, password?: string) => Promise<{ user: User; profile: MusicianProfile }>;
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    username: string;
    country?: string;
    city?: string;
    primaryProfession?: string;
    bio?: string;
    genres?: string[];
    favoriteGenres?: string[];
    skills?: string[];
  }) => Promise<{ user: User; profile: MusicianProfile }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateFavoriteGenres: (genres: string[]) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => tokenStorage.getUser());
  const [profile, setProfile] = useState<MusicianProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Restore session from server on initial app load
  const restoreSession = useCallback(async () => {
    const token = tokenStorage.get();
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      const data = await api.getCurrentUser();
      if (data?.user) {
        setUser(data.user);
        setProfile(data.profile || null);
        tokenStorage.setUser(data.user);
      } else {
        setUser(null);
        setProfile(null);
        tokenStorage.remove();
      }
    } catch (err) {
      console.warn('[AuthProvider] Failed to restore session from server:', err);
      // Keep cached local user if network glitch, else clear
      const cached = tokenStorage.getUser();
      setUser(cached);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // Synchronize across browser tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'swar_auth_token' || e.key === 'swar_current_user') {
        const currentUser = tokenStorage.getUser();
        setUser(currentUser);
        if (!currentUser) {
          setProfile(null);
        } else {
          api.getCurrentUser().then((data) => {
            if (data?.profile) setProfile(data.profile);
          }).catch(() => {});
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const login = async (emailOrUsername: string, password = 'password123') => {
    setLoading(true);
    try {
      const data = await api.login(emailOrUsername, password);
      setUser(data.user);
      setProfile(data.profile || null);
      tokenStorage.set(data.token);
      tokenStorage.setUser(data.user);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload: {
    email: string;
    password: string;
    fullName: string;
    username: string;
    country?: string;
    city?: string;
    primaryProfession?: string;
    bio?: string;
    genres?: string[];
    favoriteGenres?: string[];
    skills?: string[];
  }) => {
    setLoading(true);
    try {
      const data = await api.register(payload);
      setUser(data.user);
      setProfile(data.profile || null);
      tokenStorage.set(data.token);
      tokenStorage.setUser(data.user);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    tokenStorage.remove();
    setUser(null);
    setProfile(null);
    api.logout();
  };

  const refreshUser = async () => {
    await restoreSession();
  };

  const updateFavoriteGenres = async (genres: string[]) => {
    try {
      await api.updateProfile({ favoriteGenres: genres } as any);
      if (user) {
        const updatedUser = { ...user, favoriteGenres: genres };
        setUser(updatedUser);
        tokenStorage.setUser(updatedUser);
      }
      if (profile) {
        setProfile({ ...profile, favoriteGenres: genres });
      }
    } catch (err) {
      console.error('Failed to update favorite genres:', err);
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, register, logout, refreshUser, updateFavoriteGenres }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
