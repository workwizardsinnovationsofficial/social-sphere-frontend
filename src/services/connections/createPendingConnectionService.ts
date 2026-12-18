import { PLATFORM_CATALOG } from '../../data/platformCatalog';
import type { SocialPlatform } from '../../types';
import type {
  AuthorizationStartResult,
  ConnectionStatusResult,
  SocialConnectionService,
} from './types';

export const BACKEND_PENDING_MESSAGE = 'Backend integration pending';

export function createPendingConnectionService(platform: SocialPlatform): SocialConnectionService {
  return {
    platform,
    catalog: PLATFORM_CATALOG[platform],

    async beginAuthorization(): Promise<AuthorizationStartResult> {
      return { status: 'unavailable', reason: BACKEND_PENDING_MESSAGE };
    },

    async getStatus(): Promise<ConnectionStatusResult> {
      return {
        status: 'not_connected',
        configured: false,
        availabilityStatus: 'pending',
        accounts: [],
      };
    },

    async getAvailableAccounts() {
      return [];
    },

    async selectAccounts() {
      return [];
    },

    async disconnect(): Promise<void> {
      // No-op while pending
    },

    async validate() {
      throw new Error(BACKEND_PENDING_MESSAGE);
    },

    async reconnect() {
      throw new Error(BACKEND_PENDING_MESSAGE);
    },
  };
}
