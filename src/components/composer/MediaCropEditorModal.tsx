import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Film,
  Image as ImageIcon,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Volume2,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getApiErrorMessage } from '../../services/apiClient';
import { mapMediaOutToAttachment, mediaService } from '../../services/mediaService';
import type {
  AspectRatioOption,
  MediaAttachment,
  MediaEditSpec,
  PlatformContentType,
  PublishablePlatform,
} from '../../types';
import type { MediaMetadataOut } from '../../types/api';
import { Modal } from '../ui/Modal';
import { PLATFORM_LABELS } from '../ui/PlatformIcon';

const RATIO_META: Record<AspectRatioOption, { label: string; ratio: number | null }> = {
  original: { label: 'Original', ratio: null },
  '1:1': { label: '1:1', ratio: 1 },
  '4:5': { label: '4:5', ratio: 0.8 },
  '2:3': { label: '2:3', ratio: 2 / 3 },
  '16:9': { label: '16:9', ratio: 16 / 9 },
  '9:16': { label: '9:16', ratio: 9 / 16 },
  '1.91:1': { label: '1.91:1', ratio: 1.91 },
};

export function getPlatformRatioOptions(
  platform: PublishablePlatform,
  contentType: PlatformContentType | string,
): AspectRatioOption[] {
  const ct = String(contentType || 'post').toLowerCase();
  if (platform === 'instagram') {
    if (ct === 'reel' || ct === 'story') return ['9:16', 'original', '4:5', '1:1'];
    return ['original', '1:1', '4:5', '1.91:1'];
  }
  if (platform === 'facebook') {
    if (ct === 'reel' || ct === 'story') return ['9:16', 'original', '4:5', '1:1'];
    return ['original', '1:1', '4:5', '16:9', '9:16'];
  }
  if (platform === 'youtube') {
    if (ct === 'shorts') return ['9:16', '1:1'];
    return ['16:9', 'original', '1:1'];
  }
  if (platform === 'linkedin') {
    if (ct === 'video') return ['original', '16:9', '1:1', '4:5', '9:16'];
    return ['original', '1:1', '4:5', '16:9'];
  }
  if (platform === 'x') {
    return ['original', '1:1', '16:9', '9:16'];
  }
  if (platform === 'pinterest') {
    if (ct === 'video_pin') return ['2:3', '9:16', '1:1', '16:9', 'original'];
    return ['original', '2:3', '1:1', '9:16'];
  }
  return ['original', '1:1', '4:5', '16:9'];
}

export function getDefaultAspectRatio(
  platform: PublishablePlatform,
  contentType: PlatformContentType | string,
): AspectRatioOption {
  const ct = String(contentType || 'post').toLowerCase();
  if (platform === 'instagram' && (ct === 'reel' || ct === 'story')) return '9:16';
  if (platform === 'facebook' && (ct === 'reel' || ct === 'story')) return '9:16';
  if (platform === 'youtube') return ct === 'shorts' ? '9:16' : '16:9';
  if (platform === 'pinterest') return '2:3';
  return 'original';
}

