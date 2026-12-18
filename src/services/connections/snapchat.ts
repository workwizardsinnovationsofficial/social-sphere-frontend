import { PLATFORM_CATALOG } from '../../data/platformCatalog';
import type { SocialConnectionService } from './types';

const SNAPCHAT_UNSUPPORTED_MSG = 'Snapchat integration is not supported by the backend API.';

export const snapchatConnectionService: SocialConnectionService = {
  platform: 'snapchat',
  catalog: PLATFORM_CATALOG.snapchat,

  async beginAuthorization() {
    return { status: 'unavailable', reason: SNAPCHAT_UNSUPPORTED_MSG };
  },

  async getStatus() {
    return {
      status: 'unsupported',
      configured: false,
      availabilityStatus: 'unsupported',
      reason: SNAPCHAT_UNSUPPORTED_MSG,
      accounts: [],
    };
  },

  async getAvailableAccounts() {
    return [];
  },

  async selectAccounts() {
    return [];
  },

  async disconnect() {
    throw new Error(SNAPCHAT_UNSUPPORTED_MSG);
  },

  async validate() {
    throw new Error(SNAPCHAT_UNSUPPORTED_MSG);
  },

  async reconnect() {
    throw new Error(SNAPCHAT_UNSUPPORTED_MSG);
  },
};
