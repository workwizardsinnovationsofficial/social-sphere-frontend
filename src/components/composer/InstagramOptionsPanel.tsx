import {
  ChevronDown,
  ChevronRight,
  Eye,
  Film,
  ImagePlus,
  Loader2,
  MapPin,
  MessageSquareOff,
  Search,
  Share2,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { getApiErrorMessage } from '../../services/apiClient';
import { mediaService } from '../../services/mediaService';
import { postingService } from '../../services/postingService';
import type {
  InstagramCapabilities,
  InstagramPostFormat,
  MediaAttachment,
  SocialAccount,
} from '../../types';
import type { InstagramLocationItem } from '../../types/api';

interface InstagramOptionsPanelProps {
  postFormat: InstagramPostFormat;
  selectedIgAccounts: SocialAccount[];
  mediaGallery: MediaAttachment[];
  location: string;
  locationId: string;
  onChangeLocation: (label: string, id: string) => void;
  collaborators: string[];
  onChangeCollaborators: (next: string[]) => void;
  isAiGenerated: boolean;
  onChangeAiGenerated: (next: boolean) => void;
  altText: string;
  onChangeAltText: (next: string) => void;
  mediaAltTexts: Record<string, string>;
  onChangeMediaAltText: (mediaId: string, next: string) => void;
  firstComment: string;
  onChangeFirstComment: (next: string) => void;
  disableComments: boolean;
  onChangeDisableComments: (next: boolean) => void;
  shareToFeed: boolean;
  onChangeShareToFeed: (next: boolean) => void;
  coverMedia: MediaAttachment | null;
  onChangeCoverMedia: (next: MediaAttachment | null) => void;
  thumbOffsetMs: number | null;
  onChangeThumbOffsetMs: (ms: number | null) => void;
  connectedFacebookAccounts: SocialAccount[];
  facebookCrossPostEnabled: boolean;
  onToggleFacebookCrossPost: () => void;
}

const IG_USERNAME_PATTERN = /^[a-zA-Z0-9._]{1,30}$/;

function mergeCapabilities(accounts: SocialAccount[]): InstagramCapabilities {
  if (accounts.length === 0) {
    return {
      can_publish_feed: true,
      can_publish_carousel: true,
      can_publish_reel: true,
      can_publish_story: true,
      can_manage_comments: true,
      supports_first_comment: true,
      supports_disable_comments: true,
      supports_collaborators: true,
      max_collaborators: 3,
      supports_ai_label: true,
      supports_alt_text: true,
      supports_reel_cover: true,
      supports_share_to_feed: true,
      supports_location_id: true,
      supports_hide_like_counts: false,
      supports_auto_share_to_facebook: false,
    };
  }
  const caps = accounts.map((a) => a.instagramCapabilities).filter(Boolean) as InstagramCapabilities[];
  if (caps.length === 0) {
    return {
      can_publish_feed: accounts.every((a) => a.canPublish),
      can_publish_carousel: accounts.every((a) => a.canPublish),
      can_publish_reel: accounts.every((a) => a.canPublish),
      can_publish_story: accounts.every((a) => a.accountType !== 'instagram_creator'),
      story_creator_warning: accounts.some((a) => a.accountType === 'instagram_creator'),
      can_manage_comments: accounts.every((a) => a.canManageComments),
      supports_first_comment: accounts.every((a) => a.canManageComments),
      supports_disable_comments: accounts.every((a) => a.canManageComments),
      supports_collaborators: accounts.every((a) => a.canPublish),
      max_collaborators: 3,
      supports_ai_label: true,
      supports_alt_text: true,
      supports_reel_cover: true,
      supports_share_to_feed: true,
      supports_location_id: true,
      supports_hide_like_counts: false,
      supports_auto_share_to_facebook: false,
    };
  }
  return {
    can_publish_feed: caps.every((c) => c.can_publish_feed),
    can_publish_carousel: caps.every((c) => c.can_publish_carousel),
    can_publish_reel: caps.every((c) => c.can_publish_reel),
    can_publish_story: caps.every((c) => c.can_publish_story),
    story_creator_warning: caps.some((c) => c.story_creator_warning),
    can_manage_comments: caps.every((c) => c.can_manage_comments),
    supports_first_comment: caps.every((c) => c.supports_first_comment),
    supports_disable_comments: caps.every((c) => c.supports_disable_comments),
    supports_collaborators: caps.every((c) => c.supports_collaborators),
    max_collaborators: 3,
    supports_ai_label: caps.every((c) => c.supports_ai_label),
    supports_alt_text: caps.every((c) => c.supports_alt_text),
    supports_reel_cover: caps.every((c) => c.supports_reel_cover),
    supports_share_to_feed: caps.every((c) => c.supports_share_to_feed),
    supports_location_id: caps.every((c) => c.supports_location_id),
    supports_hide_like_counts: false,
    supports_auto_share_to_facebook: false,
  };
}

export function InstagramOptionsPanel({
  postFormat,
  selectedIgAccounts,
  mediaGallery,
  location,
  locationId,
  onChangeLocation,
  collaborators,
  onChangeCollaborators,
  isAiGenerated,
  onChangeAiGenerated,
  altText,
  onChangeAltText,
  mediaAltTexts,
  onChangeMediaAltText,
  firstComment,
  onChangeFirstComment,
  disableComments,
  onChangeDisableComments,
  shareToFeed,
  onChangeShareToFeed,
  coverMedia,
  onChangeCoverMedia,
  thumbOffsetMs,
  onChangeThumbOffsetMs,
  connectedFacebookAccounts,
  facebookCrossPostEnabled,
  onToggleFacebookCrossPost,
}: InstagramOptionsPanelProps) {
  const caps = mergeCapabilities(selectedIgAccounts);
  const isStory = postFormat === 'story';
  const isReel = postFormat === 'reel';
  const imageItems = mediaGallery.filter((m) => m.type === 'image');
  const videoItem = mediaGallery.find((m) => m.type === 'video') ?? null;

  // Section expansion state
  const [locationOpen, setLocationOpen] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  // Location search state
  const [locQuery, setLocQuery] = useState('');
  const [locSearching, setLocSearching] = useState(false);
  const [locResults, setLocResults] = useState<InstagramLocationItem[]>([]);
  const [locUnsupportedReason, setLocUnsupportedReason] = useState<string | null>(null);
  const [showManualPlaceId, setShowManualPlaceId] = useState(false);
  const [manualLabelInput, setManualLabelInput] = useState('');
  const [manualIdInput, setManualIdInput] = useState('');

  // Collaborator input state
  const [collabInput, setCollabInput] = useState('');
  const [collabError, setCollabError] = useState<string | null>(null);

  // Custom Reel Cover upload
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);

  const runLocationSearch = async () => {
    const q = locQuery.trim();
    if (q.length < 2) return;
    setLocSearching(true);
    setLocUnsupportedReason(null);
    try {
      const res = await postingService.searchInstagramLocations(q, selectedIgAccounts[0]?.id);
      setLocResults(res.items);
      if (!res.supported) {
        setLocUnsupportedReason(
          res.reason || 'Meta location search is not enabled on this app yet.',
        );
      }
    } catch (err) {
      setLocUnsupportedReason(getApiErrorMessage(err, 'Unable to search Meta locations.'));
    } finally {
      setLocSearching(false);
    }
  };

  const addCollaborator = () => {
    const clean = collabInput.trim().replace(/^@+/, '').toLowerCase();
    if (!clean) return;
    if (!IG_USERNAME_PATTERN.test(clean)) {
      setCollabError('Enter a valid Instagram username (letters, numbers, dots, underscores).');
      return;
    }
    if (collaborators.includes(clean)) {
      setCollabError(`@${clean} is already added.`);
      return;
    }
    if (collaborators.length >= caps.max_collaborators) {
      setCollabError(`Maximum ${caps.max_collaborators} collaborators allowed.`);
      return;
    }
    setCollabError(null);
    onChangeCollaborators([...collaborators, clean]);
    setCollabInput('');
  };

  const handleUploadCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingCover(true);
    setCoverError(null);
    try {
      const uploaded = await mediaService.uploadFileToR2(file);
      onChangeCoverMedia(uploaded);
      onChangeThumbOffsetMs(null);
    } catch (err) {
      setCoverError(getApiErrorMessage(err, 'Failed to upload Reel cover image.'));
    } finally {
      setIsUploadingCover(false);
    }
  };

  return (
    <div className="mt-2 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-strong)]/40 bg-[var(--bg-canvas)] text-xs">
      {/* Mixed capability warning across selected accounts */}
      {isStory && caps.story_creator_warning && (
        <div className="bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
          One or more selected Instagram accounts use Creator type; Meta Graph API v22.0 Story publishing supports Business accounts reliably.
        </div>
      )}

      {/* 1. Add Location (Post & Reel only) */}
      {!isStory && (
        <div className="px-3 py-2">
          <button
            type="button"
            onClick={() => setLocationOpen((v) => !v)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="inline-flex items-center gap-2 font-semibold text-[var(--fg-ink)]">
              <MapPin size={14} className="text-[var(--fg-muted)]" />
              Add location
              {location && (
                <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                  {location}
                </span>
              )}
            </span>
            {locationOpen ? (
              <ChevronDown size={14} className="text-[var(--fg-muted)]" />
            ) : (
              <ChevronRight size={14} className="text-[var(--fg-muted)]" />
            )}
          </button>

          {locationOpen && (
            <div className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2">
              {location && (
                <div className="flex items-center justify-between rounded-lg border border-[var(--accent)]/40 bg-[var(--surface-muted)] px-2.5 py-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold">{location}</p>
                    <p className="text-[10px] text-[var(--fg-muted)]">
                      {locationId ? `Verified Meta Place attached` : 'Preview label only (no Place ID)'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeLocation('', '')}
                    aria-label="Remove location"
                    className="rounded p-1 text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <div className="flex flex-1 items-center gap-1.5 rounded-lg border border-[var(--border-strong)]/50 bg-[var(--surface-muted)] px-2.5 py-1">
                  <Search size={12} className="text-[var(--fg-muted)]" />
                  <input
                    type="text"
                    value={locQuery}
                    onChange={(e) => setLocQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void runLocationSearch();
                      }
                    }}
                    placeholder="Search city, venue, or landmark..."
                    className="w-full bg-transparent text-[11px] text-[var(--fg-ink)] placeholder:text-[var(--fg-muted)] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={locSearching || locQuery.trim().length < 2}
                  onClick={() => void runLocationSearch()}
                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--fg-ink)] px-2.5 text-[11px] font-semibold text-[var(--bg-canvas)] disabled:opacity-40"
                >
                  {locSearching ? <Loader2 size={11} className="animate-spin" /> : 'Search'}
                </button>
              </div>

              {locResults.length > 0 && (
                <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-[var(--border-subtle)] p-1">
                  {locResults.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => {
                        onChangeLocation(place.name, place.id);
                        setLocationOpen(false);
                      }}
                      className="flex w-full items-start justify-between rounded-md px-2 py-1.5 text-left hover:bg-[var(--surface-hover)]"
                    >
                      <div>
                        <p className="text-[11px] font-semibold text-[var(--fg-ink)]">{place.name}</p>
                        {place.address && (
                          <p className="text-[10px] text-[var(--fg-muted)]">{place.address}</p>
                        )}
                      </div>
                      <span className="text-[10px] font-semibold text-[var(--accent)]">Select</span>
                    </button>
                  ))}
                </div>
              )}

              {locUnsupportedReason && (
                <div className="space-y-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2 text-[10px] text-[var(--fg-muted)]">
                  <p>{locUnsupportedReason}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowManualPlaceId((v) => !v);
                      if (!manualLabelInput && locQuery.trim()) {
                        setManualLabelInput(locQuery.trim());
                      }
                    }}
                    className="font-semibold text-[var(--accent)] hover:underline"
                  >
                    {showManualPlaceId ? 'Hide manual Location entry' : 'Set Location Label / Place ID'}
                  </button>
                  {showManualPlaceId && (
                    <div className="grid grid-cols-1 gap-1.5 pt-1 sm:grid-cols-2">
                      <input
                        type="text"
                        value={manualLabelInput}
                        onChange={(e) => setManualLabelInput(e.target.value)}
                        placeholder="Location name (e.g. Kakinada)"
                        className="h-7 rounded border border-[var(--border-strong)]/50 bg-[var(--bg-canvas)] px-2 text-[11px] text-[var(--fg-ink)]"
                      />
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={manualIdInput}
                          onChange={(e) => setManualIdInput(e.target.value)}
                          placeholder="Place ID digits (optional)"
                          className="h-7 min-w-0 flex-1 rounded border border-[var(--border-strong)]/50 bg-[var(--bg-canvas)] px-2 text-[11px] text-[var(--fg-ink)]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const pid = manualIdInput.trim();
                            const lbl = manualLabelInput.trim();
                            if (!lbl && !pid) return;
                            if (pid && !/^\d+$/.test(pid)) {
                              setLocUnsupportedReason('Meta Place ID must contain digits only (leave blank for preview label only).');
                              return;
                            }
                            onChangeLocation(lbl || `Place ${pid}`, pid);
                            setLocationOpen(false);
                          }}
                          className="rounded bg-[var(--accent)] px-2 text-[10px] font-semibold text-[#1B1B1B]"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 2. Add Collaborators (Post & Reel only) */}
      {!isStory && (
        <div className="px-3 py-2">
          <button
            type="button"
            onClick={() => setCollabOpen((v) => !v)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="inline-flex items-center gap-2 font-semibold text-[var(--fg-ink)]">
              <UserPlus size={14} className="text-[var(--fg-muted)]" />
              Add collaborators
              {collaborators.length > 0 && (
                <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                  {collaborators.length}/3
                </span>
              )}
            </span>
            {collabOpen ? (
              <ChevronDown size={14} className="text-[var(--fg-muted)]" />
            ) : (
              <ChevronRight size={14} className="text-[var(--fg-muted)]" />
            )}
          </button>

          {collabOpen && (
            <div className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={collabInput}
                  onChange={(e) => {
                    setCollabInput(e.target.value);
                    setCollabError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCollaborator();
                    }
                  }}
                  placeholder="@username (up to 3 co-authors)"
                  className="h-7 flex-1 rounded-lg border border-[var(--border-strong)]/50 bg-[var(--surface-muted)] px-2.5 text-[11px] text-[var(--fg-ink)] placeholder:text-[var(--fg-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!collabInput.trim() || collaborators.length >= 3}
                  onClick={addCollaborator}
                  className="h-7 rounded-lg bg-[var(--fg-ink)] px-2.5 text-[11px] font-semibold text-[var(--bg-canvas)] disabled:opacity-40"
                >
                  Invite
                </button>
              </div>
              {collabError && (
                <p className="text-[10px] font-semibold text-red-500">{collabError}</p>
              )}
              {collaborators.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {collaborators.map((handle) => (
                    <span
                      key={handle}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-semibold"
                    >
                      @{handle}
                      <button
                        type="button"
                        onClick={() => onChangeCollaborators(collaborators.filter((c) => c !== handle))}
                        aria-label={`Remove collaborator @${handle}`}
                        className="text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <p className="text-[10px] text-[var(--fg-muted)]">
                Invited collaborators receive a pending request inside Instagram and appear as co-authors only after they accept.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 3. Add AI Label */}
      <div className="px-3 py-2">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-2 font-semibold text-[var(--fg-ink)]">
              <Sparkles size={14} className="text-[var(--fg-muted)]" />
              Add AI label
              <span className="rounded-full bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--fg-muted)]">
                Meta Graph API
              </span>
            </div>
            <p className="text-[10px] leading-snug text-[var(--fg-muted)]">
              This label is required for realistic photos and videos created or altered with AI. (Does not turn on automatically for AI caption assistance.)
            </p>
          </div>
          <input
            type="checkbox"
            checked={isAiGenerated}
            onChange={(e) => onChangeAiGenerated(e.target.checked)}
            aria-label="Add AI label disclosure"
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
          />
        </div>
      </div>

      {/* 4. Accessibility (Alt Text) */}
      <div className="px-3 py-2">
        <button
          type="button"
          onClick={() => setAccessibilityOpen((v) => !v)}
          className="flex w-full items-center justify-between text-left"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-[var(--fg-ink)]">
            <Eye size={14} className="text-[var(--fg-muted)]" />
            Accessibility
            {!isStory && !isReel && (altText.trim() || Object.keys(mediaAltTexts).length > 0) && (
              <span className="rounded-full bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--accent)]">
                Alt text set
              </span>
            )}
          </span>
          {accessibilityOpen ? (
            <ChevronDown size={14} className="text-[var(--fg-muted)]" />
          ) : (
            <ChevronRight size={14} className="text-[var(--fg-muted)]" />
          )}
        </button>

        {accessibilityOpen && (
          <div className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2">
            {isStory || isReel || imageItems.length === 0 ? (
              <p className="text-[10px] text-[var(--fg-muted)]">
                Alt text is supported by Meta Instagram Graph API v22.0 for Feed images and Carousel images only (not Reels or Stories).
              </p>
            ) : imageItems.length === 1 ? (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-[var(--fg-muted)]">
                  <span>Write alt text for people with visual impairments</span>
                  <span>{(mediaAltTexts[imageItems[0].id] ?? altText).length}/1000</span>
                </div>
                <input
                  type="text"
                  maxLength={1000}
                  value={mediaAltTexts[imageItems[0].id] ?? altText}
                  onChange={(e) => {
                    onChangeAltText(e.target.value);
                    onChangeMediaAltText(imageItems[0].id, e.target.value);
                  }}
                  placeholder="Describe this image clearly..."
                  className="h-7 w-full rounded-lg border border-[var(--border-strong)]/50 bg-[var(--surface-muted)] px-2.5 text-[11px]"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[10px] text-[var(--fg-muted)]">
                  Per-image alt text sent to each carousel image container:
                </p>
                {imageItems.map((img, idx) => (
                  <div key={img.id} className="flex items-center gap-2">
                    <img
                      src={img.thumbnailUrl || img.previewUrl}
                      alt={img.name}
                      className="h-8 w-8 shrink-0 rounded object-cover border border-[var(--border-subtle)]"
                    />
                    <input
                      type="text"
                      maxLength={1000}
                      value={mediaAltTexts[img.id] ?? ''}
                      onChange={(e) => onChangeMediaAltText(img.id, e.target.value)}
                      placeholder={`Slide ${idx + 1} alt text (optional)`}
                      className="h-7 flex-1 rounded-lg border border-[var(--border-strong)]/50 bg-[var(--surface-muted)] px-2 text-[11px]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. Advanced Settings */}
      <div className="px-3 py-2">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="flex w-full items-center justify-between text-left"
        >
          <span className="font-semibold text-[var(--fg-ink)]">Advanced Settings</span>
          {advancedOpen ? (
            <ChevronDown size={14} className="text-[var(--fg-muted)]" />
          ) : (
            <ChevronRight size={14} className="text-[var(--fg-muted)]" />
          )}
        </button>

        {advancedOpen && (
          <div className="mt-2.5 space-y-3 border-t border-[var(--border-subtle)] pt-2.5">
            {/* Reel Cover & Share to Feed */}
            {isReel && (
              <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/60 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--fg-ink)]">Share Reel to feed</p>
                    <p className="text-[10px] text-[var(--fg-muted)]">
                      Show this Reel on your main profile grid as well as the Reels tab.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={shareToFeed}
                    onChange={(e) => onChangeShareToFeed(e.target.checked)}
                    aria-label="Share Reel to feed"
                    className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                  />
                </div>

                <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Film size={12} className="text-[var(--accent)]" />
                      Reel cover image
                    </span>
                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-semibold hover:border-[var(--accent)]">
                        {isUploadingCover ? (
                          <Loader2 size={10} className="animate-spin" />
                        ) : (
                          <ImagePlus size={10} />
                        )}
                        Upload JPEG Cover
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleUploadCover}
                          disabled={isUploadingCover}
                          className="hidden"
                        />
                      </label>
                      {(coverMedia || thumbOffsetMs !== null) && (
                        <button
                          type="button"
                          onClick={() => {
                            onChangeCoverMedia(null);
                            onChangeThumbOffsetMs(null);
                          }}
                          className="text-[10px] text-red-500 hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  {coverError && <p className="text-[10px] text-red-500">{coverError}</p>}
                  {coverMedia ? (
                    <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5">
                      <img
                        src={coverMedia.thumbnailUrl || coverMedia.previewUrl}
                        alt={coverMedia.name}
                        className="h-10 w-8 rounded object-cover"
                      />
                      <div className="min-w-0 flex-1 text-[10px]">
                        <p className="truncate font-semibold">{coverMedia.name}</p>
                        <p className="text-[var(--fg-muted)]">Sent as cover_url to Meta Reels API</p>
                      </div>
                    </div>
                  ) : videoItem?.durationSeconds ? (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-[var(--fg-muted)]">
                        <span>Thumbnail frame offset (`thumb_offset`)</span>
                        <span className="font-mono font-semibold">
                          {((thumbOffsetMs ?? 0) / 1000).toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(1000, Math.floor(videoItem.durationSeconds * 1000))}
                        step={250}
                        value={thumbOffsetMs ?? 0}
                        onChange={(e) => onChangeThumbOffsetMs(parseInt(e.target.value, 10))}
                        className="w-full accent-[var(--accent)]"
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {/* Turn off commenting */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg-ink)]">
                  <MessageSquareOff size={13} className="text-[var(--fg-muted)]" />
                  Turn off commenting
                </div>
                <p className="text-[10px] text-[var(--fg-muted)]">
                  {isStory
                    ? 'Applies to Feed Posts and Reels only (Stories do not have public comment sections).'
                    : !caps.supports_disable_comments
                      ? 'Requires instagram_manage_comments permission on connected account.'
                      : 'Disables comments immediately after publishing via Meta Graph API (`comment_enabled=false`).'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={!isStory && disableComments}
                disabled={isStory || !caps.supports_disable_comments}
                onChange={(e) => onChangeDisableComments(e.target.checked)}
                aria-label="Turn off commenting"
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
              />
            </div>

            {/* First Comment (Post & Reel only) */}
            {!isStory && (
              <div className="space-y-1">
                <label htmlFor="ig-first-comment" className="font-semibold text-[var(--fg-ink)]">
                  First comment
                </label>
                <input
                  id="ig-first-comment"
                  type="text"
                  disabled={!caps.supports_first_comment}
                  value={firstComment}
                  onChange={(e) => onChangeFirstComment(e.target.value)}
                  placeholder={
                    caps.supports_first_comment
                      ? 'Optional comment posted automatically right after publishing...'
                      : 'Requires instagram_manage_comments scope on connected account'
                  }
                  className="h-7 w-full rounded-lg border border-[var(--border-strong)]/50 bg-[var(--surface-muted)] px-2.5 text-[11px] text-[var(--fg-ink)] placeholder:text-[var(--fg-muted)] disabled:opacity-50"
                />
              </div>
            )}

            {/* Hide like & view counts (honestly marked unsupported by Meta Graph API) */}
            <div className="flex items-start justify-between gap-3 opacity-60">
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-[var(--fg-ink)]">
                  Hide like and view counts
                  <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--fg-muted)]">
                    App only
                  </span>
                </div>
                <p className="text-[10px] text-[var(--fg-muted)]">
                  Meta Instagram Graph API v22.0 does not expose a write toggle to hide like/view counts via third-party tools; toggle inside the Instagram app after publishing.
                </p>
              </div>
              <input
                type="checkbox"
                checked={false}
                disabled
                aria-label="Hide like and view counts (unsupported via Graph API)"
                className="mt-0.5 h-4 w-4 shrink-0 cursor-not-allowed"
              />
            </div>

            {/* Facebook cross-posting (honest opt-in via connected Facebook Page) */}
            <div className="flex items-start justify-between gap-3 border-t border-[var(--border-subtle)] pt-2">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg-ink)]">
                  <Share2 size={13} className="text-[var(--fg-muted)]" />
                  Share to Facebook Page
                </div>
                <p className="text-[10px] text-[var(--fg-muted)]">
                  Native auto-crossposting inside the Instagram API is unavailable in Graph v22.0.
                  {connectedFacebookAccounts.length > 0
                    ? ` Explicitly include your connected Facebook Page (${connectedFacebookAccounts.map((a) => a.accountName).join(', ')}) as a separate destination.`
                    : ' Connect a Facebook Page in Connects to cross-publish explicitly.'}
                </p>
              </div>
              <button
                type="button"
                disabled={connectedFacebookAccounts.length === 0 || isStory}
                onClick={onToggleFacebookCrossPost}
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10px] font-semibold transition ${
                  facebookCrossPostEnabled
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                    : 'border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--fg-ink)] disabled:cursor-not-allowed disabled:opacity-40'
                }`}
              >
                {facebookCrossPostEnabled ? 'Facebook Included' : 'Include Facebook'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
