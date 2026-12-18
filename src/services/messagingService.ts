import type { AutomationActivity, AutomationRule, Conversation, Message } from '../types';
import { STORAGE_KEYS, storageService } from './storageService';

export const messagingService = {
  getConversations(): Conversation[] {
    // Backend does not yet expose DM inbox endpoints.
    return [];
  },

  saveConversations(conversations: Conversation[]): Conversation[] {
    storageService.set(STORAGE_KEYS.CONVERSATIONS, conversations);
    return conversations;
  },

  getRules(): AutomationRule[] {
    return [];
  },

  saveRules(rules: AutomationRule[]): AutomationRule[] {
    storageService.set(STORAGE_KEYS.AUTOMATION_RULES, rules);
    return rules;
  },

  getActivity(): AutomationActivity[] {
    return [];
  },

  saveActivity(activity: AutomationActivity[]): AutomationActivity[] {
    storageService.set(STORAGE_KEYS.AUTOMATION_ACTIVITY, activity);
    return activity;
  },

  sendReply(
    conversations: Conversation[],
    conversationId: string,
    text: string,
    agentName: string,
  ): Conversation[] {
    const now = new Date().toISOString();
    const msg: Message = {
      id: `msg-${Date.now()}`,
      conversationId,
      sender: 'agent',
      senderName: `${agentName} (Demo)`,
      content: text.trim(),
      timestamp: now,
      isDemo: true,
    };

    const updated = conversations.map((c) =>
      c.id === conversationId
        ? {
            ...c,
            unreadCount: 0,
            lastMessageAt: now,
            messages: [...c.messages, msg],
          }
        : c,
    );
    return this.saveConversations(updated);
  },

  markReadState(conversations: Conversation[], conversationId: string, unread: boolean): Conversation[] {
    const updated = conversations.map((c) =>
      c.id === conversationId ? { ...c, unreadCount: unread ? Math.max(1, c.unreadCount) : 0 } : c,
    );
    return this.saveConversations(updated);
  },

  toggleArchive(conversations: Conversation[], conversationId: string): Conversation[] {
    const updated = conversations.map((c) =>
      c.id === conversationId ? { ...c, isArchived: !c.isArchived } : c,
    );
    return this.saveConversations(updated);
  },

  assignConversation(
    conversations: Conversation[],
    conversationId: string,
    assignee: string | null,
  ): Conversation[] {
    const updated = conversations.map((c) =>
      c.id === conversationId ? { ...c, assignedTo: assignee } : c,
    );
    return this.saveConversations(updated);
  },

  simulateKeywordTrigger(
    conversations: Conversation[],
    rules: AutomationRule[],
    activity: AutomationActivity[],
    conversationId: string,
    incomingText: string,
  ): {
    conversations: Conversation[];
    rules: AutomationRule[];
    activity: AutomationActivity[];
    matchedRule: AutomationRule | null;
  } {
    const target = conversations.find((c) => c.id === conversationId);
    if (!target) {
      return { conversations, rules, activity, matchedRule: null };
    }

    const now = new Date().toISOString();
    const customerMsg: Message = {
      id: `msg-sim-${Date.now()}`,
      conversationId,
      sender: 'customer',
      senderName: target.customerName,
      content: incomingText.trim(),
      timestamp: now,
      isDemo: true,
    };

    const lower = incomingText.toLowerCase();
    const matchedRule =
      rules.find(
        (r) =>
          r.enabled &&
          (r.platform === 'all' || r.platform === target.platform) &&
          lower.includes(r.keyword.toLowerCase()),
      ) || null;

    const newMessages: Message[] = [customerMsg];
    let nextRules = rules;
    let nextActivity = activity;

    if (matchedRule) {
      const autoMsg: Message = {
        id: `msg-auto-${Date.now() + 1}`,
        conversationId,
        sender: 'automation',
        senderName: `Keyword Rule: "${matchedRule.keyword}"`,
        content: `[Demo Auto-Reply] ${matchedRule.suggestedResponse}`,
        timestamp: new Date(Date.now() + 500).toISOString(),
        isDemo: true,
      };
      newMessages.push(autoMsg);

      nextRules = this.saveRules(
        rules.map((r) =>
          r.id === matchedRule.id ? { ...r, triggerCount: r.triggerCount + 1, updatedAt: now } : r,
        ),
      );

      const newLog: AutomationActivity = {
        id: `act-${Date.now()}`,
        ruleId: matchedRule.id,
        ruleName: matchedRule.name,
        conversationId: target.id,
        customerName: target.customerName,
        platform: target.platform,
        matchedKeyword: matchedRule.keyword,
        responseSent: matchedRule.suggestedResponse,
        triggeredAt: now,
      };
      nextActivity = this.saveActivity([newLog, ...activity]);
    }

    const nextConversations = this.saveConversations(
      conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              unreadCount: matchedRule ? c.unreadCount : c.unreadCount + 1,
              lastMessageAt: now,
              messages: [...c.messages, ...newMessages],
            }
          : c,
      ),
    );

    return {
      conversations: nextConversations,
      rules: nextRules,
      activity: nextActivity,
      matchedRule,
    };
  },
};
