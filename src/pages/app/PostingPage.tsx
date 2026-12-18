import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  FileText,
  FolderOpen,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Scissors,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AccountSelectorSheet } from '../../components/composer/AccountSelectorSheet';
import { FacebookComposer } from '../../components/composer/FacebookComposer';
import { InstagramComposer } from '../../components/composer/InstagramComposer';
import { LinkedInComposer } from '../../components/composer/LinkedInComposer';
import {
  getPlatformRatioOptions,
  MediaCropEditorModal,
} from '../../components/composer/MediaCropEditorModal';
import { PinterestComposer } from '../../components/composer/PinterestComposer';
import { TelegramComposer } from '../../components/composer/TelegramComposer';
import { WhatsAppComposer } from '../../components/composer/WhatsAppComposer';
import { PublishingConfirmationModal } from '../../components/composer/PublishingConfirmationModal';
import { PublishingProgressModal } from '../../components/composer/PublishingProgressModal';
import { XComposer } from '../../components/composer/XComposer';
import { YouTubeComposer } from '../../components/composer/YouTubeComposer';
import {
  createAllDefaultPlatformDrafts,
  createDefaultPlatformDraft,
  getPlatformCharLimit,
  MAX_SHARED_IMAGES,
  PLATFORM_MAX_MEDIA,
  resolvePlatformMediaSelection,
  resolveSyncedPlatformContent,
  SHARED_CONTENT_TYPES,
  sharedMainTypeFromPlatformContent,
  STUDIO_PLATFORMS,
  validatePlatformDraft,
} from '../../components/composer/composerUtils';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { PLATFORM_BRAND_COLORS, PLATFORM_LABELS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { PlatformPostPreview } from '../../components/ui/PlatformPostPreview';
import { aiContentService } from '../../services/aiContentService';
import { getApiErrorMessage } from '../../services/apiClient';
import { mapMediaOutToAttachment, mediaService } from '../../services/mediaService';
import { postingService } from '../../services/postingService';
import { schedulingService } from '../../services/schedulingService';
import { useAccountStore } from '../../store/accountStore';
import { usePostStore } from '../../store/postStore';
import { useToastStore } from '../../store/toastStore';
import type {
  MediaAttachment,
  MediaEditSpec,
  PlatformContentType,
  PlatformVariantDraft,
  Post,
  PublishablePlatform,
  SharedMainContentType,
  SocialAccount,
} from '../../types';
import type { PostOut, PublishJobOut, PublishStatusResponse } from '../../types/api';
import { INDIAN_LANGUAGES } from '../../utils/indianLanguages';
import {
  formatIstDate,
  formatIstTime12h,
  getTodayIstDateInput,
  INDIA_TIME_ZONE,
  istInputsToUtcIso,
} from '../../utils/istTime';
import {
  listConnectedAccountsForPlatform,
  listPublishableAccountsForPlatform,
  resolveSocialPreviewAuthor,
} from '../../utils/socialPreviewAuthor';

function toInstagramLegacyFormat(ct: PlatformContentType): 'post' | 'reel' | 'story' {
  if (ct === 'reel' || ct === 'story') return ct;
  return 'post';
}

function defaultAccountSelection(accounts: SocialAccount[]): {
  platforms: PublishablePlatform[];
  accountIds: string[];
  activePlatform: PublishablePlatform;
} {
  const connectedEligible = accounts.filter(
    (a) =>
      a.connected &&
      a.canPublish &&
      STUDIO_PLATFORMS.includes(a.platform as PublishablePlatform),
  );
  if (connectedEligible.length === 0) {
    return {
      platforms: ['instagram'],
      accountIds: [],
      activePlatform: 'instagram',
    };
  }
  const firstPlat = connectedEligible[0].platform as PublishablePlatform;
  const firstAccounts = connectedEligible
    .filter((a) => a.platform === firstPlat)
    .slice(0, 1)
    .map((a) => a.id);
  return {
    platforms: [firstPlat],
    accountIds: firstAccounts,
    activePlatform: firstPlat,
  };
}

function getDefaultScheduleTimeIst(): string {
  const inTwoHours = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: INDIA_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(inTwoHours);
  const hh = parts.find((p) => p.type === 'hour')?.value ?? '18';
  const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hh}:${mm}`;
}

export function PostingPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { accounts, loadAccounts } = useAccountStore();
  const { posts, loadAll, deletePost, duplicatePost } = usePostStore();
  const addToast = useToastStore((s) => s.addToast);

  const initialSelection = useMemo(() => defaultAccountSelection(accounts), [accounts]);

  // Platform & Account target selection (strictly separate from editor tab)
  const [selectedPlatforms, setSelectedPlatforms] = useState<PublishablePlatform[]>(
    () => initialSelection.platforms,
  );
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>(
    () => initialSelection.accountIds,
  );
  const [activeEditorPlatform, setActiveEditorPlatform] = useState<PublishablePlatform>(
    () => initialSelection.activePlatform,
  );
  const [activePreviewAccountByPlatform, setActivePreviewAccountByPlatform] = useState<
    Partial<Record<PublishablePlatform, string>>
  >({});

  // Single Source of Truth Shared State
  const [sharedContentType, setSharedContentType] = useState<SharedMainContentType>('post');
  const [sharedCaption, setSharedCaption] = useState<string>('');
  const [sharedHashtags, setSharedHashtags] = useState<string[]>([]);
  const [sharedMedia, setSharedMedia] = useState<MediaAttachment[]>([]);

  // Platform-independent derivatives & settings (crop/trim, audience, boards, visibility, optional overrides)
  const [derivedByPlatform, setDerivedByPlatform] = useState<
    Partial<Record<PublishablePlatform, Record<string, MediaAttachment>>>
  >({});
  const [mediaEditsByPlatform, setMediaEditsByPlatform] = useState<
    Partial<Record<PublishablePlatform, Record<string, MediaEditSpec>>>
  >({});
  const [selectedMediaIdsByPlatform, setSelectedMediaIdsByPlatform] = useState<
    Partial<Record<PublishablePlatform, string[]>>
  >({});
  const [captionOverrides, setCaptionOverrides] = useState<
    Partial<Record<PublishablePlatform, string | null>>
  >({});
  const [platformSettings, setPlatformSettings] = useState<
    Record<PublishablePlatform, PlatformVariantDraft>
  >(() => createAllDefaultPlatformDrafts());
  const [facebookCrossPostEnabled, setFacebookCrossPostEnabled] = useState(false);

  // Draft lifecycle & responsive modals
  const [currentPostId, setCurrentPostId] = useState<string | null>(null);
  const [currentPostVersion, setCurrentPostVersion] = useState<number>(1);
  const [currentPostStatus, setCurrentPostStatus] = useState<Post['status']>('draft');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showDrafts, setShowDrafts] = useState(false);
  const [desktopPreviewVisible, setDesktopPreviewVisible] = useState(true);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [platformSettingsOpen, setPlatformSettingsOpen] = useState(false);
  const [newPostConfirmOpen, setNewPostConfirmOpen] = useState(false);

  // Shared upload & independent crop/trim editor modal
  const [uploadingCount, setUploadingCount] = useState(0);
  const [sharedMediaError, setSharedMediaError] = useState<string | null>(null);
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editorInitialIndex, setEditorInitialIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Scheduling & Publishing controls
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>('now');
  const [scheduleDateIst, setScheduleDateIst] = useState<string>(() => getTodayIstDateInput());
  const [scheduleTimeIst, setScheduleTimeIst] = useState<string>(() => getDefaultScheduleTimeIst());
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmittingPublish, setIsSubmittingPublish] = useState(false);
  const [publishStatus, setPublishStatus] = useState<PublishStatusResponse | null>(null);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [retryingJobId, setRetryingJobId] = useState<string | null>(null);
  const sseUnsubRef = useRef<(() => void) | null>(null);
  const statusPollRef = useRef<number | null>(null);
  const publishIdempotencyRef = useRef<string | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);

  // AI generation controls & confirmation
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiBriefPrompt, setAiBriefPrompt] = useState('');
  const [aiTone, setAiTone] = useState<'professional' | 'engaging' | 'casual' | 'concise'>('engaging');
  const [aiLanguage, setAiLanguage] = useState('English');
  const [aiScope, setAiScope] = useState<'all' | 'active'>('all');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiGeneratingTargetLabel, setAiGeneratingTargetLabel] = useState<string>('');
  const [aiPendingConfirmScope, setAiPendingConfirmScope] = useState<{
    scope: 'all' | 'active';
    promptOverride?: string;
    instructions?: string;
  } | null>(null);
  const [manuallyEditedPlatforms, setManuallyEditedPlatforms] = useState<
    Partial<Record<PublishablePlatform, boolean>>
  >({});

  const hasAutoSelectedRef = useRef(false);
  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    if (hasAutoSelectedRef.current || accounts.length === 0 || currentPostId) return;
    if (selectedAccountIds.length > 0) {
      hasAutoSelectedRef.current = true;
      return;
    }
    const def = defaultAccountSelection(accounts);
    if (def.accountIds.length > 0) {
      setSelectedPlatforms(def.platforms);
      setSelectedAccountIds(def.accountIds);
      setActiveEditorPlatform(def.activePlatform);
      hasAutoSelectedRef.current = true;
    }
  }, [accounts, currentPostId, selectedAccountIds.length]);

  useEffect(() => {
    return () => {
      if (sseUnsubRef.current) {
        sseUnsubRef.current();
        sseUnsubRef.current = null;
      }
      if (statusPollRef.current !== null) {
        window.clearInterval(statusPollRef.current);
        statusPollRef.current = null;
      }
      if (aiAbortRef.current) {
        aiAbortRef.current.abort();
        aiAbortRef.current = null;
      }
    };
  }, []);

  const eligibleAccountsByPlatform = useMemo(() => {
    const map: Record<PublishablePlatform, SocialAccount[]> = {
      instagram: [],
      facebook: [],
      youtube: [],
      linkedin: [],
      x: [],
      pinterest: [],
      whatsapp: [],
      telegram: [],
    };
    for (const p of STUDIO_PLATFORMS) {
      map[p] = listPublishableAccountsForPlatform(accounts, p);
    }
    return map;
  }, [accounts]);

  const selectedAccountsByPlatform = useMemo(() => {
    const selectedSet = new Set(selectedAccountIds);
    const map: Record<PublishablePlatform, SocialAccount[]> = {
      instagram: [],
      facebook: [],
      youtube: [],
      linkedin: [],
      x: [],
      pinterest: [],
      whatsapp: [],
      telegram: [],
    };
    for (const acct of accounts) {
      const plat = acct.platform as PublishablePlatform;
      if (
        STUDIO_PLATFORMS.includes(plat) &&
        acct.connected &&
        acct.canPublish &&
        selectedSet.has(acct.id) &&
        selectedPlatforms.includes(plat)
      ) {
        map[plat].push(acct);
      }
    }
    return map;
  }, [accounts, selectedAccountIds, selectedPlatforms]);

  const selectedEligibleAccounts = useMemo(
    () => STUDIO_PLATFORMS.flatMap((p) => selectedAccountsByPlatform[p]),
    [selectedAccountsByPlatform],
  );

  // Live derived PlatformVariantDrafts combining Shared State + Platform Independent Overrides/Media
  const resolvedPlatformDrafts = useMemo(() => {
    const out = {} as Record<PublishablePlatform, PlatformVariantDraft>;
    const syncInfo = {} as Record<
      PublishablePlatform,
      { supported: boolean; message: string | null; limitWarning: string | null }
    >;

    for (const p of STUDIO_PLATFORMS) {
      const base = platformSettings[p];
      const sync = resolveSyncedPlatformContent(sharedContentType, p, sharedMedia);
      const effectiveContentType: PlatformContentType =
        sync.contentType ?? (sharedContentType as PlatformContentType);

      const resolvedMedia = resolvePlatformMediaSelection(
        p,
        sharedMedia,
        derivedByPlatform,
        mediaEditsByPlatform,
        selectedMediaIdsByPlatform,
        sync.contentType,
      );

      const overrideCap = captionOverrides[p];
      const effectiveCaption =
        typeof overrideCap === 'string' ? overrideCap : sharedCaption;

      out[p] = {
        ...base,
        contentType: effectiveContentType,
        caption: effectiveCaption,
        hashtags: base.hashtags.length > 0 ? base.hashtags : sharedHashtags,
        mediaGallery: resolvedMedia.mediaGallery,
        mediaEdits: resolvedMedia.mediaEdits,
        originalsByMediaId: resolvedMedia.originalsByMediaId,
      };
      syncInfo[p] = {
        supported: sync.supported,
        message: sync.message,
        limitWarning: resolvedMedia.limitWarning,
      };
    }
    return { drafts: out, syncInfo };
  }, [
    platformSettings,
    sharedContentType,
    sharedMedia,
    derivedByPlatform,
    mediaEditsByPlatform,
    selectedMediaIdsByPlatform,
    captionOverrides,
    sharedCaption,
    sharedHashtags,
  ]);

  const platformDrafts = resolvedPlatformDrafts.drafts;
  const platformSyncInfo = resolvedPlatformDrafts.syncInfo;

  // Per-platform validation ONLY counts real errors on selected platforms;
  // disconnected preview-only platforms NEVER block publishing!
  const validationByPlatform = useMemo(() => {
    const map: Record<
      PublishablePlatform,
      { errors: string[]; warnings: string[]; isPreviewOnly: boolean }
    > = {
      instagram: { errors: [], warnings: [], isPreviewOnly: false },
      facebook: { errors: [], warnings: [], isPreviewOnly: false },
      youtube: { errors: [], warnings: [], isPreviewOnly: false },
      linkedin: { errors: [], warnings: [], isPreviewOnly: false },
      x: { errors: [], warnings: [], isPreviewOnly: false },
      pinterest: { errors: [], warnings: [], isPreviewOnly: false },
      whatsapp: { errors: [], warnings: [], isPreviewOnly: false },
      telegram: { errors: [], warnings: [], isPreviewOnly: false },
    };

    for (const p of selectedPlatforms) {
      const accts = selectedAccountsByPlatform[p];
      const isPreviewOnly = accts.length === 0;
      const baseVal = validatePlatformDraft(p, platformDrafts[p], accts);
      const syncMeta = platformSyncInfo[p];
      const errs = [...baseVal.errors];
      if (!syncMeta.supported && syncMeta.message && !errs.includes(syncMeta.message)) {
        errs.unshift(syncMeta.message);
      }
      const warns = [...baseVal.warnings];
      if (syncMeta.limitWarning) warns.push(syncMeta.limitWarning);

      map[p] = {
        errors: isPreviewOnly ? [] : errs,
        warnings: isPreviewOnly ? [...errs, ...warns] : warns,
        isPreviewOnly,
      };
    }
    return map;
  }, [selectedPlatforms, selectedAccountsByPlatform, platformDrafts, platformSyncInfo]);

  const errorCountByPlatform = useMemo(() => {
    const counts: Partial<Record<PublishablePlatform, number>> = {};
    for (const p of selectedPlatforms) {
      const n = validationByPlatform[p].errors.length;
      if (n > 0) counts[p] = n;
    }
    return counts;
  }, [selectedPlatforms, validationByPlatform]);

  const incompatReasonByPlatform = useMemo(() => {
    const map: Partial<Record<PublishablePlatform, string>> = {};
    for (const p of selectedPlatforms) {
      const msg = platformSyncInfo[p].message;
      if (msg) map[p] = msg;
    }
    return map;
  }, [selectedPlatforms, platformSyncInfo]);

  const activeDraft = platformDrafts[activeEditorPlatform];
  const activeSyncInfo = platformSyncInfo[activeEditorPlatform];
  const activeValidation = validationByPlatform[activeEditorPlatform];
  const activeCharLimit = getPlatformCharLimit(
    activeEditorPlatform,
    selectedAccountsByPlatform[activeEditorPlatform],
  );
  const hasExplicitCaptionOverride = typeof captionOverrides[activeEditorPlatform] === 'string';

  const isComposerDirty =
    Boolean(sharedCaption.trim()) ||
    sharedMedia.length > 0 ||
    Object.values(platformSettings).some((d) => Boolean(d.title.trim()) || Boolean(d.linkUrl.trim()));

  // Update independent settings for a platform; if contentType changes inside the platform panel,
  // synchronize sharedContentType across ALL selected compatible platforms bidirectionally!
  const updatePlatformSettingsDraft = useCallback(
    (
      platform: PublishablePlatform,
      updater: (prev: PlatformVariantDraft) => PlatformVariantDraft,
    ) => {
      setHasInteracted(true);
      const prevComposite = platformDrafts[platform];
      const nextComposite = updater(prevComposite);

      if (nextComposite.contentType !== prevComposite.contentType) {
        const nextSharedType = sharedMainTypeFromPlatformContent(
          nextComposite.contentType,
          platform,
        );
        setSharedContentType(nextSharedType);
      }

      if (nextComposite.caption !== prevComposite.caption) {
        setManuallyEditedPlatforms((prev) => ({ ...prev, [platform]: true }));
        if (typeof captionOverrides[platform] === 'string') {
          setCaptionOverrides((prev) => ({ ...prev, [platform]: nextComposite.caption }));
        } else {
          setSharedCaption(nextComposite.caption);
        }
      }
      if (
        nextComposite.title !== prevComposite.title ||
        nextComposite.hashtags !== prevComposite.hashtags ||
        nextComposite.tags !== prevComposite.tags
      ) {
        setManuallyEditedPlatforms((prev) => ({ ...prev, [platform]: true }));
      }

      setPlatformSettings((prev) => ({
        ...prev,
        [platform]: nextComposite,
      }));
    },
    [platformDrafts, captionOverrides],
  );

  const deselectPlatform = (platform: PublishablePlatform) => {
    const platIds = new Set(accounts.filter((a) => a.platform === platform).map((a) => a.id));
    const nextPlatforms = selectedPlatforms.filter((p) => p !== platform);
    setSelectedPlatforms(nextPlatforms);
    setSelectedAccountIds((prev) => prev.filter((id) => !platIds.has(id)));
    if (activeEditorPlatform === platform && nextPlatforms.length > 0) {
      setActiveEditorPlatform(nextPlatforms[0]);
    }
  };

  const handleTogglePlatform = (platform: PublishablePlatform) => {
    hasAutoSelectedRef.current = true;
    if (selectedPlatforms.includes(platform)) {
      deselectPlatform(platform);
      return;
    }

    setSelectedPlatforms((prev) => [...prev, platform]);
    setActiveEditorPlatform(platform);
    const eligible = eligibleAccountsByPlatform[platform];
    if (eligible.length > 0) {
      setSelectedAccountIds((prev) =>
        prev.includes(eligible[0].id) ? prev : [...prev, eligible[0].id],
      );
    }
  };

  // Clicking a platform icon toggles it cleanly (selects if unselected; deselects if already selected)
  const handleActivatePlatform = (plat: PublishablePlatform) => {
    handleTogglePlatform(plat);
  };

  const handleToggleAccount = (accountId: string) => {
    const acct = accounts.find((a) => a.id === accountId);
    if (!acct) return;
    hasAutoSelectedRef.current = true;
    const plat = acct.platform as PublishablePlatform;
    const isSelected = selectedAccountIds.includes(accountId);
    if (isSelected) {
      const nextIds = selectedAccountIds.filter((id) => id !== accountId);
      setSelectedAccountIds(nextIds);
      const platIds = new Set(accounts.filter((a) => a.platform === plat).map((a) => a.id));
      if (!nextIds.some((id) => platIds.has(id))) {
        const nextPlatforms = selectedPlatforms.filter((p) => p !== plat);
        setSelectedPlatforms(nextPlatforms);
        if (activeEditorPlatform === plat && nextPlatforms.length > 0) {
          setActiveEditorPlatform(nextPlatforms[0]);
        }
      }
    } else {
      setSelectedAccountIds((prev) => [...prev, accountId]);
      if (!selectedPlatforms.includes(plat)) {
        setSelectedPlatforms((prev) => [...prev, plat]);
      }
      setActiveEditorPlatform(plat);
    }
  };

  const handleSelectAllEligible = () => {
    hasAutoSelectedRef.current = true;
    const allEligible = STUDIO_PLATFORMS.flatMap((p) => eligibleAccountsByPlatform[p]);
    if (allEligible.length === 0) {
      addToast({
        title: 'No connected eligible accounts found',
        description: 'Connect or grant publishing permissions in Connects first.',
        variant: 'info',
      });
      return;
    }
    const nextPlats = Array.from(
      new Set(allEligible.map((a) => a.platform as PublishablePlatform)),
    );
    setSelectedPlatforms(nextPlats);
    setSelectedAccountIds(allEligible.map((a) => a.id));
    if (nextPlats.length > 0 && !nextPlats.includes(activeEditorPlatform)) {
      setActiveEditorPlatform(nextPlats[0]);
    }
  };

  const handleClearAllAccounts = () => {
    hasAutoSelectedRef.current = true;
    setSelectedAccountIds([]);
    setSelectedPlatforms([]);
  };

  const handleSelectAllPlatform = (platform: PublishablePlatform) => {
    hasAutoSelectedRef.current = true;
    const eligibleIds = eligibleAccountsByPlatform[platform].map((a) => a.id);
    if (eligibleIds.length === 0) return;
    if (!selectedPlatforms.includes(platform)) {
      setSelectedPlatforms((prev) => [...prev, platform]);
    }
    setActiveEditorPlatform(platform);
    setSelectedAccountIds((prev) => Array.from(new Set([...prev, ...eligibleIds])));
  };

  const handleDeselectPlatform = (platform: PublishablePlatform) => {
    hasAutoSelectedRef.current = true;
    deselectPlatform(platform);
  };

  // Single Shared Media Upload handler (up to 5 images or 1 video; shared across compatible platforms!)
  const handleSharedMediaUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setHasInteracted(true);
    setSharedMediaError(null);

    const existingImgCount = sharedMedia.filter((m) => m.type === 'image').length;
    const incomingImages = files.filter((f) => f.type.startsWith('image/'));
    const incomingVideos = files.filter((f) => f.type.startsWith('video/'));

    if (incomingImages.length > 0 && existingImgCount + incomingImages.length > MAX_SHARED_IMAGES) {
      const remainingSlots = Math.max(0, MAX_SHARED_IMAGES - existingImgCount);
      setSharedMediaError(
        `Shared media supports up to ${MAX_SHARED_IMAGES} images total (${existingImgCount}/${MAX_SHARED_IMAGES} used). ${
          remainingSlots === 0
            ? 'Remove an image before adding another.'
            : `Only ${remainingSlots} more image(s) allowed.`
        }`,
      );
      if (remainingSlots === 0) return;
    }

    const allowedFiles =
      incomingImages.length > 0 && existingImgCount + incomingImages.length > MAX_SHARED_IMAGES
        ? [
            ...incomingVideos,
            ...incomingImages.slice(0, Math.max(0, MAX_SHARED_IMAGES - existingImgCount)),
          ]
        : files;

    if (allowedFiles.length === 0) return;

    setUploadingCount((c) => c + allowedFiles.length);
    const uploaded: MediaAttachment[] = [];

    try {
      for (const file of allowedFiles) {
        const attachment = await mediaService.uploadFileToR2(file);
        uploaded.push(attachment);
      }

      if (uploaded.length > 0) {
        setSharedMedia((prev) => {
          const next = [...prev, ...uploaded];
          const hasVideo = next.some((m) => m.type === 'video');
          const allImages = next.length > 0 && next.every((m) => m.type === 'image');
          if (hasVideo && (sharedContentType === 'text' || sharedContentType === 'post')) {
            setSharedContentType('video');
          } else if (allImages && sharedContentType === 'text') {
            setSharedContentType('post');
          }
          return next;
        });
      }
    } catch (err) {
      setSharedMediaError(getApiErrorMessage(err));
    } finally {
      setUploadingCount((c) => Math.max(0, c - allowedFiles.length));
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    void handleSharedMediaUpload(files);
    e.target.value = '';
  };

  const handleRemoveSharedMedia = (itemOrOriginalId: string) => {
    const orig = activeDraft.originalsByMediaId[itemOrOriginalId];
    const origId = orig?.id ?? itemOrOriginalId;

    setSharedMedia((prev) => prev.filter((m) => m.id !== origId));
    setDerivedByPlatform((prev) => {
      const next = { ...prev };
      for (const p of STUDIO_PLATFORMS) {
        if (next[p]?.[origId]) {
          const copy = { ...next[p] };
          delete copy[origId];
          next[p] = copy;
        }
      }
      return next;
    });
    setMediaEditsByPlatform((prev) => {
      const next = { ...prev };
      for (const p of STUDIO_PLATFORMS) {
        if (next[p]?.[origId]) {
          const copy = { ...next[p] };
          delete copy[origId];
          next[p] = copy;
        }
      }
      return next;
    });
    setSelectedMediaIdsByPlatform((prev) => {
      const next = { ...prev };
      for (const p of STUDIO_PLATFORMS) {
        if (next[p]) {
          next[p] = next[p]!.filter((id) => id !== origId);
        }
      }
      return next;
    });
    setSharedMediaError(null);
  };

  const handleMoveSharedMedia = (index: number, delta: -1 | 1) => {
    const item = activeDraft.mediaGallery[index];
    if (!item) return;
    const origId = activeDraft.originalsByMediaId[item.id]?.id ?? item.id;
    setSharedMedia((prev) => {
      const srcIdx = prev.findIndex((m) => m.id === origId);
      const target = srcIdx + delta;
      if (srcIdx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(srcIdx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleToggleSubsetSelection = (platform: PublishablePlatform, origId: string) => {
    const maxAllowed =
      platformDrafts[platform].contentType === 'story' ||
      platformDrafts[platform].contentType === 'reel' ||
      platformDrafts[platform].contentType === 'shorts'
        ? 1
        : PLATFORM_MAX_MEDIA[platform];

    setSelectedMediaIdsByPlatform((prev) => {
      const current = prev[platform] ?? sharedMedia.slice(0, maxAllowed).map((m) => m.id);
      if (maxAllowed === 1) {
        return { ...prev, [platform]: [origId] };
      }
      const exists = current.includes(origId);
      const next = exists
        ? current.filter((id) => id !== origId)
        : [...current, origId].slice(-maxAllowed);
      return { ...prev, [platform]: next };
    });
  };

  // Persist Draft & Per-Platform Configurations / Variants
  const buildBackendPlatformConfigs = useCallback((): Record<string, Record<string, unknown>> => {
    const configs: Record<string, Record<string, unknown>> = {};
    for (const p of selectedPlatforms) {
      const d = platformDrafts[p];
      configs[p] = {
        content_type: d.contentType,
        post_format: p === 'instagram' ? toInstagramLegacyFormat(d.contentType) : d.contentType,
        caption: d.caption,
        title: d.title || null,
        hashtags: d.hashtags,
        tags: d.tags,
        media_ids: d.mediaGallery.map((m) => m.id),
        alt_text: d.altText || null,
        media_alt_texts: d.mediaAltTexts,
        cover_media_id: d.coverMedia?.id ?? null,
        thumb_offset_ms: d.thumbOffsetMs ?? null,
        first_comment: p === 'instagram' || p === 'facebook' ? d.firstComment || null : null,
        location: p === 'instagram' || p === 'facebook' ? d.location || null : null,
        location_id: p === 'instagram' || p === 'facebook' ? d.locationId || null : null,
        share_to_feed: p === 'instagram' ? d.shareToFeed : true,
        collaborators: p === 'instagram' ? d.collaborators : [],
        is_ai_generated: d.isAiGenerated,
        disable_comments: d.disableComments,
        link_url: d.linkUrl || null,
        category_id: p === 'youtube' ? d.categoryId || null : null,
        default_language: p === 'youtube' ? d.defaultLanguage || null : null,
        recording_date: p === 'youtube' ? d.recordingDate || null : null,
        playlist_id: p === 'youtube' ? d.playlistId || null : null,
        made_for_kids: p === 'youtube' ? d.madeForKids : null,
        privacy_status: p === 'youtube' ? d.privacyStatus : null,
        embeddable: p === 'youtube' ? d.embeddable : true,
        public_stats_viewable: p === 'youtube' ? d.publicStatsViewable : true,
        license: p === 'youtube' ? d.license : null,
        visibility: p === 'linkedin' ? d.visibility : null,
        disable_reshare: p === 'linkedin' ? d.disableReshare : false,
        reply_settings: p === 'x' ? d.replySettings : null,
        board_id: p === 'pinterest' ? d.boardId || null : null,
        recipient_phone: p === 'whatsapp' ? d.recipientPhone.trim() || null : null,
        template_name:
          p === 'whatsapp' && d.contentType === 'template' ? d.templateName.trim() || null : null,
        template_language: p === 'whatsapp' ? d.templateLanguage.trim() || 'en_US' : null,
        whatsapp_consent_confirmed: p === 'whatsapp' ? d.whatsappConsentConfirmed : false,
        whatsapp_window_confirmed: p === 'whatsapp' ? d.whatsappWindowConfirmed : false,
        parse_mode: p === 'telegram' ? d.parseMode : null,
        board_section_id: p === 'pinterest' ? d.boardSectionId || null : null,
      };
    }
    return configs;
  }, [platformDrafts, selectedPlatforms]);

  const persistDraftAndVariants = async (
    requireConnectedDestinations: boolean,
  ): Promise<PostOut | null> => {
    if (requireConnectedDestinations && selectedEligibleAccounts.length === 0) {
      addToast({
        title: 'Select at least one connected account',
        description: 'Open Accounts to select connected accounts to publish to.',
        variant: 'error',
      });
      return null;
    }

    if (
      currentPostId &&
      currentPostStatus !== 'draft' &&
      currentPostStatus !== 'scheduled'
    ) {
      addToast({
        title: 'Post already locked by publishing lifecycle',
        description: 'Create a New Post or duplicate this draft to edit further.',
        variant: 'info',
      });
      return null;
    }

    const allMediaIds = Array.from(
      new Set([
        ...sharedMedia.map((m) => m.id),
        ...selectedPlatforms.flatMap((p) => [
          ...platformDrafts[p].mediaGallery.map((m) => m.id),
          ...(platformDrafts[p].coverMedia ? [platformDrafts[p].coverMedia!.id] : []),
        ]),
      ]),
    );
    const mergedMediaEdits: Record<string, Record<string, unknown>> = {};
    for (const p of selectedPlatforms) {
      for (const [mid, spec] of Object.entries(platformDrafts[p].mediaEdits)) {
        mergedMediaEdits[mid] = spec as unknown as Record<string, unknown>;
      }
    }

    const platformConfigs = buildBackendPlatformConfigs();
    const igDraft = platformDrafts.instagram;

    const payload = {
      title:
        platformDrafts.youtube.title?.trim() ||
        platformDrafts.pinterest.title?.trim() ||
        sharedCaption.trim().slice(0, 60) ||
        'Shared Post',
      description: sharedCaption,
      keywords: sharedHashtags,
      shared_content_type: sharedContentType,
      target_account_ids: selectedAccountIds,
      media_ids: allMediaIds,
      media_edits: mergedMediaEdits,
      platform_configs: platformConfigs,
      post_format: toInstagramLegacyFormat(igDraft.contentType),
      first_comment: igDraft.firstComment || null,
      location: igDraft.location || null,
      location_id: igDraft.locationId || null,
      share_to_feed: igDraft.shareToFeed,
      collaborators: igDraft.collaborators,
      is_ai_generated: igDraft.isAiGenerated,
      disable_comments: igDraft.disableComments,
      thumb_offset_ms: igDraft.thumbOffsetMs ?? null,
      cover_media_id: igDraft.coverMedia?.id ?? null,
    };

    let postOut = currentPostId
      ? await postingService.updatePost(currentPostId, {
          ...payload,
          version: currentPostVersion,
        })
      : await postingService.createPost(payload);

    for (const variant of postOut.variants) {
      const p = variant.platform as PublishablePlatform;
      if (!STUDIO_PLATFORMS.includes(p)) continue;
      const d = platformDrafts[p];
      postOut = await postingService.updateVariant(postOut.id, variant.id, {
        caption: d.caption,
        title: d.title || null,
        hashtags: d.hashtags,
        tags: d.tags,
        content_type: d.contentType,
        post_format: p === 'instagram' ? toInstagramLegacyFormat(d.contentType) : undefined,
        media_ids: d.mediaGallery.map((m) => m.id),
        alt_text: d.altText || null,
        media_alt_texts: d.mediaAltTexts,
        cover_media_id: d.coverMedia?.id ?? null,
        thumb_offset_ms: d.thumbOffsetMs ?? null,
        first_comment: p === 'instagram' || p === 'facebook' ? d.firstComment || null : null,
        location: p === 'instagram' || p === 'facebook' ? d.location || null : null,
        location_id: p === 'instagram' || p === 'facebook' ? d.locationId || null : null,
        share_to_feed: p === 'instagram' ? d.shareToFeed : true,
        collaborators: p === 'instagram' ? d.collaborators : [],
        is_ai_generated: d.isAiGenerated,
        disable_comments: d.disableComments,
        link_url: d.linkUrl || null,
        category_id: p === 'youtube' ? d.categoryId || null : null,
        default_language: p === 'youtube' ? d.defaultLanguage || null : null,
        recording_date: p === 'youtube' ? d.recordingDate || null : null,
        playlist_id: p === 'youtube' ? d.playlistId || null : null,
        made_for_kids: p === 'youtube' ? d.madeForKids : null,
        privacy_status: p === 'youtube' ? d.privacyStatus : null,
        embeddable: p === 'youtube' ? d.embeddable : true,
        public_stats_viewable: p === 'youtube' ? d.publicStatsViewable : true,
        license: p === 'youtube' ? d.license : null,
        visibility: p === 'linkedin' ? d.visibility : null,
        disable_reshare: p === 'linkedin' ? d.disableReshare : false,
        reply_settings: p === 'x' ? d.replySettings : null,
        board_id: p === 'pinterest' ? d.boardId || null : null,
        recipient_phone: p === 'whatsapp' ? d.recipientPhone.trim() || null : null,
        template_name:
          p === 'whatsapp' && d.contentType === 'template' ? d.templateName.trim() || null : null,
        template_language: p === 'whatsapp' ? d.templateLanguage.trim() || 'en_US' : null,
        whatsapp_consent_confirmed: p === 'whatsapp' ? d.whatsappConsentConfirmed : false,
        whatsapp_window_confirmed: p === 'whatsapp' ? d.whatsappWindowConfirmed : false,
        parse_mode: p === 'telegram' ? d.parseMode : null,
        board_section_id: p === 'pinterest' ? d.boardSectionId || null : null,
      });
    }

    setCurrentPostId(postOut.id);
    setCurrentPostVersion(postOut.version);
    setCurrentPostStatus(postOut.status as Post['status']);
    return postOut;
  };

  // Restore full shared + independent state when reopening any saved draft
  const hydrateFromPostOut = useCallback(async (postOut: PostOut) => {
    const mediaPoolRes = await mediaService
      .listMedia({ page: 1, page_size: 100 })
      .catch(() => ({ items: [] }));
    const mediaById = new Map<string, MediaAttachment>();
    for (const m of mediaPoolRes.items) {
      mediaById.set(m.id, mapMediaOutToAttachment(m));
    }

    const resolveMediaList = async (ids: string[]): Promise<MediaAttachment[]> => {
      const result: MediaAttachment[] = [];
      for (const id of ids) {
        let att = mediaById.get(id);
        if (!att) {
          try {
            const fetched = await mediaService.getMedia(id);
            att = mapMediaOutToAttachment(fetched);
            mediaById.set(id, att);
          } catch {
            continue;
          }
        }
        result.push(att);
      }
      return result;
    };

    const originalsMap = new Map<string, MediaAttachment>();
    const nextDerived: Partial<Record<PublishablePlatform, Record<string, MediaAttachment>>> = {};
    const nextEdits: Partial<Record<PublishablePlatform, Record<string, MediaEditSpec>>> = {};
    const nextOverrides: Partial<Record<PublishablePlatform, string | null>> = {};
    const nextSettings = createAllDefaultPlatformDrafts();

    // Seed shared originals from postOut.media_ids preserving upload order
    const topMedia = await resolveMediaList(postOut.media_ids ?? []);
    for (const item of topMedia) {
      if (!item.sourceMediaId) {
        originalsMap.set(item.id, item);
      } else {
        const [orig] = await resolveMediaList([item.sourceMediaId]);
        if (orig) originalsMap.set(orig.id, orig);
      }
    }

    const loadedPlatsRaw = Array.from(
      new Set<string>([
        ...postOut.variants.map((v) => v.platform),
        ...Object.keys(postOut.platform_configs ?? {}),
      ]),
    );
    const loadedPlats = loadedPlatsRaw.filter((p): p is PublishablePlatform =>
      STUDIO_PLATFORMS.includes(p as PublishablePlatform),
    );

    const baseSharedCaption = postOut.description ?? '';

    for (const p of STUDIO_PLATFORMS) {
      const cfg = postOut.platform_configs?.[p];
      const variant = postOut.variants.find((v) => v.platform === p);
      if (!cfg && !variant) continue;

      const src = (cfg ?? {}) as Record<string, unknown>;
      const rawMediaIds: string[] =
        Array.isArray(variant?.media_ids) && variant.media_ids.length > 0
          ? variant.media_ids
          : Array.isArray(src.media_ids)
            ? (src.media_ids as string[])
            : [];

      const platGallery = await resolveMediaList(rawMediaIds);
      const pDerived: Record<string, MediaAttachment> = {};
      const pEdits: Record<string, MediaEditSpec> = {};

      for (const item of platGallery) {
        if (item.sourceMediaId) {
          const [orig] = await resolveMediaList([item.sourceMediaId]);
          const origId = orig?.id ?? item.sourceMediaId;
          if (orig) originalsMap.set(origId, orig);
          pDerived[origId] = item;
          if (item.editSpec) pEdits[origId] = item.editSpec;
        } else {
          originalsMap.set(item.id, item);
          if (item.editSpec) pEdits[item.id] = item.editSpec;
        }
      }
      if (Object.keys(pDerived).length > 0) nextDerived[p] = pDerived;
      if (Object.keys(pEdits).length > 0) nextEdits[p] = pEdits;

      const coverId = variant?.cover_media_id ?? (src.cover_media_id as string | undefined) ?? null;
      const coverList = coverId ? await resolveMediaList([coverId]) : [];
      const pCap = variant?.caption ?? (src.caption as string | undefined) ?? baseSharedCaption;
      const wasAiGen = Boolean(
        variant?.is_ai_generated ?? variant?.ai_generated ?? src.is_ai_generated,
      );
      if (pCap !== baseSharedCaption || wasAiGen) {
        nextOverrides[p] = pCap;
      }

      nextSettings[p] = {
        ...createDefaultPlatformDraft(p),
        contentType: ((variant?.content_type ??
          (src.content_type as string | undefined) ??
          variant?.post_format ??
          nextSettings[p].contentType) as PlatformContentType),
        caption: pCap,
        title: variant?.title ?? (src.title as string | undefined) ?? '',
        hashtags: variant?.hashtags ?? (src.hashtags as string[] | undefined) ?? [],
        tags: variant?.tags ?? (src.tags as string[] | undefined) ?? [],
        mediaGallery: platGallery,
        mediaEdits: pEdits,
        originalsByMediaId: {},
        coverMedia: coverList[0] ?? null,
        thumbOffsetMs:
          variant?.thumb_offset_ms ?? (src.thumb_offset_ms as number | null | undefined) ?? null,
        altText: variant?.alt_text ?? (src.alt_text as string | undefined) ?? '',
        mediaAltTexts:
          variant?.media_alt_texts ??
          (src.media_alt_texts as Record<string, string> | undefined) ??
          {},
        firstComment: variant?.first_comment ?? (src.first_comment as string | undefined) ?? '',
        location: variant?.location ?? (src.location as string | undefined) ?? '',
        locationId: variant?.location_id ?? (src.location_id as string | undefined) ?? '',
        shareToFeed: variant?.share_to_feed ?? (src.share_to_feed as boolean | undefined) ?? true,
        collaborators: variant?.collaborators ?? (src.collaborators as string[] | undefined) ?? [],
        isAiGenerated: Boolean(variant?.is_ai_generated ?? src.is_ai_generated),
        disableComments: Boolean(variant?.disable_comments ?? src.disable_comments),
        linkUrl: variant?.link_url ?? (src.link_url as string | undefined) ?? '',
        categoryId: variant?.category_id ?? (src.category_id as string | undefined) ?? '22',
        defaultLanguage: variant?.default_language ?? (src.default_language as string | undefined) ?? 'en',
        recordingDate: variant?.recording_date ?? (src.recording_date as string | undefined) ?? '',
        playlistId: variant?.playlist_id ?? (src.playlist_id as string | undefined) ?? '',
        madeForKids:
          variant?.made_for_kids !== undefined
            ? variant.made_for_kids
            : ((src.made_for_kids as boolean | null | undefined) ?? null),
        privacyStatus:
          (variant?.privacy_status as PlatformVariantDraft['privacyStatus']) ??
          (src.privacy_status as PlatformVariantDraft['privacyStatus']) ??
          'private',
        embeddable: variant?.embeddable ?? (src.embeddable as boolean | undefined) ?? true,
        publicStatsViewable:
          variant?.public_stats_viewable ??
          (src.public_stats_viewable as boolean | undefined) ??
          true,
        license: ((variant?.license ??
          (src.license as string | undefined) ??
          'youtube') as PlatformVariantDraft['license']),
        visibility: ((variant?.visibility ??
          (src.visibility as string | undefined) ??
          'PUBLIC') as PlatformVariantDraft['visibility']),
        disableReshare: Boolean(variant?.disable_reshare ?? src.disable_reshare),
        replySettings: ((variant?.reply_settings ??
          (src.reply_settings as string | undefined) ??
          'everyone') as PlatformVariantDraft['replySettings']),
        boardId: variant?.board_id ?? (src.board_id as string | undefined) ?? '',
        boardSectionId: variant?.board_section_id ?? (src.board_section_id as string | undefined) ?? '',
        recipientPhone:
          variant?.recipient_phone ?? (src.recipient_phone as string | undefined) ?? '',
        templateName: variant?.template_name ?? (src.template_name as string | undefined) ?? '',
        templateLanguage:
          variant?.template_language ?? (src.template_language as string | undefined) ?? 'en_US',
        whatsappConsentConfirmed: Boolean(
          variant?.whatsapp_consent_confirmed ?? src.whatsapp_consent_confirmed,
        ),
        whatsappWindowConfirmed: Boolean(
          variant?.whatsapp_window_confirmed ?? src.whatsapp_window_confirmed,
        ),
        parseMode:
          ((variant?.parse_mode ?? src.parse_mode) as PlatformVariantDraft['parseMode']) ??
          (p === 'telegram' ? 'HTML' : null),
      };
    }

    const firstPlat = loadedPlats[0] ?? 'instagram';
    const inferredSharedCt: SharedMainContentType =
      postOut.shared_content_type ??
      sharedMainTypeFromPlatformContent(
        nextSettings[firstPlat]?.contentType ?? postOut.post_format ?? 'post',
        firstPlat,
      );

    setCurrentPostId(postOut.id);
    setCurrentPostVersion(postOut.version);
    setCurrentPostStatus(postOut.status as Post['status']);
    setSelectedPlatforms(loadedPlats.length > 0 ? loadedPlats : ['instagram']);
    setSelectedAccountIds(postOut.target_account_ids ?? []);
    setActiveEditorPlatform(firstPlat);
    setSharedContentType(inferredSharedCt);
    setSharedCaption(baseSharedCaption);
    setSharedHashtags(postOut.keywords ?? []);
    setSharedMedia(Array.from(originalsMap.values()));
    setDerivedByPlatform(nextDerived);
    setMediaEditsByPlatform(nextEdits);
    setCaptionOverrides(nextOverrides);
    setPlatformSettings(nextSettings);
    setManuallyEditedPlatforms({});
    setFacebookCrossPostEnabled(loadedPlats.includes('facebook'));
    setHasInteracted(false);
    setShowDrafts(false);
  }, []);

  const queryDraftId = searchParams.get('draft') || searchParams.get('edit');
  useEffect(() => {
    if (!queryDraftId) return;
    let cancelled = false;
    postingService
      .getPost(queryDraftId)
      .then((postOut) => {
        if (!cancelled) {
          void hydrateFromPostOut(postOut);
          setSearchParams({}, { replace: true });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [queryDraftId, hydrateFromPostOut, setSearchParams]);

  const executeResetComposer = () => {
    const def = defaultAccountSelection(accounts);
    setCurrentPostId(null);
    setCurrentPostVersion(1);
    setCurrentPostStatus('draft');
    setSelectedPlatforms(def.platforms);
    setSelectedAccountIds(def.accountIds);
    setActiveEditorPlatform(def.activePlatform);
    setSharedContentType('post');
    setSharedCaption('');
    setSharedHashtags([]);
    setSharedMedia([]);
    setDerivedByPlatform({});
    setMediaEditsByPlatform({});
    setSelectedMediaIdsByPlatform({});
    setCaptionOverrides({});
    setManuallyEditedPlatforms({});
    setPlatformSettings(createAllDefaultPlatformDrafts());
    setSharedMediaError(null);
    setPublishStatus(null);
    setProgressModalOpen(false);
    setHasInteracted(false);
    setScheduleOpen(false);
    publishIdempotencyRef.current = null;
    if (sseUnsubRef.current) {
      sseUnsubRef.current();
      sseUnsubRef.current = null;
    }
    if (statusPollRef.current !== null) {
      window.clearInterval(statusPollRef.current);
      statusPollRef.current = null;
    }
  };

  const handleRequestNewPost = () => {
    if (isComposerDirty && !currentPostId) {
      setNewPostConfirmOpen(true);
      return;
    }
    executeResetComposer();
  };

  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    try {
      const saved = await persistDraftAndVariants(false);
      if (saved) {
        addToast({
          title: 'Draft saved',
          description: `Saved synchronized draft across ${selectedPlatforms.length} platform(s).`,
          variant: 'success',
        });
        void loadAll();
      }
    } catch (err) {
      addToast({
        title: 'Unable to save draft',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setIsSavingDraft(false);
    }
  };

  const runAiGeneration = async (
    forceOverwrite: boolean,
    opts?: {
      scope?: 'all' | 'active';
      promptOverride?: string;
      instructions?: string;
    },
  ) => {
    if (isGeneratingAi) return;
    const effectiveScope = opts?.scope ?? aiScope;
    const targets: PublishablePlatform[] =
      effectiveScope === 'active' ? [activeEditorPlatform] : selectedPlatforms;

    if (targets.length === 0) {
      addToast({
        title: 'Select at least one platform',
        description: 'Choose one or more platforms before generating AI descriptions.',
        variant: 'info',
      });
      return;
    }

    const seedDescription = (opts?.promptOverride ?? aiBriefPrompt).trim() || sharedCaption.trim();
    const collectedMediaIds = Array.from(
      new Set([
        ...sharedMedia.map((m) => m.id),
        ...targets.flatMap((p) => platformDrafts[p].mediaGallery.map((m) => m.id)),
      ]),
    );

    if (!seedDescription && collectedMediaIds.length === 0) {
      setAiScope(effectiveScope);
      setAiModalOpen(true);
      addToast({
        title: 'Add a short description or upload media',
        description: 'Enter a topic brief or attach an image/video for Gemini AI to write from.',
        variant: 'info',
      });
      return;
    }

    const hasEditedTargets = targets.some(
      (p) =>
        manuallyEditedPlatforms[p] ||
        (typeof captionOverrides[p] === 'string' &&
          captionOverrides[p] !== '' &&
          !platformSettings[p].isAiGenerated),
    );
    if (!forceOverwrite && hasEditedTargets) {
      setAiPendingConfirmScope({
        scope: effectiveScope,
        promptOverride: opts?.promptOverride,
        instructions: opts?.instructions,
      });
      return;
    }

    const orderedTargets = targets.includes(activeEditorPlatform)
      ? [activeEditorPlatform, ...targets.filter((p) => p !== activeEditorPlatform)]
      : targets;

    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;

    setAiPendingConfirmScope(null);
    setAiModalOpen(false);
    setIsGeneratingAi(true);
    setAiGeneratingTargetLabel(
      orderedTargets.length === 1
        ? PLATFORM_LABELS[orderedTargets[0]]
        : `${orderedTargets.length} selected platforms`,
    );

    const applyGeneratedPlatform = (
      p: PublishablePlatform,
      gen: {
        caption?: string;
        title?: string | null;
        hashtags?: string[];
        tags?: string[];
        keywords?: string[];
        alt_text?: string | null;
      },
    ) => {
      if (gen.caption !== undefined) {
        setCaptionOverrides((prev) => ({
          ...prev,
          [p]: gen.caption as string,
        }));
      }
      setPlatformSettings((prev) => {
        const current = prev[p];
        const nextTags =
          Array.isArray(gen.tags) && gen.tags.length > 0 ? gen.tags : current.tags;
        const nextHashtags =
          Array.isArray(gen.hashtags) && gen.hashtags.length > 0
            ? gen.hashtags
            : Array.isArray(gen.keywords) && gen.keywords.length > 0
              ? gen.keywords
              : current.hashtags;
        return {
          ...prev,
          [p]: {
            ...current,
            caption: gen.caption ?? current.caption,
            title: gen.title !== undefined && gen.title !== null ? gen.title : current.title,
            tags: nextTags,
            hashtags: nextHashtags,
            altText: gen.alt_text ?? current.altText,
            isAiGenerated: true,
          },
        };
      });
    };

    let completedCount = 0;

    try {
      const platformFormats: Record<string, string> = {};
      for (const p of orderedTargets) {
        platformFormats[p] = platformDrafts[p].contentType;
      }

      const targetAccountIdsForScope = selectedAccountIds.filter((accId) => {
        const acc = accounts.find((a) => a.id === accId);
        return acc && orderedTargets.includes(acc.platform as PublishablePlatform);
      });

      const res = await aiContentService.generateDescriptionsStream(
        {
          platforms: orderedTargets,
          targetAccountIds: targetAccountIdsForScope,
          mediaIds: collectedMediaIds,
          description: seedDescription,
          tone: aiTone,
          preferredLanguage: aiLanguage,
          keywords: sharedHashtags,
          postFormat: toInstagramLegacyFormat(platformDrafts.instagram.contentType),
          platformFormats,
          instructions: opts?.instructions,
        },
        {
          signal: controller.signal,
          onStatus: (status) => {
            if (status.stage === 'preparing_media') {
              setAiGeneratingTargetLabel('preparing attached media');
            } else {
              setAiGeneratingTargetLabel(
                orderedTargets.length === 1
                  ? PLATFORM_LABELS[orderedTargets[0]]
                  : `${orderedTargets.length} selected platforms`,
              );
            }
          },
          onPlatformDelta: (delta) => {
            if (delta.caption !== undefined) {
              setCaptionOverrides((prev) => ({
                ...prev,
                [delta.platform]: delta.caption as string,
              }));
            }
            setPlatformSettings((prev) => ({
              ...prev,
              [delta.platform]: {
                ...prev[delta.platform],
                caption: delta.caption ?? prev[delta.platform].caption,
                title: delta.title ?? prev[delta.platform].title,
                isAiGenerated: true,
              },
            }));
            setAiGeneratingTargetLabel(`streaming ${PLATFORM_LABELS[delta.platform]}`);
          },
          onPlatformComplete: ({ platform, data }) => {
            completedCount += 1;
            applyGeneratedPlatform(platform, data);
            setManuallyEditedPlatforms((prev) => ({ ...prev, [platform]: false }));
            if (orderedTargets.length > 1) {
              setAiGeneratingTargetLabel(
                `${completedCount}/${orderedTargets.length} platforms ready`,
              );
            }
          },
        },
      );

      const generatedMap = res.descriptions_by_platform ?? {};
      for (const p of orderedTargets) {
        const gen = generatedMap[p];
        if (!gen) continue;
        applyGeneratedPlatform(p, gen);
      }

      setManuallyEditedPlatforms((prev) => {
        const next = { ...prev };
        for (const p of orderedTargets) {
          next[p] = false;
        }
        return next;
      });
      setHasInteracted(true);
      addToast({
        title: `Generated AI copy for ${orderedTargets.length === 1 ? PLATFORM_LABELS[orderedTargets[0]] : `${orderedTargets.length} platforms`}`,
        description: `Model: ${res.model}. Review or edit before publishing.`,
        variant: 'success',
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      addToast({
        title: 'AI generation failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      if (aiAbortRef.current === controller) {
        aiAbortRef.current = null;
      }
      setIsGeneratingAi(false);
      setAiGeneratingTargetLabel('');
    }
  };

  const handleRegenerateActivePlatform = async () => {
    await runAiGeneration(false, {
      scope: 'active',
      instructions:
        aiBriefPrompt.trim() ||
        `Produce a fresh alternative variation specifically tailored for ${PLATFORM_LABELS[activeEditorPlatform]}.`,
    });
  };

  const startStatusTracking = (postId: string, initialStatus: PublishStatusResponse) => {
    const applyLatestStatus = (snap: PublishStatusResponse) => {
      setPublishStatus(snap);
      setCurrentPostStatus(snap.post_status as Post['status']);
      if (snap.pending_jobs === 0) {
        if (statusPollRef.current !== null) {
          window.clearInterval(statusPollRef.current);
          statusPollRef.current = null;
        }
        void loadAll();
      }
    };

    applyLatestStatus(initialStatus);
    setProgressModalOpen(true);

    if (sseUnsubRef.current) {
      sseUnsubRef.current();
      sseUnsubRef.current = null;
    }
    if (statusPollRef.current !== null) {
      window.clearInterval(statusPollRef.current);
      statusPollRef.current = null;
    }

    sseUnsubRef.current = postingService.subscribePostEvents(postId, {
      onSnapshot: (snap) => applyLatestStatus(snap),
      onEvent: (eventName, payload) => {
        const jId = typeof payload.job_id === 'string' ? payload.job_id : null;
        if (jId) {
          setPublishStatus((prev) => {
            if (!prev) return prev;
            const nextJobs = prev.jobs.map((job) => {
              if (job.id !== jId) return job;
              const nextStatus =
                typeof payload.status === 'string'
                  ? (payload.status as PublishJobOut['status'])
                  : eventName === 'media.uploading' || eventName === 'media.upload_progress'
                    ? 'uploading_media'
                    : eventName === 'platform.processing'
                      ? 'processing'
                      : eventName === 'platform.publishing'
                        ? 'publishing'
                        : eventName === 'platform.retrying'
                          ? 'retrying'
                          : eventName === 'platform.published'
                            ? 'published'
                            : eventName === 'platform.failed'
                              ? 'failed'
                              : job.status;
              return {
                ...job,
                status: nextStatus,
                status_message:
                  typeof payload.status_message === 'string'
                    ? payload.status_message
                    : job.status_message,
                upload_progress_pct:
                  typeof payload.upload_progress_pct === 'number'
                    ? payload.upload_progress_pct
                    : job.upload_progress_pct,
                external_post_id:
                  typeof payload.external_post_id === 'string'
                    ? payload.external_post_id
                    : job.external_post_id,
                external_post_url:
                  typeof payload.external_post_url === 'string'
                    ? payload.external_post_url
                    : job.external_post_url,
                error_code:
                  typeof payload.error_code === 'string' ? payload.error_code : job.error_code,
                error_message:
                  typeof payload.error_message === 'string'
                    ? payload.error_message
                    : job.error_message,
              };
            });
            const completed = nextJobs.filter((j) => j.status === 'published').length;
            const failed = nextJobs.filter((j) => j.status === 'failed' || j.status === 'unknown').length;
            const processing = nextJobs.filter((j) => j.status === 'processing').length;
            const pending = nextJobs.filter((j) =>
              ['pending', 'queued', 'uploading_media', 'processing', 'publishing', 'retrying'].includes(
                j.status,
              ),
            ).length;
            return {
              ...prev,
              completed_jobs: completed,
              failed_jobs: failed,
              processing_jobs: processing,
              pending_jobs: pending,
              jobs: nextJobs,
            };
          });
        }
        if (
          eventName === 'platform.processing' ||
          eventName === 'platform.published' ||
          eventName === 'platform.failed' ||
          eventName === 'post.completed' ||
          eventName === 'post.partially_published'
        ) {
          void postingService.getPublishStatus(postId).then(applyLatestStatus).catch(() => {});
        }
      },
      onError: () => {
        void postingService.getPublishStatus(postId).then(applyLatestStatus).catch(() => {});
      },
    });

    if (initialStatus.pending_jobs > 0) {
      statusPollRef.current = window.setInterval(() => {
        void postingService.getPublishStatus(postId).then(applyLatestStatus).catch(() => {});
      }, 2500);
    }
  };

  const handleConfirmPublish = async () => {
    if (isSubmittingPublish) return;
    setIsSubmittingPublish(true);
    try {
      const postOut = await persistDraftAndVariants(true);
      if (!postOut) return;

      const validation = await postingService.validatePost(postOut.id);
      if (!validation.all_valid) {
        const failed = validation.variants
          .filter((v) => !v.is_valid)
          .flatMap((v) => v.errors);
        addToast({
          title: 'Validation prevented publishing',
          description: failed[0] || 'Check destination settings and media constraints.',
          variant: 'error',
        });
        return;
      }

      if (publishMode === 'schedule') {
        const scheduledUtcIso = istInputsToUtcIso(scheduleDateIst, scheduleTimeIst);
        if (!scheduledUtcIso) {
          addToast({
            title: 'Invalid schedule date/time',
            description: 'Provide a valid IST date and time.',
            variant: 'error',
          });
          return;
        }
        const scheduledOut = await schedulingService.schedulePost(postOut.id, {
          scheduled_at: scheduledUtcIso,
          timezone: INDIA_TIME_ZONE,
          expected_version: postOut.version,
          confirm_schedule: true,
        });
        setConfirmModalOpen(false);
        setCurrentPostStatus('scheduled');
        addToast({
          title: 'Scheduled in IST',
          description: `Scheduled for ${formatIstDate(scheduledOut.scheduled_at_utc)} ${formatIstTime12h(scheduledOut.scheduled_at_utc)} IST.`,
          variant: 'success',
        });
        void loadAll();
        return;
      }

      const publishablePlats = Array.from(
        new Set(selectedEligibleAccounts.map((a) => a.platform as PublishablePlatform)),
      );
      if (!publishIdempotencyRef.current) {
        publishIdempotencyRef.current =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `pub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      }
      const statusRes = await postingService.publishPost(postOut.id, {
        confirm_publish: true,
        expected_version: postOut.version,
        platforms: publishablePlats,
        account_ids: selectedEligibleAccounts.map((a) => a.id),
        idempotency_key: publishIdempotencyRef.current,
      });

      publishIdempotencyRef.current = null;
      setConfirmModalOpen(false);
      startStatusTracking(postOut.id, statusRes);
      addToast({
        title: 'Publishing started',
        description: `Dispatched ${statusRes.total_jobs} independent job(s).`,
        variant: 'success',
      });
      void loadAll();
    } catch (err) {
      publishIdempotencyRef.current = null;
      addToast({
        title: 'Publishing failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setIsSubmittingPublish(false);
    }
  };

  const handleRetrySingleJob = async (job: PublishJobOut) => {
    if (!currentPostId) return;
    setRetryingJobId(job.id);
    try {
      const res = await postingService.retryJobs(currentPostId, [job.id]);
      startStatusTracking(currentPostId, res);
      addToast({
        title: 'Retry queued',
        description: `Retrying ${PLATFORM_LABELS[job.platform as PublishablePlatform] ?? job.platform} only.`,
        variant: 'info',
      });
    } catch (err) {
      addToast({
        title: 'Retry failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setRetryingJobId(null);
    }
  };

  // Resolve Preview Account independently of selection
  const platformConnectedList = useMemo(
    () => listConnectedAccountsForPlatform(accounts, activeEditorPlatform),
    [accounts, activeEditorPlatform],
  );
  const preferredPreviewId =
    activePreviewAccountByPlatform[activeEditorPlatform] ??
    selectedAccountsByPlatform[activeEditorPlatform][0]?.id ??
    platformConnectedList[0]?.id ??
    null;
  const resolvedPreviewAuthor = resolveSocialPreviewAuthor(
    accounts,
    activeEditorPlatform,
    preferredPreviewId,
  );

  const compatibleOtherPlatforms = useMemo(() => {
    const item = activeDraft.mediaGallery[editorInitialIndex];
    if (!item) return [];
    return selectedPlatforms.filter((p) => p !== activeEditorPlatform && !(p === 'youtube' && item.type === 'image'));
  }, [activeDraft.mediaGallery, editorInitialIndex, selectedPlatforms, activeEditorPlatform]);

  const draftedPosts = useMemo(
    () => posts.filter((p) => p.status === 'draft'),
    [posts],
  );

  const destinationAccountCount = selectedEligibleAccounts.length;
  const destinationPlatformCount = useMemo(
    () => new Set(selectedEligibleAccounts.map((a) => a.platform)).size,
    [selectedEligibleAccounts],
  );
  const totalBlockingErrors = selectedPlatforms.reduce(
    (sum, p) => sum + validationByPlatform[p].errors.length,
    0,
  );
  const showValidationSummaryBar =
    destinationAccountCount > 0 && totalBlockingErrors > 0 && (hasInteracted || isComposerDirty);

  const sharedImageCount = sharedMedia.filter((m) => m.type === 'image').length;

  const openPublishConfirm = (mode: 'now' | 'schedule') => {
    setHasInteracted(true);
    setPublishMode(mode);
    if (destinationAccountCount === 0) {
      addToast({
        title: 'No connected account selected',
        description: 'Select at least one connected eligible account before publishing or scheduling.',
        variant: 'error',
      });
      return;
    }
    setConfirmModalOpen(true);
  };

  // Reusable Preview Panel Content (used in Desktop Right Column & Mobile Full-Screen Preview Modal)
  const renderPreviewPanel = () => (
    <div className="space-y-3">
      {/* Preview Platform Tabs & Account Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedPlatforms.map((p) => {
            const active = p === activeEditorPlatform;
            const brand = PLATFORM_BRAND_COLORS[p];
            return (
              <button
                key={`prev-tab-${p}`}
                type="button"
                onClick={() => setActiveEditorPlatform(p)}
                style={
                  active
                    ? { backgroundColor: brand.bg, borderColor: brand.border, color: brand.fg }
                    : undefined
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? ''
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                }`}
              >
                <PlatformIcon platform={p} variant="glyph" size={12} />
                <span>{PLATFORM_LABELS[p]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {platformConnectedList.length > 0 && (
            <select
              aria-label="Preview account selector"
              value={resolvedPreviewAuthor.account?.id ?? ''}
              onChange={(e) =>
                setActivePreviewAccountByPlatform((prev) => ({
                  ...prev,
                  [activeEditorPlatform]: e.target.value,
                }))
              }
              className="max-w-[140px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--fg-ink)] outline-none"
            >
              {platformConnectedList.map((a) => (
                <option key={a.id} value={a.id}>
                  @{a.username}
                </option>
              ))}
            </select>
          )}
          {resolvedPreviewAuthor.account && (
            <button
              type="button"
              disabled={isGeneratingAi}
              onClick={() => void handleRegenerateActivePlatform()}
              title="Regenerate caption for active account"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
            >
              <Sparkles size={11} className="text-[var(--accent)]" />
            </button>
          )}
        </div>
      </div>

      {/* Synchronized Compatibility Summary Checklist across Selected Platforms */}
      {selectedPlatforms.length > 0 && (
        <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          {selectedPlatforms.map((p) => {
            const sync = platformSyncInfo[p];
            const isPreviewOnly = validationByPlatform[p].isPreviewOnly;
            const activeItem = platformDrafts[p].mediaGallery[0];
            const ratioBadge =
              activeItem && platformDrafts[p].mediaEdits[activeItem.id]?.aspectRatio
                ? platformDrafts[p].mediaEdits[activeItem.id].aspectRatio
                : 'Original';

            return (
              <button
                key={`sync-row-${p}`}
                type="button"
                onClick={() => setActiveEditorPlatform(p)}
                className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[11px] transition hover:bg-[var(--surface-hover)] ${
                  p === activeEditorPlatform ? 'bg-[var(--accent-soft)]' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <PlatformIcon platform={p} size={14} />
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--fg-ink)]">
                      {PLATFORM_LABELS[p]}
                      {isPreviewOnly && (
                        <span className="ml-1.5 font-normal text-[var(--fg-muted)]">(preview only)</span>
                      )}
                    </p>
                    <p className="truncate text-[10px] text-[var(--fg-muted)]">
                      {!sync.supported
                        ? sync.message
                        : `${platformDrafts[p].contentType.replace('_', ' ')} · ${ratioBadge}`}
                    </p>
                  </div>
                </div>
                {sync.supported ? (
                  <CheckCircle2 size={14} className="shrink-0 text-emerald-500" />
                ) : (
                  <AlertCircle size={14} className="shrink-0 text-amber-500" />
                )}
              </button>
            );
          })}
        </div>
      )}

      <PlatformPostPreview
        platform={activeEditorPlatform}
        authorName={resolvedPreviewAuthor.authorName}
        authorHandle={resolvedPreviewAuthor.authorHandle}
        authorAvatarUrl={resolvedPreviewAuthor.authorAvatarUrl}
        caption={activeDraft.caption}
        title={activeDraft.title}
        hashtags={activeDraft.hashtags}
        mediaItems={activeDraft.mediaGallery}
        media={activeDraft.mediaGallery[0] ?? null}
        postFormat={toInstagramLegacyFormat(activeDraft.contentType)}
        contentType={activeDraft.contentType}
        location={activeDraft.location}
        firstComment={activeDraft.firstComment}
        collaborators={activeDraft.collaborators}
        isAiGenerated={activeDraft.isAiGenerated}
        disableComments={activeDraft.disableComments}
        coverPreviewUrl={activeDraft.coverMedia?.previewUrl ?? null}
        linkUrl={activeDraft.linkUrl}
        visibility={
          activeEditorPlatform === 'youtube'
            ? activeDraft.privacyStatus
            : activeEditorPlatform === 'linkedin'
              ? activeDraft.visibility
              : undefined
        }
        replySettings={activeDraft.replySettings}
        recipientPhone={activeDraft.recipientPhone}
        templateName={activeDraft.templateName}
        templateLanguage={activeDraft.templateLanguage}
        parseMode={activeDraft.parseMode}
      />
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* Compact Create Post Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-[var(--fg-ink)] sm:text-xl">
              Create Post
            </h1>
            {currentPostId && (
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--fg-muted)]">
                {currentPostStatus} v{currentPostVersion}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Publish synchronized content with independent platform settings and ratios
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowDrafts((v) => !v)}
            title="Saved Drafts"
            aria-label="Toggle saved drafts"
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
              showDrafts
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--fg-ink)] hover:border-[var(--border-strong)]'
            }`}
          >
            <FolderOpen size={14} />
            <span className="hidden sm:inline">Drafts ({draftedPosts.length})</span>
            <span className="sm:hidden text-[11px]">{draftedPosts.length}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobilePreviewOpen(true);
              } else {
                setDesktopPreviewVisible((v) => !v);
              }
            }}
            title="Live Preview"
            aria-label="Toggle live preview"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--border-strong)]"
          >
            <Eye size={14} />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <button
            type="button"
            onClick={handleRequestNewPost}
            title="Start New Post"
            aria-label="Start new post"
            className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 text-xs font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)]"
          >
            <Plus size={14} />
            <span className="hidden sm:inline">New</span>
          </button>
        </div>
      </div>

      {/* Live Job Status Tracker */}
      {publishStatus && (
        <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {publishStatus.pending_jobs > 0 ? (
                <Loader2 size={15} className="animate-spin text-[var(--accent)]" />
              ) : publishStatus.failed_jobs > 0 ? (
                <AlertCircle size={15} className="text-amber-500" />
              ) : (
                <CheckCircle2 size={15} className="text-emerald-500" />
              )}
              <span className="text-xs font-bold text-[var(--fg-ink)]">
                Publishing Status: {publishStatus.completed_jobs}/{publishStatus.total_jobs} published
                {publishStatus.failed_jobs > 0 ? `, ${publishStatus.failed_jobs} failed` : ''}
                {publishStatus.pending_jobs > 0 ? `, ${publishStatus.pending_jobs} in progress` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setProgressModalOpen(true)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
            >
              View Progress
            </button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {publishStatus.jobs.map((job) => {
              const acct = accounts.find((a) => a.id === job.social_account_id);
              const plat = job.platform as PublishablePlatform;
              return (
                <div
                  key={job.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <PlatformIcon platform={plat} size={13} />
                      <span className="truncate font-semibold text-[var(--fg-ink)]">
                        @{acct?.username ?? job.account_username ?? job.social_account_id}
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-[var(--fg-muted)]">
                      {job.error_message || job.status_message || `Status: ${job.status}`}
                      {typeof job.upload_progress_pct === 'number' && job.status === 'uploading_media'
                        ? ` (${job.upload_progress_pct}%)`
                        : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {job.status === 'published' && job.external_post_url && (
                      <a
                        href={job.external_post_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        View
                      </a>
                    )}
                    {job.status === 'failed' && (
                      <button
                        type="button"
                        disabled={retryingJobId === job.id}
                        onClick={() => void handleRetrySingleJob(job)}
                        className="inline-flex items-center gap-1 rounded border border-red-500/40 px-2 py-0.5 text-[10px] font-semibold text-red-500 hover:bg-red-500/10"
                      >
                        <RefreshCw
                          size={10}
                          className={retryingJobId === job.id ? 'animate-spin' : ''}
                        />
                        Retry
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showDrafts ? (
        <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[var(--fg-ink)]">Saved Drafts</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Reopen any draft with full shared content and independent platform settings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDrafts(false)}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-ink)]"
            >
              Back to Post
            </button>
          </div>

          {draftedPosts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-8 text-center text-xs text-[var(--fg-muted)]">
              No saved drafts yet. Compose a post and tap Save Draft.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {draftedPosts.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      void postingService
                        .getPost(d.id)
                        .then((out) => hydrateFromPostOut(out))
                        .catch((err) =>
                          addToast({
                            title: 'Failed to load draft',
                            description: getApiErrorMessage(err),
                            variant: 'error',
                          }),
                        );
                    }}
                    className="space-y-1.5 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      {d.platforms.map((p) => (
                        <PlatformIcon key={p} platform={p} size={13} />
                      ))}
                      <span className="truncate text-xs font-bold text-[var(--fg-ink)]">
                        {d.title}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-[11px] text-[var(--fg-muted)]">
                      {d.summary || '(No text)'}
                    </p>
                  </button>
                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--fg-muted)]">
                    <span>{d.targetAccountIds?.length ?? 0} account(s)</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void duplicatePost(d.id).then((cloned) => {
                            void postingService.getPost(cloned.id).then(hydrateFromPostOut);
                            addToast({ title: 'Draft duplicated', variant: 'success' });
                          });
                        }}
                        className="rounded border border-[var(--border-subtle)] px-2 py-0.5 hover:text-[var(--fg-ink)]"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void deletePost(d.id).then(() => {
                            if (currentPostId === d.id) executeResetComposer();
                            addToast({ title: 'Draft deleted', variant: 'info' });
                          });
                        }}
                        aria-label={`Delete ${d.title}`}
                        className="rounded border border-red-500/30 p-1 text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div
          className={`grid items-start gap-6 ${
            desktopPreviewVisible ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
          }`}
        >
          {/* Left Column: Shared Synchronized Editor & Collapsible Platform Settings */}
          <div className={`space-y-4 ${desktopPreviewVisible ? 'lg:col-span-7' : ''}`}>
            {/* Single Platform Strip & Compact Account Sheet */}
            <AccountSelectorSheet
              accounts={accounts}
              selectedPlatforms={selectedPlatforms}
              selectedAccountIds={selectedAccountIds}
              activeEditorPlatform={activeEditorPlatform}
              errorCountByPlatform={errorCountByPlatform}
              incompatReasonByPlatform={incompatReasonByPlatform}
              onActivatePlatform={handleActivatePlatform}
              onTogglePlatform={handleTogglePlatform}
              onToggleAccount={handleToggleAccount}
              onSelectAllEligible={handleSelectAllEligible}
              onClearAllAccounts={handleClearAllAccounts}
              onSelectAllPlatform={handleSelectAllPlatform}
              onDeselectPlatform={handleDeselectPlatform}
            />

            {/* Single Shared Content Type Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--fg-ink)]">Content type</span>
                <span className="text-[11px] text-[var(--fg-muted)]">
                  Synced across compatible platforms
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Shared content type"
                className="flex flex-wrap gap-1.5"
              >
                {SHARED_CONTENT_TYPES.map((ct) => {
                  const active = sharedContentType === ct.id;
                  return (
                    <button
                      key={ct.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setHasInteracted(true);
                        setSharedContentType(ct.id);
                      }}
                      className={`min-h-10 flex-1 rounded-xl border px-3 text-xs font-semibold transition sm:flex-none ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg-ink)]'
                      }`}
                    >
                      {ct.label}
                    </button>
                  );
                })}
              </div>

              {/* Compatibility notices when selected platforms do not support chosen shared content type */}
              {selectedPlatforms.some((p) => !platformSyncInfo[p].supported) && (
                <div className="space-y-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-[var(--fg-ink)]">
                  {selectedPlatforms
                    .filter((p) => !platformSyncInfo[p].supported && platformSyncInfo[p].message)
                    .map((p) => (
                      <div key={`compat-${p}`} className="flex items-start gap-1.5">
                        <AlertCircle size={13} className="mt-0.5 shrink-0 text-amber-500" />
                        <span>
                          <strong>{PLATFORM_LABELS[p]}:</strong> {platformSyncInfo[p].message}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Single Shared Caption / Description Card */}
            <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="shared-caption-input"
                    className="text-xs font-bold text-[var(--fg-ink)]"
                  >
                    {hasExplicitCaptionOverride
                      ? `${PLATFORM_LABELS[activeEditorPlatform]} Description`
                      : 'Description'}
                  </label>
                  {activeDraft.isAiGenerated && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)]">
                      <Sparkles size={10} className="text-[var(--accent)]" /> AI
                    </span>
                  )}
                  {hasExplicitCaptionOverride && (
                    <button
                      type="button"
                      onClick={() => {
                        setCaptionOverrides((prev) => ({ ...prev, [activeEditorPlatform]: null }));
                        setManuallyEditedPlatforms((prev) => ({
                          ...prev,
                          [activeEditorPlatform]: false,
                        }));
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                    >
                      <RotateCcw size={10} /> Reset to Shared
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      activeDraft.caption.length > activeCharLimit
                        ? 'text-red-500'
                        : 'text-[var(--fg-muted)]'
                    }`}
                  >
                    {activeDraft.caption.length.toLocaleString()} /{' '}
                    {activeCharLimit.toLocaleString()} ({PLATFORM_LABELS[activeEditorPlatform]})
                  </span>
                  <button
                    type="button"
                    disabled={isGeneratingAi}
                    onClick={() => void runAiGeneration(false, { scope: 'all' })}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-bold text-[#1B1B1B] transition hover:opacity-90 disabled:opacity-60"
                  >
                    {isGeneratingAi ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Sparkles size={12} />
                    )}
                    <span>{isGeneratingAi ? 'Generating...' : 'Generate with AI'}</span>
                  </button>
                </div>
              </div>

              {/* AI Language, Tone, Regenerate Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label="AI output language"
                    value={aiLanguage}
                    disabled={isGeneratingAi}
                    onChange={(e) => setAiLanguage(e.target.value)}
                    className="min-h-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px] font-medium text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
                  >
                    {INDIAN_LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="AI tone"
                    value={aiTone}
                    disabled={isGeneratingAi}
                    onChange={(e) =>
                      setAiTone(
                        e.target.value as 'professional' | 'engaging' | 'casual' | 'concise',
                      )
                    }
                    className="min-h-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px] font-medium text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
                  >
                    <option value="engaging">Engaging</option>
                    <option value="professional">Professional</option>
                    <option value="casual">Casual</option>
                    <option value="concise">Concise</option>
                  </select>

                  <button
                    type="button"
                    disabled={isGeneratingAi}
                    onClick={() => setAiModalOpen(true)}
                    className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px] font-semibold text-[var(--fg-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--fg-ink)]"
                  >
                    <SlidersHorizontal size={11} />
                    <span>Brief / Options</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isGeneratingAi || selectedPlatforms.length === 0}
                    onClick={() => void handleRegenerateActivePlatform()}
                    title={`Regenerate description for ${PLATFORM_LABELS[activeEditorPlatform]} only`}
                    className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-semibold text-[var(--fg-ink)] transition hover:border-[var(--accent)] disabled:opacity-50"
                  >
                    <RefreshCw size={11} className={isGeneratingAi ? 'animate-spin' : ''} />
                    <span>Regenerate {PLATFORM_LABELS[activeEditorPlatform]}</span>
                  </button>

                  {selectedPlatforms.length > 1 && (
                    <button
                      type="button"
                      disabled={isGeneratingAi}
                      onClick={() =>
                        void runAiGeneration(false, {
                          scope: 'all',
                          instructions:
                            aiBriefPrompt.trim() ||
                            'Write fresh, distinct platform-native variations.',
                        })
                      }
                      className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 text-[11px] font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--accent)] hover:text-[#1B1B1B] disabled:opacity-50"
                    >
                      <RefreshCw size={11} className={isGeneratingAi ? 'animate-spin' : ''} />
                      <span>Regenerate All ({selectedPlatforms.length})</span>
                    </button>
                  )}
                </div>
              </div>

              {isGeneratingAi && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--fg-ink)]"
                >
                  <Sparkles size={14} className="shrink-0 animate-pulse text-[var(--accent)]" />
                  <span className="flex-1">
                    Generating tailored descriptions with Gemini AI ({aiGeneratingTargetLabel || 'selected platforms'})...
                  </span>
                  <button
                    type="button"
                    onClick={() => aiAbortRef.current?.abort()}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)]"
                  >
                    Stop
                  </button>
                  <Loader2 size={14} className="shrink-0 animate-spin text-[var(--accent)]" />
                </div>
              )}

              <textarea
                id="shared-caption-input"
                rows={4}
                disabled={isGeneratingAi}
                value={activeDraft.caption}
                onChange={(e) => {
                  const val = e.target.value;
                  setHasInteracted(true);
                  if (hasExplicitCaptionOverride) {
                    setManuallyEditedPlatforms((prev) => ({
                      ...prev,
                      [activeEditorPlatform]: true,
                    }));
                    setCaptionOverrides((prev) => ({ ...prev, [activeEditorPlatform]: val }));
                  } else {
                    setSharedCaption(val);
                  }
                }}
                placeholder="Write your post idea or description, attach optional media, and click Generate with AI..."
                className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--fg-ink)] placeholder:text-[var(--fg-muted)] outline-none focus:border-[var(--accent)] disabled:opacity-60"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={12} />
                  {hasExplicitCaptionOverride
                    ? `Custom text active for ${PLATFORM_LABELS[activeEditorPlatform]} only`
                    : selectedPlatforms.length === 0
                      ? 'No publishing platform selected — showing draft preview'
                      : `Shared across ${selectedPlatforms.length} selected platform${selectedPlatforms.length === 1 ? '' : 's'}`}
                </span>
                {!hasExplicitCaptionOverride && selectedPlatforms.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCaptionOverrides((prev) => ({
                        ...prev,
                        [activeEditorPlatform]: sharedCaption,
                      }))
                    }
                    className="text-[10px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                  >
                    Customize for {PLATFORM_LABELS[activeEditorPlatform]} only
                  </button>
                )}
              </div>
            </div>

            {/* Single Shared Media Collection (up to 5 images or 1 video) */}
            <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[var(--fg-ink)]">Media</span>
                  <span className="ml-2 text-[11px] text-[var(--fg-muted)]">
                    Original uploaded once to R2 · Crop/Trim independent per platform
                  </span>
                </div>
                <span className="text-[11px] font-semibold tabular-nums text-[var(--fg-muted)]">
                  {sharedImageCount}/{MAX_SHARED_IMAGES} images
                </span>
              </div>

              {sharedMediaError && (
                <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-ink)]">
                  <AlertCircle size={13} className="mt-0.5 shrink-0 text-amber-500" />
                  <span>{sharedMediaError}</span>
                </div>
              )}

              {activeSyncInfo.limitWarning && (
                <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-[var(--fg-ink)]">
                  <p>{activeSyncInfo.limitWarning}</p>
                  {sharedMedia.length > 1 && activeEditorPlatform !== 'youtube' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[var(--fg-muted)]">
                        Choose items for {PLATFORM_LABELS[activeEditorPlatform]}:
                      </span>
                      {sharedMedia.map((orig, idx) => {
                        const chosen = activeDraft.mediaGallery.some(
                          (m) => (activeDraft.originalsByMediaId[m.id]?.id ?? m.id) === orig.id,
                        );
                        return (
                          <button
                            key={`subset-${orig.id}`}
                            type="button"
                            onClick={() => handleToggleSubsetSelection(activeEditorPlatform, orig.id)}
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${
                              chosen
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)]'
                            }`}
                          >
                            #{idx + 1} {orig.name.slice(0, 12)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {sharedMedia.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                  {activeDraft.mediaGallery.map((item, idx) => {
                    const origId = activeDraft.originalsByMediaId[item.id]?.id ?? item.id;
                    const editSpec =
                      activeDraft.mediaEdits[origId] ?? activeDraft.mediaEdits[item.id];
                    const ratioLabel =
                      editSpec?.aspectRatio && editSpec.aspectRatio !== 'original'
                        ? editSpec.aspectRatio
                        : item.type === 'video'
                          ? 'Video'
                          : 'Original';

                    return (
                      <div
                        key={`${activeEditorPlatform}-${item.id}`}
                        className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      >
                        <div className="relative aspect-square w-full overflow-hidden bg-black/5">
                          {item.type === 'video' ? (
                            item.thumbnailUrl ? (
                              <img
                                src={item.thumbnailUrl}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-[#1B1B1B] text-white/75">
                                <Film size={22} />
                              </div>
                            )
                          ) : item.type === 'document' || item.type === 'audio' ? (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[var(--surface-muted)] p-2 text-center">
                              <FileText size={20} className="text-[var(--accent)]" />
                              <span className="line-clamp-2 break-all text-[9px] font-semibold text-[var(--fg-muted)]">
                                {item.name}
                              </span>
                            </div>
                          ) : (
                            <img
                              src={item.previewUrl}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          )}

                          <span className="absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                            {PLATFORM_LABELS[activeEditorPlatform].slice(0, 2).toUpperCase()} ·{' '}
                            {ratioLabel}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleRemoveSharedMedia(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="absolute top-1 right-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600"
                          >
                            <X size={13} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-1 border-t border-[var(--border-subtle)] px-1.5 py-1">
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveSharedMedia(idx, -1)}
                              aria-label="Move media left"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] disabled:opacity-30"
                            >
                              <ChevronLeft size={14} />
                            </button>
                            <button
                              type="button"
                              disabled={idx >= activeDraft.mediaGallery.length - 1}
                              onClick={() => handleMoveSharedMedia(idx, 1)}
                              aria-label="Move media right"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] disabled:opacity-30"
                            >
                              <ChevronRight size={14} />
                            </button>
                          </div>

                          {(item.type === 'image' || item.type === 'video') && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditorInitialIndex(idx);
                                setEditorModalOpen(true);
                              }}
                              aria-label={`Crop or trim ${item.name} for ${PLATFORM_LABELS[activeEditorPlatform]}`}
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 text-[10px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
                            >
                              <Scissors size={11} />
                              Crop
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm,application/pdf,.doc,.docx,.ppt,.pptx,.txt,audio/mpeg,audio/mp4,audio/ogg,audio/aac,audio/wav,.mp3,.m4a,.ogg,.wav"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <button
                type="button"
                disabled={uploadingCount > 0}
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-3 text-center transition hover:border-[var(--accent)] disabled:opacity-60"
              >
                {uploadingCount > 0 ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg-ink)]">
                    <Loader2 size={16} className="animate-spin text-[var(--accent)]" />
                    <span>Uploading {uploadingCount} file(s) to R2...</span>
                  </div>
                ) : (
                  <>
                    <ImagePlus size={20} className="text-[var(--accent)]" />
                    <span className="text-xs font-bold text-[var(--fg-ink)]">
                      {sharedMedia.length === 0
                        ? 'Add photos or video'
                        : `Add more media (${sharedImageCount}/${MAX_SHARED_IMAGES} images)`}
                    </span>
                    <span className="text-[11px] text-[var(--fg-muted)]">
                      Upload once for all platforms · Max {MAX_SHARED_IMAGES} images
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* Collapsible Platform-Specific Settings (only renders independent fields; shared inputs hidden) */}
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
              <button
                type="button"
                onClick={() => setPlatformSettingsOpen((v) => !v)}
                aria-expanded={platformSettingsOpen}
                className="flex min-h-12 w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition hover:bg-[var(--surface-hover)]"
              >
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal size={15} className="text-[var(--fg-muted)]" />
                  <span className="text-xs font-bold text-[var(--fg-ink)]">
                    Platform settings ({PLATFORM_LABELS[activeEditorPlatform]})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {totalBlockingErrors > 0 && hasInteracted && (
                    <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                      Needs details
                    </span>
                  )}
                  <ChevronDown
                    size={16}
                    className={`text-[var(--fg-muted)] transition-transform ${
                      platformSettingsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {platformSettingsOpen && (
                <div className="border-t border-[var(--border-subtle)] p-3.5 space-y-3">
                  {/* Platform Switcher Pills inside Settings */}
                  {selectedPlatforms.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] pb-2.5">
                      {selectedPlatforms.map((p) => {
                        const active = p === activeEditorPlatform;
                        const brand = PLATFORM_BRAND_COLORS[p];
                        return (
                          <button
                            key={`set-tab-${p}`}
                            type="button"
                            onClick={() => setActiveEditorPlatform(p)}
                            style={
                              active
                                ? {
                                    backgroundColor: brand.bg,
                                    borderColor: brand.border,
                                    color: brand.fg,
                                  }
                                : undefined
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                              active
                                ? ''
                                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                            }`}
                          >
                            <PlatformIcon platform={p} variant="glyph" size={12} />
                            <span>{PLATFORM_LABELS[p]}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activeEditorPlatform === 'instagram' && (
                    <InstagramComposer
                      hideSharedInputs
                      draft={platformDrafts.instagram}
                      selectedIgAccounts={selectedAccountsByPlatform.instagram}
                      connectedFacebookAccounts={eligibleAccountsByPlatform.facebook}
                      facebookCrossPostEnabled={facebookCrossPostEnabled}
                      sharedOriginals={sharedMedia}
                      isUploading={uploadingCount > 0}
                      uploadingCount={uploadingCount}
                      mediaError={sharedMediaError}
                      validationErrors={activeValidation.errors}
                      validationWarnings={activeValidation.warnings}
                      onChangeDraft={(up) => updatePlatformSettingsDraft('instagram', up)}
                      onUploadFiles={(files) => void handleSharedMediaUpload(files)}
                      onOpenEditor={(idx) => {
                        setEditorInitialIndex(idx);
                        setEditorModalOpen(true);
                      }}
                      onRemoveMedia={handleRemoveSharedMedia}
                      onMoveMedia={handleMoveSharedMedia}
                      onImportSharedMedia={() => {}}
                      onToggleFacebookCrossPost={() => setFacebookCrossPostEnabled((v) => !v)}
                    />
                  )}

                  {activeEditorPlatform === 'facebook' && (
                    <FacebookComposer
                      hideSharedInputs
                      draft={platformDrafts.facebook}
                      selectedAccounts={selectedAccountsByPlatform.facebook}
                      sharedOriginals={sharedMedia}
                      isUploading={uploadingCount > 0}
                      uploadingCount={uploadingCount}
                      mediaError={sharedMediaError}
                      validationErrors={activeValidation.errors}
                      validationWarnings={activeValidation.warnings}
                      onChangeDraft={(up) => updatePlatformSettingsDraft('facebook', up)}
                      onUploadFiles={(files) => void handleSharedMediaUpload(files)}
                      onOpenEditor={(idx) => {
                        setEditorInitialIndex(idx);
                        setEditorModalOpen(true);
                      }}
                      onRemoveMedia={handleRemoveSharedMedia}
                      onMoveMedia={handleMoveSharedMedia}
                      onImportSharedMedia={() => {}}
                    />
                  )}

                  {activeEditorPlatform === 'youtube' && (
                    <YouTubeComposer
                      hideSharedInputs
                      draft={platformDrafts.youtube}
                      selectedAccounts={selectedAccountsByPlatform.youtube}
                      sharedOriginals={sharedMedia}
                      isUploading={uploadingCount > 0}
                      uploadingCount={uploadingCount}
                      mediaError={sharedMediaError}
                      validationErrors={activeValidation.errors}
                      validationWarnings={activeValidation.warnings}
                      onChangeDraft={(up) => updatePlatformSettingsDraft('youtube', up)}
                      onUploadFiles={(files) => void handleSharedMediaUpload(files)}
                      onOpenEditor={(idx) => {
                        setEditorInitialIndex(idx);
                        setEditorModalOpen(true);
                      }}
                      onRemoveMedia={handleRemoveSharedMedia}
                      onMoveMedia={handleMoveSharedMedia}
                      onImportSharedMedia={() => {}}
                    />
                  )}

                  {activeEditorPlatform === 'linkedin' && (
                    <LinkedInComposer
                      hideSharedInputs
                      draft={platformDrafts.linkedin}
                      selectedAccounts={selectedAccountsByPlatform.linkedin}
                      sharedOriginals={sharedMedia}
                      isUploading={uploadingCount > 0}
                      uploadingCount={uploadingCount}
                      mediaError={sharedMediaError}
                      validationErrors={activeValidation.errors}
                      validationWarnings={activeValidation.warnings}
                      onChangeDraft={(up) => updatePlatformSettingsDraft('linkedin', up)}
                      onUploadFiles={(files) => void handleSharedMediaUpload(files)}
                      onOpenEditor={(idx) => {
                        setEditorInitialIndex(idx);
                        setEditorModalOpen(true);
                      }}
                      onRemoveMedia={handleRemoveSharedMedia}
                      onMoveMedia={handleMoveSharedMedia}
                      onImportSharedMedia={() => {}}
                    />
                  )}

                  {activeEditorPlatform === 'x' && (
                    <XComposer
                      hideSharedInputs
                      draft={platformDrafts.x}
                      selectedAccounts={selectedAccountsByPlatform.x}
                      sharedOriginals={sharedMedia}
                      isUploading={uploadingCount > 0}
                      uploadingCount={uploadingCount}
                      mediaError={sharedMediaError}
                      validationErrors={activeValidation.errors}
                      validationWarnings={activeValidation.warnings}
                      onChangeDraft={(up) => updatePlatformSettingsDraft('x', up)}
                      onUploadFiles={(files) => void handleSharedMediaUpload(files)}
                      onOpenEditor={(idx) => {
                        setEditorInitialIndex(idx);
                        setEditorModalOpen(true);
                      }}
                      onRemoveMedia={handleRemoveSharedMedia}
                      onMoveMedia={handleMoveSharedMedia}
                      onImportSharedMedia={() => {}}
                    />
                  )}

                  {activeEditorPlatform === 'pinterest' && (
                    <PinterestComposer
                      hideSharedInputs
                      draft={platformDrafts.pinterest}
                      selectedAccounts={selectedAccountsByPlatform.pinterest}
                      sharedOriginals={sharedMedia}
                      isUploading={uploadingCount > 0}
                      uploadingCount={uploadingCount}
                      mediaError={sharedMediaError}
                      validationErrors={activeValidation.errors}
                      validationWarnings={activeValidation.warnings}
                      onChangeDraft={(up) => updatePlatformSettingsDraft('pinterest', up)}
                      onUploadFiles={(files) => void handleSharedMediaUpload(files)}
                      onOpenEditor={(idx) => {
                        setEditorInitialIndex(idx);
                        setEditorModalOpen(true);
                      }}
                      onRemoveMedia={handleRemoveSharedMedia}
                      onMoveMedia={handleMoveSharedMedia}
                      onImportSharedMedia={() => {}}
                    />
                  )}

                  {activeEditorPlatform === 'whatsapp' && (
                    <WhatsAppComposer
                      hideSharedInputs
                      draft={platformDrafts.whatsapp}
                      selectedAccounts={selectedAccountsByPlatform.whatsapp}
                      sharedOriginals={sharedMedia}
                      isUploading={uploadingCount > 0}
                      uploadingCount={uploadingCount}
                      mediaError={sharedMediaError}
                      validationErrors={activeValidation.errors}
                      validationWarnings={activeValidation.warnings}
                      onChangeDraft={(up) => updatePlatformSettingsDraft('whatsapp', up)}
                      onUploadFiles={(files) => void handleSharedMediaUpload(files)}
                      onOpenEditor={(idx) => {
                        setEditorInitialIndex(idx);
                        setEditorModalOpen(true);
                      }}
                      onRemoveMedia={handleRemoveSharedMedia}
                      onMoveMedia={handleMoveSharedMedia}
                      onImportSharedMedia={() => {}}
                    />
                  )}

                  {activeEditorPlatform === 'telegram' && (
                    <TelegramComposer
                      hideSharedInputs
                      draft={platformDrafts.telegram}
                      selectedAccounts={selectedAccountsByPlatform.telegram}
                      sharedOriginals={sharedMedia}
                      isUploading={uploadingCount > 0}
                      uploadingCount={uploadingCount}
                      mediaError={sharedMediaError}
                      validationErrors={activeValidation.errors}
                      validationWarnings={activeValidation.warnings}
                      onChangeDraft={(up) => updatePlatformSettingsDraft('telegram', up)}
                      onUploadFiles={(files) => void handleSharedMediaUpload(files)}
                      onOpenEditor={(idx) => {
                        setEditorInitialIndex(idx);
                        setEditorModalOpen(true);
                      }}
                      onRemoveMedia={handleRemoveSharedMedia}
                      onMoveMedia={handleMoveSharedMedia}
                      onImportSharedMedia={() => {}}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Mobile Live Preview Trigger Bar (opens Full-Screen Mobile Preview) */}
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(true)}
              className="flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-left transition hover:border-[var(--border-strong)] lg:hidden"
            >
              <div className="flex items-center gap-2.5">
                <Eye size={15} className="text-[var(--fg-muted)]" />
                <span className="text-xs font-bold text-[var(--fg-ink)]">Live preview</span>
              </div>
              <ChevronRight size={16} className="text-[var(--fg-muted)]" />
            </button>

            {/* Optional Schedule Picker (IST Asia/Kolkata) */}
            {scheduleOpen && (
              <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--fg-ink)]">
                    <CalendarClock size={14} className="text-[var(--accent)]" />
                    Schedule Time (IST — Asia/Kolkata)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setScheduleOpen(false);
                      setPublishMode('now');
                    }}
                    className="text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                  >
                    Switch to Publish Now
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[var(--fg-muted)]">
                      Date (IST)
                    </label>
                    <input
                      type="date"
                      min={getTodayIstDateInput()}
                      value={scheduleDateIst}
                      onChange={(e) => setScheduleDateIst(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase text-[var(--fg-muted)]">
                      Time (IST)
                    </label>
                    <input
                      type="time"
                      value={scheduleTimeIst}
                      onChange={(e) => setScheduleTimeIst(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Desktop Sticky Live Preview */}
          {desktopPreviewVisible && (
            <div className="hidden lg:sticky lg:top-24 lg:col-span-5 lg:block">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
                {renderPreviewPanel()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Solid Theme-Aware Bottom Publishing Bar (Sticky inside <main>, zero blur, zero sidebar/nav overlap) */}
      <div className="sticky bottom-16 z-30 -mx-4 mt-4 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 md:bottom-0 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
            <span className="font-semibold text-[var(--fg-ink)]">
              {destinationAccountCount} account{destinationAccountCount === 1 ? '' : 's'} ·{' '}
              {destinationPlatformCount} platform{destinationPlatformCount === 1 ? '' : 's'}
            </span>
            {showValidationSummaryBar && (
              <button
                type="button"
                onClick={() => setPlatformSettingsOpen(true)}
                className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-[var(--surface-card)] px-2.5 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
              >
                <XCircle size={12} />
                {totalBlockingErrors} issue{totalBlockingErrors === 1 ? '' : 's'} — tap to review
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSavingDraft}
              onClick={() => void handleSaveDraft()}
              aria-label="Save Draft"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--border-strong)] disabled:opacity-50"
            >
              {isSavingDraft ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              <span className="hidden sm:inline">Save Draft</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!scheduleOpen) {
                  setScheduleOpen(true);
                  setPublishMode('schedule');
                } else {
                  openPublishConfirm('schedule');
                }
              }}
              aria-label="Schedule"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--border-strong)]"
            >
              <CalendarClock size={15} />
              <span className="hidden sm:inline">
                {scheduleOpen ? 'Confirm Schedule' : 'Schedule'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openPublishConfirm('now')}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-[#1B1B1B] transition hover:brightness-95 sm:flex-none"
            >
              <Send size={14} />
              Publish to {destinationAccountCount} account
              {destinationAccountCount === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Full-Screen Live Preview Modal */}
      <Modal
        open={mobilePreviewOpen}
        onClose={() => setMobilePreviewOpen(false)}
        title="Live Preview"
        subtitle="Exact content & ratio for selected platforms"
        maxWidthClass="max-w-lg"
        fullScreenMobile
      >
        {renderPreviewPanel()}
      </Modal>

      {/* Platform-Isolated Media Crop & Video Trim Modal */}
      <MediaCropEditorModal
        open={editorModalOpen}
        onClose={() => setEditorModalOpen(false)}
        platform={activeEditorPlatform}
        postFormat={toInstagramLegacyFormat(activeDraft.contentType)}
        contentType={activeDraft.contentType}
        mediaItems={activeDraft.mediaGallery}
        initialIndex={editorInitialIndex}
        originalsByMediaId={activeDraft.originalsByMediaId}
        compatibleOtherPlatforms={compatibleOtherPlatforms}
        onApplyProcessed={(_idx, originalMedia, processedMedia, editSpec, alsoApplyPlatforms) => {
          setDerivedByPlatform((prev) => ({
            ...prev,
            [activeEditorPlatform]: {
              ...(prev[activeEditorPlatform] ?? {}),
              [originalMedia.id]: processedMedia,
            },
          }));
          setMediaEditsByPlatform((prev) => ({
            ...prev,
            [activeEditorPlatform]: {
              ...(prev[activeEditorPlatform] ?? {}),
              [originalMedia.id]: editSpec,
            },
          }));

          if (alsoApplyPlatforms && alsoApplyPlatforms.length > 0) {
            for (const otherPlat of alsoApplyPlatforms) {
              const allowedRatios = getPlatformRatioOptions(
                otherPlat,
                platformDrafts[otherPlat].contentType,
              );
              if (allowedRatios.includes(editSpec.aspectRatio)) {
                setDerivedByPlatform((prev) => ({
                  ...prev,
                  [otherPlat]: {
                    ...(prev[otherPlat] ?? {}),
                    [originalMedia.id]: processedMedia,
                  },
                }));
                setMediaEditsByPlatform((prev) => ({
                  ...prev,
                  [otherPlat]: {
                    ...(prev[otherPlat] ?? {}),
                    [originalMedia.id]: editSpec,
                  },
                }));
              }
            }
          }
          setEditorModalOpen(false);
        }}
        onResetToOriginal={(_idx, originalMedia) => {
          setDerivedByPlatform((prev) => {
            const copy = { ...(prev[activeEditorPlatform] ?? {}) };
            delete copy[originalMedia.id];
            return { ...prev, [activeEditorPlatform]: copy };
          });
          setMediaEditsByPlatform((prev) => {
            const copy = { ...(prev[activeEditorPlatform] ?? {}) };
            delete copy[originalMedia.id];
            return { ...prev, [activeEditorPlatform]: copy };
          });
        }}
        onSelectReelCover={(coverMedia, thumbOffsetMs) => {
          setPlatformSettings((prev) => ({
            ...prev,
            [activeEditorPlatform]: {
              ...prev[activeEditorPlatform],
              coverMedia,
              thumbOffsetMs,
            },
          }));
        }}
      />

      {/* Final Publishing Confirmation Summary */}
      <PublishingConfirmationModal
        open={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        selectedAccounts={selectedEligibleAccounts}
        platformDrafts={platformDrafts}
        publishMode={publishMode}
        scheduleDateIst={scheduleDateIst}
        scheduleTimeIst={scheduleTimeIst}
        isSubmitting={isSubmittingPublish}
        onDeselectAccount={(accountId) =>
          setSelectedAccountIds((prev) => prev.filter((id) => id !== accountId))
        }
        onConfirm={() => void handleConfirmPublish()}
      />

      {/* AI Content Generator Modal */}
      <Modal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI Copy Generator"
        subtitle="Generate synchronized shared copy or custom platform variations."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
              Topic / Product Brief
            </label>
            <textarea
              rows={3}
              value={aiBriefPrompt}
              onChange={(e) => setAiBriefPrompt(e.target.value)}
              placeholder="Describe what you're announcing, key points, audience..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--fg-muted)]">Scope</label>
              <select
                value={aiScope}
                onChange={(e) => setAiScope(e.target.value as 'all' | 'active')}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--fg-ink)] outline-none"
              >
                <option value="all">Shared across all ({selectedPlatforms.length})</option>
                <option value="active">Custom for {PLATFORM_LABELS[activeEditorPlatform]}</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--fg-muted)]">Tone</label>
              <select
                value={aiTone}
                onChange={(e) =>
                  setAiTone(
                    e.target.value as 'professional' | 'engaging' | 'casual' | 'concise',
                  )
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--fg-ink)] outline-none"
              >
                <option value="engaging">Engaging</option>
                <option value="professional">Professional</option>
                <option value="casual">Casual</option>
                <option value="concise">Concise</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--fg-muted)]">Language</label>
              <select
                value={aiLanguage}
                onChange={(e) => setAiLanguage(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 text-xs text-[var(--fg-ink)] outline-none"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAiModalOpen(false)}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-muted)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isGeneratingAi}
              onClick={() => void runAiGeneration(false, { scope: aiScope })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[#1B1B1B] disabled:opacity-50"
            >
              {isGeneratingAi ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              Generate with AI
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={aiPendingConfirmScope !== null}
        onClose={() => setAiPendingConfirmScope(null)}
        onConfirm={() => {
          const pending = aiPendingConfirmScope;
          if (!pending) return;
          void runAiGeneration(true, pending);
        }}
        title="Replace manually edited descriptions?"
        description="One or more selected platforms have manually edited content. Replace them with freshly generated Gemini AI descriptions? Unselected platforms will remain untouched."
        confirmLabel="Replace Edited Copy"
      />

      <ConfirmDialog
        open={newPostConfirmOpen}
        onClose={() => setNewPostConfirmOpen(false)}
        onConfirm={executeResetComposer}
        title="Discard unsaved post?"
        description="Starting a new post will clear the current shared caption, media selection, and unsaved settings."
        confirmLabel="Start New Post"
      />

      <PublishingProgressModal
        open={progressModalOpen}
        onClose={() => setProgressModalOpen(false)}
        onViewHistory={() => {
          setProgressModalOpen(false);
          navigate('/app/history');
        }}
        publishStatus={publishStatus}
        accounts={accounts}
        retryingJobId={retryingJobId}
        onRetryJob={(job) => void handleRetrySingleJob(job)}
      />
    </div>
  );
}
