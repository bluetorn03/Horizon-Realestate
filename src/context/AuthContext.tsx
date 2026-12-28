import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { BootstrapPayload, UserProfile } from '../types';
import {
  apiConfirmPasswordReset,
  apiLoginWithEmail,
  apiLoginWithGoogle,
  apiLogout,
  apiRegisterWithEmail,
  apiRequestPasswordReset,
  apiSetupInitialAdmin,
  apiUpdateProfile,
  fetchBootstrap,
} from '../lib/api';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  bootstrap: BootstrapPayload | null;
  googleClientId: string;
  hasSuperAdmin: boolean;
  refreshBootstrap: () => Promise<BootstrapPayload | null>;
  setUserState: (user: UserProfile | null) => void;
  signInWithGoogleCredential: (credential: string) => Promise<UserProfile>;
  signInWithEmail: (email: string, pass: string) => Promise<UserProfile>;
  signUpWithEmail: (email: string, pass: string, displayName: string, phone?: string) => Promise<UserProfile>;
  setupInitialAdmin: (payload: {
    setupKey: string;
    email: string;
    password: string;
    displayName: string;
  }) => Promise<UserProfile>;
  requestPasswordReset: (email: string) => Promise<string>;
  confirmPasswordReset: (token: string, password: string) => Promise<UserProfile>;
  updateProfile: (payload: {
    displayName: string;
    phone?: string;
    photoURL?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await fetchBootstrap();
      setBootstrap(data);
      setUser(data.user || null);
      return data;
    } catch (err) {
      console.error('Failed loading application bootstrap:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const signInWithGoogleCredential = async (credential: string) => {
    const loggedUser = await apiLoginWithGoogle(credential);
    setUser(loggedUser);
    refreshBootstrap();
    return loggedUser;
  };

  const signInWithEmail = async (email: string, pass: string) => {
    const loggedUser = await apiLoginWithEmail(email, pass);
    setUser(loggedUser);
    return loggedUser;
  };

  const signUpWithEmail = async (email: string, pass: string, displayName: string, phone?: string) => {
    const createdUser = await apiRegisterWithEmail(email, pass, displayName, phone);
    setUser(createdUser);
    return createdUser;
  };

  const setupInitialAdmin = async (payload: {
    setupKey: string;
    email: string;
    password: string;
    displayName: string;
  }) => {
    const adminUser = await apiSetupInitialAdmin(payload);
    setUser(adminUser);
    await refreshBootstrap();
    return adminUser;
  };

  const requestPasswordReset = async (email: string) => {
    return await apiRequestPasswordReset(email);
  };

  const confirmPasswordReset = async (token: string, password: string) => {
    const nextUser = await apiConfirmPasswordReset(token, password);
    setUser(nextUser);
    return nextUser;
  };

  const updateProfile = async (payload: {
    displayName: string;
    phone?: string;
    photoURL?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => {
    const nextUser = await apiUpdateProfile(payload);
    setUser(nextUser);
    return nextUser;
  };

  const logout = async () => {
    await apiLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        bootstrap,
        googleClientId: bootstrap?.googleClientId || '',
        hasSuperAdmin: bootstrap?.hasSuperAdmin ?? true,
        refreshBootstrap,
        setUserState: setUser,
        signInWithGoogleCredential,
        signInWithEmail,
        signUpWithEmail,
        setupInitialAdmin,
        requestPasswordReset,
        confirmPasswordReset,
        updateProfile,
        logout,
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
