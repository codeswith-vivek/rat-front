'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from './api';

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  telegramVerified?: boolean;
  telegramChatId?: string | null;
  telegramUsername?: string | null;
  telegramName?: string | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  login: () => {},
  logout: () => {},
  isLoading: true,
});

function readStoredToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ra_token');
}

function readStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  const rawUser = localStorage.getItem('ra_user');
  if (!rawUser) return null;

  try {
    return JSON.parse(rawUser) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [user, setUser] = useState<User | null>(() => readStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(readStoredToken()));

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;

    const loadProfile = async () => {
      try {
        const res = await api.getProfile(token);
        if (!active) return;

        setUser(res.data);
        localStorage.setItem('ra_user', JSON.stringify(res.data));
      } catch {
        if (!active) return;

        setToken(null);
        setUser(null);
        localStorage.removeItem('ra_token');
        localStorage.removeItem('ra_user');
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      active = false;
    };
  }, [token]);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    setIsLoading(false);
    localStorage.setItem('ra_token', newToken);
    localStorage.setItem('ra_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setIsLoading(false);
    localStorage.removeItem('ra_token');
    localStorage.removeItem('ra_user');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
