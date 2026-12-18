import { apiClient } from '../apiClient';
import type { SocialAccountOut } from '../../types/api';
import { createOAuthConnectionService } from './createOAuthConnectionService';

const basePinterest = createOAuthConnectionService('pinterest');

export interface PinterestBoard {
  id: string;
  name: string;
  description?: string;
  privacy?: string;
}

export interface PinterestBoardSection {
  id: string;
  name: string;
}

export const pinterestConnectionService = {
  ...basePinterest,

  async getBoards(accountId: string): Promise<PinterestBoard[]> {
    return apiClient.get<PinterestBoard[]>('/pinterest/boards', {
      params: { account_id: accountId },
    });
  },

  async getBoardSections(accountId: string, boardId: string): Promise<PinterestBoardSection[]> {
    return apiClient.get<PinterestBoardSection[]>(
      `/pinterest/boards/${encodeURIComponent(boardId)}/sections`,
      { params: { account_id: accountId } },
    );
  },

  async createBoard(
    accountId: string,
    payload: { name: string; description?: string; privacy?: 'PUBLIC' | 'PROTECTED' | 'SECRET' },
  ): Promise<PinterestBoard> {
    return apiClient.post<PinterestBoard>('/pinterest/boards', payload, {
      params: { account_id: accountId },
    });
  },

  async selectDefaultBoard(accountId: string, boardId: string): Promise<SocialAccountOut> {
    return apiClient.post<SocialAccountOut>('/connections/pinterest/select-account', {
      account_id: accountId,
      board_id: boardId,
    });
  },
};
