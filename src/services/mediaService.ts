import type { MediaAttachment, MediaEditSpec } from '../types';
import type {
  BackendMediaType,
  MediaFolderOut,
  MediaMetadataOut,
  MediaOut,
  MediaProcessingJobOut,
  PaginatedData,
  PresignedUploadOut,
  TransformMediaRequest,
} from '../types/api';
import { apiClient } from './apiClient';

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const ALLOWED_VIDEO_MIME = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);
const ALLOWED_DOCUMENT_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
]);
const ALLOWED_AUDIO_MIME = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/aac',
  'audio/ogg',
  'audio/opus',
  'audio/wav',
  'audio/amr',
]);

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 100 * 1024 * 1024;
const MAX_AUDIO_BYTES = 16 * 1024 * 1024;
const DIRECT_BACKEND_UPLOAD_MAX_BYTES = 100 * 1024 * 1024;

export function mapMediaOutToAttachment(doc: MediaOut, localPreviewFallback?: string): MediaAttachment {
  const spec = doc.transform_spec as Record<string, unknown> | null | undefined;
  let editSpec: MediaEditSpec | null = null;
  if (spec && typeof spec === 'object' && typeof spec.aspect_ratio === 'string') {
    editSpec = {
      sourceMediaId: doc.source_media_id ?? undefined,
      aspectRatio: (spec.aspect_ratio as MediaEditSpec['aspectRatio']) || 'original',
      cropX: typeof spec.crop_x === 'number' ? spec.crop_x : 0,
      cropY: typeof spec.crop_y === 'number' ? spec.crop_y : 0,
      cropWidth: typeof spec.crop_width === 'number' ? spec.crop_width : 1,
      cropHeight: typeof spec.crop_height === 'number' ? spec.crop_height : 1,
      zoom: typeof spec.zoom === 'number' ? spec.zoom : 1,
      rotation: (spec.rotation as MediaEditSpec['rotation']) ?? 0,
      trimStartSeconds:
        typeof spec.trim_start_seconds === 'number' ? spec.trim_start_seconds : null,
      trimEndSeconds:
        typeof spec.trim_end_seconds === 'number' ? spec.trim_end_seconds : null,
      preserveAudio: typeof spec.preserve_audio === 'boolean' ? spec.preserve_audio : true,
    };
  }
  return {
    id: doc.id,
    name: doc.filename,
    type: doc.media_type,
    sizeBytes: doc.file_size_bytes,
    processedSizeBytes: doc.processed_size_bytes ?? null,
    mimeType: doc.mime_type,
    previewUrl: doc.download_url || doc.thumbnail_url || localPreviewFallback || '',
    thumbnailUrl: doc.thumbnail_url ?? null,
    description: doc.filename,
    backendStatus: doc.status,
    width: doc.width,
    height: doc.height,
    aspectRatio: doc.aspect_ratio ?? null,
    durationSeconds: doc.duration_seconds,
    frameRate: doc.frame_rate ?? null,
    containerFormat: doc.container_format ?? null,
    videoCodec: doc.video_codec ?? null,
    audioCodec: doc.audio_codec ?? null,
    hasAudio: doc.has_audio ?? null,
    sourceMediaId: doc.source_media_id ?? null,
    purpose: doc.purpose ?? null,
    editSpec,
  };
}

function validateFileStrict(
  file: File,
): { ok: true; mediaType: BackendMediaType } | { ok: false; error: string } {
  const mime = (file.type || '').toLowerCase();
  if (ALLOWED_IMAGE_MIME.has(mime)) {
    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: `${file.name} exceeds 20 MB image upload limit.` };
    }
    return { ok: true, mediaType: 'image' };
  }
  if (ALLOWED_VIDEO_MIME.has(mime)) {
    if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
      return { ok: false, error: `${file.name} exceeds 500 MB video upload limit.` };
    }
    return { ok: true, mediaType: 'video' };
  }
  if (ALLOWED_DOCUMENT_MIME.has(mime)) {
    if (file.size <= 0 || file.size > MAX_DOCUMENT_BYTES) {
      return { ok: false, error: `${file.name} exceeds 100 MB document upload limit.` };
    }
    return { ok: true, mediaType: 'document' };
  }
  if (ALLOWED_AUDIO_MIME.has(mime)) {
    if (file.size <= 0 || file.size > MAX_AUDIO_BYTES) {
      return { ok: false, error: `${file.name} exceeds 16 MB audio upload limit.` };
    }
    return { ok: true, mediaType: 'audio' };
  }
  return {
    ok: false,
    error:
      'Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, MP4, MOV, WEBM, PDF, DOC/DOCX, PPT/PPTX, TXT, MP3, M4A, OGG, WAV.',
  };
}

