import { apiClient } from '../apiClient';
import { createOAuthConnectionService } from './createOAuthConnectionService';

const baseX = createOAuthConnectionService('x');

export const xConnectionService = {
  ...baseX,
  async getXStatus() {
    return apiClient.get<{
      platform: 'x';
      oauth_flow: string;
      configured: boolean;
      availability_status: string;
      redirect_uri: string;
      connected_accounts: unknown[];
    }>('/x/status');
  },
};
