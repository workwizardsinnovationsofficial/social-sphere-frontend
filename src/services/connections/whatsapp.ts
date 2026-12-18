import type { SocialAccountOut } from '../../types/api';
import { apiClient } from '../apiClient';
import { createOAuthConnectionService } from './createOAuthConnectionService';

const baseWhatsApp = createOAuthConnectionService('whatsapp');

export const whatsappConnectionService = {
  ...baseWhatsApp,

  async connectCloudApi(payload: {
    phone_number_id: string;
    waba_id?: string | null;
    access_token: string;
  }): Promise<SocialAccountOut> {
    return apiClient.post<SocialAccountOut>('/connections/whatsapp/connect', {
      phone_number_id: payload.phone_number_id.trim(),
      waba_id: payload.waba_id?.trim() || null,
      access_token: payload.access_token.trim(),
    });
  },

  async listTemplates(accountId?: string | null): Promise<{
    supported: boolean;
    waba_id?: string | null;
    reason?: string | null;
    templates: Array<{
      id: string;
      name: string;
      status: string;
      language: string;
      category?: string;
      components?: unknown[];
    }>;
  }> {
    return apiClient.get('/connections/whatsapp/templates', {
      params: accountId ? { account_id: accountId } : undefined,
    });
  },
};
