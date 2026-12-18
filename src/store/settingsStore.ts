import { create } from 'zustand';
import { INITIAL_DEMO_INVOICES, SUBSCRIPTION_PLANS } from '../data/demoPlans';
import { apiClient } from '../services/apiClient';
import { authService } from '../services/authService';
import { STORAGE_KEYS, storageService } from '../services/storageService';
import type { BillingInvoice, SubscriptionPlan, UserProfile, UserSettings } from '../types';
import type { SessionInfo, UserPublic, UserSettingsOut } from '../types/api';
import {
  INDIA_TIME_ZONE,
  formatIstDateTime,
  toBackendAiTone,
  toBackendLanguageCode,
  toDisplayBrandVoice,
  toDisplayLanguageName,
} from '../utils/istTime';
import { resolveAvatarUrl } from '../utils/profilePresets';
import { useAuthStore } from './authStore';

export const DEFAULT_PROFILE: UserProfile = {
  id: '',
  fullName: '',
  email: '',
  avatarUrl: '',
  avatarPreset: '',
  coverTheme: 'canopy',
  coverImageUrl: '',
  handle: '',
  brandName: '',
  website: '',
  industry: '',
  country: 'India',
  city: '',
  phone: '',
  timezone: INDIA_TIME_ZONE,
  preferredLanguage: 'English',
  brandDescription: '',
};

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  notifications: {
    publishResults: true,
    newMessages: true,
    newComments: true,
    weeklyDigest: false,
    automationTriggers: true,
  },
  language: 'English',
  timezone: INDIA_TIME_ZONE,
  dateFormat: 'dd/MM/yyyy',
  aiPreferences: {
    brandVoice: 'Balanced & Clear',
    defaultHashtags: '#SocialSphere #ContentStrategy',
    defaultCta: 'Save this post and share your feedback in the comments.',
    includeEmoji: false,
  },
  activeSessions: [],
};

interface PlanState {
  currentPlanId: SubscriptionPlan['id'];
  billingCycle: 'monthly' | 'annual';
  invoices: BillingInvoice[];
}

const DEFAULT_PLAN_STATE: PlanState = {
  currentPlanId: 'free',
  billingCycle: 'monthly',
  invoices: INITIAL_DEMO_INVOICES,
};

export interface BackendExtraSettings {
  emailNotificationsEnabled: boolean;
  tokenExpiryAlerts: boolean;
  scheduledReminders: boolean;
}

interface SettingsState {
  profile: UserProfile;
  settings: UserSettings;
  backendSettings: BackendExtraSettings;
  planState: PlanState;
  loaded: boolean;
  loadFromBackend: () => Promise<void>;
  refreshSessions: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  updateSettings: (
    patch: Partial<UserSettings> & { backendExtra?: Partial<BackendExtraSettings> },
  ) => Promise<void>;
  changeDemoPlan: (planId: SubscriptionPlan['id'], cycle: 'monthly' | 'annual') => void;
  revokeOtherSession: (sessionId: string) => Promise<void>;
  reloadFromStorage: () => void;
  reset: () => void;
}

