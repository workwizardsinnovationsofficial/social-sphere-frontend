import type { Comment } from '../types';
import { STORAGE_KEYS, storageService } from './storageService';

export const commentService = {
  getComments(): Comment[] {
    // Backend does not yet expose comment moderation endpoints.
    return [];
  },

  saveComments(comments: Comment[]): Comment[] {
    storageService.set(STORAGE_KEYS.COMMENTS, comments);
    return comments;
  },

  replyToComment(comments: Comment[], commentId: string, replyText: string, authorName: string): Comment[] {
    const now = new Date().toISOString();
    const updated = comments.map((c) =>
      c.id === commentId
        ? {
            ...c,
            isRead: true,
            status: 'replied' as const,
            replies: [
              ...c.replies,
              {
                id: `rep-${Date.now()}`,
                author: `${authorName} (Demo)`,
                content: replyText.trim(),
                createdAt: now,
                isDemo: true as const,
              },
            ],
          }
        : c,
    );
    return this.saveComments(updated);
  },

  toggleRead(comments: Comment[], commentId: string, forceState?: boolean): Comment[] {
    const updated = comments.map((c) =>
      c.id === commentId ? { ...c, isRead: forceState !== undefined ? forceState : !c.isRead } : c,
    );
    return this.saveComments(updated);
  },

  assignComment(comments: Comment[], commentId: string, assignee: string | null): Comment[] {
    const updated = comments.map((c) => (c.id === commentId ? { ...c, assignedTo: assignee } : c));
    return this.saveComments(updated);
  },
};
