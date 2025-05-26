
"use client";

import type { User } from '@prisma/client';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginUserAction } from '@/lib/actions'; // We'll create this action
import { toast } from '@/hooks/use-toast';

interface AuthContextType {
  currentUser: User | null;
  setCurrentUser: Dispatch<SetStateAction<User | null>>;
  login: (email: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_STORAGE_KEY = 'mediQuickCurrentUser';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start with loading true

  // Load user from localStorage on initial mount
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(USER_STORAGE_KEY);
      if (storedUser) {
        setCurrentUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to parse stored user:", error);
      localStorage.removeItem(USER_STORAGE_KEY); // Clear corrupted data
    }
    setIsLoading(false); // Finished loading
  }, []);

  // Persist user to localStorage whenever it changes
  useEffect(() => {
    if (!isLoading) { // Only run after initial load
      if (currentUser) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    }
  }, [currentUser, isLoading]);

  const login = useCallback(async (email: string): Promise<boolean> => {
    setIsLoading(true);
    const result = await loginUserAction(email);
    if (result.success && result.user) {
      setCurrentUser(result.user);
      toast({ title: "Login Successful", description: `Welcome, ${result.user.email}!` });
      setIsLoading(false);
      return true;
    } else {
      toast({ title: "Login Failed", description: result.error || "Could not log in.", variant: "destructive" });
      setIsLoading(false);
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    setCurrentUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    toast({ title: "Logged Out", description: "You have been successfully logged out." });
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, setCurrentUser, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
