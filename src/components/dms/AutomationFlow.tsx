import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Camera,
  Edit3,
  ImagePlus,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Radio,
  Save,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Modal } from '../ui/Modal';
import { PLATFORM_LABELS, PlatformIcon } from '../ui/PlatformIcon';
import { Switch } from '../ui/Switch';
import type { AutomationRule, Conversation } from '../../types';

export type AutomationTypeId =
  | 'comment_dm'
  | 'story_dm'
  | 'all_dms'
  | 'live_dm'
  | 'story_mention';

type AutomationPlatform = Conversation['platform'];

const AUTOMATION_PLATFORMS: AutomationPlatform[] = [
  'instagram',
  'whatsapp',
  'facebook',
  'linkedin',
  'x',
  'telegram',
];

interface AutomationTypeMeta {
  id: AutomationTypeId | 'shopify';
  title: string;
  desc: string;
  comingSoon?: boolean;
}

function getAutomationTypesForPlatform(platform: AutomationPlatform): AutomationTypeMeta[] {
  switch (platform) {
    case 'whatsapp':
      return [
        {
          id: 'all_dms',
          title: 'Respond to all Messages',
          desc: 'Auto-respond to every incoming WhatsApp message from customers.',
        },
        {
          id: 'story_dm',
          title: 'Reply to Status Updates',
          desc: 'Auto-DM contacts who reply or react to your WhatsApp Status.',
        },
        {
          id: 'comment_dm',
          title: 'Catalog & Keyword Inquiry',
          desc: 'Send product links or details automatically when users send a keyword.',
        },
      ];
    case 'facebook':
      return [
        {
          id: 'comment_dm',
          title: 'Messenger DM from Comments',
          desc: 'Automatically send a Messenger DM to users who comment on a Facebook post.',
        },
        {
          id: 'story_dm',
          title: 'DM from Facebook Stories',
          desc: 'Auto-reply in Messenger when users react or reply to your Facebook Story.',
        },
        {
          id: 'all_dms',
          title: 'Respond to all Messenger DMs',
          desc: 'Auto-respond to every incoming Facebook Page message.',
        },
        {
          id: 'live_dm',
          title: 'DM from Facebook Live',
          desc: 'Send automatic Messenger DMs to viewers commenting during Facebook Live.',
        },
        {
          id: 'story_mention',
          title: 'Respond to Page Mentions',
          desc: 'Send a thank-you message whenever someone mentions your Page.',
        },
      ];
    case 'linkedin':
      return [
        {
          id: 'comment_dm',
          title: 'DM from Post Comments',
          desc: 'Send a LinkedIn message to professionals who comment on your post.',
        },
        {
          id: 'all_dms',
          title: 'Respond to all Messages',
          desc: 'Auto-respond to incoming LinkedIn messages and connection inquiries.',
        },
        {
          id: 'live_dm',
          title: 'DM from LinkedIn Live',
          desc: 'Follow up automatically with attendees commenting during LinkedIn Live.',
        },
      ];
    case 'x':
      return [
        {
          id: 'comment_dm',
          title: 'DM from Post Replies',
          desc: 'Automatically send a DM to users who reply to your X post.',
        },
        {
          id: 'all_dms',
          title: 'Respond to all DMs',
          desc: 'Auto-respond to every incoming X Direct Message.',
        },
        {
          id: 'story_mention',
          title: 'Respond to @Mentions',
          desc: 'Send a welcome message or link whenever someone mentions your @handle.',
        },
      ];
    case 'telegram':
      return [
        {
          id: 'all_dms',
          title: 'Respond to all DMs',
          desc: 'Auto-respond to every incoming Telegram direct or bot message.',
        },
        {
          id: 'comment_dm',
          title: 'DM from Channel Comments',
          desc: 'Send an automated Telegram DM to users who comment on your channel post.',
        },
        {
          id: 'live_dm',
          title: 'Group & Live Stream Trigger',
          desc: 'Send automated replies during active Telegram group or live discussions.',
        },
      ];
    case 'instagram':
    default:
      return [
        {
          id: 'comment_dm',
          title: 'DM from Comments',
          desc: 'Automatically send a DM to users who comment on a selected post.',
        },
        {
          id: 'story_dm',
          title: 'DM from Stories',
          desc: 'Auto-DM users who engage with your Story (replies, likes, reactions).',
        },
        {
          id: 'all_dms',
          title: 'Respond to all DMs',
          desc: 'Auto-respond to every incoming DM.',
        },
        {
          id: 'live_dm',
          title: 'DM from Live Comments',
          desc: 'Send automatic DMs to users commenting during your Instagram Live sessions.',
        },
        {
          id: 'story_mention',
          title: 'Respond to story mentions',
          desc: 'Send a thank you message, offer, or link whenever someone mentions you in their story.',
        },
        {
          id: 'shopify',
          title: 'Sell Shopify Products on Instagram',
          desc: 'Turn DMs into sales with a Shopify-focused automation flow for product replies and purchase intent.',
          comingSoon: true,
        },
      ];
  }
}

interface PlatformPreviewTheme {
  screenBg: string;
  headerBg: string;
  headerName: string;
  headerSub: string;
  incomingBubble: string;
  userBubble: string;
  inputPlaceholder: string;
  storyGradient: string;
  followPrompt: string;
  followLabel: string;
  mediaStepTitle: (type: AutomationTypeId) => string;
  mediaEmptyText: (type: AutomationTypeId) => string;
}

