import type { SocialAccount, SocialPlatform } from '../types';
import type {
  BackendSocialPlatform,
  ProviderInfoOut,
  ProviderStatusSummaryMap,
  SocialAccountOut,
} from '../types/api';
import { apiClient } from './apiClient';

export function mapSocialAccountOutToUi(doc: SocialAccountOut): SocialAccount {
  const caps = doc.capabilities ?? {};
  const isConnected = doc.status === 'connected';
  return {
    id: doc.id,
    platform: doc.platform as SocialPlatform,
    accountName: doc.display_name || doc.username,
    username: doc.username,
    followers: 0,
    connected: isConnected,
    canPublish: Boolean(caps.can_publish ?? isConnected),
    canMessage: Boolean(caps.can_message),
    canManageComments: Boolean(caps.can_manage_comments),
    lastSyncedAt: doc.last_validated_at || doc.updated_at || null,
    statusLabel: isConnected
      ? 'Connected'
      : doc.status === 'cloud_api_configured'
        ? 'Cloud API Ready'
        : 'Not Connected',
    permissionsGranted: Array.isArray(doc.scopes) ? doc.scopes : [],
    accountType: doc.account_type,
    backendStatus: doc.status,
    profileImageUrl: doc.profile_image_url,
    tokenExpiresAt: doc.token_expires_at,
    lastError: doc.last_error,
    instagramCapabilities: doc.instagram_capabilities ?? null,
    accountCapabilities: doc.account_capabilities ?? null,
  };
}

export const accountService = {
  async getProviders(): Promise<ProviderInfoOut[]> {
    return apiClient.get<ProviderInfoOut[]>('/connections/providers');
  },

  async getStatusSummary(): Promise<ProviderStatusSummaryMap> {
    return apiClient.get<ProviderStatusSummaryMap>('/connections/status-summary');
  },

  async getAccounts(params?: {
    platform?: BackendSocialPlatform;
    status?: string;
  }): Promise<SocialAccount[]> {
    const docs = await apiClient.get<SocialAccountOut[]>('/connections', {
      params: {
        platform: params?.platform,
        status: params?.status,
      },
    });
    return docs.map(mapSocialAccountOutToUi);
  },

  async disconnectAccount(accountId: string): Promise<void> {
    await apiClient.delete(`/connections/${encodeURIComponent(accountId)}`);
  },

  async validateAccount(accountId: string): Promise<SocialAccount> {
    const doc = await apiClient.post<SocialAccountOut>(
      `/connections/${encodeURIComponent(accountId)}/validate`,
    );
    return mapSocialAccountOutToUi(doc);
  },

  async reconnectAccount(accountId: string): Promise<{ authorization_url: string; provider: string }> {
    return apiClient.post<{ authorization_url: string; provider: string }>(
      `/connections/${encodeURIComponent(accountId)}/reconnect`,
    );
  },
};
