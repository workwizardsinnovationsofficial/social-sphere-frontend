const PREFIX = 'social-sphere:';

export const STORAGE_KEYS = {
  SESSION: `${PREFIX}demo-session`,
  ACCOUNTS: `${PREFIX}demo-accounts`,
  POSTS: `${PREFIX}demo-posts`,
  SCHEDULES: `${PREFIX}demo-schedules`,
  JOBS: `${PREFIX}demo-publishing-jobs`,
  COMMENTS: `${PREFIX}demo-comments`,
  CONVERSATIONS: `${PREFIX}demo-conversations`,
  AUTOMATION_RULES: `${PREFIX}demo-automation-rules`,
  AUTOMATION_ACTIVITY: `${PREFIX}demo-automation-activity`,
  PROFILE: `${PREFIX}user-profile`,
  SETTINGS: `${PREFIX}user-settings`,
  THEME_MODE: `${PREFIX}theme-mode`,
  PLAN_STATE: `${PREFIX}plan-state`,
  DEMO_USERS: `${PREFIX}demo-registered-users`,
  ONBOARDING_DISMISSED: `${PREFIX}onboarding-dismissed`,
} as const;

export const storageService = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  set<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota or restricted storage errors in demo mode
    }
  },

  getRaw(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  setRaw(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors
    }
  },

  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  },

  clearAllSocialSphereData(): void {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  },
};
