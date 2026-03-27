import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../db/database';

export type Theme = 'light' | 'dark' | 'sepia';

interface SettingsState {
  theme: Theme;
  fontSize: number;
  lineSpacing: number;
}

interface SettingsContextType extends SettingsState {
  setTheme: (theme: Theme) => void;
  setFontSize: (size: number) => void;
  setLineSpacing: (spacing: number) => void;
}

const defaultSettings: SettingsState = {
  theme: 'light',
  fontSize: 18,
  lineSpacing: 1.6
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SettingsState>(defaultSettings);

  useEffect(() => {
    const loadSettings = async () => {
      const storedTheme = await db.settings.get('theme');
      const storedFontSize = await db.settings.get('fontSize');
      const storedLineSpacing = await db.settings.get('lineSpacing');

      setSettings({
        theme: (storedTheme?.value as Theme) || defaultSettings.theme,
        fontSize: (storedFontSize?.value as number) || defaultSettings.fontSize,
        lineSpacing: (storedLineSpacing?.value as number) || defaultSettings.lineSpacing,
      });
    };
    loadSettings();
  }, []);

  const setTheme = async (theme: Theme) => {
    setSettings(prev => ({ ...prev, theme }));
    await db.settings.put({ id: 'theme', value: theme });
  };

  const setFontSize = async (fontSize: number) => {
    const size = Math.max(14, Math.min(24, fontSize));
    setSettings(prev => ({ ...prev, fontSize: size }));
    await db.settings.put({ id: 'fontSize', value: size });
  };

  const setLineSpacing = async (lineSpacing: number) => {
    setSettings(prev => ({ ...prev, lineSpacing }));
    await db.settings.put({ id: 'lineSpacing', value: lineSpacing });
  };

  return (
    <SettingsContext.Provider value={{ ...settings, setTheme, setFontSize, setLineSpacing }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettingsContext = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettingsContext must be used within a SettingsProvider');
  }
  return context;
};
