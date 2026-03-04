import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type AppMode = "user" | "driver";

export interface AppModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  isUserMode: boolean;
  isDriverMode: boolean;
}

const AppModeContext = createContext<AppModeContextType | undefined>(undefined);

const STORAGE_KEY = "reachAppMode";

export const AppModeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Initialize state from localStorage if available, otherwise default to "driver"
  const [mode, setModeState] = useState<AppMode>(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === "user" || stored === "driver") {
          return stored as AppMode;
        }
      } catch (e) {
        console.warn("Failed to read app mode from localStorage:", e);
      }
    }
    return "driver";
  });

  // Sync state changes to localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, mode);
      } catch (e) {
        console.warn("Failed to save app mode to localStorage:", e);
      }
    }
  }, [mode]);

  const setMode = (newMode: AppMode) => {
    setModeState(newMode);
  };

  const value: AppModeContextType = {
    mode,
    setMode,
    isUserMode: mode === "user",
    isDriverMode: mode === "driver",
  };

  return (
    <AppModeContext.Provider value={value}>
      {children}
    </AppModeContext.Provider>
  );
};

export const useAppMode = (): AppModeContextType => {
  const context = useContext(AppModeContext);
  if (context === undefined) {
    throw new Error("useAppMode must be used within an AppModeProvider");
  }
  return context;
};