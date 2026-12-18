import { create } from 'zustand';
import { STORAGE_KEYS, storageService } from '../services/storageService';
import type { ThemeMode } from '../types';

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function applyThemeToDocument(mode: ThemeMode): 'light' | 'dark' {
  const resolved = resolveTheme(mode);
  if (typeof document !== 'undefined') {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', mode === 'system' ? 'light dark' : mode);
    }
    document.documentElement.dataset.theme = resolved;
  }
  return resolved;
}

function getInitialThemeMode(): ThemeMode {
  const raw = storageService.getRaw(STORAGE_KEYS.THEME_MODE);
  if (raw === 'light' || raw === 'dark') return raw;
  return 'system';
}

interface ThemeState {
  mode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => void;
  toggleLightDark: () => void;
  syncFromSystemOrStorage: () => void;
}

const initialMode = getInitialThemeMode();
const initialResolved = applyThemeToDocument(initialMode);

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: initialMode,
  resolvedTheme: initialResolved,

  setThemeMode: (mode) => {
    if (mode === 'system') {
      storageService.remove(STORAGE_KEYS.THEME_MODE);
    } else {
      storageService.setRaw(STORAGE_KEYS.THEME_MODE, mode);
    }
    const resolvedTheme = applyThemeToDocument(mode);
    set({ mode, resolvedTheme });
  },

  toggleLightDark: () => {
    const { resolvedTheme } = get();
    const target: 'light' | 'dark' = resolvedTheme === 'dark' ? 'light' : 'dark';
    const systemPrefers = resolveTheme('system');
    if (target === systemPrefers) {
      get().setThemeMode('system');
    } else {
      get().setThemeMode(target);
    }
  },

  syncFromSystemOrStorage: () => {
    const mode = getInitialThemeMode();
    const resolvedTheme = applyThemeToDocument(mode);
    set({ mode, resolvedTheme });
  },
}));
