import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Hash,
  MapPin,
  Play,
  Plus,
  Save,
  Search,
  SlidersHorizontal,
  Smile,
  Tag,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  PLATFORM_BRAND_COLORS,
  PLATFORM_LABELS,
  PlatformIcon,
} from '../../components/ui/PlatformIcon';
import { PlatformPostPreview } from '../../components/ui/PlatformPostPreview';
import { aiContentService, mapVariantToUiContent } from '../../services/aiContentService';
import { getApiErrorMessage } from '../../services/apiClient';
import { mediaService } from '../../services/mediaService';
import { extractPlatformPreviewText, mapPostOutToUi, postingService } from '../../services/postingService';
import { mapScheduledOutToUi, schedulingService } from '../../services/schedulingService';
import { useAccountStore } from '../../store/accountStore';
import { useAuthStore } from '../../store/authStore';
import { usePostStore } from '../../store/postStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToastStore } from '../../store/toastStore';
import type {
  MediaAttachment,
  PlatformContent,
  PublishablePlatform,
  ScheduledPost,
} from '../../types';
import type { PostOut } from '../../types/api';
import { formatDateByPreference } from '../../utils/formatters';
import {
  formatIstDate,
  formatIstTime12h,
  getIstYmdKey,
  getTodayIstDateInput,
  INDIA_TIME_ZONE,
  istInputsToUtcIso,
  toBackendAiTone,
  toBackendLanguageCode,
  toIstDateAndTimeInputs,
} from '../../utils/istTime';
import {
  formatSocialAccountAuthor,
  listPublishableAccountsForPlatform,
  resolveSocialPreviewAuthor,
} from '../../utils/socialPreviewAuthor';

type CalendarView = 'month' | 'week' | 'day';

const SCHED_PLATFORMS: PublishablePlatform[] = [
  'instagram',
  'facebook',
  'linkedin',
  'x',
  'youtube',
  'pinterest',
];

const INDIAN_TIMEZONE = INDIA_TIME_ZONE;

const STICKER_LIST = [
  { label: 'grinning', char: '😀' },
  { label: 'smiley', char: '😃' },
  { label: 'smile', char: '😄' },
  { label: 'grin', char: '😁' },
  { label: 'laughing', char: '😆' },
  { label: 'sweat smile', char: '😅' },
  { label: 'rofl', char: '🤣' },
  { label: 'joy', char: '😂' },
  { label: 'slightly smiling', char: '🙂' },
  { label: 'upside down', char: '🙃' },
  { label: 'melting', char: '🫠' },
  { label: 'wink', char: '😉' },
  { label: 'blush', char: '😊' },
  { label: 'innocent', char: '😇' },
  { label: 'smiling hearts', char: '🥰' },
  { label: 'heart eyes', char: '😍' },
  { label: 'star struck', char: '🤩' },
  { label: 'kissing heart', char: '😘' },
  { label: 'yum', char: '😋' },
  { label: 'stuck out tongue', char: '😛' },
  { label: 'zany', char: '🤪' },
  { label: 'money mouth', char: '🤑' },
  { label: 'hug', char: '🤗' },
  { label: 'thinking', char: '🤔' },
  { label: 'sunglasses', char: '😎' },
  { label: 'fire', char: '🔥' },
  { label: 'sparkles', char: '✨' },
  { label: 'party', char: '🎉' },
  { label: 'rocket', char: '🚀' },
  { label: '100', char: '💯' },
  { label: 'heart', char: '❤️' },
  { label: 'clap', char: '👏' },
  { label: 'raised hands', char: '🙌' },
  { label: 'thumbs up', char: '👍' },
  { label: 'target', char: '🎯' },
  { label: 'bulb', char: '💡' },
];

