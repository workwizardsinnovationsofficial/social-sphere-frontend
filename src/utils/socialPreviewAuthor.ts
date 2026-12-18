import { PLATFORM_LABELS } from '../components/ui/PlatformIcon';
import type { PublishablePlatform, SocialAccount } from '../types';

export interface SocialPreviewAuthor {
  authorName: string;
  authorHandle: string;
  authorAvatarUrl: string | null;
  isConnected: boolean;
  account: SocialAccount | null;
}

export function formatSocialAccountAuthor(
  account: SocialAccount,
  platform: PublishablePlatform,
): SocialPreviewAuthor {
  const rawName = (account.accountName || account.username || PLATFORM_LABELS[platform]).trim();
  const rawUser = (account.username || rawName).trim();
  const authorHandle = rawUser.startsWith('@')
    ? rawUser
    : `@${rawUser.replace(/\s+/g, '').toLowerCase()}`;

  return {
    authorName: rawName,
    authorHandle,
    authorAvatarUrl: account.profileImageUrl ?? null,
    isConnected: account.connected,
    account,
  };
}

/**
 * Returns all connected accounts for a platform, putting publish-eligible accounts first.
 */
export function listConnectedAccountsForPlatform(
  accounts: SocialAccount[],
  platform: PublishablePlatform,
): SocialAccount[] {
  return accounts
    .filter((a) => a.connected && a.platform === platform)
    .sort((a, b) => Number(b.canPublish) - Number(a.canPublish));
}

/**
 * Returns all publish-eligible connected accounts for a platform (multiple accounts supported).
 */
export function listPublishableAccountsForPlatform(
  accounts: SocialAccount[],
  platform: PublishablePlatform,
): SocialAccount[] {
  return accounts.filter((a) => a.connected && a.canPublish && a.platform === platform);
}

/**
 * Resolves the author card details for either a specific `preferredAccountId` or the first
 * publishable/connected account on the given platform.
 */
export function resolveSocialPreviewAuthor(
  accounts: SocialAccount[],
  platform: PublishablePlatform,
  preferredAccountId?: string | null,
): SocialPreviewAuthor {
  const matching = listConnectedAccountsForPlatform(accounts, platform);
  const account =
    (preferredAccountId ? matching.find((a) => a.id === preferredAccountId) : undefined) ??
    matching[0] ??
    null;

  if (account) {
    return formatSocialAccountAuthor(account, platform);
  }

  return {
    authorName: PLATFORM_LABELS[platform],
    authorHandle: `@${platform}`,
    authorAvatarUrl: null,
    isConnected: false,
    account: null,
  };
}