function mapSessionInfoToUi(s: SessionInfo): UserSettings['activeSessions'][number] {
  const providerLabel =
    s.auth_provider === 'local'
      ? 'Email Login'
      : `${s.auth_provider.charAt(0).toUpperCase()}${s.auth_provider.slice(1)} OAuth`;
  return {
    id: s.id,
    device: s.user_agent ? `${s.user_agent.slice(0, 64)} (${providerLabel})` : `Browser (${providerLabel})`,
    location: s.ip_address || 'Active Session',
    lastActive: formatIstDateTime(s.last_used_at || s.created_at),
    current: Boolean(s.is_current),
  };
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  profile: DEFAULT_PROFILE,
  settings: DEFAULT_SETTINGS,
  backendSettings: {
    emailNotificationsEnabled: true,
    tokenExpiryAlerts: true,
    scheduledReminders: true,
  },
  planState: storageService.get<PlanState>(STORAGE_KEYS.PLAN_STATE, DEFAULT_PLAN_STATE),
  loaded: false,

  loadFromBackend: async () => {
    try {
      const [me, backendSettings, sessions] = await Promise.all([
        apiClient.get<UserPublic>('/users/me'),
        apiClient.get<UserSettingsOut>('/settings'),
        authService.listSessions().catch(() => [] as SessionInfo[]),
      ]);

      const localProfileOverrides = storageService.get<
        Partial<UserProfile> & { localAvatarDataUrl?: string; localCoverDataUrl?: string }
      >(`${STORAGE_KEYS.PROFILE}:${me.id}`, {});
      const localUiSettings = storageService.get<{
        dateFormat?: UserSettings['dateFormat'];
        defaultHashtags?: string;
        defaultCta?: string;
        newMessages?: boolean;
        newComments?: boolean;
        automationTriggers?: boolean;
        weeklyDigest?: boolean;
      }>(`${STORAGE_KEYS.SETTINGS}:${me.id}`, {});

      const displayLang = toDisplayLanguageName(backendSettings.language || me.language);
      const tz = backendSettings.timezone || me.timezone || INDIA_TIME_ZONE;
      const avatarPreset = me.avatar_preset || localProfileOverrides.avatarPreset || '';
      const localAvatarDataUrl = localProfileOverrides.localAvatarDataUrl || '';
      const localCoverDataUrl = localProfileOverrides.localCoverDataUrl || '';

      set((state) => ({
        profile: {
          ...DEFAULT_PROFILE,
          ...localProfileOverrides,
          id: me.id,
          fullName: me.name,
          email: me.email,
          avatarPreset,
          avatarUrl: resolveAvatarUrl({
            backendAvatarUrl: me.avatar_url,
            avatarPreset,
            localAvatarDataUrl,
          }),
          coverTheme: me.cover_theme || localProfileOverrides.coverTheme || 'canopy',
          coverImageUrl: localCoverDataUrl,
          handle: me.handle ?? localProfileOverrides.handle ?? '',
          brandName: me.brand_name ?? localProfileOverrides.brandName ?? '',
          industry: me.industry ?? localProfileOverrides.industry ?? '',
          country: me.country ?? localProfileOverrides.country ?? 'India',
          city: me.city ?? localProfileOverrides.city ?? '',
          website: me.website ?? localProfileOverrides.website ?? '',
          brandDescription:
            me.brand_description ?? localProfileOverrides.brandDescription ?? '',
          phone: me.phone ?? localProfileOverrides.phone ?? '',
          timezone: tz,
          preferredLanguage: displayLang,
        },
        settings: {
          ...state.settings,
          timezone: tz,
          language: displayLang,
          dateFormat: localUiSettings.dateFormat ?? 'dd/MM/yyyy',
          notifications: {
            publishResults: Boolean(backendSettings.publish_failure_alerts),
            newMessages: localUiSettings.newMessages ?? false,
            newComments: localUiSettings.newComments ?? false,
            weeklyDigest: localUiSettings.weeklyDigest ?? false,
            automationTriggers: localUiSettings.automationTriggers ?? false,
          },
          aiPreferences: {
            ...state.settings.aiPreferences,
            brandVoice: toDisplayBrandVoice(backendSettings.default_ai_tone),
            defaultHashtags:
              localUiSettings.defaultHashtags ?? state.settings.aiPreferences.defaultHashtags,
            defaultCta: localUiSettings.defaultCta ?? state.settings.aiPreferences.defaultCta,
          },
          activeSessions: sessions.map(mapSessionInfoToUi),
        },
        backendSettings: {
          emailNotificationsEnabled: Boolean(backendSettings.email_notifications_enabled),
          tokenExpiryAlerts: Boolean(backendSettings.token_expiry_alerts),
          scheduledReminders: Boolean(backendSettings.scheduled_reminders),
        },
        loaded: true,
      }));
    } catch {
      // Caller handles session failures via apiClient
    }
  },

  refreshSessions: async () => {
    try {
      const sessions = await authService.listSessions();
      set((state) => ({
        settings: {
          ...state.settings,
          activeSessions: sessions.map(mapSessionInfoToUi),
        },
      }));
    } catch {
      // Ignore
    }
  },

  updateProfile: async (patch) => {
    const prev = get().profile;
    const next: UserProfile = { ...prev, ...patch };
    set({ profile: next });

    const uid = prev.id || next.id;
    const localStored = uid
      ? storageService.get<
          Partial<UserProfile> & { localAvatarDataUrl?: string; localCoverDataUrl?: string }
        >(`${STORAGE_KEYS.PROFILE}:${uid}`, {})
      : {};
    let nextLocalAvatarDataUrl = localStored.localAvatarDataUrl || '';
    let nextLocalCoverDataUrl = localStored.localCoverDataUrl || '';

    if (patch.avatarUrl !== undefined) {
      if (patch.avatarUrl === '') {
        nextLocalAvatarDataUrl = '';
      } else if (patch.avatarUrl.startsWith('data:image/jpeg') || patch.avatarUrl.startsWith('data:image/png') || patch.avatarUrl.startsWith('data:image/webp')) {
        nextLocalAvatarDataUrl = patch.avatarUrl;
      } else if (patch.avatarUrl.startsWith('https://')) {
        nextLocalAvatarDataUrl = '';
      }
    }
    if (patch.avatarPreset !== undefined && patch.avatarPreset !== '') {
      nextLocalAvatarDataUrl = '';
    }
    if (patch.coverImageUrl !== undefined) {
      nextLocalCoverDataUrl = patch.coverImageUrl;
    }

    if (uid) {
      storageService.set(`${STORAGE_KEYS.PROFILE}:${uid}`, {
        brandName: next.brandName,
        website: next.website,
        industry: next.industry,
        country: next.country,
        city: next.city,
        handle: next.handle,
        phone: next.phone,
        coverTheme: next.coverTheme,
        coverImageUrl: nextLocalCoverDataUrl,
        avatarPreset: next.avatarPreset,
        brandDescription: next.brandDescription,
        localAvatarDataUrl: nextLocalAvatarDataUrl,
        localCoverDataUrl: nextLocalCoverDataUrl,
      });
    }

    const backendPayload: {
      name?: string;
      avatar_url?: string;
      avatar_preset?: string;
      cover_theme?: string;
      handle?: string;
      brand_name?: string;
      industry?: string;
      country?: string;
      city?: string;
      website?: string;
      brand_description?: string;
      phone?: string;
    } = {};

    if (patch.fullName !== undefined && patch.fullName.trim().length >= 2) {
      backendPayload.name = patch.fullName.trim();
    }
    if (patch.avatarPreset !== undefined) {
      backendPayload.avatar_preset = patch.avatarPreset;
    }
    if (patch.coverTheme !== undefined) {
      backendPayload.cover_theme = patch.coverTheme;
    }
    if (patch.handle !== undefined) {
      backendPayload.handle = patch.handle.trim().replace(/^@+/, '');
    }
    if (patch.brandName !== undefined) {
      backendPayload.brand_name = patch.brandName.trim();
    }
    if (patch.industry !== undefined) {
      backendPayload.industry = patch.industry.trim();
    }
    if (patch.country !== undefined) {
      backendPayload.country = patch.country.trim();
    }
    if (patch.city !== undefined) {
      backendPayload.city = patch.city.trim();
    }
    if (patch.website !== undefined) {
      backendPayload.website = patch.website.trim();
    }
    if (patch.brandDescription !== undefined) {
      backendPayload.brand_description = patch.brandDescription.trim();
    }
    if (patch.phone !== undefined) {
      backendPayload.phone = patch.phone.trim();
    }
    if (patch.avatarUrl !== undefined) {
      if (patch.avatarUrl === '') {
        backendPayload.avatar_url = '';
      } else if (/^https:\/\//i.test(patch.avatarUrl) && patch.avatarUrl.length <= 500) {
        backendPayload.avatar_url = patch.avatarUrl;
      }
    }

    if (Object.keys(backendPayload).length > 0) {
      const updatedUser = await apiClient.patch<UserPublic>('/users/me', backendPayload);
      useAuthStore.getState().setUser(updatedUser);
      set((state) => ({
        profile: {
          ...state.profile,
          fullName: updatedUser.name,
          avatarPreset: updatedUser.avatar_preset || '',
          coverTheme: updatedUser.cover_theme || state.profile.coverTheme || 'canopy',
          coverImageUrl: nextLocalCoverDataUrl,
          handle: updatedUser.handle || '',
          brandName: updatedUser.brand_name || '',
          industry: updatedUser.industry || '',
          country: updatedUser.country || state.profile.country || 'India',
          city: updatedUser.city || '',
          website: updatedUser.website || '',
          brandDescription: updatedUser.brand_description || '',
          phone: updatedUser.phone || '',
          avatarUrl: resolveAvatarUrl({
            backendAvatarUrl: updatedUser.avatar_url,
            avatarPreset: updatedUser.avatar_preset,
            localAvatarDataUrl: nextLocalAvatarDataUrl,
          }),
        },
      }));
    }

    if (patch.preferredLanguage !== undefined) {
      const langCode = toBackendLanguageCode(patch.preferredLanguage);
      const updatedSettings = await apiClient.patch<UserSettingsOut>('/settings', {
        language: langCode,
      });
      set((state) => ({
        profile: {
          ...state.profile,
          preferredLanguage: toDisplayLanguageName(updatedSettings.language),
        },
        settings: {
          ...state.settings,
          language: toDisplayLanguageName(updatedSettings.language),
        },
      }));
    }
  },

  updateSettings: async (patch) => {
    const prev = get().settings;
    const prevExtra = get().backendSettings;
    const next: UserSettings = {
      ...prev,
      ...patch,
      notifications: {
        ...prev.notifications,
        ...(patch.notifications ?? {}),
      },
      aiPreferences: {
        ...prev.aiPreferences,
        ...(patch.aiPreferences ?? {}),
      },
    };
    const nextExtra: BackendExtraSettings = {
      ...prevExtra,
      ...(patch.backendExtra ?? {}),
    };
    set({ settings: next, backendSettings: nextExtra });

    const uid = get().profile.id;
    if (uid) {
      storageService.set(`${STORAGE_KEYS.SETTINGS}:${uid}`, {
        dateFormat: next.dateFormat,
        defaultHashtags: next.aiPreferences.defaultHashtags,
        defaultCta: next.aiPreferences.defaultCta,
        newMessages: next.notifications.newMessages,
        newComments: next.notifications.newComments,
        automationTriggers: next.notifications.automationTriggers,
        weeklyDigest: next.notifications.weeklyDigest,
      });
    }

    const backendPatch: Record<string, unknown> = {};
    if (patch.timezone !== undefined) backendPatch.timezone = patch.timezone;
    if (patch.language !== undefined) {
      backendPatch.language = toBackendLanguageCode(patch.language);
    }
    if (patch.aiPreferences?.brandVoice !== undefined) {
      backendPatch.default_ai_tone = toBackendAiTone(patch.aiPreferences.brandVoice);
    }
    if (patch.notifications?.publishResults !== undefined) {
      backendPatch.publish_failure_alerts = patch.notifications.publishResults;
    }
    if (patch.backendExtra?.emailNotificationsEnabled !== undefined) {
      backendPatch.email_notifications_enabled = patch.backendExtra.emailNotificationsEnabled;
    }
    if (patch.backendExtra?.tokenExpiryAlerts !== undefined) {
      backendPatch.token_expiry_alerts = patch.backendExtra.tokenExpiryAlerts;
    }
    if (patch.backendExtra?.scheduledReminders !== undefined) {
      backendPatch.scheduled_reminders = patch.backendExtra.scheduledReminders;
    }

    if (Object.keys(backendPatch).length > 0) {
      await apiClient.patch<UserSettingsOut>('/settings', backendPatch);
    }
  },

  changeDemoPlan: (planId, cycle) => {
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[0];
    const price = cycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
    const newInvoice: BillingInvoice = {
      id: `INV-${Date.now().toString().slice(-6)}`,
      date: new Date().toISOString().slice(0, 10),
      planName: `${plan.name} Plan`,
      cycle,
      amount: `$${price}.00`,
      status: 'Paid',
    };
    const nextPlanState: PlanState = {
      currentPlanId: planId,
      billingCycle: cycle,
      invoices: [newInvoice, ...get().planState.invoices],
    };
    storageService.set(STORAGE_KEYS.PLAN_STATE, nextPlanState);
    set({ planState: nextPlanState });
  },

  revokeOtherSession: async (sessionId) => {
    await authService.revokeSession(sessionId);
    set((state) => ({
      settings: {
        ...state.settings,
        activeSessions: state.settings.activeSessions.filter(
          (s) => s.id !== sessionId || s.current,
        ),
      },
    }));
  },

  reloadFromStorage: () => {
    set({
      planState: storageService.get<PlanState>(STORAGE_KEYS.PLAN_STATE, DEFAULT_PLAN_STATE),
    });
  },

  reset: () => {
    set({
      profile: DEFAULT_PROFILE,
      settings: DEFAULT_SETTINGS,
      backendSettings: {
        emailNotificationsEnabled: true,
        tokenExpiryAlerts: true,
        scheduledReminders: true,
      },
      loaded: false,
    });
  },
}));