const PLATFORM_PREVIEW_THEME: Record<AutomationPlatform, PlatformPreviewTheme> = {
  instagram: {
    screenBg: 'bg-[#09090B]',
    headerBg: 'border-white/10',
    headerName: 'your_account',
    headerSub: 'Instagram',
    incomingBubble: 'bg-[#262629] text-white/95',
    userBubble: 'bg-[#3B82F6] text-white',
    inputPlaceholder: 'Message...',
    storyGradient: 'from-[#9D3B46] via-[#532B52] to-[#1D2D50]',
    followPrompt: 'Follow @your_account first so I can send your link!',
    followLabel: 'Ask To Follow Before Sending DM',
    mediaStepTitle: (t) =>
      t === 'comment_dm'
        ? 'Select Instagram Posts or Reel'
        : t === 'story_dm'
          ? 'Select Instagram Story'
          : 'Select Instagram Live',
    mediaEmptyText: (t) =>
      t === 'comment_dm'
        ? 'No posts found. Connect Instagram to load your media.'
        : t === 'story_dm'
          ? 'No active stories. Post a story on Instagram, then attach it here.'
          : 'No active Live sessions. Go live on Instagram, then attach it here.',
  },
  whatsapp: {
    screenBg: 'bg-[#0B141A]',
    headerBg: 'border-white/10 bg-[#202C33] -mx-3 -mt-3 px-3 pt-2.5 pb-2',
    headerName: 'Social Sphere Biz',
    headerSub: 'WhatsApp Business',
    incomingBubble: 'bg-[#202C33] text-white/95',
    userBubble: 'bg-[#005C4B] text-white',
    inputPlaceholder: 'Type a message',
    storyGradient: 'from-[#075E54] via-[#128C7E] to-[#25D366]',
    followPrompt: 'Save our WhatsApp number to receive instant updates!',
    followLabel: 'Ask To Save Business Contact',
    mediaStepTitle: (t) =>
      t === 'story_dm' ? 'Select WhatsApp Status' : 'Select WhatsApp Catalog Item',
    mediaEmptyText: (t) =>
      t === 'story_dm'
        ? 'No active WhatsApp Status. Post a status update, then attach it here.'
        : 'Connect WhatsApp Business to select catalog products.',
  },
  facebook: {
    screenBg: 'bg-[#0A0A0C]',
    headerBg: 'border-white/10',
    headerName: 'Social Sphere Page',
    headerSub: 'Messenger',
    incomingBubble: 'bg-[#262629] text-white/95',
    userBubble: 'bg-[#0084FF] text-white',
    inputPlaceholder: 'Aa',
    storyGradient: 'from-[#1877F2] via-[#2563EB] to-[#1E3A8A]',
    followPrompt: 'Like & follow our Facebook Page to unlock this offer!',
    followLabel: 'Ask To Follow Page Before Sending DM',
    mediaStepTitle: (t) =>
      t === 'comment_dm'
        ? 'Select Facebook Post'
        : t === 'story_dm'
          ? 'Select Facebook Story'
          : 'Select Facebook Live',
    mediaEmptyText: (t) =>
      t === 'comment_dm'
        ? 'No Facebook posts found. Connect your Page to load posts.'
        : t === 'story_dm'
          ? 'No active Facebook Stories found.'
          : 'No active Facebook Live sessions found.',
  },
  linkedin: {
    screenBg: 'bg-[#1B1F23]',
    headerBg: 'border-white/10',
    headerName: 'Social Sphere',
    headerSub: 'LinkedIn • 1st',
    incomingBubble: 'bg-[#2D333B] text-white/95',
    userBubble: 'bg-[#0A66C2] text-white',
    inputPlaceholder: 'Write a message...',
    storyGradient: 'from-[#0A66C2] via-[#004182] to-[#1B1F23]',
    followPrompt: 'Follow our LinkedIn Company Page to access the resource!',
    followLabel: 'Ask To Follow Company Page',
    mediaStepTitle: (t) =>
      t === 'comment_dm' ? 'Select LinkedIn Post' : 'Select LinkedIn Live Event',
    mediaEmptyText: (t) =>
      t === 'comment_dm'
        ? 'No LinkedIn posts found. Connect your profile or page to load posts.'
        : 'No active LinkedIn Live events found.',
  },
  x: {
    screenBg: 'bg-[#000000]',
    headerBg: 'border-white/15',
    headerName: '@socialsphere',
    headerSub: 'X Messages',
    incomingBubble: 'bg-[#202327] text-white/95',
    userBubble: 'bg-[#1D9BF0] text-white',
    inputPlaceholder: 'Start a new message',
    storyGradient: 'from-[#1D9BF0] via-[#0F4C81] to-[#000000]',
    followPrompt: 'Follow @socialsphere on X so we can send your link!',
    followLabel: 'Ask To Follow @Handle Before DM',
    mediaStepTitle: () => 'Select X Post',
    mediaEmptyText: () => 'No X posts found. Connect your X account to load posts.',
  },
  telegram: {
    screenBg: 'bg-[#0E1621]',
    headerBg: 'border-white/10 bg-[#17212B] -mx-3 -mt-3 px-3 pt-2.5 pb-2',
    headerName: 'SocialSphere Bot',
    headerSub: 'bot',
    incomingBubble: 'bg-[#182533] text-white/95',
    userBubble: 'bg-[#2B5278] text-white',
    inputPlaceholder: 'Message',
    storyGradient: 'from-[#2AABEE] via-[#229ED9] to-[#0E1621]',
    followPrompt: 'Join our Telegram channel first to receive the file!',
    followLabel: 'Ask To Join Channel Before DM',
    mediaStepTitle: (t) =>
      t === 'comment_dm' ? 'Select Telegram Channel Post' : 'Select Telegram Group / Live',
    mediaEmptyText: (t) =>
      t === 'comment_dm'
        ? 'No channel posts found. Connect your Telegram channel to load posts.'
        : 'No active Telegram live streams found.',
  },
};

function renderTypeIcon(id: AutomationTypeMeta['id']) {
  switch (id) {
    case 'comment_dm':
      return <MessageCircle size={16} />;
    case 'story_dm':
      return <Sparkles size={16} />;
    case 'all_dms':
      return <Send size={16} />;
    case 'live_dm':
      return <Radio size={16} />;
    case 'story_mention':
      return <AtSign size={16} />;
    case 'shopify':
      return <ShoppingBag size={16} />;
  }
}

const DEFAULT_PUBLIC_REPLIES = [
  'Done. Check your messages and smile...',
  'All set. Check DM for the details ✅',
  'Your DM just got an upgrade ⚡',
  'Boom. Sent in DM 🚀',
  'Check your DM. Magic inside ✨',
];

