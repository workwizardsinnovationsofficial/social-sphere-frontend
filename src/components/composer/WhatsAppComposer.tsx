import { AlertCircle, CheckCircle2, Info, Loader2, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type {
  MediaAttachment,
  PlatformContentType,
  PlatformVariantDraft,
  SocialAccount,
} from '../../types';
import { whatsappConnectionService } from '../../services/connections/whatsapp';
import { getPlatformCharLimit, PLATFORM_CONTENT_TYPE_OPTIONS, PLATFORM_MAX_MEDIA } from './composerUtils';
import { SharedMediaGallery } from './SharedMediaGallery';

interface WhatsAppComposerProps {
  hideSharedInputs?: boolean;
  draft: PlatformVariantDraft;
  selectedAccounts: SocialAccount[];
  sharedOriginals: MediaAttachment[];
  isUploading: boolean;
  uploadingCount: number;
  mediaError: string | null;
  validationErrors: string[];
  validationWarnings: string[];
  onChangeDraft: (updater: (prev: PlatformVariantDraft) => PlatformVariantDraft) => void;
  onUploadFiles: (files: FileList | null) => void;
  onOpenEditor: (index: number) => void;
  onRemoveMedia: (id: string) => void;
  onMoveMedia: (index: number, delta: -1 | 1) => void;
  onImportSharedMedia: (item: MediaAttachment) => void;
}

interface ApprovedTemplateItem {
  id: string;
  name: string;
  status: string;
  language: string;
  category?: string;
}

export function WhatsAppComposer({
  hideSharedInputs = false,
  draft,
  selectedAccounts,
  sharedOriginals,
  isUploading,
  uploadingCount,
  mediaError,
  validationErrors,
  validationWarnings,
  onChangeDraft,
  onUploadFiles,
  onOpenEditor,
  onRemoveMedia,
  onMoveMedia,
  onImportSharedMedia,
}: WhatsAppComposerProps) {
  const [templates, setTemplates] = useState<ApprovedTemplateItem[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);

  const maxChars = getPlatformCharLimit('whatsapp', selectedAccounts);
  const isTemplate = draft.contentType === 'template';
  const primaryAccount = selectedAccounts[0];

  const handleLoadTemplates = async () => {
    setLoadingTemplates(true);
    setTemplateNotice(null);
    try {
      const res = await whatsappConnectionService.listTemplates(primaryAccount?.id);
      setTemplates(res.templates || []);
      if (!res.supported) {
        setTemplateNotice(res.reason || 'Templates unavailable for this WABA configuration.');
      } else if (!res.templates?.length) {
        setTemplateNotice('No templates returned for this WABA.');
      }
    } catch (err) {
      setTemplateNotice(err instanceof Error ? err.message : 'Could not fetch Meta templates.');
    } finally {
      setLoadingTemplates(false);
    }
  };

  const acceptAttr =
    draft.contentType === 'document'
      ? 'application/pdf,.doc,.docx,.ppt,.pptx,.txt'
      : draft.contentType === 'audio'
        ? 'audio/mpeg,audio/mp4,audio/ogg,audio/aac,audio/wav,.mp3,.m4a,.ogg,.wav'
        : draft.contentType === 'video'
          ? 'video/mp4,video/quicktime'
          : 'image/jpeg,image/png,image/webp,video/mp4,application/pdf,audio/mpeg,audio/ogg,audio/mp4';

  const phoneClean = (draft.recipientPhone || '').trim();
  const phoneInvalid = phoneClean.length > 0 && !/^\+[1-9]\d{6,14}$/.test(phoneClean);

  return (
    <div className="space-y-4">
      {/* Messaging Destination Banner */}
      <div className="flex items-start gap-2 rounded-xl border border-[#25D366]/35 bg-[#25D366]/10 px-3 py-2 text-[11px] text-[var(--fg-ink)]">
        <Info size={14} className="mt-0.5 shrink-0 text-[#25D366]" />
        <div className="min-w-0">
          <p className="font-semibold">WhatsApp Business Cloud API — Send Message Mode</p>
          <p className="text-[var(--fg-muted)]">
            Sends a direct message to your chosen recipient from your authorized business sender.
            WhatsApp Status/Channel feed publishing is not available on Cloud API.
          </p>
        </div>
      </div>

      {/* Message Format Selector */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]">
          Send Message Format
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PLATFORM_CONTENT_TYPE_OPTIONS.whatsapp.map((opt) => {
            const active = draft.contentType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    contentType: opt.id as PlatformContentType,
                  }))
                }
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#25D366] bg-[#25D366]/15 text-[var(--fg-ink)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recipient Phone Number (Required E.164) */}
      <div>
        <label
          htmlFor="wa-recipient-phone"
          className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]"
        >
          Recipient Phone Number (E.164 Required)
        </label>
        <input
          id="wa-recipient-phone"
          type="tel"
          inputMode="tel"
          value={draft.recipientPhone}
          aria-invalid={phoneInvalid}
          aria-describedby="wa-recipient-hint"
          onChange={(e) =>
            onChangeDraft((prev) => ({ ...prev, recipientPhone: e.target.value }))
          }
          placeholder="+919876543210"
          className={`w-full rounded-xl border bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)] outline-none focus:border-[#25D366] ${
            phoneInvalid ? 'border-red-500' : 'border-[var(--border-strong)]'
          }`}
        />
        <p id="wa-recipient-hint" className="mt-1 text-[10px] text-[var(--fg-muted)]">
          Include country code (e.g. <code className="font-mono">+919876543210</code>). In sandbox
          mode, Meta delivers only to verified test numbers.
        </p>
      </div>

      {/* Approved Template Selection when Template Format is Chosen */}
      {isTemplate && (
        <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--fg-ink)]">
              Approved Meta Message Template
            </span>
            <button
              type="button"
              disabled={loadingTemplates}
              onClick={() => void handleLoadTemplates()}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-ink)] hover:border-[#25D366] disabled:opacity-60"
            >
              {loadingTemplates ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                <RefreshCw size={11} />
              )}
              Load WABA Templates
            </button>
          </div>

          {templates.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {templates.map((tpl) => (
                <button
                  key={`${tpl.id}-${tpl.language}`}
                  type="button"
                  onClick={() =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      templateName: tpl.name,
                      templateLanguage: tpl.language || 'en_US',
                    }))
                  }
                  className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                    draft.templateName === tpl.name
                      ? 'border-[#25D366] bg-[#25D366]/15 text-[var(--fg-ink)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--fg-muted)]'
                  }`}
                >
                  {tpl.name} ({tpl.language}) · {tpl.status}
                </button>
              ))}
            </div>
          )}

          {templateNotice && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">{templateNotice}</p>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wa-template-name"
                className="mb-1 block text-[10px] font-semibold text-[var(--fg-muted)]"
              >
                Template Name
              </label>
              <input
                id="wa-template-name"
                type="text"
                value={draft.templateName}
                onChange={(e) =>
                  onChangeDraft((prev) => ({ ...prev, templateName: e.target.value }))
                }
                placeholder="hello_world"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[#25D366]"
              />
            </div>
            <div>
              <label
                htmlFor="wa-template-lang"
                className="mb-1 block text-[10px] font-semibold text-[var(--fg-muted)]"
              >
                Language Code
              </label>
              <input
                id="wa-template-lang"
                type="text"
                value={draft.templateLanguage}
                onChange={(e) =>
                  onChangeDraft((prev) => ({ ...prev, templateLanguage: e.target.value }))
                }
                placeholder="en_US"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--fg-ink)] outline-none focus:border-[#25D366]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Optional standalone shared inputs when not hidden */}
      {!hideSharedInputs && (
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="wa-message-body"
                className="text-[11px] font-semibold uppercase tracking-wide text-[var(--fg-muted)]"
              >
                Message Body / Media Caption
              </label>
              <span className="text-[10px] text-[var(--fg-muted)]">
                {draft.caption.length}/{maxChars}
              </span>
            </div>
            <textarea
              id="wa-message-body"
              rows={3}
              value={draft.caption}
              onChange={(e) => onChangeDraft((prev) => ({ ...prev, caption: e.target.value }))}
              placeholder="Write your WhatsApp message..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--fg-ink)] outline-none focus:border-[#25D366]"
            />
          </div>

          <SharedMediaGallery
            platform="whatsapp"
            mediaGallery={draft.mediaGallery}
            sharedOriginals={sharedOriginals}
            mediaEdits={draft.mediaEdits}
            isUploading={isUploading}
            uploadingCount={uploadingCount}
            mediaError={mediaError}
            maxItems={PLATFORM_MAX_MEDIA.whatsapp}
            acceptAttr={acceptAttr}
            helperText="Supports 1 image (5 MB), video (16 MB), document (PDF/DOC/PPT up to 100 MB), or audio (16 MB)."
            onUploadFiles={onUploadFiles}
            onOpenEditor={onOpenEditor}
            onRemoveItem={onRemoveMedia}
            onMoveItem={onMoveMedia}
            onImportFromSharedOriginal={onImportSharedMedia}
          />
        </div>
      )}

      {/* Compliance Confirmations */}
      <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
        <span className="block text-[10px] font-bold uppercase tracking-wide text-[var(--fg-muted)]">
          Compliance &amp; Eligibility Confirmation
        </span>
        <label className="flex cursor-pointer items-start gap-2 text-xs text-[var(--fg-ink)]">
          <input
            type="checkbox"
            checked={draft.whatsappConsentConfirmed}
            onChange={(e) =>
              onChangeDraft((prev) => ({ ...prev, whatsappConsentConfirmed: e.target.checked }))
            }
            className="mt-0.5 h-3.5 w-3.5 accent-[#25D366]"
          />
          <span>
            Recipient has explicitly opted in / consented to receive business messages on WhatsApp.
          </span>
        </label>

        {!isTemplate && (
          <label className="flex cursor-pointer items-start gap-2 text-xs text-[var(--fg-ink)]">
            <input
              type="checkbox"
              checked={draft.whatsappWindowConfirmed}
              onChange={(e) =>
                onChangeDraft((prev) => ({ ...prev, whatsappWindowConfirmed: e.target.checked }))
              }
              className="mt-0.5 h-3.5 w-3.5 accent-[#25D366]"
            />
            <span>
              Message is within an active 24-hour customer service window (otherwise switch format to
              Approved Template).
            </span>
          </label>
        )}
      </div>

      {/* Inline Validation Feedback */}
      {(validationErrors.length > 0 || validationWarnings.length > 0) && (
        <div className="space-y-1.5">
          {validationErrors.map((err) => (
            <p
              key={err}
              role="alert"
              className="flex items-start gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-medium text-red-700 dark:text-red-300"
            >
              <AlertCircle size={13} className="mt-0.5 shrink-0" />
              <span>{err}</span>
            </p>
          ))}
          {validationWarnings.map((warn) => (
            <p
              key={warn}
              className="flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
            >
              <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
              <span>{warn}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