function formatSecondsMmSs(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export interface MediaCropEditorModalProps {
  open: boolean;
  onClose: () => void;
  platform?: PublishablePlatform;
  postFormat?: string;
  contentType?: PlatformContentType | string;
  mediaItems: MediaAttachment[];
  initialIndex: number;
  originalsByMediaId: Record<string, MediaAttachment>;
  compatibleOtherPlatforms?: PublishablePlatform[];
  onApplyProcessed: (
    index: number,
    originalMedia: MediaAttachment,
    processedMedia: MediaAttachment,
    editSpec: MediaEditSpec,
    alsoApplyToPlatforms?: PublishablePlatform[],
  ) => void;
  onResetToOriginal: (index: number, originalMedia: MediaAttachment) => void;
  onSelectReelCover?: (coverMedia: MediaAttachment, thumbOffsetMs: number) => void;
}

export function MediaCropEditorModal({
  open,
  onClose,
  platform = 'instagram',
  postFormat = 'post',
  contentType,
  mediaItems,
  initialIndex,
  originalsByMediaId,
  compatibleOtherPlatforms = [],
  onApplyProcessed,
  onResetToOriginal,
  onSelectReelCover,
}: MediaCropEditorModalProps) {
  const activeContentType = String(contentType || postFormat || 'post').toLowerCase();
  const [slideIndex, setSlideIndex] = useState(initialIndex);
  const currentItem = mediaItems[slideIndex] ?? null;
  const sourceItem =
    (currentItem?.sourceMediaId && originalsByMediaId[currentItem.sourceMediaId]) ||
    (currentItem && originalsByMediaId[currentItem.id]) ||
    currentItem;

  const isVideo = sourceItem?.type === 'video';

  const ratioKeys = getPlatformRatioOptions(platform, activeContentType);
  const ratioChoices = ratioKeys.map((id) => ({ id, ...RATIO_META[id] }));

  // Crop & geometry state
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('original');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [panPx, setPanPx] = useState({ x: 0, y: 0 });
  const [cropBoxSize, setCropBoxSize] = useState({ w: 300, h: 300 });
  const [alsoApplyPlatforms, setAlsoApplyPlatforms] = useState<PublishablePlatform[]>([]);
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  // Video state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [metadata, setMetadata] = useState<MediaMetadataOut | null>(null);
  const [metaLoading, setMetaLoading] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [preserveAudio, setPreserveAudio] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [filmstrip, setFilmstrip] = useState<string[]>([]);
  const [filmstripFailed, setFilmstripFailed] = useState(false);

  // Processing state
  const [isApplying, setIsApplying] = useState(false);
  const [processingJobId, setProcessingJobId] = useState<string | null>(null);
  const [processingStatusLabel, setProcessingStatusLabel] = useState<string | null>(null);
  const [isExtractingCover, setIsExtractingCover] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      setSlideIndex(Math.min(initialIndex, Math.max(0, mediaItems.length - 1)));
      setAlsoApplyPlatforms([]);
      setErrorMsg(null);
    } else {
      abortRef.current?.abort();
    }
  }, [open, initialIndex, mediaItems.length]);

  const rawW = (metadata?.width ?? sourceItem?.width ?? 1080) || 1080;
  const rawH = (metadata?.height ?? sourceItem?.height ?? 1080) || 1080;
  const rotW = rotation === 90 || rotation === 270 ? rawH : rawW;
  const rotH = rotation === 90 || rotation === 270 ? rawW : rawH;
  const naturalAspect = rotH > 0 ? rotW / rotH : 1;

  const targetRatio = RATIO_META[aspectRatio]?.ratio ?? naturalAspect;

  const frameW = Math.max(1, cropBoxSize.w);
  const frameH = Math.max(1, cropBoxSize.h);
  const baseScale = Math.max(frameW / Math.max(1, rotW), frameH / Math.max(1, rotH));
  const dispW = rotW * baseScale * zoom;
  const dispH = rotH * baseScale * zoom;
  const maxPanX = Math.max(0, (dispW - frameW) / 2);
  const maxPanY = Math.max(0, (dispH - frameH) / 2);
  const clampedPanX = Math.max(-maxPanX, Math.min(maxPanX, panPx.x));
  const clampedPanY = Math.max(-maxPanY, Math.min(maxPanY, panPx.y));

  useEffect(() => {
    if (!open || !sourceItem) return;
    const savedSpec = currentItem?.editSpec;
    const defaultAspect = getDefaultAspectRatio(platform, activeContentType);
    const nextAspect =
      savedSpec?.aspectRatio && ratioKeys.includes(savedSpec.aspectRatio)
        ? savedSpec.aspectRatio
        : defaultAspect;
    const nextZoom = savedSpec?.zoom ?? 1;
    const nextRot = savedSpec?.rotation ?? 0;

    setAspectRatio(nextAspect);
    setZoom(nextZoom);
    setRotation(nextRot);
    setPreserveAudio(savedSpec?.preserveAudio ?? true);
    setErrorMsg(null);
    setFilmstrip([]);
    setFilmstripFailed(false);
    setIsPlaying(false);

    if (savedSpec && typeof savedSpec.cropX === 'number' && typeof savedSpec.cropWidth === 'number') {
      const rW = nextRot === 90 || nextRot === 270 ? rawH : rawW;
      const rH = nextRot === 90 || nextRot === 270 ? rawW : rawH;
      const natAsp = rH > 0 ? rW / rH : 1;
      const tRatio = RATIO_META[nextAspect]?.ratio ?? natAsp;
      const stMax = 320;
      const fW = tRatio >= 1 ? stMax : Math.round(stMax * tRatio);
      const fH = tRatio >= 1 ? Math.round(stMax / tRatio) : stMax;
      const bScale = Math.max(fW / Math.max(1, rW), fH / Math.max(1, rH));
      const dW = rW * bScale * nextZoom;
      const dH = rH * bScale * nextZoom;
      const restoredX = (0.5 - savedSpec.cropX - savedSpec.cropWidth / 2) * dW;
      const restoredY = (0.5 - savedSpec.cropY - savedSpec.cropHeight / 2) * dH;
      setPanPx({ x: restoredX, y: restoredY });
    } else {
      setPanPx({ x: 0, y: 0 });
    }

    if (sourceItem.type === 'video') {
      const initialDur = sourceItem.durationSeconds ?? 0;
      setTrimStart(savedSpec?.trimStartSeconds ?? 0);
      setTrimEnd(savedSpec?.trimEndSeconds ?? initialDur);
      setCurrentTime(savedSpec?.trimStartSeconds ?? 0);

      setMetaLoading(true);
      void mediaService
        .getMediaMetadata(sourceItem.id)
        .then((meta) => {
          setMetadata(meta);
          const dur = meta.duration_seconds ?? initialDur;
          if (dur && (savedSpec?.trimEndSeconds == null || savedSpec.trimEndSeconds > dur)) {
            setTrimEnd(dur);
          }
        })
        .catch(() => setMetadata(null))
        .finally(() => setMetaLoading(false));
    } else {
      setMetadata(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, slideIndex, sourceItem?.id, platform, activeContentType]);

  useEffect(() => {
    const el = cropStageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCropBoxSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();
    const obs = new ResizeObserver(updateSize);
    obs.observe(el);
    return () => obs.disconnect();
  }, [open, slideIndex, targetRatio]);

  const computeNormalizedCrop = () => {
    const cropWidth = Math.min(1, frameW / Math.max(1, dispW));
    const cropHeight = Math.min(1, frameH / Math.max(1, dispH));
    const cropX = Math.max(0, Math.min(1 - cropWidth, 0.5 - clampedPanX / dispW - cropWidth / 2));
    const cropY = Math.max(0, Math.min(1 - cropHeight, 0.5 - clampedPanY / dispH - cropHeight / 2));
    return {
      cropX: Number(cropX.toFixed(4)),
      cropY: Number(cropY.toFixed(4)),
      cropWidth: Number(cropWidth.toFixed(4)),
      cropHeight: Number(cropHeight.toFixed(4)),
    };
  };

  useEffect(() => {
    if (!open || !isVideo || !sourceItem?.previewUrl) return;
    let active = true;
    const tempVid = document.createElement('video');
    tempVid.crossOrigin = 'anonymous';
    tempVid.muted = true;
    tempVid.playsInline = true;
    tempVid.preload = 'auto';
    tempVid.src = sourceItem.previewUrl;

    const captureFrames = async () => {
      const dur = Number.isFinite(tempVid.duration) ? tempVid.duration : 0;
      if (dur <= 0) return;
      const count = 8;
      const frames: string[] = [];
      const canvas = document.createElement('canvas');
      canvas.width = 72;
      canvas.height = 96;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      for (let i = 0; i < count; i += 1) {
        if (!active) return;
        const target = Math.min(dur - 0.05, (i / count) * dur + 0.05);
        await new Promise<void>((res) => {
          const onSeeked = () => {
            tempVid.removeEventListener('seeked', onSeeked);
            res();
          };
          tempVid.addEventListener('seeked', onSeeked, { once: true });
          tempVid.currentTime = Math.max(0, target);
        });
        try {
          ctx.drawImage(tempVid, 0, 0, canvas.width, canvas.height);
          frames.push(canvas.toDataURL('image/jpeg', 0.6));
        } catch {
          if (active) setFilmstripFailed(true);
          return;
        }
      }
      if (active && frames.length > 0) {
        setFilmstrip(frames);
      }
    };

    tempVid.addEventListener('loadeddata', () => void captureFrames(), { once: true });
    tempVid.addEventListener('error', () => active && setFilmstripFailed(true), { once: true });

    return () => {
      active = false;
      tempVid.removeAttribute('src');
      tempVid.load();
    };
  }, [open, isVideo, sourceItem?.id, sourceItem?.previewUrl]);

  const origDuration = metadata?.duration_seconds ?? sourceItem?.durationSeconds ?? 0;
  const effectiveEnd = trimEnd > trimStart ? trimEnd : origDuration;
  const selectedDuration = Math.max(0, effectiveEnd - trimStart);

  const getVideoTrimValidationError = (): string | null => {
    if (!isVideo) return null;
    if (origDuration <= 0) return null;
    if (trimStart < 0 || effectiveEnd <= trimStart) {
      return 'End time must be greater than start time.';
    }
    if (effectiveEnd > origDuration + 0.25) {
      return 'End time cannot exceed the original video duration.';
    }
    if (platform === 'instagram') {
      if (activeContentType === 'reel' && (selectedDuration < 3 || selectedDuration > 900)) {
        return `Instagram Reels require 3s to 15 minutes (selected ${selectedDuration.toFixed(1)}s).`;
      }
      if (activeContentType === 'story' && selectedDuration > 60) {
        return `Instagram Stories require 60 seconds or less (selected ${selectedDuration.toFixed(1)}s).`;
      }
      if (
        (activeContentType === 'post' || activeContentType === 'carousel') &&
        mediaItems.length >= 2 &&
        (selectedDuration < 3 || selectedDuration > 60)
      ) {
        return `Instagram Carousel videos require 3s to 60s (selected ${selectedDuration.toFixed(1)}s).`;
      }
    } else if (platform === 'facebook') {
      if (activeContentType === 'reel' && (selectedDuration < 3 || selectedDuration > 90)) {
        return `Facebook Reels require 3s to 90s (selected ${selectedDuration.toFixed(1)}s).`;
      }
      if (activeContentType === 'story' && selectedDuration > 60) {
        return `Facebook Stories require 60s or less (selected ${selectedDuration.toFixed(1)}s).`;
      }
    } else if (platform === 'youtube') {
      if (activeContentType === 'shorts' && selectedDuration > 180) {
        return `YouTube Shorts must be 3 minutes (180s) or shorter (selected ${selectedDuration.toFixed(1)}s).`;
      }
    } else if (platform === 'x') {
      if (selectedDuration > 140) {
        return `X standard videos cannot exceed 140 seconds (selected ${selectedDuration.toFixed(1)}s).`;
      }
    } else if (platform === 'linkedin') {
      if (selectedDuration < 3 || selectedDuration > 600) {
        return `LinkedIn videos must be between 3s and 600s (selected ${selectedDuration.toFixed(1)}s).`;
      }
    } else if (platform === 'pinterest') {
      if (selectedDuration < 4 || selectedDuration > 900) {
        return `Pinterest Video Pins must be between 4s and 900s (selected ${selectedDuration.toFixed(1)}s).`;
      }
    }
    return null;
  };

  const trimValidationErr = getVideoTrimValidationError();

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      if (vid.currentTime < trimStart || vid.currentTime >= effectiveEnd - 0.05) {
        vid.currentTime = trimStart;
      }
      void vid.play().catch(() => undefined);
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleVideoTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setCurrentTime(vid.currentTime);
    if (effectiveEnd > trimStart && vid.currentTime >= effectiveEnd) {
      vid.pause();
      vid.currentTime = trimStart;
      setIsPlaying(false);
    }
  };

  const handleSetCoverFrame = async () => {
    if (!sourceItem || !onSelectReelCover) return;
    setIsExtractingCover(true);
    setErrorMsg(null);
    try {
      const purpose = platform === 'youtube' || platform === 'pinterest' ? 'thumbnail' : 'reel_cover';
      const coverOut = await mediaService.extractVideoFrame(sourceItem.id, currentTime, purpose);
      onSelectReelCover(mapMediaOutToAttachment(coverOut), Math.round(currentTime * 1000));
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Unable to extract video frame.'));
    } finally {
      setIsExtractingCover(false);
    }
  };

  const handleResetAll = () => {
    if (!sourceItem) return;
    setAspectRatio(getDefaultAspectRatio(platform, activeContentType));
    setZoom(1);
    setRotation(0);
    setPanPx({ x: 0, y: 0 });
    setTrimStart(0);
    setTrimEnd(origDuration);
    setPreserveAudio(true);
    setErrorMsg(null);
    onResetToOriginal(slideIndex, sourceItem);
  };

  const handleApply = async () => {
    if (!sourceItem || !currentItem || trimValidationErr || isApplying) return;
    const norm = computeNormalizedCrop();
    const spec: MediaEditSpec = {
      sourceMediaId: sourceItem.id,
      targetPlatform: platform,
      contentType: activeContentType,
      aspectRatio,
      cropX: norm.cropX,
      cropY: norm.cropY,
      cropWidth: norm.cropWidth,
      cropHeight: norm.cropHeight,
      zoom,
      rotation,
      trimStartSeconds: isVideo ? Number(trimStart.toFixed(2)) : null,
      trimEndSeconds: isVideo && effectiveEnd > 0 ? Number(effectiveEnd.toFixed(2)) : null,
      preserveAudio: isVideo ? preserveAudio : true,
    };

    const isUnmodifiedOriginal =
      aspectRatio === 'original' &&
      zoom <= 1.01 &&
      rotation === 0 &&
      norm.cropWidth >= 0.99 &&
      norm.cropHeight >= 0.99 &&
      (!isVideo ||
        (trimStart <= 0.05 &&
          (origDuration <= 0 || Math.abs(effectiveEnd - origDuration) <= 0.15) &&
          preserveAudio));

    if (isUnmodifiedOriginal && sourceItem.id === currentItem.id) {
      onResetToOriginal(slideIndex, sourceItem);
      onClose();
      return;
    }

    setIsApplying(true);
    setErrorMsg(null);
    setProcessingStatusLabel(isVideo ? 'Starting video processing...' : 'Applying crop & export...');
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const job = await mediaService.transformMedia(sourceItem.id, {
        target_platform: platform,
        content_type: activeContentType,
        post_format: activeContentType,
        aspect_ratio: spec.aspectRatio,
        crop_x: spec.cropX,
        crop_y: spec.cropY,
        crop_width: spec.cropWidth,
        crop_height: spec.cropHeight,
        zoom: spec.zoom,
        rotation: spec.rotation,
        trim_start_seconds: spec.trimStartSeconds,
        trim_end_seconds: spec.trimEndSeconds,
        preserve_audio: spec.preserveAudio ?? true,
      });

      setProcessingJobId(job.job_id);
      let finalJob = job;
      if (job.status === 'pending' || job.status === 'processing') {
        setProcessingStatusLabel('Trimming & encoding MP4 (FFmpeg)...');
        finalJob = await mediaService.waitForProcessingJob(
          job.job_id,
          (poll) => {
            if (poll.status === 'processing') {
              setProcessingStatusLabel('Encoding H.264 / AAC faststart MP4...');
            }
          },
          ctrl.signal,
        );
      }

      if (finalJob.status === 'failed') {
        setErrorMsg(finalJob.error_message || 'Media processing failed.');
        return;
      }
      if (finalJob.status === 'cancelled') {
        setProcessingStatusLabel('Cancelled');
        return;
      }
      if (!finalJob.processed_media) {
        setErrorMsg('Processed media was not returned by the server.');
        return;
      }

      const processedAttachment = mapMediaOutToAttachment(finalJob.processed_media);
      processedAttachment.editSpec = spec;
      onApplyProcessed(
        slideIndex,
        sourceItem,
        processedAttachment,
        spec,
        alsoApplyPlatforms.length > 0 ? alsoApplyPlatforms : undefined,
      );
      if (slideIndex < mediaItems.length - 1) {
        setSlideIndex((i) => i + 1);
      } else {
        onClose();
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setErrorMsg(getApiErrorMessage(err, 'Unable to process media.'));
      }
    } finally {
      setIsApplying(false);
      setProcessingJobId(null);
      setProcessingStatusLabel(null);
    }
  };

  const handleCancelProcessing = async () => {
    abortRef.current?.abort();
    if (processingJobId) {
      await mediaService.cancelProcessingJob(processingJobId).catch(() => undefined);
    }
    setIsApplying(false);
    setProcessingJobId(null);
    setProcessingStatusLabel(null);
  };

  const stageMax = 320;
  const stageW = targetRatio >= 1 ? stageMax : Math.round(stageMax * targetRatio);
  const stageH = targetRatio >= 1 ? Math.round(stageMax / targetRatio) : stageMax;

  const canExtractFrame =
    Boolean(onSelectReelCover) &&
    isVideo &&
    ((platform === 'instagram' && activeContentType === 'reel') ||
      (platform === 'facebook' && (activeContentType === 'reel' || activeContentType === 'video')) ||
      platform === 'youtube' ||
      (platform === 'pinterest' && activeContentType === 'video_pin'));

  return (
    <Modal
      open={open}
      onClose={isApplying ? handleCancelProcessing : onClose}
      title={`${PLATFORM_LABELS[platform]} · ${isVideo ? 'Video Trim & Crop' : 'Image Crop Editor'}`}
      subtitle={
        mediaItems.length > 1
          ? `Item ${slideIndex + 1} of ${mediaItems.length} • Edits apply to ${PLATFORM_LABELS[platform]} only (original preserved in R2)`
          : `Edits apply to ${PLATFORM_LABELS[platform]} only • Original media preserved in R2`
      }
      maxWidthClass="max-w-2xl"
      fullScreenMobile
    >
      {sourceItem ? (
        <div className="space-y-3 text-xs">
          {mediaItems.length > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-1.5">
              <button
                type="button"
                disabled={slideIndex === 0 || isApplying}
                onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-ink)] disabled:opacity-40"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-[11px] font-bold">
                Slide {slideIndex + 1} / {mediaItems.length} ({sourceItem.name})
              </span>
              <button
                type="button"
                disabled={slideIndex >= mediaItems.length - 1 || isApplying}
                onClick={() => setSlideIndex((i) => Math.min(mediaItems.length - 1, i + 1))}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-ink)] disabled:opacity-40"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}

          {/* Interactive Crop Viewport */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[#141416] p-4">
            <div
              ref={cropStageRef}
              onPointerDown={(e) => {
                if (isApplying) return;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                dragRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  origPanX: clampedPanX,
                  origPanY: clampedPanY,
                };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.startX;
                const dy = e.clientY - dragRef.current.startY;
                setPanPx({
                  x: Math.max(-maxPanX, Math.min(maxPanX, dragRef.current.origPanX + dx)),
                  y: Math.max(-maxPanY, Math.min(maxPanY, dragRef.current.origPanY + dy)),
                });
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerCancel={() => {
                dragRef.current.active = false;
              }}
              style={{ width: `${stageW}px`, height: `${stageH}px` }}
              className="relative cursor-grab overflow-hidden rounded-xl border border-white/25 bg-black select-none active:cursor-grabbing"
            >
              {isVideo ? (
                <video
                  ref={videoRef}
                  src={sourceItem.previewUrl}
                  muted={isMuted}
                  playsInline
                  onTimeUpdate={handleVideoTimeUpdate}
                  onEnded={() => setIsPlaying(false)}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  style={{
                    width: `${dispW}px`,
                    height: `${dispH}px`,
                    left: `${(frameW - dispW) / 2 + clampedPanX}px`,
                    top: `${(frameH - dispH) / 2 + clampedPanY}px`,
                    transform: `rotate(${rotation}deg)`,
                  }}
                  className="pointer-events-none absolute max-w-none"
                />
              ) : (
                <img
                  src={sourceItem.previewUrl}
                  alt={sourceItem.name}
                  draggable={false}
                  style={{
                    width: `${dispW}px`,
                    height: `${dispH}px`,
                    left: `${(frameW - dispW) / 2 + clampedPanX}px`,
                    top: `${(frameH - dispH) / 2 + clampedPanY}px`,
                    transform: `rotate(${rotation}deg)`,
                  }}
                  className="pointer-events-none absolute max-w-none"
                />
              )}

              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/20" />
                ))}
              </div>

              {isVideo && (
                <div className="absolute right-2 bottom-2 left-2 z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePlay();
                      }}
                      aria-label={isPlaying ? 'Pause video' : 'Play video'}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black"
                    >
                      {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsMuted((m) => !m);
                      }}
                      aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black"
                    >
                      {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    </button>
                  </div>
                  <span className="rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                    {formatSecondsMmSs(currentTime)}
                  </span>
                </div>
              )}
            </div>

            <p className="mt-2 text-[10px] text-white/70">
              Drag to reposition • {aspectRatio === 'original' ? 'Original aspect' : aspectRatio} output with zero distortion or black bars
            </p>
          </div>

          {/* Aspect Ratio, Zoom & Rotation Controls */}
          <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[var(--fg-muted)]">
                {PLATFORM_LABELS[platform]} Aspect Ratios
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ratioChoices.map((opt) => {
                  const active = aspectRatio === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isApplying}
                      onClick={() => {
                        setAspectRatio(opt.id);
                        setPanPx({ x: 0, y: 0 });
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {opt.id === 'original' ? <ImageIcon size={11} /> : null}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--fg-muted)]">
                  <ZoomIn size={12} /> Zoom ({zoom.toFixed(2)}x)
                </span>
                <button
                  type="button"
                  disabled={isApplying}
                  onClick={() => setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-ink)] hover:border-[var(--accent)]"
                >
                  <RotateCw size={10} /> Rotate 90° ({rotation}°)
                </button>
              </div>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                disabled={isApplying}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          </div>

          {/* Video Trimming Section */}
          {isVideo && (
            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--fg-ink)]">
                  <Scissors size={13} className="text-[var(--accent)]" />
                  Trim Video
                </span>
                <span className="text-[11px] text-[var(--fg-muted)]">
                  {metaLoading
                    ? 'Inspecting metadata...'
                    : `Original: ${origDuration > 0 ? formatSecondsMmSs(origDuration) : 'Unknown'} • ${rotW}x${rotH}${
                        metadata?.frame_rate ? ` • ${metadata.frame_rate} fps` : ''
                      }${metadata?.video_codec ? ` • ${metadata.video_codec.toUpperCase()}` : ''}${
                        metadata?.has_audio === false ? ' • No audio' : metadata?.audio_codec ? ` + ${metadata.audio_codec.toUpperCase()}` : ''
                      }`}
                </span>
              </div>

              <div className="relative h-12 overflow-hidden rounded-lg border border-[var(--border-strong)] bg-black/80">
                {filmstrip.length > 0 && !filmstripFailed ? (
                  <div className="grid h-full w-full grid-cols-8">
                    {filmstrip.map((src, i) => (
                      <img key={i} src={src} alt="" className="h-full w-full object-cover" />
                    ))}
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center gap-1.5 text-[10px] text-white/60">
                    <Film size={13} /> Video Timeline Scrubber
                  </div>
                )}
                {origDuration > 0 && (
                  <>
                    <div
                      style={{
                        left: `${(trimStart / origDuration) * 100}%`,
                        width: `${Math.max(2, ((effectiveEnd - trimStart) / origDuration) * 100)}%`,
                      }}
                      className="pointer-events-none absolute inset-y-0 border-2 border-[var(--accent)] bg-[var(--accent)]/15"
                    />
                    <div
                      style={{ left: `${Math.min(100, (currentTime / origDuration) * 100)}%` }}
                      className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                    />
                  </>
                )}
              </div>

              {origDuration > 0 ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="font-semibold text-[var(--fg-muted)]">Start time</span>
                      <span className="font-mono font-bold">{formatSecondsMmSs(trimStart)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0.5, effectiveEnd - 0.5)}
                      step={0.1}
                      value={trimStart}
                      disabled={isApplying}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setTrimStart(v);
                        if (videoRef.current) videoRef.current.currentTime = v;
                      }}
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="font-semibold text-[var(--fg-muted)]">End time</span>
                      <span className="font-mono font-bold">{formatSecondsMmSs(effectiveEnd)}</span>
                    </div>
                    <input
                      type="range"
                      min={Math.min(origDuration, trimStart + 0.5)}
                      max={origDuration}
                      step={0.1}
                      value={effectiveEnd}
                      disabled={isApplying}
                      onChange={(e) => setTrimEnd(parseFloat(e.target.value))}
                      className="w-full accent-[var(--accent)]"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Video duration could not be read from metadata yet; apply to encode/normalize to MP4.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={preserveAudio}
                    disabled={metadata?.has_audio === false || isApplying}
                    onChange={(e) => setPreserveAudio(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                  <span>Preserve audio</span>
                </label>

                <span
                  className={`font-semibold ${
                    trimValidationErr ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  Selected duration: {selectedDuration.toFixed(1)}s
                </span>

                {canExtractFrame && (
                  <button
                    type="button"
                    disabled={isExtractingCover || isApplying}
                    onClick={() => void handleSetCoverFrame()}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[10px] font-semibold hover:border-[var(--accent)] disabled:opacity-50"
                  >
                    {isExtractingCover ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
                    {platform === 'youtube' ? 'Use Frame as Thumbnail' : 'Use Frame as Cover'}
                  </button>
                )}
              </div>

              {trimValidationErr && (
                <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                  {trimValidationErr}
                </p>
              )}
            </div>
          )}

          {/* Optional Apply to Other Compatible Platforms */}
          {compatibleOtherPlatforms.length > 0 && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2">
              <p className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)]">
                <Copy size={11} /> Also apply this edited variant to other compatible platforms (optional):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {compatibleOtherPlatforms.map((otherPlat) => {
                  const checked = alsoApplyPlatforms.includes(otherPlat);
                  return (
                    <button
                      key={otherPlat}
                      type="button"
                      disabled={isApplying}
                      onClick={() =>
                        setAlsoApplyPlatforms((prev) =>
                          prev.includes(otherPlat)
                            ? prev.filter((p) => p !== otherPlat)
                            : [...prev, otherPlat],
                        )
                      }
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition ${
                        checked
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1B1B1B]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)]'
                      }`}
                    >
                      {PLATFORM_LABELS[otherPlat]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-semibold text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}

          {processingStatusLabel && (
            <div className="flex items-center justify-between rounded-xl border border-[var(--accent)]/40 bg-[var(--surface-muted)] px-3 py-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-2">
                <Loader2 size={13} className="animate-spin text-[var(--accent)]" />
                {processingStatusLabel}
              </span>
              {processingJobId && (
                <button
                  type="button"
                  onClick={() => void handleCancelProcessing()}
                  className="text-red-500 hover:underline"
                >
                  Cancel Processing
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
            <button
              type="button"
              disabled={isApplying}
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-ink)] disabled:opacity-40"
            >
              <RotateCcw size={12} /> Reset to Original
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={isApplying ? () => void handleCancelProcessing() : onClose}
                className="rounded-xl border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isApplying || Boolean(trimValidationErr)}
                onClick={() => void handleApply()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[#1B1B1B] hover:opacity-95 disabled:opacity-40"
              >
                {isApplying ? <Loader2 size={13} className="animate-spin" /> : null}
                {slideIndex < mediaItems.length - 1 ? 'Apply & Next' : 'Apply Changes'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export const InstagramMediaEditorModal = MediaCropEditorModal;