export function SchedulingPage() {
  const [view, setView] = useState<CalendarView>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [platformFilter, setPlatformFilter] = useState<'all' | PublishablePlatform>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ScheduledPost['status']>('all');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Unified Split Panel state
  const [panelOpen, setPanelOpen] = useState(false);
  const [activeSchedule, setActiveSchedule] = useState<ScheduledPost | null>(null);
  const [isGeneratingOutput, setIsGeneratingOutput] = useState(false);
  const [revealCount, setRevealCount] = useState<number>(Number.MAX_SAFE_INTEGER);
  const generationTimerRef = useRef<number | null>(null);
  const typewriterRef = useRef<number | null>(null);

  const [formTitle, setFormTitle] = useState('');
  const [formCaption, setFormCaption] = useState('');
  const [formDate, setFormDate] = useState(() => getTodayIstDateInput());
  const [formTime, setFormTime] = useState('10:00');
  const [formPlatforms, setFormPlatforms] = useState<PublishablePlatform[]>(['instagram', 'linkedin']);
  const [formAccountIds, setFormAccountIds] = useState<string[]>([]);
  const [draftPostId, setDraftPostId] = useState<string | null>(null);
  const [postFormat, setPostFormat] = useState<'post' | 'reel' | 'story'>('post');
  const [publishMode, setPublishMode] = useState<'automatic' | 'notify_me'>('automatic');
  const [firstComment, setFirstComment] = useState('');
  const [collaborators, setCollaborators] = useState('');
  const [locationText, setLocationText] = useState('');
  const [locationId, setLocationId] = useState('');
  const [activeOption, setActiveOption] = useState<'text' | 'topics' | 'tag_products' | null>(null);
  const [optionText, setOptionText] = useState('');
  const [optionTopics, setOptionTopics] = useState('');
  const [optionProducts, setOptionProducts] = useState('');
  const [stickerOpen, setStickerOpen] = useState(false);
  const [stickerSearch, setStickerSearch] = useState('');
  const [frequentStickers, setFrequentStickers] = useState<string[]>(['🔥', '✨', '🚀', '😊']);
  const [musicTrack, setMusicTrack] = useState('');
  const [shareToFeed, setShareToFeed] = useState(true);
  const [autoAdaptPlatforms, setAutoAdaptPlatforms] = useState(false);
  const [formGallery, setFormGallery] = useState<MediaAttachment[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [invalidFields, setInvalidFields] = useState<{
    title?: boolean;
    caption?: boolean;
    platforms?: boolean;
  }>({});
  const [shakeActive, setShakeActive] = useState(false);

  const [activePreviewPlatform, setActivePreviewPlatform] = useState<PublishablePlatform>('instagram');
  const [activePreviewAccountId, setActivePreviewAccountId] = useState<string | null>(null);
  const [editablePlatformContent, setEditablePlatformContent] = useState<
    Partial<Record<PublishablePlatform, PlatformContent>>
  >({});
  const [editableVariantByAccount, setEditableVariantByAccount] = useState<
    Record<string, PlatformContent>
  >({});
  const [previewDirty, setPreviewDirty] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ScheduledPost | null>(null);
  const [showLivePostConfirm, setShowLivePostConfirm] = useState(false);

  const session = useAuthStore((s) => s.session);
  const requireVerifiedForAction = useAuthStore((s) => s.requireVerifiedForAction);
  const accounts = useAccountStore((s) => s.accounts);
  const loadAccounts = useAccountStore((s) => s.loadAccounts);
  const settings = useSettingsStore((s) => s.settings);
  const {
    posts,
    schedules,
    loadAll,
    upsertPost,
    upsertSchedule,
    removeScheduleByPostId,
    refreshPostStatus,
  } = usePostStore();
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    if (!session?.isVerified) return;
    void loadAccounts();
    void loadAll();
  }, [session?.isVerified, loadAccounts, loadAll]);

  const filteredSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (platformFilter !== 'all' && !s.platforms.includes(platformFilter)) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      return true;
    });
  }, [schedules, platformFilter, statusFilter]);

  const calendarDays = useMemo(() => {
    if (view === 'day') return [cursorDate];
    if (view === 'week') {
      const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
      const end = endOfWeek(cursorDate, { weekStartsOn: 1 });
      const days: Date[] = [];
      let d = start;
      while (d <= end) {
        days.push(d);
        d = addDays(d, 1);
      }
      return days;
    }
    const start = startOfMonth(cursorDate);
    const end = endOfMonth(cursorDate);
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [view, cursorDate]);

  const navigateCalendar = (dir: -1 | 1) => {
    if (view === 'month') {
      setCursorDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)));
    } else if (view === 'week') {
      setCursorDate((d) => (dir === 1 ? addWeeks(d, 1) : subWeeks(d, 1)));
    } else {
      setCursorDate((d) => (dir === 1 ? addDays(d, 1) : subDays(d, 1)));
    }
  };

  const [todayStart, setTodayStart] = useState<Date>(() => startOfDay(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = startOfDay(new Date());
      setTodayStart((prev) => (prev.getTime() === next.getTime() ? prev : next));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const minDateStr = getTodayIstDateInput();

  useEffect(() => {
    if (!panelOpen) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [panelOpen]);

  useEffect(() => {
    return () => {
      if (generationTimerRef.current) {
        window.clearTimeout(generationTimerRef.current);
      }
      if (typewriterRef.current) {
        window.clearInterval(typewriterRef.current);
      }
    };
  }, []);

  const stopTypewriter = () => {
    if (typewriterRef.current) {
      window.clearInterval(typewriterRef.current);
      typewriterRef.current = null;
    }
    setRevealCount(Number.MAX_SAFE_INTEGER);
  };

  const startTypewriter = () => {
    if (typewriterRef.current) {
      window.clearInterval(typewriterRef.current);
    }
    let count = 0;
    setRevealCount(0);
    typewriterRef.current = window.setInterval(() => {
      count += 4;
      if (count >= 1200) {
        if (typewriterRef.current) {
          window.clearInterval(typewriterRef.current);
          typewriterRef.current = null;
        }
        setRevealCount(Number.MAX_SAFE_INTEGER);
      } else {
        setRevealCount(count);
      }
    }, 16);
  };

  const closeUnifiedPanel = () => {
    if (generationTimerRef.current) {
      window.clearTimeout(generationTimerRef.current);
      generationTimerRef.current = null;
    }
    stopTypewriter();
    setIsGeneratingOutput(false);
    setPanelOpen(false);
  };

  const resetFormToNormal = () => {
    setActiveSchedule(null);
    setDraftPostId(null);
    setFormTitle('');
    setFormCaption('');
    setFormDate(getTodayIstDateInput());
    setFormTime('11:00');
    setFormPlatforms(['instagram', 'linkedin']);
    setFormAccountIds(
      ['instagram', 'linkedin'].flatMap((p) =>
        listPublishableAccountsForPlatform(accounts, p as PublishablePlatform).map((a) => a.id),
      ),
    );
    setActivePreviewAccountId(null);
    setPostFormat('post');
    setPublishMode('automatic');
    setFirstComment('');
    setCollaborators('');
    setLocationText('');
    setLocationId('');
    setActiveOption(null);
    setOptionText('');
    setOptionTopics('');
    setOptionProducts('');
    setStickerOpen(false);
    setStickerSearch('');
    setMusicTrack('');
    setShareToFeed(true);
    setAutoAdaptPlatforms(false);
    setFormGallery([]);
    setEditablePlatformContent({});
    setEditableVariantByAccount({});
    setPreviewDirty(false);
    setShowLivePostConfirm(false);
    setFormError(null);
    setInvalidFields({});
    setShakeActive(false);
  };

  const insertSticker = (char: string) => {
    setFormCaption((prev) => `${prev}${char}`);
    setFrequentStickers((prev) => [char, ...prev.filter((c) => c !== char)].slice(0, 8));
  };

  const openCreateModalForDate = (date: Date) => {
    const clickedKey = format(date, 'yyyy-MM-dd');
    if (clickedKey < getTodayIstDateInput()) {
      addToast({
        title: 'Past date unavailable',
        description: 'You can only schedule posts for today or upcoming IST dates.',
        variant: 'warning',
      });
      return;
    }
    if (generationTimerRef.current) {
      window.clearTimeout(generationTimerRef.current);
      generationTimerRef.current = null;
    }
    stopTypewriter();
    setActiveSchedule(null);
    setDraftPostId(null);
    setIsGeneratingOutput(false);
    setFormTitle('');
    setFormCaption('');
    setFormDate(format(date, 'yyyy-MM-dd'));
    setFormTime('11:00');
    setFormPlatforms(['instagram', 'linkedin']);
    const defaultIds = ['instagram', 'linkedin'].flatMap((p) =>
      listPublishableAccountsForPlatform(accounts, p as PublishablePlatform).map((a) => a.id),
    );
    setFormAccountIds(defaultIds);
    setActivePreviewAccountId(defaultIds[0] ?? null);
    setPostFormat('post');
    setPublishMode('automatic');
    setFirstComment('');
    setCollaborators('');
    setLocationText('');
    setLocationId('');
    setMusicTrack('');
    setShareToFeed(true);
    setAutoAdaptPlatforms(false);
    setFormGallery([]);
    setEditablePlatformContent({});
    setEditableVariantByAccount({});
    setPreviewDirty(false);
    setShowLivePostConfirm(false);
    setFormError(null);
    setInvalidFields({});
    setShakeActive(false);
    setPanelOpen(true);
  };

  const buildRawPlatformContentMap = (
    postTitle: string,
    postCaption: string,
  ): Partial<Record<PublishablePlatform, PlatformContent>> => ({
    instagram: { platform: 'instagram', caption: postCaption, hashtags: [], cta: '' },
    facebook: { platform: 'facebook', caption: postCaption, communityText: '', cta: '' },
    linkedin: { platform: 'linkedin', professionalDescription: postCaption, cta: '' },
    x: { platform: 'x', concisePost: postCaption },
    youtube: { platform: 'youtube', title: postTitle, description: postCaption, tags: [] },
    pinterest: { platform: 'pinterest', pinTitle: postTitle, pinDescription: postCaption },
  });

  const buildPlatformContentMap = (
    item: Pick<ScheduledPost, 'title' | 'captionPreview' | 'media' | 'platforms' | 'platformContent'>,
  ) => {
    const fallback = buildRawPlatformContentMap(item.title, item.captionPreview);
    const merged: Partial<Record<PublishablePlatform, PlatformContent>> = {};
    for (const p of SCHED_PLATFORMS) {
      merged[p] = item.platformContent?.[p] ?? fallback[p];
    }
    return merged;
  };

  const openPreview = (item: ScheduledPost) => {
    if (generationTimerRef.current) {
      window.clearTimeout(generationTimerRef.current);
      generationTimerRef.current = null;
    }
    stopTypewriter();
    const istInputs = toIstDateAndTimeInputs(item.scheduledAt);
    setActiveSchedule(item);
    setDraftPostId(item.postId);
    setIsGeneratingOutput(false);
    setFormTitle(item.title);
    setFormCaption(item.captionPreview);
    setFormDate(istInputs.date || getTodayIstDateInput());
    setFormTime(istInputs.time || '11:00');
    const plats = item.platforms.length > 0 ? item.platforms : (['instagram'] as PublishablePlatform[]);
    setFormPlatforms(plats);
    const savedAcctIds =
      item.targetAccountIds && item.targetAccountIds.length > 0
        ? item.targetAccountIds
        : plats.flatMap((p) => listPublishableAccountsForPlatform(accounts, p).map((a) => a.id));
    setFormAccountIds(savedAcctIds);
    setActivePreviewAccountId(savedAcctIds[0] ?? null);
    setPostFormat(item.postFormat ?? 'post');
    setFirstComment(item.firstComment ?? '');
    setLocationText(item.location ?? '');
    setLocationId(item.locationId ?? '');
    setShareToFeed(item.shareToFeed ?? true);
    setFormGallery(item.mediaGallery ?? (item.media ? [item.media] : []));
    setFormError(null);
    setEditablePlatformContent(buildPlatformContentMap(item));
    setEditableVariantByAccount(item.variantContentByAccount ?? {});
    setPreviewDirty(false);
    setActivePreviewPlatform(plats[0] ?? 'instagram');
    setPanelOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    if (!requireVerifiedForAction()) return;

    const remaining = 10 - formGallery.length;
    if (remaining <= 0) {
      addToast({
        title: 'Media limit reached',
        description: 'Maximum 10 media files allowed per scheduled post.',
        variant: 'warning',
      });
      return;
    }

    const toProcess = files.slice(0, remaining);
    try {
      for (const file of toProcess) {
        const uploaded = await mediaService.uploadFileToR2(file);
        setFormGallery((prev) => (prev.length >= 10 ? prev : [...prev, uploaded]));
        addToast({
          title: 'Media uploaded to R2',
          description: uploaded.name,
          variant: 'success',
        });
      }
    } catch (err) {
      addToast({
        title: 'Media upload failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const toggleFormPlatform = (platform: PublishablePlatform) => {
    const platAcctIds = listPublishableAccountsForPlatform(accounts, platform).map((a) => a.id);
    setFormPlatforms((prev) => {
      const exists = prev.includes(platform);
      const next = exists ? prev.filter((x) => x !== platform) : [...prev, platform];
      if (!exists) {
        setFormAccountIds((curr) => Array.from(new Set([...curr, ...platAcctIds])));
      } else {
        const allForPlat = new Set(accounts.filter((a) => a.platform === platform).map((a) => a.id));
        setFormAccountIds((curr) => curr.filter((id) => !allForPlat.has(id)));
      }
      return next;
    });
  };

  const toggleFormAccountId = (accountId: string) => {
    const acc = accounts.find((a) => a.id === accountId);
    if (!acc || !acc.connected || !acc.canPublish) {
      addToast({
        title: 'Account cannot publish',
        description: acc?.lastError || 'Reconnect this account in Connects before selecting.',
        variant: 'warning',
      });
      return;
    }
    setFormAccountIds((prev) =>
      prev.includes(accountId) ? prev.filter((id) => id !== accountId) : [...prev, accountId],
    );
    setActivePreviewAccountId(accountId);
  };

  const resolveConnectedAccountIds = (platforms: PublishablePlatform[]) => {
    const selectedSet = new Set(formAccountIds);
    return accounts
      .filter(
        (a) =>
          a.connected &&
          a.canPublish &&
          platforms.includes(a.platform as PublishablePlatform) &&
          selectedSet.has(a.id),
      )
      .map((a) => a.id);
  };

  const persistPostWithVariants = async (requireDestinations: boolean): Promise<PostOut | null> => {
    const targetAccountIds = resolveConnectedAccountIds(formPlatforms);
    if (requireDestinations && targetAccountIds.length === 0) {
      setFormError('Select at least one connected publishable social account before scheduling.');
      return null;
    }

    const mediaIds = formGallery.map((m) => m.id).filter((id) => !id.startsWith('media-'));
    const existingPostId = activeSchedule?.postId ?? draftPostId;
    const existingPost = existingPostId ? posts.find((p) => p.id === existingPostId) : undefined;
    const payload = {
      title: formTitle.trim() || 'Scheduled Post',
      description: formCaption.trim(),
      media_ids: mediaIds,
      target_account_ids: targetAccountIds,
      preferred_language: toBackendLanguageCode(settings.language),
      tone: toBackendAiTone(settings.aiPreferences.brandVoice),
      call_to_action: formPlatforms.some((p) => p !== 'instagram')
        ? settings.aiPreferences.defaultCta || null
        : null,
      post_format: postFormat,
      first_comment: firstComment.trim() || null,
      location: locationText.trim() || null,
      location_id: locationId.trim() || null,
      share_to_feed: shareToFeed,
    };

    let postOut: PostOut = existingPost
      ? await postingService.updatePost(existingPost.id, {
          version: existingPost.version ?? activeSchedule?.postVersion ?? 1,
          ...payload,
        })
      : await postingService.createPost(payload);

    setDraftPostId(postOut.id);

    if (previewDirty) {
      for (const variant of postOut.variants) {
        const p = variant.platform as PublishablePlatform;
        const edited = editableVariantByAccount[variant.social_account_id] ?? editablePlatformContent[p];
        if (!edited) continue;
        const captionVal = extractPlatformPreviewText(edited);
        const titleVal =
          p === 'youtube' ? edited.title : p === 'pinterest' ? edited.pinTitle : edited.title;
        postOut = await postingService.updateVariant(postOut.id, variant.id, {
          version: postOut.version,
          caption: captionVal,
          title: titleVal ?? null,
          hashtags: edited.hashtags ?? null,
          tags: edited.tags ?? null,
          call_to_action: p === 'instagram' ? null : (edited.cta ?? null),
          post_format: postFormat,
          first_comment: firstComment.trim() || null,
          location: locationText.trim() || null,
          location_id: locationId.trim() || null,
          share_to_feed: shareToFeed,
        });
      }
    }

    const uiMapped = mapPostOutToUi(postOut);
    uiMapped.mediaGallery = formGallery;
    uiMapped.media = formGallery[0] ?? null;
    upsertPost(uiMapped);
    return postOut;
  };

  const handleSaveDraft = async () => {
    if (!requireVerifiedForAction()) return;
    try {
      const postOut = await persistPostWithVariants(false);
      if (!postOut) return;
      if (activeSchedule) {
        setActiveSchedule({
          ...activeSchedule,
          platformContent: editablePlatformContent,
          postVersion: postOut.version,
        });
      }
      setPreviewDirty(false);
      addToast({
        title: 'Saved to Drafts',
        description: 'Your post has been saved to backend drafts.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Unable to save draft',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const handleSaveSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireVerifiedForAction()) return;
    setFormError(null);

    const missingTitle = !formTitle.trim();
    const missingCaption = !formCaption.trim();
    const missingPlatforms = formPlatforms.length === 0;
    if (missingTitle || missingCaption || missingPlatforms) {
      setInvalidFields({
        title: missingTitle,
        caption: missingCaption,
        platforms: missingPlatforms,
      });
      setShakeActive(false);
      window.requestAnimationFrame(() => setShakeActive(true));
      window.setTimeout(() => setShakeActive(false), 360);
      return;
    }
    setInvalidFields({});

    const utcIso = istInputsToUtcIso(formDate, formTime);
    if (!utcIso) {
      setFormError('Please enter a valid IST date and time.');
      return;
    }
    if (new Date(utcIso).getTime() <= Date.now() + 10_000) {
      setFormError('Cannot schedule a post for a finished date or past IST time.');
      return;
    }

    try {
      setIsGeneratingOutput(autoAdaptPlatforms);
      let postOut = await persistPostWithVariants(true);
      if (!postOut) {
        setIsGeneratingOutput(false);
        return;
      }

      if (autoAdaptPlatforms) {
        postOut = await aiContentService.generateForPost(postOut.id, {
          media_ids: postOut.media_ids,
          target_account_ids: resolveConnectedAccountIds(formPlatforms),
          description: formCaption.trim(),
          preferred_language: settings.language,
          tone: settings.aiPreferences.brandVoice,
          call_to_action: formPlatforms.some((p) => p !== 'instagram')
        ? settings.aiPreferences.defaultCta || null
        : null,
          post_format: postFormat,
        });
        const mappedAi = mapPostOutToUi(postOut);
        mappedAi.mediaGallery = formGallery;
        mappedAi.media = formGallery[0] ?? null;
        upsertPost(mappedAi);
      }

      const scheduledOut = activeSchedule
        ? await schedulingService.reschedulePost(postOut.id, {
            scheduled_at: utcIso,
            timezone: INDIAN_TIMEZONE,
            expected_version: postOut.version,
          })
        : await schedulingService.schedulePost(postOut.id, {
            scheduled_at: utcIso,
            timezone: INDIAN_TIMEZONE,
            expected_version: postOut.version,
            confirm_schedule: true,
          });

      const uiPost = mapPostOutToUi(postOut);
      uiPost.mediaGallery = formGallery;
      uiPost.media = formGallery[0] ?? null;
      const saved = mapScheduledOutToUi(scheduledOut, uiPost);
      upsertSchedule(saved);

      const generatedContent: Partial<Record<PublishablePlatform, PlatformContent>> = {};
      const generatedByAcct: Record<string, PlatformContent> = {};
      for (const v of postOut.variants) {
        const mapped = mapVariantToUiContent(v);
        if (mapped) {
          if (!generatedContent[mapped.platform]) generatedContent[mapped.platform] = mapped;
          generatedByAcct[v.social_account_id] = mapped;
        }
      }

      setActiveSchedule(saved);
      setEditablePlatformContent(
        Object.keys(generatedContent).length > 0 ? generatedContent : buildPlatformContentMap(saved),
      );
      setEditableVariantByAccount(generatedByAcct);
      setActivePreviewPlatform(saved.platforms[0] ?? 'instagram');
      setPreviewDirty(false);
      setIsGeneratingOutput(false);
      if (autoAdaptPlatforms) startTypewriter();

      addToast({
        title: activeSchedule ? 'Scheduled post updated' : 'Scheduled post saved',
        description: `Queued for ${formatIstDate(utcIso)} at ${formatIstTime12h(utcIso)}.`,
        variant: 'success',
      });
    } catch (err) {
      setIsGeneratingOutput(false);
      const msg = getApiErrorMessage(err, 'Unable to schedule post.');
      setFormError(msg);
      addToast({ title: 'Scheduling failed', description: msg, variant: 'error' });
    }
  };

  return (
    <div className="space-y-2 sm:space-y-2.5">
      {/* Upper text */}
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Scheduling Calendar</h1>
        <p className="mt-0.5 text-xs text-[var(--fg-muted)] sm:text-sm">
          Click any date to schedule a post, switch Month/Week/Day views, or simulate dispatch.
        </p>
      </div>

      {/* Row 1: Left = Month Year navigation, Right = Schedule Post */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => navigateCalendar(-1)}
            aria-label="Previous period"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] sm:h-10 sm:w-10"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="min-w-28 text-center text-xs font-bold sm:min-w-36 sm:text-sm">
            {view === 'day' ? format(cursorDate, 'MMM dd, yyyy') : format(cursorDate, 'MMMM yyyy')}
          </span>
          <button
            type="button"
            onClick={() => navigateCalendar(1)}
            aria-label="Next period"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] sm:h-10 sm:w-10"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            openCreateModalForDate(
              isBefore(startOfDay(cursorDate), todayStart) ? todayStart : cursorDate,
            )
          }
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B] sm:min-h-10 sm:gap-2 sm:px-4 sm:text-sm"
        >
          <Plus size={15} className="sm:h-[17px] sm:w-[17px]" /> Schedule Post
        </button>
      </div>

      {/* Row 2: Left = Month / Week / Day, Right = Filters */}
      <div className="relative flex items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-0.5 sm:p-1">
          {(['month', 'week', 'day'] as CalendarView[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`min-h-8 rounded-lg px-2.5 text-xs font-semibold capitalize sm:min-h-9 sm:px-3 ${
                view === v ? 'bg-[var(--accent)] text-[#1B1B1B]' : 'text-[var(--fg-muted)]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        {/* Mobile Filters Button */}
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          aria-expanded={mobileFiltersOpen}
          className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition sm:hidden ${
            mobileFiltersOpen || platformFilter !== 'all' || statusFilter !== 'all'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
              : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
          }`}
        >
          <SlidersHorizontal size={13} />
          Filters
        </button>

        {/* Desktop Filters */}
        <div className="hidden flex-wrap gap-2 sm:flex">
          <select
            aria-label="Filter schedules by platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as typeof platformFilter)}
            className="min-h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-medium"
          >
            <option value="all">Platform: All</option>
            {SCHED_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {PLATFORM_LABELS[p]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter schedules by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="min-h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-medium"
          >
            <option value="all">Status: All</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="failed">Failed</option>
            <option value="paused">Paused</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Mobile Filters Popover */}
        {mobileFiltersOpen && (
          <div className="absolute top-full right-0 left-0 z-30 mt-1.5 space-y-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2.5 shadow-xl sm:hidden">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                Platform
              </p>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setPlatformFilter('all');
                    setMobileFiltersOpen(false);
                  }}
                  className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium transition ${
                    platformFilter === 'all'
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                  }`}
                >
                  All
                </button>
                {SCHED_PLATFORMS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPlatformFilter(p);
                      setMobileFiltersOpen(false);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-medium transition ${
                      platformFilter === p
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                    }`}
                  >
                    <PlatformIcon platform={p} size={10} />
                    {PLATFORM_LABELS[p]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
                Status
              </p>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'scheduled', label: 'Scheduled' },
                    { id: 'published', label: 'Published' },
                    { id: 'failed', label: 'Failed' },
                    { id: 'paused', label: 'Paused' },
                    { id: 'cancelled', label: 'Cancelled' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.id);
                      setMobileFiltersOpen(false);
                    }}
                    className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium transition ${
                      statusFilter === opt.id
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calendar Grid */}
      <div
        style={
          view === 'month'
            ? ({ '--month-cols': Math.ceil(calendarDays.length / 7) } as React.CSSProperties)
            : undefined
        }
        className={`grid ${
          view === 'day'
            ? 'w-full grid-cols-1 gap-2 sm:max-w-md'
            : view === 'month'
              ? 'gap-1.5 max-sm:min-h-[calc(100dvh-20rem)] max-sm:grid-flow-col max-sm:grid-rows-7 max-sm:grid-cols-[repeat(var(--month-cols),minmax(0,1fr))] sm:grid-cols-7 sm:gap-2'
              : 'grid-cols-7 gap-1 sm:gap-2'
        }`}
      >
        {calendarDays.map((day) => {
          const dayKey = format(day, 'yyyy-MM-dd');
          const dayItems = filteredSchedules.filter(
            (item) => getIstYmdKey(item.scheduledAt) === dayKey,
          );
          const isPastDate = dayKey < minDateStr;

          return (
            <div
              key={day.toISOString()}
              className={`flex min-w-0 flex-col rounded-lg border sm:rounded-xl ${
                view === 'day'
                  ? 'min-h-[100px] p-2.5'
                  : view === 'month'
                    ? 'h-full min-h-[58px] overflow-hidden p-1.5 sm:h-[84px]'
                    : 'h-[84px] overflow-hidden p-1.5'
              } ${
                isPastDate
                  ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-65'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]'
              }`}
            >
              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <div className="mb-1 flex shrink-0 items-center justify-between gap-0.5">
                  <span
                    className={`truncate font-bold ${
                      view === 'day' ? 'text-xs' : 'text-[10px] sm:text-xs'
                    }`}
                  >
                    {view === 'day' ? (
                      format(day, 'EEE, MMM d')
                    ) : (
                      <>
                        <span className="sm:hidden">{format(day, 'd')}</span>
                        <span className="hidden sm:inline">{format(day, 'EEE d')}</span>
                      </>
                    )}
                  </span>
                  {!isPastDate && (
                    <button
                      type="button"
                      onClick={() => openCreateModalForDate(day)}
                      aria-label={`Add scheduled post on ${format(day, 'MMM d')}`}
                      className={`inline-flex shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] sm:rounded-lg ${
                        view === 'day' ? 'h-6 w-6' : 'h-3.5 w-3.5 sm:h-5 sm:w-5'
                      }`}
                    >
                      <Plus size={view === 'day' ? 12 : 8} className="sm:h-3 sm:w-3" />
                    </button>
                  )}
                </div>

                <div className="min-h-0 flex-1 space-y-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {dayItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openPreview(item)}
                      className={`w-full overflow-hidden text-left transition ${
                        view === 'day'
                          ? 'rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2 hover:border-[var(--accent)]'
                          : 'border-0 bg-transparent p-0 sm:rounded-lg sm:border sm:border-[var(--border-strong)] sm:bg-[var(--bg-canvas)] sm:px-1.5 sm:py-1 sm:hover:border-[var(--accent)]'
                      }`}
                    >
                      <div
                        className={`min-w-0 items-center gap-1 sm:gap-1.5 ${
                          view === 'day' ? 'flex' : 'hidden sm:flex'
                        }`}
                      >
                        {item.media && (
                          <img
                            src={item.media.previewUrl}
                            alt=""
                            className={`shrink-0 rounded-md border border-[var(--border-subtle)] object-cover ${
                              view === 'day' ? 'h-8 w-8 rounded-lg' : 'h-6 w-6'
                            }`}
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] font-semibold leading-tight">
                            {item.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1 text-[9px] text-[var(--fg-muted)]">
                            <span className="truncate">
                              {formatIstTime12h(item.scheduledAt, false)}
                            </span>
                            {view !== 'day' && (
                              <span className="flex shrink-0 items-center gap-0.5">
                                {item.platforms.slice(0, 2).map((p) => (
                                  <PlatformIcon key={p} platform={p} size={9} />
                                ))}
                                {item.platforms.length > 2 && (
                                  <span className="text-[8px] font-bold">
                                    +{item.platforms.length - 2}
                                  </span>
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {view === 'day' ? (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {item.platforms.map((p) => (
                            <PlatformIcon key={p} platform={p} size={11} />
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-0.5 sm:hidden">
                          {item.platforms.slice(0, 3).map((p) => (
                            <PlatformIcon key={p} platform={p} size={10} />
                          ))}
                          {item.platforms.length > 3 && (
                            <span className="text-[8px] font-bold text-[var(--fg-muted)]">
                              +{item.platforms.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unified Split Floating Panel (Centered in Main Area, Side Menu Remains Accessible) */}
      {panelOpen && (
        <div
          className="fixed inset-y-0 right-0 left-0 z-40 flex items-center justify-center overscroll-contain bg-[#27272A]/25 p-2.5 backdrop-blur-[2px] sm:p-4 md:left-20 lg:left-64"
          role="dialog"
          aria-modal="false"
          aria-label={activeSchedule ? activeSchedule.title : 'Schedule New Post'}
        >
          <div className="flex max-h-[90dvh] w-full max-w-5xl min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] shadow-2xl lg:h-[545px]">
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-3.5 py-2.5 sm:gap-4 sm:px-5">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-sm font-bold tracking-tight sm:text-base">
                  {activeSchedule ? activeSchedule.title : 'Schedule New Post'}
                </h2>
                <p className="text-[11px] leading-snug text-[var(--fg-muted)]">
                  {activeSchedule
                    ? `${formatDateByPreference(activeSchedule.scheduledAt, settings.dateFormat, true)} (${activeSchedule.timezone}) • ${activeSchedule.status}`
                    : 'Enter your post details above/left and review live preview below/right'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeUnifiedPanel}
                aria-label="Close scheduling panel"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body: Upper Inputs + Lower Preview on mobile, 2-Column Split on desktop */}
            <div className="grid min-h-0 min-w-0 flex-1 gap-3 overflow-y-auto p-3 sm:gap-4 sm:p-4 lg:grid-cols-2 lg:overflow-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {/* Upper / Left Half: Inputs */}
              <form
                onSubmit={handleSaveSchedule}
                className="flex min-h-0 min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2.5 sm:p-3"
              >
                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold tracking-wider text-[var(--fg-muted)] uppercase">
                      Input
                    </p>
                    <span className="text-[10px] text-[var(--fg-subtle)]">
                      {activeSchedule ? 'Editing schedule' : 'New schedule'} • IST
                    </span>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-1.5 text-[11px] font-semibold"
                    >
                      {formError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="sched-title"
                      className={`mb-0.5 block text-[11px] font-semibold ${
                        invalidFields.title ? 'text-red-500' : ''
                      }`}
                    >
                      Post Title
                    </label>
                    <input
                      id="sched-title"
                      type="text"
                      value={formTitle}
                      onChange={(e) => {
                        setFormTitle(e.target.value);
                        if (invalidFields.title) {
                          setInvalidFields((prev) => ({ ...prev, title: false }));
                        }
                      }}
                      placeholder="e.g., Weekly Product Tip"
                      className={`h-8 w-full rounded-lg border bg-[var(--bg-canvas)] px-2.5 text-xs outline-none ${
                        invalidFields.title
                          ? `border-red-500 placeholder:text-red-500 ${shakeActive ? 'ss-shake' : ''}`
                          : 'border-[var(--border-strong)]'
                      }`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sched-caption"
                      className={`mb-0.5 block text-[11px] font-semibold ${
                        invalidFields.caption ? 'text-red-500' : ''
                      }`}
                    >
                      Caption
                    </label>
                    <textarea
                      id="sched-caption"
                      rows={2}
                      value={formCaption}
                      onChange={(e) => {
                        setFormCaption(e.target.value);
                        if (invalidFields.caption) {
                          setInvalidFields((prev) => ({ ...prev, caption: false }));
                        }
                      }}
                      placeholder="Write your scheduled caption..."
                      className={`w-full resize-none rounded-lg border bg-[var(--bg-canvas)] p-2 text-xs leading-snug outline-none ${
                        invalidFields.caption
                          ? `border-red-500 placeholder:text-red-500 ${shakeActive ? 'ss-shake' : ''}`
                          : 'border-[var(--border-strong)]'
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="sched-date" className="mb-0.5 block text-[11px] font-semibold">
                        Date
                      </label>
                      <input
                        id="sched-date"
                        type="date"
                        min={minDateStr}
                        value={formDate}
                        onChange={(e) => setFormDate(e.target.value)}
                        className="h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-[11px]"
                      />
                    </div>
                    <div>
                      <label htmlFor="sched-time" className="mb-0.5 block text-[11px] font-semibold">
                        Time (IST)
                      </label>
                      <input
                        id="sched-time"
                        type="time"
                        value={formTime}
                        onChange={(e) => setFormTime(e.target.value)}
                        className="h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-[11px]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <p
                        className={`text-[11px] font-semibold ${
                          invalidFields.platforms ? 'text-red-500' : ''
                        }`}
                      >
                        Platforms
                      </p>
                      <span className="text-[10px] text-[var(--fg-muted)]">Multi-select</span>
                    </div>
                    <div
                      className={`flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                        invalidFields.platforms
                          ? `border border-red-500 p-1 ${shakeActive ? 'ss-shake' : ''}`
                          : ''
                      }`}
                    >
                      {SCHED_PLATFORMS.map((p) => {
                        const active = formPlatforms.includes(p);
                        const brand = PLATFORM_BRAND_COLORS[p];
                        return (
                          <button
                            key={p}
                            type="button"
                            title={PLATFORM_LABELS[p]}
                            aria-label={PLATFORM_LABELS[p]}
                            aria-pressed={active}
                            onClick={() => {
                              toggleFormPlatform(p);
                              if (invalidFields.platforms) {
                                setInvalidFields((prev) => ({ ...prev, platforms: false }));
                              }
                            }}
                            style={
                              active
                                ? {
                                    backgroundColor: brand.bg,
                                    borderColor: brand.border,
                                    color: brand.fg,
                                  }
                                : undefined
                            }
                            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                              active
                                ? 'shadow-sm'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg-ink)]'
                            }`}
                          >
                            <PlatformIcon platform={p} variant="glyph" size={17} />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected Platforms Account Multi-Selector */}
                  {formPlatforms.length > 0 && (
                    <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
                      {formPlatforms.map((plat) => {
                        const platAccts = accounts.filter((a) => a.platform === plat);
                        const publishable = listPublishableAccountsForPlatform(accounts, plat);
                        if (platAccts.length === 0) return null;
                        return (
                          <div key={plat} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <span className="font-semibold text-[var(--fg-ink)]">
                                {PLATFORM_LABELS[plat]} Accounts (
                                {publishable.filter((a) => formAccountIds.includes(a.id)).length}/
                                {publishable.length})
                              </span>
                              {publishable.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const allSelected = publishable.every((a) =>
                                      formAccountIds.includes(a.id),
                                    );
                                    const ids = publishable.map((a) => a.id);
                                    setFormAccountIds((curr) =>
                                      allSelected
                                        ? curr.filter((id) => !ids.includes(id))
                                        : Array.from(new Set([...curr, ...ids])),
                                    );
                                  }}
                                  className="font-semibold text-[var(--accent)] hover:underline"
                                >
                                  {publishable.every((a) => formAccountIds.includes(a.id))
                                    ? 'Deselect all'
                                    : 'Select all'}
                                </button>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {platAccts.map((acc) => {
                                const eligible = acc.connected && acc.canPublish;
                                const checked = eligible && formAccountIds.includes(acc.id);
                                const info = formatSocialAccountAuthor(acc, plat);
                                return (
                                  <button
                                    key={acc.id}
                                    type="button"
                                    disabled={!eligible}
                                    onClick={() => toggleFormAccountId(acc.id)}
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition ${
                                      !eligible
                                        ? 'cursor-not-allowed opacity-50'
                                        : checked
                                          ? 'border-[var(--accent)] bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                                          : 'border-[var(--border-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                                    }`}
                                  >
                                    <span
                                      className={`inline-flex h-3 w-3 items-center justify-center rounded border ${
                                        checked
                                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                                          : 'border-[var(--border-strong)]'
                                      }`}
                                    >
                                      {checked && <Check size={9} strokeWidth={3} />}
                                    </span>
                                    {info.authorHandle}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <label className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5">
                    <input
                      type="checkbox"
                      checked={autoAdaptPlatforms}
                      onChange={(e) => setAutoAdaptPlatforms(e.target.checked)}
                      className="h-3.5 w-3.5 shrink-0 accent-[var(--accent)]"
                    />
                    <span className="min-w-0 flex-1 text-[11px] font-semibold text-[var(--fg-ink)]">
                      Auto-create descriptions per platform
                    </span>
                  </label>

                  {/* Photos / Videos (vertical square tiles like Buffer, up to 5) */}
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <p className="text-[11px] font-semibold">
                        Photos / Videos ({formGallery.length}/10)
                      </p>
                      {formGallery.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setFormGallery([])}
                          className="text-[10px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                        >
                          Clear all
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {formGallery.map((img) => (
                        <div
                          key={img.id}
                          title={img.name}
                          className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]"
                        >
                          {img.type === 'video' ? (
                            <>
                              <video
                                src={img.previewUrl}
                                muted
                                playsInline
                                preload="metadata"
                                className="h-full w-full object-cover"
                              />
                              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#1B1B1B] shadow">
                                  <Play size={13} fill="currentColor" />
                                </span>
                              </span>
                            </>
                          ) : (
                            <img
                              src={img.previewUrl}
                              alt={img.name}
                              className="h-full w-full object-cover"
                            />
                          )}
                          <button
                            type="button"
                            aria-label={`Remove ${img.name}`}
                            onClick={() =>
                              setFormGallery((prev) => prev.filter((item) => item.id !== img.id))
                            }
                            className="absolute top-1 right-1 rounded-full bg-[#27272A]/80 p-0.5 text-[#F4F1E9] hover:bg-[#27272A]"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      ))}

                      <label
                        className={`flex h-20 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-center text-[10px] font-semibold text-[var(--fg-muted)] ${
                          formGallery.length >= 10
                            ? 'cursor-not-allowed opacity-50'
                            : 'cursor-pointer hover:border-[var(--accent)] hover:text-[var(--fg-ink)]'
                        }`}
                      >
                        <Upload size={15} />
                        <span>Add Photo / Video</span>
                        <input
                          type="file"
                          accept="image/*,video/*"
                          multiple
                          disabled={formGallery.length >= 10}
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Video / Post / Reel / Story + Automatic / Notify Me Options (Scrollable) */}
                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold">Format</span>
                      <div className="flex items-center gap-3 text-[11px]">
                        {(['post', 'reel', 'story'] as const).map((fmt) => (
                          <label key={fmt} className="inline-flex cursor-pointer items-center gap-1 capitalize">
                            <input
                              type="radio"
                              name="postFormat"
                              checked={postFormat === fmt}
                              onChange={() => setPostFormat(fmt)}
                              className="accent-[var(--accent)]"
                            />
                            <span>{fmt}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-1.5">
                      <span className="text-[11px] font-semibold">Posting Mode</span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPublishMode('automatic')}
                          className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                            publishMode === 'automatic'
                              ? 'bg-[var(--accent)] text-[#1B1B1B]'
                              : 'border border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)]'
                          }`}
                        >
                          Automatic
                        </button>
                        <button
                          type="button"
                          onClick={() => setPublishMode('notify_me')}
                          className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                            publishMode === 'notify_me'
                              ? 'bg-[var(--accent)] text-[#1B1B1B]'
                              : 'border border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)]'
                          }`}
                        >
                          Notify Me
                        </button>
                      </div>
                    </div>

                    {/* Stickers + 3 Options Bar (Text, Topics, Tag Products) */}
                    <div className="relative flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-1.5">
                      <button
                        type="button"
                        title="Open stickers & emojis"
                        aria-label="Open stickers and emojis"
                        aria-expanded={stickerOpen}
                        onClick={() => setStickerOpen((v) => !v)}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                          stickerOpen
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-ink)] hover:border-[var(--accent)]'
                        }`}
                      >
                        <Smile size={14} />
                      </button>

                      {(
                        [
                          { id: 'text', label: 'Text', icon: Type },
                          { id: 'topics', label: 'Topics', icon: Hash },
                          { id: 'tag_products', label: 'Tag Products', icon: Tag },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = activeOption === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setActiveOption((prev) => (prev === opt.id ? null : opt.id))}
                            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                                : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg-ink)]'
                            }`}
                          >
                            <Icon size={11} />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}

                      {stickerOpen && (
                        <div className="absolute bottom-9 left-0 z-30 w-[min(18rem,calc(100vw-3rem))] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-[var(--fg-ink)] shadow-2xl">
                          <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] px-2 py-1">
                            <Search size={13} className="text-[var(--fg-muted)]" />
                            <input
                              type="text"
                              value={stickerSearch}
                              onChange={(e) => setStickerSearch(e.target.value)}
                              placeholder="Search emojis & stickers..."
                              className="w-full bg-transparent text-xs text-[var(--fg-ink)] placeholder:text-[var(--fg-subtle)] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setStickerOpen(false)}
                              aria-label="Close sticker picker"
                              className="text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                            >
                              <X size={13} />
                            </button>
                          </div>

                          <p className="mb-1 text-[10px] font-semibold text-[var(--fg-muted)]">
                            Frequently used
                          </p>
                          <div className="mb-2 flex flex-wrap gap-1">
                            {frequentStickers.map((ch) => (
                              <button
                                key={ch}
                                type="button"
                                onClick={() => insertSticker(ch)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-base hover:bg-[var(--surface-hover)]"
                              >
                                {ch}
                              </button>
                            ))}
                          </div>

                          <p className="mb-1 text-[10px] font-semibold text-[var(--fg-muted)]">
                            Smileys &amp; Stickers
                          </p>
                          <div className="grid max-h-32 grid-cols-8 gap-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {STICKER_LIST.filter((s) =>
                              stickerSearch.trim()
                                ? s.label.includes(stickerSearch.trim().toLowerCase())
                                : true,
                            ).map((s) => (
                              <button
                                key={s.char}
                                type="button"
                                title={s.label}
                                onClick={() => insertSticker(s.char)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-base hover:bg-[var(--surface-hover)]"
                              >
                                {s.char}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {activeOption === 'text' && (
                      <div className="grid grid-cols-[105px_1fr] items-center gap-2">
                        <span className="text-[11px] font-semibold">Overlay Text</span>
                        <input
                          type="text"
                          value={optionText}
                          onChange={(e) => setOptionText(e.target.value)}
                          placeholder="Add overlay text..."
                          className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px]"
                        />
                      </div>
                    )}

                    {activeOption === 'topics' && (
                      <div className="grid grid-cols-[105px_1fr] items-center gap-2">
                        <span className="text-[11px] font-semibold">Topics</span>
                        <input
                          type="text"
                          value={optionTopics}
                          onChange={(e) => setOptionTopics(e.target.value)}
                          placeholder="Add topics (e.g. #Design, #Tech)..."
                          className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px]"
                        />
                      </div>
                    )}

                    {activeOption === 'tag_products' && (
                      <div className="grid grid-cols-[105px_1fr] items-center gap-2">
                        <span className="text-[11px] font-semibold">Tag Products</span>
                        <input
                          type="text"
                          value={optionProducts}
                          onChange={(e) => setOptionProducts(e.target.value)}
                          placeholder="Tag products..."
                          className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px]"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-1.5">
                      <div className="grid grid-cols-[105px_1fr] items-center gap-2">
                        <span className="text-[11px] font-semibold">First Comment</span>
                        <input
                          type="text"
                          value={firstComment}
                          onChange={(e) => setFirstComment(e.target.value)}
                          placeholder="Add first comment"
                          aria-label="First comment"
                          className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px]"
                        />
                      </div>
                      <div className="grid grid-cols-[105px_1fr] items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                          <MapPin size={11} /> Location
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={locationText}
                            onChange={(e) => setLocationText(e.target.value)}
                            placeholder="Add location"
                            aria-label="Location"
                            className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px]"
                          />
                          <input
                            type="text"
                            value={locationId}
                            onChange={(e) => setLocationId(e.target.value)}
                            placeholder="Place ID (numeric)"
                            aria-label="Location ID"
                            className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-[105px_1fr] items-center gap-2">
                        <span className="text-[11px] font-semibold">Collaborators</span>
                        <input
                          type="text"
                          value={collaborators}
                          onChange={(e) => setCollaborators(e.target.value)}
                          placeholder="@ Enter username"
                          aria-label="Collaborators"
                          className="h-7 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 text-[11px]"
                        />
                      </div>
                    </div>

                    {(postFormat === 'reel' || formGallery.some((m) => m.type === 'video')) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <input
                          type="text"
                          value={musicTrack}
                          onChange={(e) => setMusicTrack(e.target.value)}
                          placeholder="Add Music track..."
                          aria-label="Music track"
                          className="h-7 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 text-[11px]"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium">
                          <input
                            type="checkbox"
                            checked={shareToFeed}
                            onChange={(e) => setShareToFeed(e.target.checked)}
                            className="h-3.5 w-3.5 accent-[var(--accent)]"
                          />
                          <span>Share to Feed</span>
                        </label>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-2">
                  <button
                    type="button"
                    onClick={closeUnifiedPanel}
                    className="min-h-8 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isGeneratingOutput}
                    className="min-h-8 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] disabled:opacity-60"
                  >
                    {isGeneratingOutput
                      ? 'Saving...'
                      : activeSchedule
                        ? 'Save Changes'
                        : 'Save Schedule'}
                  </button>
                </div>
              </form>

              {/* Lower / Right Half: Output & Preview */}
              <div className="flex h-full min-h-0 min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3">
                {isGeneratingOutput ? (
                  <div className="relative flex flex-1 flex-col justify-between">
                    {/* Background light skeleton structure */}
                    <div className="flex flex-1 flex-col space-y-3 opacity-55">
                      <div className="flex items-center justify-between">
                        <div className="h-3.5 w-16 animate-pulse rounded bg-[var(--surface-muted)]" />
                        <div className="h-3 w-20 animate-pulse rounded bg-[var(--surface-muted)]" />
                      </div>
                      <div className="flex gap-2">
                        <div className="h-8 w-24 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)]" />
                        <div className="h-8 w-24 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)]" />
                        <div className="h-8 w-24 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)]" />
                      </div>
                      <div className="flex flex-1 flex-col space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 p-3.5">
                        <div className="h-3 w-16 rounded bg-[var(--bg-canvas)]" />
                        <div className="flex-1 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70" />
                        <div className="h-3 w-16 rounded bg-[var(--bg-canvas)]" />
                        <div className="h-9 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70" />
                        <div className="h-3 w-12 rounded bg-[var(--bg-canvas)]" />
                        <div className="h-9 animate-pulse rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70" />
                      </div>
                      <div className="flex justify-between border-t border-[var(--border-subtle)] pt-3">
                        <div className="h-9 w-24 animate-pulse rounded-xl bg-[var(--surface-muted)]" />
                        <div className="h-9 w-20 animate-pulse rounded-xl bg-[var(--surface-muted)]" />
                      </div>
                    </div>

                    {/* Centered 6 stationary sequential dots */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
                      <div className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-4 py-2.5 shadow-sm" aria-label="Generating output">
                        {[0, 180, 360, 540, 720, 900].map((delay) => (
                          <span
                            key={delay}
                            className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)]"
                            style={{ animationDelay: `${delay}ms`, animationDuration: '1080ms' }}
                          />
                        ))}
                      </div>
                      <p className="rounded-full bg-[var(--bg-canvas)]/85 px-3 py-0.5 text-xs font-medium text-[var(--fg-muted)]">
                        Generating for {formPlatforms.map((p) => PLATFORM_LABELS[p]).join(', ')}
                      </p>
                    </div>
                  </div>
                ) : !activeSchedule ? (
                  /* Live Manual Preview (updates automatically as user types & selects platform icon) */
                  (() => {
                    const currentLivePlat = formPlatforms.includes(activePreviewPlatform)
                      ? activePreviewPlatform
                      : (formPlatforms[0] ?? 'instagram');
                    const livePreviewAuthor = resolveSocialPreviewAuthor(
                      accounts,
                      currentLivePlat,
                      activePreviewAccountId,
                    );
                    const livePlatAccounts = accounts.filter(
                      (a) =>
                        a.platform === currentLivePlat &&
                        a.connected &&
                        a.canPublish &&
                        formAccountIds.includes(a.id),
                    );
                    return (
                  <div className="flex min-h-0 flex-1 flex-col justify-between space-y-2">
                    <div className="flex min-h-0 flex-1 flex-col space-y-2">
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--fg-ink)]">
                          {currentLivePlat === 'x'
                            ? 'Twitter / X'
                            : PLATFORM_LABELS[currentLivePlat]}{' '}
                          Preview
                        </p>
                        {formPlatforms.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1">
                            {formPlatforms.map((plat) => {
                              const active = currentLivePlat === plat;
                              const brand = PLATFORM_BRAND_COLORS[plat];
                              return (
                                <button
                                  key={plat}
                                  type="button"
                                  title={`Preview ${PLATFORM_LABELS[plat]}`}
                                  aria-label={`Preview ${PLATFORM_LABELS[plat]}`}
                                  onClick={() => {
                                    setActivePreviewPlatform(plat);
                                    const firstAcc = accounts.find(
                                      (a) =>
                                        a.platform === plat &&
                                        a.connected &&
                                        a.canPublish &&
                                        formAccountIds.includes(a.id),
                                    );
                                    if (firstAcc) setActivePreviewAccountId(firstAcc.id);
                                  }}
                                  style={
                                    active
                                      ? {
                                          backgroundColor: brand.bg,
                                          borderColor: brand.border,
                                          color: brand.fg,
                                        }
                                      : undefined
                                  }
                                  className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition ${
                                    active
                                      ? 'shadow-sm'
                                      : 'border-[var(--border-strong)]/40 bg-[var(--surface-muted)] text-[var(--fg-ink)]/75 hover:text-[var(--fg-ink)]'
                                  }`}
                                >
                                  <PlatformIcon platform={plat} variant="glyph" size={12} />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      {livePlatAccounts.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1">
                          {livePlatAccounts.map((acc) => (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => setActivePreviewAccountId(acc.id)}
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                (activePreviewAccountId ?? livePlatAccounts[0]?.id) === acc.id
                                  ? 'border-[var(--accent)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                                  : 'border-transparent text-[var(--fg-muted)]'
                              }`}
                            >
                              @{acc.username}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <PlatformPostPreview
                          platform={currentLivePlat}
                          authorName={livePreviewAuthor.authorName}
                          authorHandle={livePreviewAuthor.authorHandle}
                          authorAvatarUrl={livePreviewAuthor.authorAvatarUrl}
                          title={formTitle}
                          caption={formCaption}
                          media={formGallery[0] ?? null}
                          mediaItems={formGallery}
                          location={postFormat === 'story' ? undefined : locationText.trim() || undefined}
                          firstComment={postFormat === 'story' ? undefined : firstComment.trim() || undefined}
                          postFormat={postFormat}
                          editable
                          onChangeTitle={setFormTitle}
                          onChangeCaption={setFormCaption}
                        />
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                      <button
                        type="button"
                        onClick={handleSaveDraft}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] px-3 text-xs font-semibold hover:border-[var(--accent)]"
                      >
                        <Save size={13} /> Save Draft
                      </button>
                    </div>
                  </div>
                    );
                  })()
                ) : (
                  (() => {
                    const rightPlatforms = activeSchedule.platforms;
                    const currentPlat = rightPlatforms.includes(activePreviewPlatform)
                      ? activePreviewPlatform
                      : rightPlatforms[0];
                    const schedPlatAccts = currentPlat
                      ? accounts.filter(
                          (a) =>
                            a.platform === currentPlat &&
                            a.connected &&
                            a.canPublish &&
                            formAccountIds.includes(a.id),
                        )
                      : [];
                    const selectedSchedAccId =
                      activePreviewAccountId &&
                      schedPlatAccts.some((a) => a.id === activePreviewAccountId)
                        ? activePreviewAccountId
                        : schedPlatAccts[0]?.id ?? null;
                    const platCopy = currentPlat
                      ? ((selectedSchedAccId
                          ? editableVariantByAccount[selectedSchedAccId]
                          : undefined) ??
                          editablePlatformContent[currentPlat] ??
                          activeSchedule.platformContent?.[currentPlat])
                      : undefined;

                    const typedText = (text = '') =>
                      revealCount >= Number.MAX_SAFE_INTEGER ? text : text.slice(0, revealCount);

                    const patchCurrentPlatform = (
                      updater: (prev: PlatformContent) => PlatformContent,
                    ) => {
                      if (!currentPlat || !platCopy) return;
                      stopTypewriter();
                      if (selectedSchedAccId) {
                        setEditableVariantByAccount((prev) => ({
                          ...prev,
                          [selectedSchedAccId]: updater(platCopy),
                        }));
                      }
                      setEditablePlatformContent((prev) => ({
                        ...prev,
                        [currentPlat]: updater(platCopy),
                      }));
                      setPreviewDirty(true);
                    };

                    const handleInlineCaptionChange = (val: string) => {
                      patchCurrentPlatform((prev) => {
                        if (prev.platform === 'instagram') return { ...prev, caption: val };
                        if (prev.platform === 'facebook') return { ...prev, caption: val, communityText: '' };
                        if (prev.platform === 'linkedin') return { ...prev, professionalDescription: val };
                        if (prev.platform === 'x') return { ...prev, concisePost: val };
                        if (prev.platform === 'youtube') return { ...prev, description: val };
                        return { ...prev, pinDescription: val };
                      });
                    };

                    const handleInlineTitleChange = (val: string) => {
                      patchCurrentPlatform((prev) => {
                        if (prev.platform === 'youtube') return { ...prev, title: val };
                        if (prev.platform === 'pinterest') return { ...prev, pinTitle: val };
                        return prev;
                      });
                    };

                    const handleInlineHashtagsChange = (val: string) => {
                      patchCurrentPlatform((prev) =>
                        prev.platform === 'instagram'
                          ? { ...prev, hashtags: val.split(/\s+/).filter(Boolean) }
                          : prev,
                      );
                    };

                    const handleInlineCtaChange = (val: string) => {
                      patchCurrentPlatform((prev) => {
                        if (prev.platform === 'instagram' || prev.platform === 'facebook' || prev.platform === 'linkedin') {
                          return { ...prev, cta: val };
                        }
                        return prev;
                      });
                    };

                    return (
                      <div className="flex min-h-0 flex-1 flex-col justify-between space-y-2">
                        <div className="flex min-h-0 flex-1 flex-col space-y-2">
                          <div className="flex shrink-0 items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold tracking-wider text-[var(--fg-muted)] uppercase">
                              Output
                            </p>
                            <span className="text-[11px] text-[var(--fg-subtle)]">
                              Click text in preview to edit
                            </span>
                          </div>

                          {/* Left-selected platforms only, in one horizontal line */}
                          <div className="flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {rightPlatforms.map((p) => {
                              const active = currentPlat === p;
                              return (
                                <button
                                  key={p}
                                  type="button"
                                  title={PLATFORM_LABELS[p]}
                                  onClick={() => {
                                    stopTypewriter();
                                    setActivePreviewPlatform(p);
                                  }}
                                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                    active
                                      ? 'border-[#B5B1A6] bg-[#E6E3DA] text-[#27272A] dark:border-[#63636E] dark:bg-[#3F3F46] dark:text-[#F4F1E9]'
                                      : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:bg-[#EFECE4] hover:text-[var(--fg-ink)] dark:hover:bg-[#323238]'
                                  }`}
                                >
                                  <PlatformIcon platform={p} size={14} />
                                  <span>{PLATFORM_LABELS[p]}</span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {(() => {
                              const schedAuthor = resolveSocialPreviewAuthor(
                                accounts,
                                currentPlat,
                                selectedSchedAccId,
                              );
                              return (
                                <PlatformPostPreview
                                  platform={currentPlat}
                                  authorName={schedAuthor.authorName}
                                  authorHandle={schedAuthor.authorHandle}
                                  authorAvatarUrl={schedAuthor.authorAvatarUrl}
                                  title={activeSchedule.title}
                                  caption={activeSchedule.captionPreview}
                                  media={activeSchedule.mediaGallery?.[0] ?? activeSchedule.media}
                                  mediaItems={formGallery}
                                  location={postFormat === 'story' ? undefined : locationText.trim() || undefined}
                                  firstComment={postFormat === 'story' ? undefined : firstComment.trim() || undefined}
                                  postFormat={postFormat}
                                  platformContent={platCopy}
                                  typedText={typedText}
                                  editable
                                  onFocusEdit={stopTypewriter}
                                  onChangeCaption={handleInlineCaptionChange}
                                  onChangeTitle={handleInlineTitleChange}
                                  onChangeHashtags={handleInlineHashtagsChange}
                                  onChangeCta={handleInlineCtaChange}
                                />
                              );
                            })()}
                          </div>
                        </div>

                        {/* Bottom of Right Half: Save Draft & Post actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleSaveDraft}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] px-3.5 text-xs font-semibold hover:border-[var(--accent)]"
                            >
                              <Save size={13} /> Save Draft
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTarget(activeSchedule);
                                closeUnifiedPanel();
                              }}
                              aria-label="Delete scheduled post"
                              className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!requireVerifiedForAction()) return;
                              setShowLivePostConfirm(true);
                            }}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B]"
                          >
                            <Play size={13} /> Post Now
                          </button>
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showLivePostConfirm}
        onClose={() => setShowLivePostConfirm(false)}
        onConfirm={async () => {
          try {
            const postOut = await persistPostWithVariants(true);
            if (!postOut) return;
            const res = await postingService.publishPost(postOut.id, {
              confirm_publish: true,
              expected_version: postOut.version,
              account_ids: resolveConnectedAccountIds(formPlatforms),
            });
            await refreshPostStatus(postOut.id);
            resetFormToNormal();
            closeUnifiedPanel();
            addToast({
              title: 'Publishing jobs queued',
              description: `Queued ${res.total_jobs} destination(s). Track progress in History.`,
              variant: 'success',
            });
          } catch (err) {
            addToast({
              title: 'Publish failed',
              description: getApiErrorMessage(err),
              variant: 'error',
            });
          }
        }}
        title="Confirm immediate publishing?"
        description={`Publish this scheduled post immediately to ${resolveConnectedAccountIds(formPlatforms).length} selected account(s)?`}
        confirmLabel="Publish Now"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await schedulingService.cancelSchedule(deleteTarget.postId);
              removeScheduleByPostId(deleteTarget.postId);
              addToast({ title: `Cancelled scheduled post "${deleteTarget.title}"`, variant: 'info' });
            } catch (err) {
              addToast({
                title: 'Cancel failed',
                description: getApiErrorMessage(err),
                variant: 'error',
              });
            }
          }
        }}
        title="Delete scheduled post?"
        description={`Remove "${deleteTarget?.title}" from your calendar?`}
        confirmLabel="Delete Schedule"
      />
    </div>
  );
}
