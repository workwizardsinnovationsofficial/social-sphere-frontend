import { ChevronLeft, ChevronRight, Copy, Crop, FileText, ImagePlus, Music, Play, Scissors, X } from 'lucide-react';
import { useState, type ChangeEvent, type DragEvent } from 'react';
import type { MediaAttachment, MediaEditSpec, PublishablePlatform } from '../../types';
import { PLATFORM_LABELS } from '../ui/PlatformIcon';

interface SharedMediaGalleryProps {
  platform: PublishablePlatform;
  mediaGallery: MediaAttachment[];
  sharedOriginals: MediaAttachment[];
  mediaEdits: Record<string, MediaEditSpec>;
  isUploading: boolean;
  uploadingCount: number;
  mediaError: string | null;
  maxItems: number;
  acceptAttr: string;
  helperText?: string;
  onUploadFiles: (files: FileList | null) => void;
  onOpenEditor: (index: number) => void;
  onRemoveItem: (id: string) => void;
  onMoveItem: (index: number, delta: -1 | 1) => void;
  onImportFromSharedOriginal?: (item: MediaAttachment) => void;
}

export function SharedMediaGallery({
  platform,
  mediaGallery,
  sharedOriginals,
  mediaEdits,
  isUploading,
  uploadingCount,
  mediaError,
  maxItems,
  acceptAttr,
  helperText,
  onUploadFiles,
  onOpenEditor,
  onRemoveItem,
  onMoveItem,
  onImportFromSharedOriginal,
}: SharedMediaGalleryProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    onUploadFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    onUploadFiles(e.dataTransfer.files);
  };

  const currentSourceIds = new Set(mediaGallery.map((m) => m.sourceMediaId || m.id));
  const importableShared = sharedOriginals.filter((orig) => {
    if (currentSourceIds.has(orig.id)) return false;
    if (platform === 'youtube') return orig.type === 'video';
    return true;
  });

  return (
    <div className="space-y-1.5">
      {mediaError && (
        <p role="alert" className="text-[11px] font-semibold text-red-600 dark:text-red-400">
          {mediaError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {mediaGallery.map((item, idx) => (
          <div
            key={item.id}
            title={item.name}
            className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]"
          >
            {item.type === 'video' && !item.previewUrl.startsWith('data:image') ? (
              <>
                <video
                  src={item.previewUrl}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#1B1B1B] shadow">
                    <Play size={11} fill="currentColor" />
                  </span>
                </span>
              </>
            ) : item.type === 'document' ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[var(--surface-muted)] p-1 text-center">
                <FileText size={18} className="text-[var(--accent)]" />
                <span className="line-clamp-2 break-all text-[8px] font-semibold text-[var(--fg-muted)]">
                  {item.name}
                </span>
              </div>
            ) : item.type === 'audio' ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[var(--surface-muted)] p-1 text-center">
                <Music size={18} className="text-[var(--accent)]" />
                <span className="line-clamp-2 break-all text-[8px] font-semibold text-[var(--fg-muted)]">
                  {item.name}
                </span>
              </div>
            ) : (
              <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
            )}

            {(item.type === 'image' || item.type === 'video') && (
              <button
                type="button"
                title={item.type === 'video' ? `Trim or crop for ${PLATFORM_LABELS[platform]}` : `Crop for ${PLATFORM_LABELS[platform]}`}
                aria-label={`Edit ${item.name} for ${PLATFORM_LABELS[platform]}`}
                onClick={() => onOpenEditor(idx)}
                className="absolute top-1 left-1 rounded-full bg-[#1B1B1B]/85 p-1 text-white hover:bg-[#1B1B1B]"
              >
                {item.type === 'video' ? <Scissors size={10} /> : <Crop size={10} />}
              </button>
            )}

            {(mediaEdits[item.id] || item.sourceMediaId) && (
              <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-[var(--accent)] px-1 py-0.5 text-[8px] font-bold uppercase text-[#1B1B1B]">
                {mediaEdits[item.id]?.aspectRatio && mediaEdits[item.id]?.aspectRatio !== 'original'
                  ? mediaEdits[item.id].aspectRatio
                  : 'Edited'}
              </span>
            )}

            {mediaGallery.length > 1 && (
              <div className="absolute right-1 bottom-1 flex items-center gap-0.5">
                {idx > 0 && (
                  <button
                    type="button"
                    aria-label={`Move ${item.name} earlier`}
                    onClick={() => onMoveItem(idx, -1)}
                    className="rounded bg-[#1B1B1B]/85 p-0.5 text-white hover:bg-[#1B1B1B]"
                  >
                    <ChevronLeft size={9} />
                  </button>
                )}
                {idx < mediaGallery.length - 1 && (
                  <button
                    type="button"
                    aria-label={`Move ${item.name} later`}
                    onClick={() => onMoveItem(idx, 1)}
                    className="rounded bg-[#1B1B1B]/85 p-0.5 text-white hover:bg-[#1B1B1B]"
                  >
                    <ChevronRight size={9} />
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              aria-label={`Remove ${item.name}`}
              onClick={() => onRemoveItem(item.id)}
              className="absolute top-1 right-1 rounded-full bg-[#1B1B1B]/85 p-0.5 text-white hover:bg-[#1B1B1B]"
            >
              <X size={11} />
            </button>
          </div>
        ))}

        {mediaGallery.length < maxItems && (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex h-20 w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-1.5 text-center transition ${
              isDragging
                ? 'border-[var(--fg-ink)] bg-[var(--bg-canvas)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--fg-ink)]'
            } ${isUploading ? 'cursor-not-allowed opacity-50' : ''}`}
          >
            <ImagePlus size={15} className="text-[var(--fg-ink)]/75" />
            <span className="text-[10px] font-semibold leading-tight text-[var(--fg-ink)]/80">
              {isUploading ? `Uploading (${uploadingCount})...` : 'Add media'}
            </span>
            <input
              type="file"
              accept={acceptAttr}
              multiple={maxItems > 1}
              disabled={isUploading}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
      </div>

      {helperText && <p className="text-[10px] text-[var(--fg-muted)]">{helperText}</p>}

      {onImportFromSharedOriginal && importableShared.length > 0 && mediaGallery.length < maxItems && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--fg-muted)]">
            <Copy size={10} /> Reuse uploaded media:
          </span>
          {importableShared.slice(0, 4).map((orig) => (
            <button
              key={orig.id}
              type="button"
              onClick={() => onImportFromSharedOriginal(orig)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
            >
              + {orig.name.slice(0, 18)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
