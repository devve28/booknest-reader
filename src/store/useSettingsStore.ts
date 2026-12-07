import { create } from 'zustand';
import { FontFamily, ReaderSettings, ReaderTheme } from '../types';
import { getStoredSettings, saveStoredSettings } from '../services/db';

const DEFAULT_SETTINGS: ReaderSettings = {
  fontSize: 18,
  fontFamily: 'serif',
  lineHeight: 1.6,
  theme: 'light',
};

interface SettingsState {
  settings: ReaderSettings;
  isInitialized: boolean;
  initSettings: () => Promise<void>;
  setFontSize: (size: number) => void;
  setFontFamily: (family: FontFamily) => void;
  setLineHeight: (height: number) => void;
  setTheme: (theme: ReaderTheme) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isInitialized: false,

  initSettings: async () => {
    if (get().isInitialized) return;
    const stored = await getStoredSettings();
    if (stored) {
      set({ settings: { ...DEFAULT_SETTINGS, ...stored }, isInitialized: true });
    } else {
      set({ isInitialized: true });
    }
  },

  setFontSize: (fontSize) => {
    const clamped = Math.max(14, Math.min(28, fontSize));
    const next = { ...get().settings, fontSize: clamped };
    set({ settings: next });
    void saveStoredSettings(next);
  },

  setFontFamily: (fontFamily) => {
    const next = { ...get().settings, fontFamily };
    set({ settings: next });
    void saveStoredSettings(next);
  },

  setLineHeight: (lineHeight) => {
    const clamped = Math.max(1.2, Math.min(2.2, Number(lineHeight.toFixed(1))));
    const next = { ...get().settings, lineHeight: clamped };
    set({ settings: next });
    void saveStoredSettings(next);
  },

  setTheme: (theme) => {
    const next = { ...get().settings, theme };
    set({ settings: next });
    void saveStoredSettings(next);
  },

  resetSettings: () => {
    set({ settings: DEFAULT_SETTINGS });
    void saveStoredSettings(DEFAULT_SETTINGS);
  },
}));
