import { useCallback, useState, type RefObject } from 'react';
import { PLATFORM_CATALOG } from '../data/platformCatalog';
import { getApiErrorMessage } from '../services/apiClient';
import { PLATFORM_CONNECTION_SERVICES } from '../services/connections';
import { useToastStore } from '../store/toastStore';
import type { SocialPlatform } from '../types';
import type { BackendSocialPlatform } from '../types/api';
import { launchSocialOAuthPopup } from '../utils/oauthPopup';

interface UseSocialAccountActionsOptions {
  platform?: SocialPlatform | null;
  onRefreshAccounts: () => Promise<void>;
  onError: (message: string | null) => void;
  onInfo?: (message: string | null) => void;
  cleanupPopupWatcherRef: RefObject<(() => void) | null>;
}

/** Shared validate, OAuth reconnect, and disconnect handlers for social accounts. */
export function useSocialAccountActions({
  platform = null,
  onRefreshAccounts,
  onError,
  onInfo,
  cleanupPopupWatcherRef,
}: UseSocialAccountActionsOptions) {
  const addToast = useToastStore((s) => s.addToast);
  const [busyAccountId, setBusyAccountId] = useState<string | null>(null);

  const handleValidate = async (accountId: string, accountPlatform?: SocialPlatform) => {
    const targetPlatform = accountPlatform ?? platform;
    if (!targetPlatform) return;
    setBusyAccountId(accountId);
    onError(null);
    try {
      await PLATFORM_CONNECTION_SERVICES[targetPlatform].validate(accountId);
      await onRefreshAccounts();
      addToast({ title: 'Connection validated', variant: 'success' });
    } catch (err) {
      onError(getApiErrorMessage(err, 'Unable to validate connection.'));
    } finally {
      setBusyAccountId(null);
    }
  };

  const handleReconnect = async (
    accountId: string,
    accountPlatform?: SocialPlatform,
    returnToPath?: string,
  ) => {
    const targetPlatform = accountPlatform ?? platform;
    if (!targetPlatform) return;
    const label = PLATFORM_CATALOG[targetPlatform]?.label ?? targetPlatform;

    setBusyAccountId(accountId);
    onError(null);
    onInfo?.(null);
    cleanupPopupWatcherRef.current?.();

    const fallbackReturnPath =
      returnToPath ??
      (typeof window !== 'undefined' && window.location.pathname.startsWith('/app/history/insights/')
        ? `${window.location.pathname}${window.location.search}`
        : null);
    if (fallbackReturnPath) {
      try {
        window.sessionStorage.setItem('socialsphere:oauth-return-to', fallbackReturnPath);
      } catch {
        // Ignore storage errors
      }
    }

    await launchSocialOAuthPopup({
      provider: targetPlatform as BackendSocialPlatform,
      providerLabel: label,
      windowName: `socialsphere-${targetPlatform}-reconnect`,
      fetchAuthorizationUrl: async () => {
        try {
          const res = await PLATFORM_CONNECTION_SERVICES[targetPlatform].reconnect(
            accountId,
            '/connections/callback',
            true,
          );
          return { ok: true, authorizationUrl: res.authorization_url };
        } catch (err) {
          return {
            ok: false,
            reason: getApiErrorMessage(err, 'Unable to start reconnect flow.'),
          };
        }
      },
      onPopupOpened: (stopWatcher) => {
        cleanupPopupWatcherRef.current = stopWatcher;
      },
      onError: (reason) => {
        setBusyAccountId(null);
        onError(reason);
      },
      onPopupClosedWithoutResult: () => {
        setBusyAccountId(null);
        void onRefreshAccounts();
      },
    });
  };

  const handleDisconnect = async (accountId: string, accountPlatform?: SocialPlatform) => {
    const targetPlatform = accountPlatform ?? platform;
    if (!targetPlatform) return;
    const label = PLATFORM_CATALOG[targetPlatform]?.label ?? targetPlatform;

    setBusyAccountId(accountId);
    onError(null);
    try {
      await PLATFORM_CONNECTION_SERVICES[targetPlatform].disconnect(accountId);
      await onRefreshAccounts();
      addToast({ title: `${label} account disconnected`, variant: 'info' });
    } catch (err) {
      onError(getApiErrorMessage(err, 'Unable to disconnect account.'));
    } finally {
      setBusyAccountId(null);
    }
  };

  const clearBusy = useCallback(() => {
    setBusyAccountId(null);
  }, []);

  return { busyAccountId, clearBusy, handleValidate, handleReconnect, handleDisconnect };
}
