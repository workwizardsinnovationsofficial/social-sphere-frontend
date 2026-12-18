import assert from 'node:assert/strict';
import {
  MAX_SHARED_IMAGES,
  resolvePlatformMediaSelection,
  resolveSyncedPlatformContent,
  sharedMainTypeFromPlatformContent,
  STUDIO_PLATFORMS,
  validatePlatformDraft,
  createDefaultPlatformDraft,
} from '../src/components/composer/composerUtils';
import type { MediaAttachment, MediaEditSpec, PublishablePlatform, SocialAccount } from '../src/types';

function makeImg(id: string): MediaAttachment {
  return {
    id,
    name: `${id}.png`,
    type: 'image',
    sizeBytes: 100_000,
    mimeType: 'image/png',
    previewUrl: `https://cdn.example.com/${id}.png`,
    description: `${id}.png`,
    width: 1200,
    height: 1200,
  };
}

function makeVideo(id: string, w = 1080, h = 1920, dur = 30): MediaAttachment {
  return {
    id,
    name: `${id}.mp4`,
    type: 'video',
    sizeBytes: 2_000_000,
    mimeType: 'video/mp4',
    previewUrl: `https://cdn.example.com/${id}.mp4`,
    description: `${id}.mp4`,
    width: w,
    height: h,
    durationSeconds: dur,
  };
}

function makeAccount(id: string, platform: PublishablePlatform, connected = true): SocialAccount {
  return {
    id,
    platform,
    accountName: `${platform} acct`,
    username: `${platform}_user`,
    followers: 100,
    connected,
    canPublish: connected,
    canMessage: false,
    canManageComments: false,
    lastSyncedAt: null,
    statusLabel: connected ? 'Connected' : 'Not Connected',
    permissionsGranted: [],
  };
}

// 1-4: Shared content type synchronization across all 6 platforms
{
  const oneImg = [makeImg('img1')];
  assert.equal(resolveSyncedPlatformContent('post', 'instagram', oneImg).contentType, 'post');
  assert.equal(resolveSyncedPlatformContent('post', 'facebook', oneImg).contentType, 'photo');
  assert.equal(resolveSyncedPlatformContent('post', 'linkedin', oneImg).contentType, 'image');
  assert.equal(resolveSyncedPlatformContent('post', 'x', oneImg).contentType, 'image');
  assert.equal(resolveSyncedPlatformContent('post', 'pinterest', oneImg).contentType, 'image_pin');
  const ytPost = resolveSyncedPlatformContent('post', 'youtube', oneImg);
  assert.equal(ytPost.supported, false);
  assert.equal(ytPost.contentType, null);

  // Story never silently downgraded
  assert.equal(resolveSyncedPlatformContent('story', 'instagram', oneImg).contentType, 'story');
  assert.equal(resolveSyncedPlatformContent('story', 'facebook', oneImg).contentType, 'story');
  for (const p of ['youtube', 'linkedin', 'x', 'pinterest'] as PublishablePlatform[]) {
    const st = resolveSyncedPlatformContent('story', p, oneImg);
    assert.equal(st.supported, false);
    assert.equal(st.contentType, null);
  }

  // Reel & Shorts bidirectional sync
  const vid = [makeVideo('v1')];
  assert.equal(sharedMainTypeFromPlatformContent('shorts', 'youtube'), 'reel');
  assert.equal(resolveSyncedPlatformContent('reel', 'instagram', vid).contentType, 'reel');
  assert.equal(resolveSyncedPlatformContent('reel', 'facebook', vid).contentType, 'reel');
  assert.equal(resolveSyncedPlatformContent('reel', 'youtube', vid).contentType, 'shorts');
  assert.equal(resolveSyncedPlatformContent('reel', 'linkedin', vid).contentType, 'video');
  assert.equal(resolveSyncedPlatformContent('reel', 'x', vid).contentType, 'video');
  assert.equal(resolveSyncedPlatformContent('reel', 'pinterest', vid).contentType, 'video_pin');
}

