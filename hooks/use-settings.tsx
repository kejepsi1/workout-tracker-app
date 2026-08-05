import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { Settings, WeightUnit } from '../constants/theme';

const STORAGE_KEY = '@workout_tracker_settings';

export const DEFAULT_SETTINGS: Settings = {
  isRestTimerEnabled: true,
  restTimerDuration: 90,
  vibrateOnRestComplete: true,
  autoFillFromHistory: true,
  weightUnit: 'kg',
};

/** Rest lengths offered on the settings screen, in seconds. */
export const REST_DURATION_OPTIONS = [60, 90, 120, 180];

/** Units offered on the settings screen, in display order. */
export const WEIGHT_UNIT_OPTIONS: WeightUnit[] = ['kg', 'lbs'];

interface SettingsContextType {
  settings: Settings;
  /** Patch one or more preferences; everything else is left untouched. */
  updateSettings: (patch: Partial<Settings>) => void;
  /** False until AsyncStorage has been read, so nothing overwrites stored values. */
  isLoaded: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

/**
 * Persisted user preferences.
 *
 * A context rather than a bare hook because the settings screen writes values
 * that the active workout screen reads - two independent copies of this state
 * would silently disagree the moment a preference changed mid-session.
 */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          // Spread over the defaults rather than replacing them: a build that
          // adds a new preference must not read `undefined` for it on an
          // install that was persisted before the field existed.
          setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
        }
      } catch (e) {
        console.error('Failed to load settings', e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }
  }, [isLoaded, settings]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings(prev => ({ ...prev, ...patch }));
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, isLoaded }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
