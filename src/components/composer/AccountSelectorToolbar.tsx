import { Check, ChevronDown, Link2, Sparkles, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { PublishablePlatform, SocialAccount } from '../../types';
import { formatSocialAccountAuthor, listPublishableAccountsForPlatform } from '../../utils/socialPreviewAuthor';
import { PLATFORM_BRAND_COLORS, PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';
import { SocialAvatar } from '../ui/SocialAvatar';
import { STUDIO_PLATFORMS } from './composerUtils';

interface AccountSelectorToolbarProps {
  accounts: SocialAccount[];
  selectedPlatforms: PublishablePlatform[];
  selectedAccountIds: string[];
  activeEditorPlatform: PublishablePlatform;
  isGeneratingAi: boolean;
  onTogglePlatform: (platform: PublishablePlatform) => void;
  onToggleAccount: (accountId: string) => void;
  onSelectAllEligible: () => void;
  onSelectAllPlatform: (platform: PublishablePlatform) => void;
  onDeselectPlatform: (platform: PublishablePlatform) => void;
  onOpenAiGenerate: () => void;
}

export function AccountSelectorToolbar({
  accounts,
  selectedPlatforms,
  selectedAccountIds,
  activeEditorPlatform,
  isGeneratingAi,
  onTogglePlatform,
  onToggleAccount,
  onSelectAllEligible,
  onSelectAllPlatform,
  onDeselectPlatform,
  onOpenAiGenerate,
}: AccountSelectorToolbarProps) {
  const [expandedAccounts, setExpandedAccounts] = useState(false);

  const selectedSet = new Set(selectedAccountIds);
  const allEligibleAccounts = accounts.filter(
    (a) => a.connected && a.canPublish && STUDIO_PLATFORMS.includes(a.platform as PublishablePlatform),
  );
  const totalSelectedEligible = allEligibleAccounts.filter(
    (a) => selectedPlatforms.includes(a.platform as PublishablePlatform) && selectedSet.has(a.id),
  ).length;

  const activePlatAllAccounts = accounts.filter((a) => a.platform === activeEditorPlatform);
  const activePlatEligible = listPublishableAccountsForPlatform(accounts, activeEditorPlatform);

  return (
    <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/30 px-4 py-2.5 space-y-2">
      {/* Compact Platform Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select publishing platforms">
          {STUDIO_PLATFORMS.map((plat) => {
            const active = selectedPlatforms.includes(plat);
            const eligibleForPlat = listPublishableAccountsForPlatform(accounts, plat);
            const selectedForPlat = eligibleForPlat.filter((a) => selectedSet.has(a.id)).length;
            const brand = PLATFORM_BRAND_COLORS[plat];
            return (
              <button
                key={plat}
                type="button"
                title={PLATFORM_LABELS[plat]}
                aria-label={PLATFORM_LABELS[plat]}
                aria-pressed={active}
                onClick={() => onTogglePlatform(plat)}
                style={
                  active
                    ? {
                        backgroundColor: brand.bg,
                        borderColor: brand.border,
                        color: brand.fg,
                      }
                    : undefined
                }
                className={`relative inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
                  active
                    ? 'shadow-sm'
                    : 'border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] text-[var(--fg-ink)]/75 hover:border-[var(--border-strong)] hover:text-[var(--fg-ink)]'
                }`}
              >
                <PlatformIcon platform={plat} variant="glyph" size={14} />
                <span className="hidden sm:inline">{plat === 'x' ? 'X' : PLATFORM_LABELS[plat]}</span>
                {active && eligibleForPlat.length > 0 && (
                  <span className="rounded-full bg-black/20 px-1.5 py-0.2 text-[10px] font-bold">
                    {selectedForPlat}/{eligibleForPlat.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {allEligibleAccounts.length > 1 && (
            <button
              type="button"
              onClick={onSelectAllEligible}
              className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
            >
              <Users size={12} />
              All Eligible ({allEligibleAccounts.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpandedAccounts((v) => !v)}
            aria-expanded={expandedAccounts}
            className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-semibold text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]"
          >
            Accounts ({totalSelectedEligible})
            <ChevronDown size={12} className={`transition-transform ${expandedAccounts ? 'rotate-180' : ''}`} />
          </button>
          <button
            type="button"
            disabled={isGeneratingAi}
            onClick={onOpenAiGenerate}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] px-3 text-xs font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)] disabled:opacity-60"
          >
            <Sparkles size={13} />
            {isGeneratingAi ? 'Generating...' : 'AI Copy'}
          </button>
        </div>
      </div>

      {/* Compact Inline Account Chips for Active Editor Platform (or All Selected when expanded) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5">
        {expandedAccounts ? (
          <div className="w-full space-y-2 py-0.5">
            {selectedPlatforms.map((plat) => {
              const allForPlat = accounts.filter((a) => a.platform === plat);
              const elig = listPublishableAccountsForPlatform(accounts, plat);
              return (
                <div key={plat} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-1.5 last:border-b-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--fg-muted)] min-w-[82px]">
                      <PlatformIcon platform={plat} size={13} />
                      {PLATFORM_LABELS[plat]}
                    </span>
                    {allForPlat.length === 0 ? (
                      <Link
                        to="/app/connects"
                        className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[var(--accent)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                      >
                        <Link2 size={11} /> Connect {PLATFORM_LABELS[plat]}
                      </Link>
                    ) : (
                      allForPlat.map((acc) => {
                        const author = formatSocialAccountAuthor(acc, plat);
                        const eligible = acc.connected && acc.canPublish;
                        const checked = eligible && selectedSet.has(acc.id);
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            disabled={!eligible}
                            aria-pressed={checked}
                            onClick={() => onToggleAccount(acc.id)}
                            title={eligible ? `${author.authorName} (${author.authorHandle})` : acc.lastError || 'Reconnect required'}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                              !eligible
                                ? 'cursor-not-allowed border-[var(--border-subtle)] opacity-55'
                                : checked
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                            }`}
                          >
                            <span
                              className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded border ${
                                checked
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                                  : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
                              }`}
                            >
                              {checked && <Check size={9} strokeWidth={3} />}
                            </span>
                            <SocialAvatar
                              src={author.authorAvatarUrl}
                              alt=""
                              className="h-4 w-4 rounded-full object-cover"
                              fallback={null}
                            />
                            <span className="max-w-[140px] truncate">{author.authorHandle}</span>
                            {!eligible && (
                              <span className="text-[9px] text-amber-600 dark:text-amber-400">
                                ({acc.backendStatus || 'Reconnect'})
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                  {elig.length > 1 && (
                    <div className="flex items-center gap-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() => onSelectAllPlatform(plat)}
                        className="font-semibold text-[var(--accent)] hover:underline"
                      >
                        All
                      </button>
                      <span className="text-[var(--fg-subtle)]">/</span>
                      <button
                        type="button"
                        onClick={() => onDeselectPlatform(plat)}
                        className="font-semibold text-[var(--fg-muted)] hover:underline"
                      >
                        None
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)]">
                <PlatformIcon platform={activeEditorPlatform} size={13} />
                {PLATFORM_LABELS[activeEditorPlatform]}:
              </span>
              {activePlatAllAccounts.length === 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[var(--fg-muted)]">
                    No account connected (drafting &amp; preview enabled)
                  </span>
                  <Link
                    to="/app/connects"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)]/60 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fg-ink)] hover:opacity-90"
                  >
                    <Link2 size={11} /> Connect Account
                  </Link>
                </div>
              ) : (
                activePlatAllAccounts.map((acc) => {
                  const author = formatSocialAccountAuthor(acc, activeEditorPlatform);
                  const eligible = acc.connected && acc.canPublish;
                  const checked = eligible && selectedSet.has(acc.id);
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={!eligible}
                      aria-pressed={checked}
                      onClick={() => onToggleAccount(acc.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                        !eligible
                          ? 'cursor-not-allowed border-[var(--border-subtle)] opacity-55'
                          : checked
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                      }`}
                    >
                      <span
                        className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded border ${
                          checked
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
                        }`}
                      >
                        {checked && <Check size={9} strokeWidth={3} />}
                      </span>
                      <SocialAvatar
                        src={author.authorAvatarUrl}
                        alt=""
                        className="h-4 w-4 rounded-full object-cover"
                        fallback={null}
                      />
                      <span className="max-w-[140px] truncate">{author.authorHandle}</span>
                      {!eligible && (
                        <Link
                          to="/app/connects"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[9px] text-amber-600 underline dark:text-amber-400"
                        >
                          Reconnect
                        </Link>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {activePlatEligible.length > 1 && (
              <div className="flex items-center gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => onSelectAllPlatform(activeEditorPlatform)}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  Select All
                </button>
                <span className="text-[var(--fg-subtle)]">·</span>
                <button
                  type="button"
                  onClick={() => onDeselectPlatform(activeEditorPlatform)}
                  className="font-semibold text-[var(--fg-muted)] hover:underline"
                >
                  Deselect
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
