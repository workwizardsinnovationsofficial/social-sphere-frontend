import { create } from 'zustand';
import { accountService } from '../services/accountService';
import type { SocialAccount } from '../types';
import type { ProviderInfoOut, ProviderStatusSummaryMap } from '../types/api';
import { useAuthStore } from './authStore';

export type AccountCapabilityKey = 'canPublish' | 'canMessage' | 'canManageComments';

interface AccountState {
  accounts: SocialAccount[];
  providers: ProviderInfoOut[];
  statusSummary: ProviderStatusSummaryMap;
  loading: boolean;
  loadProvidersAndSummary: () => Promise<void>;
  loadAccounts: () => Promise<void>;
  syncAll: () => Promise<void>;
  resetAccounts: () => void;
  disconnectAccount: (id: string) => Promise<void>;
  validateAccount: (id: string) => Promise<SocialAccount>;
  reconnectAccount: (id: string) => Promise<{ authorization_url: string; provider: string }>;
  setAccountCapability: (id: string, key: AccountCapabilityKey, value: boolean) => void;
}

export const useAccountStore = create<AccountState>((set) => ({
  accounts: [],
  providers: [],
  statusSummary: {},
  loading: false,

  loadProvidersAndSummary: async () => {
    try {
      const [providers, statusSummary] = await Promise.all([
        accountService.getProviders(),
        accountService.getStatusSummary(),
      ]);
      set({ providers, statusSummary });
    } catch {
      // Errors handled via callers/apiClient
    }
  },

  loadAccounts: async () => {
    const isVerified = useAuthStore.getState().session?.isVerified;
    if (!isVerified) {
      set({ accounts: [] });
      return;
    }
    set({ loading: true });
    try {
      const accounts = await accountService.getAccounts();
      set({ accounts, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  syncAll: async () => {
    const isVerified = useAuthStore.getState().session?.isVerified;
    set({ loading: true });
    try {
      const [providers, statusSummary, accounts] = await Promise.all([
        accountService.getProviders().catch(() => [] as ProviderInfoOut[]),
        accountService.getStatusSummary().catch(() => ({} as ProviderStatusSummaryMap)),
        isVerified ? accountService.getAccounts().catch(() => [] as SocialAccount[]) : Promise.resolve([]),
      ]);
      set({
        providers,
        statusSummary,
        accounts,
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },

  resetAccounts: () => set({ accounts: [], providers: [], statusSummary: {}, loading: false }),

  disconnectAccount: async (id) => {
    await accountService.disconnectAccount(id);
    set((state) => ({
      accounts: state.accounts.filter((account) => account.id !== id),
    }));
  },

  validateAccount: async (id) => {
    const updated = await accountService.validateAccount(id);
    set((state) => ({
      accounts: state.accounts.map((acc) => (acc.id === id ? updated : acc)),
    }));
    return updated;
  },

  reconnectAccount: async (id) => {
    return accountService.reconnectAccount(id);
  },

  setAccountCapability: (id, key, value) =>
    set((state) => ({
      accounts: state.accounts.map((account) =>
        account.id === id ? { ...account, [key]: value } : account,
      ),
    })),
}));
