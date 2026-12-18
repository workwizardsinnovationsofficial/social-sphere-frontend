import { create } from 'zustand';
import { mediaService, mapMediaOutToAttachment } from '../services/mediaService';
import {
  mapPostOutToUi,
  mapPublishJobOutToUi,
  postingService,
} from '../services/postingService';
import { mapScheduledOutToUi, schedulingService } from '../services/schedulingService';
import type { MediaAttachment, Post, PublishingJob, ScheduledPost } from '../types';
import { useAccountStore } from './accountStore';
import { useAuthStore } from './authStore';

interface PostState {
  posts: Post[];
  schedules: ScheduledPost[];
  jobs: PublishingJob[];
  loading: boolean;
  loadAll: () => Promise<void>;
  refreshPostStatus: (postId: string) => Promise<void>;
  retryJob: (postId: string, jobId?: string) => Promise<void>;
  cancelPostJobs: (postId: string) => Promise<void>;
  upsertPost: (post: Post) => void;
  removePost: (postId: string) => void;
  deletePost: (postId: string) => Promise<void>;
  duplicatePost: (postId: string) => Promise<Post>;
  upsertSchedule: (schedule: ScheduledPost) => void;
  removeScheduleByPostId: (postId: string) => void;
  reset: () => void;
}

export const usePostStore = create<PostState>((set, get) => ({
  posts: [],
  schedules: [],
  jobs: [],
  loading: false,

  loadAll: async () => {
    const isVerified = useAuthStore.getState().session?.isVerified;
    if (!isVerified) {
      set({ posts: [], schedules: [], jobs: [], loading: false });
      return;
    }

    set({ loading: true });
    try {
      const [postsRes, schedulesRes, mediaRes] = await Promise.all([
        postingService.listPosts({ page: 1, page_size: 50 }),
        schedulingService.listSchedules({ page: 1, page_size: 100 }),
        mediaService.listMedia({ page: 1, page_size: 100 }).catch(() => ({ items: [] })),
      ]);

      const mediaMap = new Map<string, MediaAttachment>();
      for (const m of mediaRes.items) {
        mediaMap.set(m.id, mapMediaOutToAttachment(m));
      }

      const missingIds = new Set<string>();
      for (const p of postsRes.items) {
        for (const mid of p.media_ids ?? []) {
          if (!mediaMap.has(mid)) missingIds.add(mid);
        }
      }
      if (missingIds.size > 0) {
        const fetched = await Promise.all(
          Array.from(missingIds)
            .slice(0, 30)
            .map((id) => mediaService.getMedia(id).catch(() => null)),
        );
        for (const item of fetched) {
          if (item && item.status === 'ready') {
            mediaMap.set(item.id, mapMediaOutToAttachment(item));
          }
        }
      }

      const posts = postsRes.items.map((p) => {
        const mapped = mapPostOutToUi(p);
        const gallery = (mapped.mediaIds ?? [])
          .map((id) => mediaMap.get(id))
          .filter((item): item is MediaAttachment => Boolean(item));
        if (gallery.length > 0) {
          mapped.mediaGallery = gallery;
          mapped.media = gallery[0];
        }
        return mapped;
      });

      const postById = new Map(posts.map((p) => [p.id, p]));
      const accounts = useAccountStore.getState().accounts;

      const schedules = schedulesRes.items.map((s) =>
        mapScheduledOutToUi(s, postById.get(s.post_id)),
      );

      // Fetch publish job statuses for non-draft posts cleanly
      const activeOrFinished = posts.filter((p) => p.status !== 'draft');
      const statusResponses = await Promise.all(
        activeOrFinished.slice(0, 25).map((p) =>
          postingService.getPublishStatus(p.id).catch(() => null),
        ),
      );

      const jobs: PublishingJob[] = [];
      for (const statusRes of statusResponses) {
        if (!statusRes) continue;
        const post = postById.get(statusRes.post_id);
        for (const jobDoc of statusRes.jobs) {
          const uiJob = mapPublishJobOutToUi(jobDoc, post, accounts, post?.media ?? null);
          if (uiJob) jobs.push(uiJob);
        }
      }

      set({ posts, schedules, jobs, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  refreshPostStatus: async (postId) => {
    try {
      const [postDoc, statusRes] = await Promise.all([
        postingService.getPost(postId),
        postingService.getPublishStatus(postId),
      ]);
      const mappedPost = mapPostOutToUi(postDoc);
      const accounts = useAccountStore.getState().accounts;
      const existingPost = get().posts.find((p) => p.id === postId);
      if (existingPost?.media && !mappedPost.media) {
        mappedPost.media = existingPost.media;
      }
      if (existingPost?.mediaGallery && !mappedPost.mediaGallery) {
        mappedPost.mediaGallery = existingPost.mediaGallery;
      }

      const updatedJobsForPost: PublishingJob[] = [];
      for (const jobDoc of statusRes.jobs) {
        const uiJob = mapPublishJobOutToUi(jobDoc, mappedPost, accounts, mappedPost.media);
        if (uiJob) updatedJobsForPost.push(uiJob);
      }

      set((state) => ({
        posts: state.posts.some((p) => p.id === postId)
          ? state.posts.map((p) => (p.id === postId ? mappedPost : p))
          : [mappedPost, ...state.posts],
        jobs: [
          ...updatedJobsForPost,
          ...state.jobs.filter((j) => j.postId !== postId),
        ],
      }));
    } catch {
      // Ignore transient errors
    }
  },

  retryJob: async (postId, jobId) => {
    await postingService.retryJobs(postId, jobId ? [jobId] : undefined);
    await get().refreshPostStatus(postId);
  },

  cancelPostJobs: async (postId) => {
    await postingService.cancelPublishing(postId);
    await get().refreshPostStatus(postId);
  },

  upsertPost: (post) =>
    set((state) => ({
      posts: state.posts.some((p) => p.id === post.id)
        ? state.posts.map((p) => (p.id === post.id ? post : p))
        : [post, ...state.posts],
    })),

  removePost: (postId) =>
    set((state) => ({
      posts: state.posts.filter((p) => p.id !== postId),
      schedules: state.schedules.filter((s) => s.postId !== postId),
      jobs: state.jobs.filter((j) => j.postId !== postId),
    })),

  deletePost: async (postId) => {
    await postingService.deletePost(postId);
    get().removePost(postId);
  },

  duplicatePost: async (postId) => {
    const existing = get().posts.find((p) => p.id === postId);
    const clonedOut = await postingService.duplicatePost(postId);
    const mapped = mapPostOutToUi(clonedOut);
    if (existing?.mediaGallery && existing.mediaGallery.length > 0) {
      mapped.mediaGallery = existing.mediaGallery;
      mapped.media = existing.mediaGallery[0];
    } else if (existing?.media) {
      mapped.media = existing.media;
    }
    get().upsertPost(mapped);
    return mapped;
  },

  upsertSchedule: (schedule) =>
    set((state) => ({
      schedules: state.schedules.some((s) => s.id === schedule.id)
        ? state.schedules.map((s) => (s.id === schedule.id ? schedule : s))
        : [schedule, ...state.schedules],
    })),

  removeScheduleByPostId: (postId) =>
    set((state) => ({
      schedules: state.schedules.map((s) =>
        s.postId === postId ? { ...s, status: 'cancelled' } : s,
      ),
    })),

  reset: () => set({ posts: [], schedules: [], jobs: [], loading: false }),
}));
