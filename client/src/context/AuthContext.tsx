import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Tenant, DemoAccount } from '../types';
import { apiClient } from '../api/client';

interface AuthContextType {
  user: User | null;
  tenant: Tenant | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  demoAccounts: DemoAccount[];
  login: (email: string, password?: string) => Promise<void>;
  logout: () => void;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('tatva_crm_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [tenant, setTenant] = useState<Tenant | null>(() => {
    const saved = localStorage.getItem('tatva_crm_tenant');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('tatva_crm_token');
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  // Fetch demo accounts
  useEffect(() => {
    const fetchDemoAccounts = async () => {
      try {
        const res = await apiClient<{ success: boolean; data: DemoAccount[] }>('/auth/demo-accounts');
        if (res.success) {
          setDemoAccounts(res.data);
        }
      } catch (err) {
        console.error('Failed to load demo accounts', err);
      }
    };
    fetchDemoAccounts();
  }, []);

  // Check token validity on startup
  useEffect(() => {
    const initAuth = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const res = await apiClient<{ success: boolean; user: User; tenant: Tenant }>('/auth/me');
        if (res.success) {
          setUser(res.user);
          setTenant(res.tenant);
          localStorage.setItem('tatva_crm_user', JSON.stringify(res.user));
          localStorage.setItem('tatva_crm_tenant', JSON.stringify(res.tenant));
        }
      } catch (err) {
        logout();
      } finally {
        setIsLoading(false);
      }
    };

    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    initAuth();

    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (email: string, password = 'password123') => {
    setIsLoading(true);
    try {
      const res = await apiClient<{
        success: boolean;
        token: string;
        user: User;
        tenant: Tenant;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (res.success) {
        setToken(res.token);
        setUser(res.user);
        setTenant(res.tenant);
        localStorage.setItem('tatva_crm_token', res.token);
        localStorage.setItem('tatva_crm_user', JSON.stringify(res.user));
        localStorage.setItem('tatva_crm_tenant', JSON.stringify(res.tenant));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setTenant(null);
    localStorage.removeItem('tatva_crm_token');
    localStorage.removeItem('tatva_crm_user');
    localStorage.removeItem('tatva_crm_tenant');
  };

  const refreshUserData = async () => {
    if (!token) return;
    try {
      const res = await apiClient<{ success: boolean; user: User; tenant: Tenant }>('/auth/me');
      if (res.success) {
        setUser(res.user);
        setTenant(res.tenant);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tenant,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        demoAccounts,
        login,
        logout,
        refreshUserData,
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