interface AutomationFlowProps {
  rules: AutomationRule[];
  onSaveRule: (payload: {
    name: string;
    platform: AutomationPlatform;
    keyword: string;
    suggestedResponse: string;
    enabled: boolean;
  }) => void;
  onToggleRule: (id: string, enabled: boolean) => void;
  onDeleteRule: (id: string) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'info' | 'warning') => void;
  onBackToInbox: () => void;
}

export function AutomationFlow({
  rules,
  onSaveRule,
  onToggleRule,
  onDeleteRule,
  onNotify,
  onBackToInbox,
}: AutomationFlowProps) {
  const [stage, setStage] = useState<'create-modal' | 'choose-type' | 'builder' | 'list'>(
    'create-modal',
  );
  const [autoName, setAutoName] = useState('');
  const [nameError, setNameError] = useState('');
  const [autoPlatform, setAutoPlatform] = useState<AutomationPlatform>('instagram');
  const [selectedType, setSelectedType] = useState<AutomationTypeId>('comment_dm');
  const [isLive, setIsLive] = useState(false);

  // Builder state
  const [anyKeyword, setAnyKeyword] = useState(false);
  const [keywordInput, setKeywordInput] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [dmLayout, setDmLayout] = useState<'single' | 'carousel'>('single');
  const [dmImageUrl, setDmImageUrl] = useState('');
  const [dmMessage, setDmMessage] = useState('');
  const [urlButtons, setUrlButtons] = useState<{ label: string; url: string }[]>([]);
  const [carouselCards, setCarouselCards] = useState<
    { id: number; imageUrl: string; title: string; subtitle: string; links: string[] }[]
  >([
    { id: 1, imageUrl: '', title: '', subtitle: '', links: [] },
    { id: 2, imageUrl: '', title: '', subtitle: '', links: [] },
  ]);
  const [welcomeEnabled, setWelcomeEnabled] = useState(false);
  const [welcomeMessage, setWelcomeMessage] = useState(
    "Hi {{username}}! So glad you're interested 🙌\n\nClick below and I'll share the link with you in a moment 👇",
  );
  const [welcomeBtnLabel, setWelcomeBtnLabel] = useState('Send me the link');
  const [publicReplyEnabled, setPublicReplyEnabled] = useState(false);
  const [publicReplies, setPublicReplies] = useState<string[]>(DEFAULT_PUBLIC_REPLIES);
  const [askFollow, setAskFollow] = useState(false);
  const [askEmail, setAskEmail] = useState(false);
  const [askPhone, setAskPhone] = useState(false);
  const [delay, setDelay] = useState<'Immediate' | '5 seconds' | '15 seconds' | '1 minute'>(
    'Immediate',
  );

  // Drag-to-scroll inside phone screen
  const phoneScrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ active: boolean; startY: number; scrollTop: number }>({
    active: false,
    startY: 0,
    scrollTop: 0,
  });

  // Horizontal drag-to-scroll for carousel inside phone preview
  const carouselScrollRef = useRef<HTMLDivElement>(null);
  const carouselDragRef = useRef<{ active: boolean; startX: number; scrollLeft: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
  });

  const resetBuilder = () => {
    setIsLive(false);
    setAnyKeyword(false);
    setKeywordInput('');
    setKeywords([]);
    setDmLayout('single');
    setDmImageUrl('');
    setDmMessage('');
    setUrlButtons([]);
    setCarouselCards([
      { id: 1, imageUrl: '', title: '', subtitle: '', links: [] },
      { id: 2, imageUrl: '', title: '', subtitle: '', links: [] },
    ]);
    setWelcomeEnabled(false);
    setPublicReplyEnabled(false);
    setPublicReplies(DEFAULT_PUBLIC_REPLIES);
    setAskFollow(false);
    setAskEmail(false);
    setAskPhone(false);
    setDelay('Immediate');
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!autoName.trim()) {
      setNameError('Please enter an automation name.');
      onNotify('Enter an automation name', undefined, 'warning');
      return;
    }
    setNameError('');
    resetBuilder();
    setStage('choose-type');
  };

  const handleKeywordKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && keywordInput.trim()) {
      e.preventDefault();
      const kw = keywordInput.trim();
      if (!keywords.includes(kw)) {
        setKeywords((prev) => [...prev, kw]);
      }
      setKeywordInput('');
    }
  };

  const handleCarouselImageUpload = (cardId: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a PNG or JPEG image', undefined, 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const url = reader.result;
        setCarouselCards((prev) =>
          prev.map((c) => (c.id === cardId ? { ...c, imageUrl: url } : c)),
        );
        onNotify(`Image added to Card #${cardId}`, undefined, 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDmImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a PNG or JPEG image', undefined, 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDmImageUrl(reader.result);
        onNotify('Image added to DM preview', undefined, 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveOrGoLive = (goLive: boolean) => {
    const keywordSummary = anyKeyword
      ? 'any'
      : keywords.length > 0
        ? keywords.join(', ')
        : selectedType;
    const responseText =
      dmMessage.trim() || (welcomeEnabled ? welcomeMessage : 'Automated DM response');
    const otherLiveRule = goLive
      ? rules.find((r) => r.enabled && r.platform !== autoPlatform)
      : undefined;
    onSaveRule({
      name: autoName.trim() || 'Untitled Automation',
      platform: autoPlatform,
      keyword: keywordSummary,
      suggestedResponse: responseText,
      enabled: goLive,
    });
    setIsLive(goLive);
    onNotify(
      goLive ? 'Automation is now Live' : 'Automation saved as draft',
      goLive
        ? otherLiveRule
          ? `"${autoName}" is live on ${PLATFORM_LABELS[autoPlatform]}. Previous live platform paused (1 platform at a time).`
          : `"${autoName}" is active on ${PLATFORM_LABELS[autoPlatform]}.`
        : `"${autoName}" saved. Click Go Live when ready.`,
      goLive ? 'success' : 'info',
    );
    setStage('list');
  };

  const platformTheme = PLATFORM_PREVIEW_THEME[autoPlatform];
  const availableTypes = getAutomationTypesForPlatform(autoPlatform);

  const showMediaPicker =
    selectedType === 'comment_dm' || selectedType === 'story_dm' || selectedType === 'live_dm';
  const showKeywords = selectedType !== 'story_mention';
  const showPublicReply =
    (selectedType === 'comment_dm' || selectedType === 'live_dm') &&
    autoPlatform !== 'whatsapp';

  let stepNum = 1;
  const mediaStepNum = showMediaPicker ? stepNum++ : null;
  const keywordStepNum = showKeywords ? stepNum++ : null;
  const dmStepNum = stepNum++;

  if (stage === 'create-modal') {
    return (
      <div className="space-y-3">
        <Modal
          open
          onClose={() => {
            if (rules.length > 0) {
              setStage('list');
            } else {
              onBackToInbox();
            }
          }}
          title="Create New Automation"
          subtitle="Enter a name for your new automation. You'll be redirected to configure it."
          maxWidthClass="max-w-md"
        >
          <form onSubmit={handleCreateSubmit} className="space-y-3 sm:space-y-4">
            <div>
              <label htmlFor="auto-name" className="mb-1 block text-xs font-semibold sm:mb-1.5">
                Name
              </label>
              <input
                id="auto-name"
                type="text"
                autoFocus
                value={autoName}
                onChange={(e) => {
                  setAutoName(e.target.value);
                  if (nameError) setNameError('');
                }}
                placeholder="e.g. Welcome DM, Keyword Reply..."
                className="min-h-9 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs outline-none focus:border-[var(--accent)] sm:min-h-10 sm:text-sm"
              />
              {nameError && <p className="mt-1 text-xs font-medium text-red-500">{nameError}</p>}
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold sm:mb-1.5">Platform</p>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {AUTOMATION_PLATFORMS.map((plat) => {
                  const selected = autoPlatform === plat;
                  return (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => setAutoPlatform(plat)}
                      className={`flex min-h-8 items-center justify-center gap-1.5 rounded-xl border px-2 text-[11px] font-semibold transition sm:min-h-9 sm:gap-2 sm:px-2.5 sm:text-xs ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg-ink)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)]'
                      }`}
                    >
                      <PlatformIcon platform={plat} size={13} />
                      <span className="truncate">{PLATFORM_LABELS[plat]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[10px] text-[var(--fg-muted)] sm:text-[11px]">
                Only 1 platform can be automated live at a time.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1 sm:pt-2">
              <button
                type="button"
                onClick={() => {
                  if (rules.length > 0) {
                    setStage('list');
                  } else {
                    onBackToInbox();
                  }
                }}
                className="min-h-8 rounded-xl border border-[var(--border-strong)] px-3 text-xs font-semibold hover:bg-[var(--surface-hover)] sm:min-h-9 sm:px-4"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex min-h-8 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 sm:min-h-9 sm:px-4"
              >
                Create <ArrowRight size={13} />
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (stage === 'choose-type') {
    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => setStage('create-modal')}
              className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
            >
              <ArrowLeft size={13} /> Back
            </button>
            <div className="flex items-center gap-2">
              <PlatformIcon platform={autoPlatform} size={18} />
              <h2 className="text-lg font-bold tracking-tight">Choose an automation type</h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
              Pick how this {PLATFORM_LABELS[autoPlatform]} automation should be triggered. You can
              only set this once. Automation name:{' '}
              <span className="font-semibold text-[var(--fg-ink)]">{autoName}</span>.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {availableTypes.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={item.comingSoon}
              onClick={() => {
                if (item.id === 'shopify') return;
                setSelectedType(item.id);
                setStage('builder');
              }}
              className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition sm:rounded-2xl sm:p-4 ${
                item.comingSoon
                  ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--surface-muted)] opacity-60'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] sm:h-8 sm:w-8">
                  {renderTypeIcon(item.id)}
                </span>
                {item.comingSoon && (
                  <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-bold text-[#1B1B1B] sm:px-2.5 sm:text-[10px]">
                    Coming Soon
                  </span>
                )}
              </div>
              <h3 className="mt-2 text-xs font-bold text-[var(--fg-ink)] sm:mt-3 sm:text-sm">
                {item.title}
              </h3>
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[var(--fg-muted)] sm:mt-1 sm:text-xs sm:leading-relaxed">
                {item.desc}
              </p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (stage === 'list') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Automations ({rules.length})</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setAutoName('');
              setStage('create-modal');
            }}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[#1B1B1B]"
          >
            <Plus size={14} /> New Automation
          </button>
        </div>

        <div className="space-y-2">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3"
            >
              <button
                type="button"
                onClick={() => {
                  setAutoName(rule.name);
                  if (rule.platform !== 'all') setAutoPlatform(rule.platform);
                  setAnyKeyword(rule.keyword === 'any');
                  setKeywords(
                    rule.keyword === 'any'
                      ? []
                      : rule.keyword
                          .split(',')
                          .map((k) => k.trim())
                          .filter(Boolean),
                  );
                  setDmMessage(rule.suggestedResponse);
                  setIsLive(rule.enabled);
                  setStage('builder');
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-xs font-bold">{rule.name}</p>
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-medium">
                    {rule.platform === 'all' ? 'All platforms' : PLATFORM_LABELS[rule.platform]}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      rule.enabled
                        ? 'bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)]'
                    }`}
                  >
                    {rule.enabled ? 'Live' : 'Draft'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[var(--fg-muted)]">
                  Trigger: {rule.keyword} • {rule.suggestedResponse}
                </p>
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <Switch
                  id={`auto-switch-${rule.id}`}
                  label=""
                  checked={rule.enabled}
                  onChange={(enabled) => onToggleRule(rule.id, enabled)}
                />
                <button
                  type="button"
                  onClick={() => onDeleteRule(rule.id)}
                  aria-label={`Delete ${rule.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--surface-hover)]"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Stage: 'builder' — Left phone fixed & draggable inside, Right panel scrolls independently
  return (
    <div className="space-y-3">
      {/* Top Bar with Status + Save + Go Live */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setStage('choose-type')}
            aria-label="Back to automation types"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--surface-hover)]"
          >
            <ArrowLeft size={14} />
          </button>
          <PlatformIcon platform={autoPlatform} size={15} />
          <p className="truncate text-[11px] text-[var(--fg-muted)]">
            {isLive ? (
              <span className="font-semibold text-[var(--accent)]">Automation is Live</span>
            ) : (
              <>
                <strong className="text-[var(--fg-ink)]">Automation is not live yet.</strong> It
                will not respond until you click &ldquo;Go Live&rdquo;.
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setStage('list')}
            className="min-h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs font-medium hover:bg-[var(--surface-hover)]"
          >
            All Rules
          </button>
          <button
            type="button"
            onClick={() => handleSaveOrGoLive(false)}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold hover:bg-[var(--surface-hover)]"
          >
            <Save size={13} /> Save
          </button>
          <button
            type="button"
            onClick={() => handleSaveOrGoLive(true)}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90"
          >
            <Sparkles size={13} /> Go Live
          </button>
        </div>
      </div>

      {/* Split Builder Canvas: fixed viewport height on desktop so right side scrolls independently */}
      <div className="grid gap-4 lg:h-[calc(100vh-11.5rem)] lg:grid-cols-12 lg:overflow-hidden">
        {/* Left: Dark Dotted Phone Preview Canvas (fixed in place, scrollable inside phone) */}
        <div
          className="flex h-[460px] items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[#0B0B0D] p-4 lg:col-span-6 lg:h-full"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.2) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          <div
            className={`flex h-[425px] w-[225px] flex-col overflow-hidden rounded-[32px] border-2 border-[#2F2F35] ${platformTheme.screenBg} p-3 text-white shadow-2xl`}
          >
            {/* Phone Top Bar */}
            <div
              className={`flex shrink-0 items-center justify-between border-b pb-2 ${platformTheme.headerBg}`}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="text-xs text-white/75">&lsaquo;</span>
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10">
                  <PlatformIcon platform={autoPlatform} size={12} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-semibold leading-tight">
                    {platformTheme.headerName}
                  </p>
                  <p className="truncate text-[8px] text-white/55">{platformTheme.headerSub}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-white/75">
                <Phone size={12} />
                <Video size={13} />
              </div>
            </div>

            {/* Scrollable / Draggable Screen Inside Phone */}
            <div
              ref={phoneScrollRef}
              onPointerDown={(e) => {
                const el = phoneScrollRef.current;
                if (!el) return;
                dragStateRef.current = {
                  active: true,
                  startY: e.clientY,
                  scrollTop: el.scrollTop,
                };
              }}
              onPointerMove={(e) => {
                const el = phoneScrollRef.current;
                if (!el || !dragStateRef.current.active) return;
                const dy = e.clientY - dragStateRef.current.startY;
                el.scrollTop = dragStateRef.current.scrollTop - dy;
              }}
              onPointerUp={() => {
                dragStateRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragStateRef.current.active = false;
              }}
              className="my-2 flex-1 cursor-grab space-y-2 overflow-y-auto pr-0.5 select-none active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {selectedType === 'story_dm' && (
                <div
                  className={`flex h-32 flex-col justify-between rounded-xl bg-gradient-to-br ${platformTheme.storyGradient} p-2`}
                >
                  <span className="text-[9px] font-semibold text-white/85">
                    {autoPlatform === 'whatsapp' ? 'Status Preview' : 'Story Preview'}
                  </span>
                  <span className="rounded-full border border-white/30 px-2 py-0.5 text-[8px] text-white/80">
                    Replied to {autoPlatform === 'whatsapp' ? 'status' : 'story'}
                  </span>
                </div>
              )}

              {selectedType === 'story_mention' && (
                <div className="ml-auto flex h-20 w-20 flex-col items-center justify-center rounded-xl bg-[#1E1E22] p-1.5 text-center">
                  <span className="text-[9px] font-semibold">
                    {autoPlatform === 'x' ? '@Mention' : 'Story'}
                  </span>
                  <span className="mt-1 text-[7px] text-white/55">Mentioned you</span>
                </div>
              )}

              {(selectedType === 'comment_dm' || selectedType === 'live_dm') && (
                <div className="rounded-xl border border-white/10 bg-white/5 p-2 text-[9px] text-white/80">
                  <span className="font-semibold">
                    {selectedType === 'live_dm' ? 'Live Comment' : 'Post Comment'}:
                  </span>{' '}
                  {keywords[0] ? `"${keywords[0]}"` : anyKeyword ? '"Any comment"' : '"Link please!"'}
                </div>
              )}

              {publicReplyEnabled && showPublicReply && (
                <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-1 text-[8.5px] text-white/75">
                  <span className="font-semibold text-[#4ADE80]">Public reply:</span>{' '}
                  {publicReplies[0] || 'Check your DM!'}
                </div>
              )}

              {welcomeEnabled && (
                <>
                  <div className="flex items-end gap-1.5">
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <PlatformIcon platform={autoPlatform} size={10} />
                    </span>
                    <div
                      className={`rounded-2xl px-2.5 py-1.5 text-[9.5px] leading-snug whitespace-pre-line ${platformTheme.incomingBubble}`}
                    >
                      {welcomeMessage}
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${platformTheme.userBubble}`}
                    >
                      {welcomeBtnLabel || 'Send me the link'}
                    </span>
                  </div>
                </>
              )}

              {askFollow && (
                <>
                  <div className="flex items-end gap-1.5">
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <PlatformIcon platform={autoPlatform} size={10} />
                    </span>
                    <div
                      className={`rounded-2xl px-2.5 py-1.5 text-[9.5px] leading-snug ${platformTheme.incomingBubble}`}
                    >
                      {platformTheme.followPrompt}
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${platformTheme.userBubble}`}
                    >
                      Done ✓
                    </span>
                  </div>
                </>
              )}

              {askEmail && (
                <>
                  <div className="flex items-end gap-1.5">
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <PlatformIcon platform={autoPlatform} size={10} />
                    </span>
                    <div
                      className={`rounded-2xl px-2.5 py-1.5 text-[9.5px] leading-snug ${platformTheme.incomingBubble}`}
                    >
                      Please share your email address to receive the details.
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${platformTheme.userBubble}`}
                    >
                      alex@company.com
                    </span>
                  </div>
                </>
              )}

              {askPhone && (
                <>
                  <div className="flex items-end gap-1.5">
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <PlatformIcon platform={autoPlatform} size={10} />
                    </span>
                    <div
                      className={`rounded-2xl px-2.5 py-1.5 text-[9.5px] leading-snug ${platformTheme.incomingBubble}`}
                    >
                      Hey there! Please share a valid 10-digit mobile number.
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${platformTheme.userBubble}`}
                    >
                      +91 98765 43210
                    </span>
                  </div>
                </>
              )}

              {/* Final DM Bubble (Single or Carousel) */}
              {dmLayout === 'carousel' ? (
                <div className="space-y-1">
                  <div className="flex items-end gap-1.5">
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/10">
                      <PlatformIcon platform={autoPlatform} size={10} />
                    </span>
                    <div
                      ref={carouselScrollRef}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const el = carouselScrollRef.current;
                        if (!el) return;
                        carouselDragRef.current = {
                          active: true,
                          startX: e.clientX,
                          scrollLeft: el.scrollLeft,
                        };
                      }}
                      onPointerMove={(e) => {
                        const el = carouselScrollRef.current;
                        if (!el || !carouselDragRef.current.active) return;
                        e.stopPropagation();
                        const dx = e.clientX - carouselDragRef.current.startX;
                        el.scrollLeft = carouselDragRef.current.scrollLeft - dx;
                      }}
                      onPointerUp={() => {
                        carouselDragRef.current.active = false;
                      }}
                      onPointerLeave={() => {
                        carouselDragRef.current.active = false;
                      }}
                      className="flex max-w-[85%] cursor-grab gap-1.5 overflow-x-auto pb-1 select-none active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {carouselCards.map((card, cardIdx) => (
                        <div
                          key={card.id}
                          className={`w-32 shrink-0 overflow-hidden rounded-xl border border-white/10 ${platformTheme.incomingBubble}`}
                        >
                          {card.imageUrl ? (
                            <img
                              src={card.imageUrl}
                              alt={card.title || `Card ${cardIdx + 1}`}
                              draggable={false}
                              className="h-16 w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-12 items-center justify-center bg-white/5 text-[8px] text-white/40">
                              Card #{cardIdx + 1}
                            </div>
                          )}
                          <div className="p-2">
                            <p className="truncate text-[9.5px] font-bold">
                              {card.title || `Card #${cardIdx + 1} Title`}
                            </p>
                            {card.subtitle && (
                              <p className="truncate text-[8.5px] text-white/65">{card.subtitle}</p>
                            )}
                          </div>
                          {card.links.length > 0 && (
                            <div className="space-y-1 border-t border-white/10 p-1.5">
                              {card.links.map((lnk, li) => (
                                <div
                                  key={li}
                                  className="rounded bg-white/10 py-0.5 text-center text-[8.5px] font-semibold text-[#60A5FA]"
                                >
                                  {lnk || 'Link'}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  {carouselCards.length > 1 && (
                    <div className="flex items-center justify-end gap-1 pr-1">
                      <button
                        type="button"
                        onClick={() =>
                          carouselScrollRef.current?.scrollBy({ left: -134, behavior: 'smooth' })
                        }
                        aria-label="Scroll carousel left"
                        className="inline-flex h-4 w-5 items-center justify-center rounded bg-white/10 text-[10px] text-white/80 hover:bg-white/20"
                      >
                        &lsaquo;
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          carouselScrollRef.current?.scrollBy({ left: 134, behavior: 'smooth' })
                        }
                        aria-label="Scroll carousel right"
                        className="inline-flex h-4 w-5 items-center justify-center rounded bg-white/10 text-[10px] text-white/80 hover:bg-white/20"
                      >
                        &rsaquo;
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-end gap-1.5">
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/10">
                    <PlatformIcon platform={autoPlatform} size={10} />
                  </span>
                  <div
                    className={`max-w-[85%] overflow-hidden rounded-2xl ${platformTheme.incomingBubble}`}
                  >
                    {dmImageUrl && (
                      <img
                        src={dmImageUrl}
                        alt="DM attachment"
                        className="max-h-24 w-full object-cover"
                      />
                    )}
                    <div className="px-2.5 py-1.5 text-[9.5px] leading-snug whitespace-pre-line">
                      {dmMessage.trim() ||
                        (dmImageUrl
                          ? ''
                          : `Your ${PLATFORM_LABELS[autoPlatform]} auto-reply will appear here...`)}
                    </div>
                    {urlButtons.length > 0 && (
                      <div className="space-y-1 border-t border-white/10 p-1.5">
                        {urlButtons.map((btn, i) => (
                          <div
                            key={i}
                            className="rounded-lg bg-white/10 py-1 text-center text-[9px] font-semibold text-[#60A5FA]"
                          >
                            {btn.label || 'Open Link'}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Phone Bottom Input Bar */}
            <div className="flex shrink-0 items-center justify-between rounded-full border border-white/20 px-2.5 py-1 text-[9px] text-white/50">
              <div className="flex items-center gap-1.5">
                <Camera size={11} />
                <span>{platformTheme.inputPlaceholder}</span>
              </div>
              <Plus size={11} />
            </div>
          </div>
        </div>

        {/* Right: Independently Scrollable Configuration Cards */}
        <div className="space-y-3 lg:col-span-6 lg:h-full lg:overflow-y-auto lg:pr-1">
          <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold">
            <span>{autoName || 'New Automation'}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)]">
              <PlatformIcon platform={autoPlatform} size={13} />
              {PLATFORM_LABELS[autoPlatform]}
            </span>
          </div>

          {/* Step 1 (Media / Story / Live Picker) */}
          {showMediaPicker && mediaStepNum !== null && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1B1B1B] text-[10px] font-bold text-white dark:bg-white dark:text-[#1B1B1B]">
                  {mediaStepNum}
                </span>
                <h3 className="text-xs font-bold">{platformTheme.mediaStepTitle(selectedType)}</h3>
              </div>
              <p className="mt-2.5 text-center text-[11px] text-[var(--fg-muted)]">
                {platformTheme.mediaEmptyText(selectedType)}
              </p>
            </div>
          )}

          {/* Trigger Keywords Card */}
          {showKeywords && keywordStepNum !== null && (
            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1B1B1B] text-[10px] font-bold text-white dark:bg-white dark:text-[#1B1B1B]">
                  {keywordStepNum}
                </span>
                <h3 className="text-xs font-bold">Set Trigger Keywords</h3>
              </div>

              {selectedType !== 'all_dms' && (
                <div className="flex items-center justify-between text-xs">
                  <span>Any keyword</span>
                  <Switch
                    id="auto-any-keyword"
                    label=""
                    checked={anyKeyword}
                    onChange={setAnyKeyword}
                  />
                </div>
              )}

              {!anyKeyword && (
                <div>
                  <input
                    type="text"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={handleKeywordKeyDown}
                    placeholder="Type & Hit ↵ Enter to add Keyword"
                    className="min-h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] px-2.5 text-xs"
                  />
                  <p className="mt-1 text-[10px] text-[var(--fg-muted)]">
                    Eg: Link, Price, Discount, DM, Offer, ❤️
                  </p>
                  {keywords.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {keywords.map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium"
                        >
                          {kw}
                          <button
                            type="button"
                            onClick={() => setKeywords((prev) => prev.filter((k) => k !== kw))}
                            aria-label={`Remove ${kw}`}
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Send DM Card */}
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1B1B1B] text-[10px] font-bold text-white dark:bg-white dark:text-[#1B1B1B]">
                {dmStepNum}
              </span>
              <h3 className="text-xs font-bold">Send {PLATFORM_LABELS[autoPlatform]} Message</h3>
            </div>

            <div className="grid grid-cols-2 rounded-lg border border-[var(--border-subtle)] p-0.5 text-[11px] font-semibold">
              {(['single', 'carousel'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDmLayout(mode)}
                  className={`rounded-md py-1 capitalize transition ${
                    dmLayout === mode
                      ? 'bg-[var(--surface-muted)] text-[var(--fg-ink)]'
                      : 'text-[var(--fg-muted)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {dmLayout === 'single' ? (
              <>
                {dmImageUrl ? (
                  <div className="relative overflow-hidden rounded-xl border border-[var(--border-strong)]">
                    <img
                      src={dmImageUrl}
                      alt="Uploaded DM media"
                      className="max-h-36 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setDmImageUrl('')}
                      aria-label="Remove uploaded image"
                      className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#1B1B1B]/80 text-white hover:bg-[#1B1B1B]"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border-strong)] p-3 text-center text-[11px] text-[var(--fg-muted)] hover:bg-[var(--surface-muted)]">
                    <ImagePlus size={15} />
                    <span>Drag and drop or click to upload</span>
                    <span className="text-[10px] opacity-70">Max 2 MB • PNG or JPEG only</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/*"
                      onChange={handleDmImageUpload}
                      className="visually-hidden"
                    />
                  </label>
                )}

                <div>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={dmMessage}
                    onChange={(e) => setDmMessage(e.target.value)}
                    placeholder="Enter your message here..."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] p-2.5 text-xs"
                  />
                  <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                    {dmMessage.length} / 1000
                  </p>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
                    <span>Message Buttons</span>
                    <span className="text-[var(--fg-muted)]">{urlButtons.length} / 3</span>
                  </div>
                  {urlButtons.map((btn, i) => (
                    <div key={i} className="mb-1.5 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={btn.label}
                        onChange={(e) =>
                          setUrlButtons((prev) =>
                            prev.map((b, idx) => (idx === i ? { ...b, label: e.target.value } : b)),
                          )
                        }
                        placeholder="Button label"
                        className="h-7 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => setUrlButtons((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  {urlButtons.length < 3 && (
                    <button
                      type="button"
                      onClick={() =>
                        setUrlButtons((prev) => [...prev, { label: 'Open Link', url: 'https://' }])
                      }
                      className="flex min-h-8 w-full items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--surface-muted)]"
                    >
                      <Plus size={12} /> Add URL Button
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                {carouselCards.map((card, cardIdx) => (
                  <div
                    key={card.id}
                    className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Card #{cardIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselCards((prev) =>
                            prev.length > 1
                              ? prev.filter((c) => c.id !== card.id)
                              : prev.map((c) =>
                                  c.id === card.id
                                    ? { ...c, imageUrl: '', title: '', subtitle: '', links: [] }
                                    : c,
                                ),
                          )
                        }
                        aria-label={
                          carouselCards.length > 1
                            ? `Delete Card #${cardIdx + 1}`
                            : `Reset Card #${cardIdx + 1}`
                        }
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#EA580C] text-white hover:opacity-90"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>

                    {card.imageUrl ? (
                      <div className="relative overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
                        <img
                          src={card.imageUrl}
                          alt={`Card ${card.id}`}
                          className="max-h-36 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCarouselCards((prev) =>
                              prev.map((c) => (c.id === card.id ? { ...c, imageUrl: '' } : c)),
                            )
                          }
                          aria-label={`Remove Card #${card.id} image`}
                          className="absolute right-2 bottom-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1B1B1B]/80 text-white hover:bg-[#1B1B1B]"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ) : (
                      <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-center text-[11px] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)]">
                        <ImagePlus size={15} />
                        <span>Drag and drop or click to upload</span>
                        <span className="text-[10px] opacity-70">Max 2 MB • PNG or JPEG only</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/*"
                          onChange={(e) => handleCarouselImageUpload(card.id, e)}
                          className="visually-hidden"
                        />
                      </label>
                    )}

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">
                        Title <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={card.title}
                        onChange={(e) =>
                          setCarouselCards((prev) =>
                            prev.map((c) =>
                              c.id === card.id ? { ...c, title: e.target.value } : c,
                            ),
                          )
                        }
                        placeholder="Card title..."
                        className="min-h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
                      />
                      <p className="mt-0.5 text-right text-[10px] text-[var(--fg-muted)]">
                        {card.title.length} / 80
                      </p>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">
                        Subtitle (optional)
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={card.subtitle}
                        onChange={(e) =>
                          setCarouselCards((prev) =>
                            prev.map((c) =>
                              c.id === card.id ? { ...c, subtitle: e.target.value } : c,
                            ),
                          )
                        }
                        placeholder="Card subtitle..."
                        className="min-h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
                      />
                      <p className="mt-0.5 text-right text-[10px] text-[var(--fg-muted)]">
                        {card.subtitle.length} / 80
                      </p>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
                        <span>Card Buttons</span>
                        <span className="text-[var(--fg-muted)]">{card.links.length} / 3</span>
                      </div>
                      {card.links.map((lnk, li) => (
                        <div key={li} className="mb-1.5 flex items-center gap-1.5">
                          <input
                            type="text"
                            value={lnk}
                            onChange={(e) =>
                              setCarouselCards((prev) =>
                                prev.map((c) =>
                                  c.id === card.id
                                    ? {
                                        ...c,
                                        links: c.links.map((l, idx) =>
                                          idx === li ? e.target.value : l,
                                        ),
                                      }
                                    : c,
                                ),
                              )
                            }
                            placeholder="Link button label"
                            className="h-7 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setCarouselCards((prev) =>
                                prev.map((c) =>
                                  c.id === card.id
                                    ? { ...c, links: c.links.filter((_, idx) => idx !== li) }
                                    : c,
                                ),
                              )
                            }
                            className="text-[var(--fg-muted)] hover:text-[var(--fg-ink)]"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                      {card.links.length < 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCarouselCards((prev) =>
                              prev.map((c) =>
                                c.id === card.id ? { ...c, links: [...c.links, 'Open Link'] } : c,
                              ),
                            )
                          }
                          className="flex min-h-8 w-full items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--surface-hover)]"
                        >
                          <Plus size={12} /> Add Link
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {carouselCards.length < 10 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCarouselCards((prev) => [
                        ...prev,
                        { id: Date.now(), imageUrl: '', title: '', subtitle: '', links: [] },
                      ])
                    }
                    className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--accent)] hover:bg-[var(--surface-muted)]"
                  >
                    <Plus size={14} /> Add 1 More Card ({carouselCards.length} / 10)
                  </button>
                )}
              </div>
            )}

            {/* Welcome Message Toggle + Expanded Box */}
            <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] p-2.5">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>Welcome Message</span>
                <Switch
                  id="auto-welcome"
                  label=""
                  checked={welcomeEnabled}
                  onChange={setWelcomeEnabled}
                />
              </div>
              {welcomeEnabled && (
                <div className="space-y-2 pt-1">
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={welcomeMessage}
                    onChange={(e) => setWelcomeMessage(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] p-2 text-xs"
                  />
                  <p className="text-[10px] text-[var(--fg-muted)]">
                    {welcomeMessage.length} / 1000
                  </p>
                  <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1.5">
                    <input
                      type="text"
                      value={welcomeBtnLabel}
                      onChange={(e) => setWelcomeBtnLabel(e.target.value)}
                      className="w-full bg-transparent text-xs outline-none"
                    />
                    <Pencil size={12} className="shrink-0 text-[var(--fg-muted)]" />
                  </div>
                </div>
              )}
            </div>

            {/* Publicly Reply To Comments */}
            {showPublicReply && (
              <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] p-2.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>
                    Publicly Reply To Comments{' '}
                    <span className="text-[10px] text-[var(--fg-muted)]">
                      {publicReplies.length}/10
                    </span>
                  </span>
                  <Switch
                    id="auto-public-reply"
                    label=""
                    checked={publicReplyEnabled}
                    onChange={setPublicReplyEnabled}
                  />
                </div>
                {publicReplyEnabled && (
                  <div className="space-y-1.5 pt-1">
                    {publicReplies.map((reply, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1.5 text-[11px]"
                      >
                        <MessageCircle size={12} className="shrink-0 text-[var(--fg-muted)]" />
                        <input
                          type="text"
                          value={reply}
                          onChange={(e) =>
                            setPublicReplies((prev) =>
                              prev.map((r, i) => (i === idx ? e.target.value : r)),
                            )
                          }
                          className="min-w-0 flex-1 bg-transparent outline-none"
                        />
                        <Edit3 size={11} className="shrink-0 text-[var(--fg-muted)]" />
                        <button
                          type="button"
                          onClick={() =>
                            setPublicReplies((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Delete public reply"
                        >
                          <Trash2 size={11} className="text-[var(--fg-muted)]" />
                        </button>
                      </div>
                    ))}
                    {publicReplies.length < 10 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPublicReplies((prev) => [...prev, 'Check your DM for the link ✨'])
                        }
                        className="flex min-h-8 w-full items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--surface-muted)]"
                      >
                        <Plus size={12} /> Add Public Reply
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] p-2.5 text-xs font-medium">
              <span>{platformTheme.followLabel}</span>
              <Switch id="auto-ask-follow" label="" checked={askFollow} onChange={setAskFollow} />
            </div>

            <div className="space-y-2 pt-1">
              <div>
                <p className="text-xs font-bold">Advanced Features</p>
                <p className="text-[10px] text-[var(--fg-muted)]">
                  Explore smarter tools to grow your audience and automate more of your workflow.
                </p>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] p-2.5 text-xs font-medium">
                <span>Ask To Share Their Email</span>
                <Switch id="auto-ask-email" label="" checked={askEmail} onChange={setAskEmail} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] p-2.5 text-xs font-medium">
                <span>Ask To Share Their Phone Number</span>
                <Switch id="auto-ask-phone" label="" checked={askPhone} onChange={setAskPhone} />
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] p-2.5">
                <p className="mb-1 text-xs font-medium">Delay before sending DM</p>
                <select
                  aria-label="Delay before sending DM"
                  value={delay}
                  onChange={(e) => setDelay(e.target.value as typeof delay)}
                  className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] px-2.5 text-xs"
                >
                  <option value="Immediate">Immediate</option>
                  <option value="5 seconds">5 seconds</option>
                  <option value="15 seconds">15 seconds</option>
                  <option value="1 minute">1 minute</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
