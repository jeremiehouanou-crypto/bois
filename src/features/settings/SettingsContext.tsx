import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { fetchPublicSettings } from '@/lib/api';
import type { PublicSettings } from '@/types';

const SettingsContext = createContext<PublicSettings>({});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PublicSettings>({});

  useEffect(() => {
    fetchPublicSettings()
      .then(setSettings)
      .catch(() => setSettings({}));
  }, []);

  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

export function useSettings(): PublicSettings {
  return useContext(SettingsContext);
}
