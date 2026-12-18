import type { SocialAccountOut, TelegramChallengeOut } from '../../types/api';
import { apiClient } from '../apiClient';
import { createOAuthConnectionService } from './createOAuthConnectionService';

const baseTelegram = createOAuthConnectionService('telegram');

export const telegramConnectionService = {
  ...baseTelegram,

  async beginAuthorization() {
    return {
      status: 'unavailable' as const,
      reason: 'Telegram uses bot admin verification rather than OAuth redirects.',
    };
  },

  async requestChallenge(chatId: string): Promise<TelegramChallengeOut> {
    return apiClient.post<TelegramChallengeOut>('/connections/telegram/challenge', {
      chat_id: chatId.trim(),
    });
  },

  async connectWithChallenge(
    chatId: string,
    verificationCode: string,
  ): Promise<SocialAccountOut> {
    return apiClient.post<SocialAccountOut>('/connections/telegram/connect', {
      chat_id: chatId.trim(),
      verification_code: verificationCode.trim(),
    });
  },
};
