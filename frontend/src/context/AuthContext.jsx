import { createContext, useContext, useMemo, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('swiftparcel-token'));
  const [customer, setCustomer] = useState(() => {
    const stored = localStorage.getItem('swiftparcel-customer');
    return stored ? JSON.parse(stored) : null;
  });
  const role = customer?.role || null;

  async function login(credentials) {
    const response = await api.post('/auth/login', credentials);
    const { token: nextToken, customer: nextCustomer } = response.data.data;
    localStorage.setItem('swiftparcel-token', nextToken);
    localStorage.setItem('swiftparcel-customer', JSON.stringify(nextCustomer));
    setToken(nextToken);
    setCustomer(nextCustomer);
    return nextCustomer;
  }

  function logout() {
    localStorage.removeItem('swiftparcel-token');
    localStorage.removeItem('swiftparcel-customer');
    setToken(null);
    setCustomer(null);
  }

  const value = useMemo(
    () => ({ customer, token, role, login, logout }),
    [customer, token, role]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