// 5-7: 5 shared images max, independent crop isolation per platform, subset warning & YouTube video check
{
  assert.equal(MAX_SHARED_IMAGES, 5);
  const fiveImgs = ['i1', 'i2', 'i3', 'i4', 'i5'].map(makeImg);

  const igDerived = { ...makeImg('i1_ig_1x1'), sourceMediaId: 'i1', width: 1080, height: 1080 };
  const pinDerived = { ...makeImg('i1_pin_2x3'), sourceMediaId: 'i1', width: 1000, height: 1500 };

  const igSpec: MediaEditSpec = {
    sourceMediaId: 'i1',
    aspectRatio: '1:1',
    cropX: 0,
    cropY: 0,
    cropWidth: 1,
    cropHeight: 1,
    zoom: 1,
    rotation: 0,
    trimStartSeconds: null,
    trimEndSeconds: null,
    preserveAudio: true,
  };
  const pinSpec: MediaEditSpec = { ...igSpec, aspectRatio: '2:3', cropWidth: 0.66 };

  const derivedMap = { instagram: { i1: igDerived }, pinterest: { i1: pinDerived } };
  const editsMap = { instagram: { i1: igSpec }, pinterest: { i1: pinSpec } };

  const igRes = resolvePlatformMediaSelection('instagram', fiveImgs, derivedMap, editsMap, {}, 'carousel');
  assert.equal(igRes.mediaGallery.length, 5);
  assert.equal(igRes.mediaGallery[0].id, 'i1_ig_1x1');
  assert.equal(igRes.mediaEdits['i1_ig_1x1'].aspectRatio, '1:1');

  // Facebook stays on original without IG's 1:1 crop leaking in
  const fbRes = resolvePlatformMediaSelection('facebook', fiveImgs, derivedMap, editsMap, {}, 'photo');
  assert.equal(fbRes.mediaGallery.length, 5);
  assert.equal(fbRes.mediaGallery[0].id, 'i1');

  // X caps at 4 and warns without silent discard
  const xRes = resolvePlatformMediaSelection('x', fiveImgs, derivedMap, editsMap, {}, 'image');
  assert.equal(xRes.mediaGallery.length, 4);
  assert.ok(xRes.limitWarning?.includes('up to 4'));

  // Pinterest caps at 1 and supports explicit subset pick (e.g., #3)
  const pinDefault = resolvePlatformMediaSelection('pinterest', fiveImgs, derivedMap, editsMap, {}, 'image_pin');
  assert.equal(pinDefault.mediaGallery.length, 1);
  assert.equal(pinDefault.mediaGallery[0].id, 'i1_pin_2x3');
  assert.ok(pinDefault.limitWarning?.includes('up to 1'));

  const pinExplicit = resolvePlatformMediaSelection('pinterest', fiveImgs, derivedMap, editsMap, { pinterest: ['i3'] }, 'image_pin');
  assert.equal(pinExplicit.mediaGallery.length, 1);
  assert.equal(pinExplicit.mediaGallery[0].id, 'i3');

  // YouTube rejects standalone images cleanly
  const ytRes = resolvePlatformMediaSelection('youtube', fiveImgs, derivedMap, editsMap, {}, 'video');
  assert.equal(ytRes.mediaGallery.length, 0);
  assert.ok(ytRes.limitWarning?.toLowerCase().includes('video'));
}

// 8: Text-only validation on Facebook, LinkedIn, X
{
  for (const p of ['facebook', 'linkedin', 'x'] as PublishablePlatform[]) {
    const draft = { ...createDefaultPlatformDraft(p), contentType: 'text' as const, caption: 'Clean text-only post' };
    const { errors } = validatePlatformDraft(p, draft, [makeAccount(`${p}_1`, p, true)]);
    assert.equal(errors.length, 0, `${p} text-only should validate with 0 errors`);
  }
  assert.equal(STUDIO_PLATFORMS.length, 6);
}

console.log('ALL FRONTEND COMPOSER SYNC TESTS PASSED');
