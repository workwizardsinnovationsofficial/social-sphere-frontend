import { AlertCircle, Check, ChevronDown, Link2, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { PublishablePlatform, SocialAccount } from '../../types';
import { formatSocialAccountAuthor, listPublishableAccountsForPlatform } from '../../utils/socialPreviewAuthor';
import { Modal } from '../ui/Modal';
import { PLATFORM_BRAND_COLORS, PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';
import { SocialAvatar } from '../ui/SocialAvatar';
import { STUDIO_PLATFORMS } from './composerUtils';

interface AccountSelectorSheetProps {
  accounts: SocialAccount[];
  selectedPlatforms: PublishablePlatform[];
  selectedAccountIds: string[];
  activeEditorPlatform: PublishablePlatform;
  errorCountByPlatform: Partial<Record<PublishablePlatform, number>>;
  incompatReasonByPlatform: Partial<Record<PublishablePlatform, string>>;
  onActivatePlatform: (platform: PublishablePlatform) => void;
  onTogglePlatform: (platform: PublishablePlatform) => void;
  onToggleAccount: (accountId: string) => void;
  onSelectAllEligible: () => void;
  onClearAllAccounts: () => void;
  onSelectAllPlatform: (platform: PublishablePlatform) => void;
  onDeselectPlatform: (platform: PublishablePlatform) => void;
}

export function AccountSelectorSheet({
  accounts,
  selectedPlatforms,
  selectedAccountIds,
  activeEditorPlatform,
  errorCountByPlatform,
  incompatReasonByPlatform,
  onActivatePlatform,
  onTogglePlatform,
  onToggleAccount,
  onSelectAllEligible,
  onClearAllAccounts,
  onSelectAllPlatform,
  onDeselectPlatform,
}: AccountSelectorSheetProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const selectedSet = new Set(selectedAccountIds);
  const allEligibleAccounts = accounts.filter(
    (a) =>
      a.connected &&
      a.canPublish &&
      STUDIO_PLATFORMS.includes(a.platform as PublishablePlatform),
  );
  const selectedEligible = allEligibleAccounts.filter(
    (a) =>
      selectedPlatforms.includes(a.platform as PublishablePlatform) &&
      selectedSet.has(a.id),
  );

  const activeSelectedPlatformLabels = STUDIO_PLATFORMS.filter(
    (p) =>
      selectedEligible.some((a) => a.platform === p),
  ).map((p) => PLATFORM_LABELS[p]);

  return (
    <div className="space-y-2.5">
      {/* Single Horizontal Row of Platform Icons (Connects branding tokens) */}
      <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {STUDIO_PLATFORMS.map((plat) => {
          const brand = PLATFORM_BRAND_COLORS[plat];
          const connected = accounts.filter((a) => a.connected && a.platform === plat);
          const eligible = listPublishableAccountsForPlatform(accounts, plat);
          const selectedOnPlat = eligible.filter((a) => selectedSet.has(a.id));
          const isSelected = selectedPlatforms.includes(plat);
          const isActive = activeEditorPlatform === plat;
          const hasIncompat = Boolean(incompatReasonByPlatform[plat]);
          const hasErr = (errorCountByPlatform[plat] ?? 0) > 0;
          const showBadgeDot = isSelected && (hasIncompat || hasErr);

          const ratioLabel =
            connected.length === 0 ? '—' : `${selectedOnPlat.length}/${eligible.length || connected.length}`;

          return (
            <div key={plat} className="flex shrink-0 flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => onActivatePlatform(plat)}
                aria-label={`${PLATFORM_LABELS[plat]} (${ratioLabel})`}
                aria-pressed={isSelected}
                title={`${PLATFORM_LABELS[plat]}${
                  isSelected
                    ? ' — click to deselect'
                    : connected.length === 0
                      ? ' (Not connected — tap to preview/draft)'
                      : ' — click to select'
                }`}
                style={
                  isSelected
                    ? {
                        backgroundColor: brand.bg,
                        borderColor: brand.border,
                        color: brand.fg,
                      }
                    : undefined
                }
                className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                  isSelected
                    ? 'shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg-ink)]'
                } ${
                  isSelected && isActive
                    ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-canvas)]'
                    : ''
                } ${connected.length === 0 && !isSelected ? 'opacity-70' : ''}`}
              >
                <PlatformIcon platform={plat} variant="glyph" size={20} />

                {showBadgeDot && (
                  <span
                    className={`absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-[var(--bg-canvas)] ${
                      hasIncompat ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                  />
                )}
              </button>
              <span
                className={`text-[10px] font-semibold tabular-nums leading-none ${
                  isActive ? 'text-[var(--fg-ink)]' : 'text-[var(--fg-muted)]'
                }`}
              >
                {ratioLabel}
              </span>
            </div>
          );
        })}
      </div>

      {/* Compact Account Selector Trigger Pill */}
      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2 text-left transition hover:border-[var(--border-strong)]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Users size={15} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[var(--fg-ink)]">
              {selectedEligible.length > 0
                ? `${selectedEligible.length} account${selectedEligible.length === 1 ? '' : 's'} selected`
                : 'Select publishing accounts'}
            </p>
            <p className="truncate text-[11px] text-[var(--fg-muted)]">
              {activeSelectedPlatformLabels.length > 0
                ? activeSelectedPlatformLabels.join(' · ')
                : selectedPlatforms.length > 0
                  ? `${selectedPlatforms.map((p) => PLATFORM_LABELS[p]).join(' · ')} (preview/draft only)`
                  : 'Tap to choose platforms and connected accounts'}
            </p>
          </div>
        </div>
        <ChevronDown size={16} className="shrink-0 text-[var(--fg-muted)]" />
      </button>

      {/* Responsive Bottom Sheet / Account Selection Dialog */}
      <Modal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Platforms & Accounts"
        subtitle="Select connected accounts to publish to, or include disconnected platforms for draft & preview only."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--fg-muted)]">
              {selectedEligible.length} / {allEligibleAccounts.length} eligible selected
            </span>
            <div className="flex items-center gap-2">
              {allEligibleAccounts.length > 0 && (
                <button
                  type="button"
                  onClick={onSelectAllEligible}
                  className="min-h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--accent)]"
                >
                  Select All Eligible
                </button>
              )}
              {selectedEligible.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAllAccounts}
                  className="min-h-9 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {STUDIO_PLATFORMS.map((plat) => {
              const platAccounts = accounts.filter(
                (a) => a.connected && a.platform === plat,
              );
              const eligibleOnPlat = listPublishableAccountsForPlatform(accounts, plat);
              const brand = PLATFORM_BRAND_COLORS[plat];
              const platIncluded = selectedPlatforms.includes(plat);

              return (
                <div
                  key={plat}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: brand.bg,
                          color: brand.fg,
                        }}
                      >
                        <PlatformIcon platform={plat} variant="glyph" size={14} />
                      </span>
                      <div>
                        <span className="text-xs font-bold text-[var(--fg-ink)]">
                          {PLATFORM_LABELS[plat]}
                        </span>
                        <span className="ml-1.5 text-[10px] text-[var(--fg-muted)]">
                          {platAccounts.length === 0
                            ? 'Not connected'
                            : `${eligibleOnPlat.length} eligible`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {platAccounts.length > 0 ? (
                        <>
                          {eligibleOnPlat.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onSelectAllPlatform(plat)}
                              className="rounded-md px-2 py-1 text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--surface-hover)]"
                            >
                              All
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (platAccounts.some((a) => selectedSet.has(a.id))) {
                                onDeselectPlatform(plat);
                              } else if (eligibleOnPlat[0]) {
                                onToggleAccount(eligibleOnPlat[0].id);
                              }
                            }}
                            className="rounded-md px-2 py-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:bg-[var(--surface-hover)]"
                          >
                            {platAccounts.some((a) => selectedSet.has(a.id)) ? 'Deselect' : 'Include'}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onTogglePlatform(plat)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                              platIncluded
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                                : 'border-[var(--border-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                            }`}
                          >
                            {platIncluded ? 'Previewing' : 'Preview Draft'}
                          </button>
                          <Link
                            to="/app/connects"
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                          >
                            <Link2 size={11} /> Connect
                          </Link>
                        </>
                      )}
                    </div>
                  </div>

                  {platAccounts.length > 0 && (
                    <div className="mt-2.5 space-y-1.5">
                      {platAccounts.map((acct) => {
                        const author = formatSocialAccountAuthor(acct, plat);
                        const checked = selectedSet.has(acct.id);
                        const disabled = !acct.canPublish;

                        return (
                          <button
                            key={acct.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => onToggleAccount(acct.id)}
                            className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                              disabled
                                ? 'cursor-not-allowed border-amber-500/30 bg-amber-500/5 opacity-75'
                                : checked
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <SocialAvatar
                                src={author.authorAvatarUrl}
                                alt={author.authorName}
                                className="h-7 w-7 shrink-0 rounded-full object-cover"
                                fallback={
                                  <span
                                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                                    style={{ backgroundColor: brand.bg, color: brand.fg }}
                                  >
                                    {author.authorName.slice(0, 2).toUpperCase()}
                                  </span>
                                }
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[var(--fg-ink)]">
                                  {author.authorName}
                                </p>
                                <p className="truncate text-[10px] text-[var(--fg-muted)]">
                                  {author.authorHandle}
                                  {disabled ? ' · Reconnect or grant permissions' : ''}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {disabled ? (
                                <AlertCircle size={15} className="text-amber-500" />
                              ) : (
                                <span
                                  className={`inline-flex h-5 w-5 items-center justify-center rounded-md border ${
                                    checked
                                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                                      : 'border-[var(--border-strong)] bg-transparent'
                                  }`}
                                >
                                  {checked && <Check size={12} strokeWidth={3} />}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="min-h-11 rounded-xl bg-[var(--accent)] px-5 text-xs font-bold text-[#1B1B1B] transition hover:brightness-95"
            >
              Done ({selectedEligible.length} account{selectedEligible.length === 1 ? '' : 's'})
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
