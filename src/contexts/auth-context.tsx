
"use client";

import type { User } from '@prisma/client';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginUserAction } from '@/lib/actions';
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
const USER_COOKIE_KEY = 'mediQuickCurrentUser'; // Same key for consistency

// Helper to set a browser cookie
function setCookie(name: string, value: string | null, days: number) {
  let expires = "";
  if (value && days) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    expires = "; expires=" + date.toUTCString();
  } else if (!value) { // Deleting the cookie
     const date = new Date();
    date.setTime(date.getTime() - (24 * 60 * 60 * 1000)); // Set to past to delete
    expires = "; expires=" + date.toUTCString();
  }
  document.cookie = name + "=" + (value || "") + expires + "; path=/";
}


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(USER_STORAGE_KEY);
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setCurrentUser(parsedUser);
        // Also set cookie on initial load if user found in localStorage
        setCookie(USER_COOKIE_KEY, JSON.stringify(parsedUser), 7);
      }
    } catch (error) {
      console.error("Failed to parse stored user:", error);
      localStorage.removeItem(USER_STORAGE_KEY);
      setCookie(USER_COOKIE_KEY, null, -1); // Remove potentially corrupted cookie
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isLoading) {
      if (currentUser) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
        setCookie(USER_COOKIE_KEY, JSON.stringify(currentUser), 7); // Set cookie for 7 days
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
        setCookie(USER_COOKIE_KEY, null, -1); // Delete cookie
      }
    }
  }, [currentUser, isLoading]);

  const login = useCallback(async (email: string): Promise<boolean> => {
    setIsLoading(true);
    const result = await loginUserAction(email);
    if (result.success && result.user) {
      setCurrentUser(result.user); // This will trigger the useEffect above to set localStorage and cookie
      toast({ title: "Login Successful", description: `Welcome, ${result.user.email}!` });
      setIsLoading(false);
      return true;
    } else {
      toast({ title: "Login Failed", description: result.error || "Could not log in.", variant: "destructive" });
      setCurrentUser(null); // Ensure currentUser is null on failed login
      setIsLoading(false);
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    setCurrentUser(null); // This will trigger the useEffect above to clear localStorage and cookie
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
