import { PLATFORM_CATALOG } from '../../data/platformCatalog';
import type {
  AvailableAccountCandidate,
  BackendSocialPlatform,
  ProviderStatusDetail,
  SocialAccountOut,
} from '../../types/api';
import { mapSocialAccountOutToUi } from '../accountService';
import { apiClient, getApiErrorMessage } from '../apiClient';
import type {
  AuthorizationStartResult,
  ConnectionStatusResult,
  SocialConnectionService,
} from './types';

export const BACKEND_PENDING_MESSAGE = 'Provider setup pending in backend';

export function createOAuthConnectionService(
  provider: BackendSocialPlatform,
): SocialConnectionService {
  return {
    platform: provider,
    catalog: PLATFORM_CATALOG[provider],

    async beginAuthorization(
      redirectPath = '/connections/callback',
      redirectToFrontend = true,
    ): Promise<AuthorizationStartResult> {
      try {
        const res = await apiClient.post<{
          authorization_url: string;
          provider: string;
          redirect_uri?: string;
        }>(`/connections/${provider}/authorize`, {
          redirect_path: redirectPath,
          redirect_to_frontend: redirectToFrontend,
        });
        return {
          status: 'redirect_ready',
          authorizationUrl: res.authorization_url,
          redirectUri: res.redirect_uri ?? '',
        };
      } catch (err) {
        return {
          status: 'unavailable',
          reason: getApiErrorMessage(err, `${PLATFORM_CATALOG[provider].label} is not configured.`),
        };
      }
    },

    async getRawStatus(): Promise<ProviderStatusDetail> {
      return apiClient.get<ProviderStatusDetail>(`/connections/${provider}/status`);
    },

    async getStatus(): Promise<ConnectionStatusResult> {
      try {
        const raw = await apiClient.get<ProviderStatusDetail>(`/connections/${provider}/status`);
        const accounts = raw.accounts.map(mapSocialAccountOutToUi);
        const first = accounts[0];
        return {
          status: raw.connected ? 'connected' : 'not_connected',
          configured: raw.configured,
          availabilityStatus: raw.availability_status,
          reason: raw.reason,
          accounts,
          accountName: first?.accountName,
          username: first?.username,
          lastSyncedAt: first?.lastSyncedAt,
        };
      } catch (err) {
        return {
          status: 'error',
          configured: false,
          availabilityStatus: 'error',
          reason: getApiErrorMessage(err),
          accounts: [],
        };
      }
    },

    async getAvailableAccounts(selectionToken: string): Promise<AvailableAccountCandidate[]> {
      return apiClient.get<AvailableAccountCandidate[]>(
        `/connections/${provider}/available-accounts`,
        { params: { selection_token: selectionToken } },
      );
    },

    async selectAccounts(
      selectionToken: string,
      platformAccountIds: string[],
    ): Promise<SocialAccountOut[]> {
      return apiClient.post<SocialAccountOut[]>(`/connections/${provider}/select-accounts`, {
        selection_token: selectionToken,
        platform_account_ids: platformAccountIds,
      });
    },

    async disconnect(accountId: string): Promise<void> {
      await apiClient.delete(`/connections/${encodeURIComponent(accountId)}`);
    },

    async validate(accountId: string): Promise<SocialAccountOut> {
      return apiClient.post<SocialAccountOut>(
        `/connections/${encodeURIComponent(accountId)}/validate`,
      );
    },

    async reconnect(
      accountId: string,
      redirectPath = '/connections/callback',
      redirectToFrontend = true,
    ): Promise<{ authorization_url: string; provider: string }> {
      return apiClient.post<{ authorization_url: string; provider: string }>(
        `/connections/${encodeURIComponent(accountId)}/reconnect`,
        {
          redirect_path: redirectPath,
          redirect_to_frontend: redirectToFrontend,
        },
      );
    },

    async testProvider() {
      return apiClient.post<{
        provider: BackendSocialPlatform;
        all_valid: boolean;
        checked_count: number;
      }>(`/connections/${provider}/test`);
    },
  };
}
