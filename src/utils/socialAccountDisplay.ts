import { PLATFORM_CATALOG } from '../data/platformCatalog';
import type { SocialAccount, SocialPlatform } from '../types';

export interface SocialAccountDisplayMeta {
  platformLabel: string;
  displayHandle: string;
  showHandle: boolean;
  initials: string;
  accountTypeLabel: string;
}

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  instagram_business: 'Instagram Business',
  instagram_creator: 'Instagram Creator',
  facebook_page: 'Facebook Page',
  youtube_channel: 'YouTube Channel',
  x_account: 'X Account',
  pinterest_account: 'Pinterest Account',
  telegram_chat: 'Telegram Channel / Group',
  whatsapp_business: 'WhatsApp Business',
  linkedin_page: 'LinkedIn Page',
};

export function formatAccountTypeLabel(accountType?: string | null, platform?: SocialPlatform): string {
  if (!accountType) {
    return platform ? PLATFORM_CATALOG[platform].label : 'Social Account';
  }
  const normalized = accountType.trim().toLowerCase();
  if (ACCOUNT_TYPE_LABELS[normalized]) {
    return ACCOUNT_TYPE_LABELS[normalized];
  }
  return normalized
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatSocialAccountMeta(
  account: Pick<SocialAccount, 'accountName' | 'username' | 'platform' | 'accountType'>,
): SocialAccountDisplayMeta {
  const platformLabel = PLATFORM_CATALOG[account.platform]?.label ?? account.platform;
  const rawUsername = (account.username || '').trim();
  const cleanHandle = rawUsername.replace(/^@+/, '');
  const displayHandle = cleanHandle ? `@${cleanHandle}` : '';
  const showHandle =
    Boolean(displayHandle) &&
    cleanHandle.toLowerCase() !== (account.accountName || '').trim().toLowerCase();
  const initials = (account.accountName || cleanHandle || platformLabel)
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return {
    platformLabel,
    displayHandle,
    showHandle,
    initials,
    accountTypeLabel: formatAccountTypeLabel(account.accountType, account.platform),
  };
}
