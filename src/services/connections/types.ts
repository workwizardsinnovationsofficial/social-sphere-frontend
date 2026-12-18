import type { PlatformCatalogEntry } from '../../data/platformCatalog';
import type { SocialAccount, SocialPlatform } from '../../types';
import type {
  AvailableAccountCandidate,
  BackendSocialPlatform,
  ProviderStatusDetail,
  SocialAccountOut,
} from '../../types/api';

export type ConnectionStatus = 'not_connected' | 'pending' | 'connected' | 'error' | 'unsupported';

export interface ConnectionStatusResult {
  status: ConnectionStatus;
  configured: boolean;
  availabilityStatus: string;
  reason?: string | null;
  accounts: SocialAccount[];
  accountName?: string;
  username?: string;
  lastSyncedAt?: string | null;
}

export type AuthorizationStartResult =
  | { status: 'redirect_ready'; authorizationUrl: string; redirectUri: string }
  | { status: 'unavailable'; reason: string };

export interface SocialConnectionService {
  readonly platform: SocialPlatform;
  readonly catalog: PlatformCatalogEntry;
  beginAuthorization(
    redirectPath?: string,
    redirectToFrontend?: boolean,
  ): Promise<AuthorizationStartResult>;
  getStatus(): Promise<ConnectionStatusResult>;
  getAvailableAccounts(selectionToken: string): Promise<AvailableAccountCandidate[]>;
  selectAccounts(
    selectionToken: string,
    platformAccountIds: string[],
  ): Promise<SocialAccountOut[]>;
  disconnect(accountId: string): Promise<void>;
  validate(accountId: string): Promise<SocialAccountOut>;
  reconnect(
    accountId: string,
    redirectPath?: string,
    redirectToFrontend?: boolean,
  ): Promise<{ authorization_url: string; provider: string }>;
  testProvider?(): Promise<{ provider: BackendSocialPlatform; all_valid: boolean; checked_count: number }>;
  getRawStatus?(): Promise<ProviderStatusDetail>;
}
