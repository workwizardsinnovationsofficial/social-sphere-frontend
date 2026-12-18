import { create } from 'zustand';
import { commentService } from '../services/commentService';
import { messagingService } from '../services/messagingService';
import type { AutomationActivity, AutomationRule, Comment, Conversation } from '../types';

interface InboxState {
  conversations: Conversation[];
  rules: AutomationRule[];
  activity: AutomationActivity[];
  comments: Comment[];
  sendReply: (conversationId: string, text: string, agentName: string) => void;
  markReadState: (conversationId: string, unread: boolean) => void;
  toggleArchive: (conversationId: string) => void;
  assignConversation: (conversationId: string, assignee: string | null) => void;
  addRule: (rule: Omit<AutomationRule, 'id' | 'triggerCount' | 'updatedAt'>) => void;
  updateRule: (ruleId: string, patch: Partial<AutomationRule>) => void;
  deleteRule: (ruleId: string) => void;
  simulateKeywordTrigger: (
    conversationId: string,
    incomingText: string,
  ) => AutomationRule | null;
  replyToComment: (commentId: string, text: string, authorName: string) => void;
  toggleCommentRead: (commentId: string, forceState?: boolean) => void;
  assignComment: (commentId: string, assignee: string | null) => void;
  reloadInbox: () => void;
}

export const useInboxStore = create<InboxState>((set, get) => ({
  conversations: messagingService.getConversations(),
  rules: messagingService.getRules(),
  activity: messagingService.getActivity(),
  comments: commentService.getComments(),

  sendReply: (conversationId, text, agentName) => {
    const next = messagingService.sendReply(get().conversations, conversationId, text, agentName);
    set({ conversations: next });
  },

  markReadState: (conversationId, unread) => {
    const next = messagingService.markReadState(get().conversations, conversationId, unread);
    set({ conversations: next });
  },

  toggleArchive: (conversationId) => {
    const next = messagingService.toggleArchive(get().conversations, conversationId);
    set({ conversations: next });
  },

  assignConversation: (conversationId, assignee) => {
    const next = messagingService.assignConversation(get().conversations, conversationId, assignee);
    set({ conversations: next });
  },

  addRule: (rule) => {
    const newRule: AutomationRule = {
      ...rule,
      id: `rule-${Date.now()}`,
      triggerCount: 0,
      updatedAt: new Date().toISOString(),
    };
    const next = messagingService.saveRules([newRule, ...get().rules]);
    set({ rules: next });
  },

  updateRule: (ruleId, patch) => {
    const next = messagingService.saveRules(
      get().rules.map((r) =>
        r.id === ruleId ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r,
      ),
    );
    set({ rules: next });
  },

  deleteRule: (ruleId) => {
    const next = messagingService.saveRules(get().rules.filter((r) => r.id !== ruleId));
    set({ rules: next });
  },

  simulateKeywordTrigger: (conversationId, incomingText) => {
    const res = messagingService.simulateKeywordTrigger(
      get().conversations,
      get().rules,
      get().activity,
      conversationId,
      incomingText,
    );
    set({
      conversations: res.conversations,
      rules: res.rules,
      activity: res.activity,
    });
    return res.matchedRule;
  },

  replyToComment: (commentId, text, authorName) => {
    const next = commentService.replyToComment(get().comments, commentId, text, authorName);
    set({ comments: next });
  },

  toggleCommentRead: (commentId, forceState) => {
    const next = commentService.toggleRead(get().comments, commentId, forceState);
    set({ comments: next });
  },

  assignComment: (commentId, assignee) => {
    const next = commentService.assignComment(get().comments, commentId, assignee);
    set({ comments: next });
  },

  reloadInbox: () => {
    set({
      conversations: messagingService.getConversations(),
      rules: messagingService.getRules(),
      activity: messagingService.getActivity(),
      comments: commentService.getComments(),
    });
  },
}));