export const mediaService = {
  async uploadFileToR2(file: File, folderId?: string | null): Promise<MediaAttachment> {
    const check = validateFileStrict(file);
    if (!check.ok) {
      throw new Error(check.error);
    }

    const mediaType = check.mediaType;

    // Upload files <= 100 MB through the authenticated backend endpoint to avoid
    // browser preflight CORS failures against Cloudflare R2 when bucket CORS is unset.
    if (file.size <= DIRECT_BACKEND_UPLOAD_MAX_BYTES) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('media_type', mediaType);
      if (folderId) {
        formData.append('folder_id', folderId);
      }

      const uploaded = await apiClient.postForm<MediaOut>('/media/upload', formData);
      if (!uploaded.download_url && !uploaded.thumbnail_url) {
        const localPreviewFallback = URL.createObjectURL(file);
        return mapMediaOutToAttachment(uploaded, localPreviewFallback);
      }
      return mapMediaOutToAttachment(uploaded);
    }

    const partSize = 10 * 1024 * 1024;
    const partCount = Math.min(100, Math.max(2, Math.ceil(file.size / partSize)));

    // Fallback for files > 100 MB: direct multipart presigned R2 upload
    const presign = await apiClient.post<PresignedUploadOut>('/media/upload-url', {
      filename: file.name,
      content_type: file.type,
      file_size_bytes: file.size,
      media_type: mediaType,
      folder_id: folderId ?? null,
      multipart: true,
      part_count: partCount,
    });

    const completePayload: {
      media_id: string;
      upload_id?: string | null;
      parts?: Array<{ part_number: number; etag: string }>;
    } = {
      media_id: presign.media_id,
    };

    if (!presign.multipart_upload_id || presign.part_urls.length === 0) {
      throw new Error('Backend did not provide multipart upload parts.');
    }
    const chunkSize = Math.ceil(file.size / presign.part_urls.length);
    const uploadedParts: Array<{ part_number: number; etag: string }> = [];

    for (const partInfo of presign.part_urls) {
      const start = (partInfo.part_number - 1) * chunkSize;
      const end = Math.min(file.size, partInfo.part_number * chunkSize);
      const chunk = file.slice(start, end);

      let partRes: Response;
      try {
        partRes = await fetch(partInfo.upload_url, {
          method: 'PUT',
          body: chunk,
        });
      } catch {
        throw new Error(
          'Cloudflare R2 blocked the browser multipart upload due to bucket CORS settings. Configure R2 CORS for this origin or upload videos <= 100 MB.',
        );
      }
      if (!partRes.ok) {
        throw new Error(`Multipart upload part ${partInfo.part_number} failed (${partRes.status}).`);
      }
      const etag = partRes.headers.get('ETag') || partRes.headers.get('etag') || '';
      if (!etag) {
        throw new Error('Missing ETag header from Cloudflare R2 multipart response (check R2 ExposeHeaders CORS).');
      }
      uploadedParts.push({
        part_number: partInfo.part_number,
        etag: etag.replace(/^"+|"+$/g, ''),
      });
    }

    completePayload.upload_id = presign.multipart_upload_id;
    completePayload.parts = uploadedParts;

    const completed = await apiClient.post<MediaOut>('/media/upload-complete', completePayload);

    if (!completed.download_url && !completed.thumbnail_url) {
      const localPreviewFallback = URL.createObjectURL(file);
      return mapMediaOutToAttachment(completed, localPreviewFallback);
    }
    return mapMediaOutToAttachment(completed);
  },

  async listMedia(params?: {
    page?: number;
    page_size?: number;
    media_type?: BackendMediaType;
    folder_id?: string;
    search?: string;
  }): Promise<PaginatedData<MediaOut>> {
    return apiClient.get<PaginatedData<MediaOut>>('/media', { params });
  },

  async getMedia(mediaId: string): Promise<MediaOut> {
    return apiClient.get<MediaOut>(`/media/${encodeURIComponent(mediaId)}`);
  },

  async getMediaMetadata(mediaId: string): Promise<MediaMetadataOut> {
    return apiClient.get<MediaMetadataOut>(`/media/${encodeURIComponent(mediaId)}/metadata`);
  },

  async transformMedia(
    mediaId: string,
    payload: TransformMediaRequest,
  ): Promise<MediaProcessingJobOut> {
    return apiClient.post<MediaProcessingJobOut>(
      `/media/${encodeURIComponent(mediaId)}/transform`,
      payload,
    );
  },

  async getProcessingJob(jobId: string): Promise<MediaProcessingJobOut> {
    return apiClient.get<MediaProcessingJobOut>(`/media/processing/${encodeURIComponent(jobId)}`);
  },

  async cancelProcessingJob(jobId: string): Promise<MediaProcessingJobOut> {
    return apiClient.post<MediaProcessingJobOut>(
      `/media/processing/${encodeURIComponent(jobId)}/cancel`,
    );
  },

  async waitForProcessingJob(
    jobId: string,
    onProgress?: (job: MediaProcessingJobOut) => void,
    signal?: AbortSignal,
  ): Promise<MediaProcessingJobOut> {
    for (let i = 0; i < 150; i += 1) {
      if (signal?.aborted) {
        throw new DOMException('Cancelled', 'AbortError');
      }
      const job = await this.getProcessingJob(jobId);
      onProgress?.(job);
      if (job.status === 'ready' || job.status === 'failed' || job.status === 'cancelled') {
        return job;
      }
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    throw new Error('Video processing timed out while waiting for completion.');
  },

  async extractVideoFrame(
    mediaId: string,
    timestampSeconds: number,
    purpose: 'reel_cover' | 'thumbnail' = 'reel_cover',
  ): Promise<MediaOut> {
    return apiClient.post<MediaOut>(
      `/media/${encodeURIComponent(mediaId)}/extract-frame`,
      { timestamp_seconds: Math.max(0, timestampSeconds), purpose },
    );
  },

  async getMediaDownloadUrl(mediaId: string): Promise<string> {
    const res = await apiClient.get<{ media_id: string; download_url: string }>(
      `/media/${encodeURIComponent(mediaId)}/download-url`,
    );
    return res.download_url;
  },

  async deleteMedia(mediaId: string): Promise<void> {
    await apiClient.delete(`/media/${encodeURIComponent(mediaId)}`);
  },

  async listFolders(): Promise<MediaFolderOut[]> {
    return apiClient.get<MediaFolderOut[]>('/media/folders');
  },

  async createFolder(name: string): Promise<MediaFolderOut> {
    return apiClient.post<MediaFolderOut>('/media/folders', { name: name.trim() });
  },
};
