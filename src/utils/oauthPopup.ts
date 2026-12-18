import type { BackendSocialPlatform } from '../types/api';

const OAUTH_POPUP_WIDTH = 400;
const OAUTH_POPUP_HEIGHT = 480;

export const SOCIAL_CONNECT_SYNC_CHANNEL = 'socialsphere-connections';
export const SOCIAL_CONNECT_STORAGE_KEY = 'socialsphere:social-oauth-sync';

export interface SocialConnectSyncPayload {
  provider: string;
  ok: boolean;
  selectionRequired?: boolean;
  selectionToken?: string | null;
  error?: string;
  at: number;
}

export function getTopOAuthPopupFeatures(): string {
  const width = OAUTH_POPUP_WIDTH;
  const height = OAUTH_POPUP_HEIGHT;
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(16, Math.round(window.screenY + 24));
  return `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;
}

export function getCenteredOAuthPopupFeatures(): string {
  const width = Math.min(820, Math.max(540, Math.round(window.outerWidth * 0.62)));
  const height = Math.min(680, Math.max(560, Math.round(window.outerHeight * 0.78)));
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(24, Math.round(window.screenY + (window.outerHeight - height) / 2));
  return `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;
}

export function openTopOAuthPopup(url: string, windowName: string): Window | null {
  const popup = window.open(url, windowName, getTopOAuthPopupFeatures());
  popup?.focus?.();
  return popup;
}

export function openCenteredOAuthPopup(url: string, windowName: string): Window | null {
  const popup = window.open(url, windowName, getCenteredOAuthPopupFeatures());
  popup?.focus?.();
  return popup;
}

function renderPopupLoadingState(popup: Window, providerLabel: string): void {
  try {
    const doc = popup.document;
    doc.title = `Connect ${providerLabel} — SOCIAL SPHERE`;
    doc.body.style.margin = '0';
    doc.body.style.minHeight = '100vh';
    doc.body.style.display = 'flex';
    doc.body.style.alignItems = 'center';
    doc.body.style.justifyContent = 'center';
    doc.body.style.background = '#F7F5EE';
    doc.body.style.color = '#1B1B1B';
    doc.body.style.fontFamily =
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

    const box = doc.createElement('div');
    box.style.textAlign = 'center';
    box.style.padding = '24px';

    const heading = doc.createElement('p');
    heading.textContent = `Opening ${providerLabel}...`;
    heading.style.margin = '0 0 8px';
    heading.style.fontSize = '15px';
    heading.style.fontWeight = '700';

    const sub = doc.createElement('p');
    sub.textContent = 'Preparing secure OAuth authorization window.';
    sub.style.margin = '0';
    sub.style.fontSize = '12px';
    sub.style.color = '#61615B';

    box.appendChild(heading);
    box.appendChild(sub);
    doc.body.replaceChildren(box);
  } catch {
    // Ignore cross-origin or restricted popup document writes
  }
}

export function broadcastSocialConnectResult(
  payload: Omit<SocialConnectSyncPayload, 'at'>,
): void {
  const record: SocialConnectSyncPayload = { ...payload, at: Date.now() };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SOCIAL_CONNECT_SYNC_CHANNEL);
      ch.postMessage({ type: 'SOCIAL_CONNECT_RESULT', ...record });
      ch.close();
    }
  } catch {
    // Ignore channel errors
  }
  try {
    window.localStorage.setItem(SOCIAL_CONNECT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
}

export function subscribeSocialConnectResult(
  handler: (payload: SocialConnectSyncPayload) => void,
): () => void {
  let channel: BroadcastChannel | null = null;
  let lastSeenAt = 0;

  const emit = (payload: Partial<SocialConnectSyncPayload> | null | undefined) => {
    if (!payload || !payload.provider) return;
    const at = typeof payload.at === 'number' ? payload.at : Date.now();
    if (at <= lastSeenAt) return;
    lastSeenAt = at;
    handler({
      provider: String(payload.provider),
      ok: Boolean(payload.ok),
      selectionRequired: Boolean(payload.selectionRequired),
      selectionToken: payload.selectionToken ?? null,
      error: payload.error,
      at,
    });
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SOCIAL_CONNECT_SYNC_CHANNEL);
      channel.onmessage = (
        event: MessageEvent<{ type?: string } & Partial<SocialConnectSyncPayload>>,
      ) => {
        if (event.data?.type === 'SOCIAL_CONNECT_RESULT') {
          emit(event.data);
        }
      };
    }
  } catch {
    channel = null;
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== SOCIAL_CONNECT_STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as Partial<SocialConnectSyncPayload>;
      emit(parsed);
    } catch {
      // Ignore malformed JSON
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    try {
      channel?.close();
    } catch {
      // Ignore close errors
    }
  };
}

export async function launchSocialOAuthPopup(options: {
  provider: BackendSocialPlatform;
  providerLabel: string;
  windowName: string;
  fetchAuthorizationUrl: () => Promise<
    | { ok: true; authorizationUrl: string }
    | { ok: false; reason: string }
  >;
  onPopupOpened?: (cleanupCloseWatcher: () => void) => void;
  onError: (reason: string) => void;
  onPopupClosedWithoutResult?: () => void;
}): Promise<void> {
  const popup = openCenteredOAuthPopup('about:blank', options.windowName);
  if (popup) {
    renderPopupLoadingState(popup, options.providerLabel);
  }

  let closedWatcherCleared = false;
  let pollTimer: number | undefined;
  let graceTimer: number | undefined;

  const stopWatcher = () => {
    closedWatcherCleared = true;
    if (pollTimer) window.clearInterval(pollTimer);
    if (graceTimer) window.clearTimeout(graceTimer);
  };

  options.onPopupOpened?.(stopWatcher);

  try {
    const authRes = await options.fetchAuthorizationUrl();
    if (!authRes.ok) {
      stopWatcher();
      try {
        if (popup && !popup.closed) popup.close();
      } catch {
        // Ignore close errors
      }
      options.onError(authRes.reason);
      return;
    }

    if (!popup) {
      stopWatcher();
      window.location.assign(authRes.authorizationUrl);
      return;
    }

    popup.location.replace(authRes.authorizationUrl);
    popup.focus?.();

    pollTimer = window.setInterval(() => {
      if (closedWatcherCleared) return;
      let isClosed = false;
      try {
        isClosed = popup.closed;
      } catch {
        isClosed = false;
      }
      if (isClosed && !graceTimer) {
        graceTimer = window.setTimeout(() => {
          if (closedWatcherCleared) return;
          stopWatcher();
          options.onPopupClosedWithoutResult?.();
        }, 600);
      }
    }, 400);
  } catch (err) {
    stopWatcher();
    try {
      if (popup && !popup.closed) popup.close();
    } catch {
      // Ignore close errors
    }
    const message =
      err instanceof Error ? err.message : `Unable to connect ${options.providerLabel}.`;
    options.onError(message);
  }
}
