import { zodResolver } from '@hookform/resolvers/zod';
import {
  AtSign,
  Briefcase,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Languages,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { PLATFORM_LABELS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { getApiErrorMessage } from '../../services/apiClient';
import { useAccountStore } from '../../store/accountStore';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useToastStore } from '../../store/toastStore';
import { INDIAN_LANGUAGES } from '../../utils/indianLanguages';
import { formatIstDateTime } from '../../utils/istTime';
import { AVATAR_PRESETS } from '../../utils/profilePresets';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  email: z.string().email('Enter a valid email address.'),
  handle: z
    .string()
    .trim()
    .max(40, 'Handle must be 40 characters or fewer.')
    .refine(
      (v) => !v || /^[a-zA-Z0-9._-]{2,40}$/.test(v.replace(/^@+/, '')),
      'Use 2-40 letters, numbers, dots, underscores, or hyphens.',
    ),
  brandName: z.string().trim().max(120, 'Brand/company name must be 120 characters or fewer.'),
  industry: z.string().trim().max(80, 'Industry must be 80 characters or fewer.'),
  website: z.string().trim().max(300, 'Website URL must be 300 characters or fewer.'),
  country: z.string().trim().max(80, 'Country must be 80 characters or fewer.'),
  city: z.string().trim().max(80, 'City must be 80 characters or fewer.'),
  phone: z.string().trim().max(32, 'Phone number must be 32 characters or fewer.'),
  preferredLanguage: z.string().min(2, 'Language is required.'),
  brandDescription: z.string().trim().max(500, 'Bio must be 500 characters or fewer.'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

function compressImageToDataUrl(
  file: File,
  opts: { targetWidth: number; targetHeight: number; cropSquare?: boolean },
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Invalid image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = opts.targetWidth;
        canvas.height = opts.targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }

        if (opts.cropSquare) {
          const minDim = Math.min(img.width, img.height);
          const sx = (img.width - minDim) / 2;
          const sy = (img.height - minDim) / 2;
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, opts.targetWidth, opts.targetHeight);
        } else {
          const targetRatio = opts.targetWidth / opts.targetHeight;
          const imgRatio = img.width / img.height;
          let sx = 0;
          let sy = 0;
          let sWidth = img.width;
          let sHeight = img.height;
          if (imgRatio > targetRatio) {
            sWidth = img.height * targetRatio;
            sx = (img.width - sWidth) / 2;
          } else {
            sHeight = img.width / targetRatio;
            sy = (img.height - sHeight) / 2;
          }
          ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, opts.targetWidth, opts.targetHeight);
        }
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function normalizeDisplayUrl(raw?: string): string {
  if (!raw?.trim()) return '';
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function ProfileDetailRow({
  icon,
  label,
  value,
  muted = false,
  locked = false,
  href,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  muted?: boolean;
  locked?: boolean;
  href?: string;
}) {
  return (
    <div className="flex flex-col gap-1 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="flex shrink-0 items-center gap-2 text-xs text-[var(--fg-muted)] sm:gap-2.5 sm:text-[13px]">
        <span className="text-[var(--fg-subtle)]" aria-hidden="true">
          {icon}
        </span>
        <span>{label}</span>
      </dt>
      <dd
        title={locked ? 'Primary account email cannot be changed' : undefined}
        className={`min-w-0 text-left text-xs font-medium sm:text-right sm:text-[13px] ${
          locked ? 'cursor-not-allowed' : ''
        } ${muted ? 'text-[var(--fg-subtle)]' : 'text-[var(--fg-ink)]'}`}
      >
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1 text-[var(--accent)] underline underline-offset-4"
          >
            <span className="truncate">{value}</span>
            <ExternalLink size={11} className="shrink-0" />
          </a>
        ) : (
          <span className="inline-flex max-w-full items-center gap-1.5 sm:justify-end">
            <span className="break-all sm:truncate">{value}</span>
            {locked && <Lock size={12} className="shrink-0 text-[var(--fg-subtle)]" />}
          </span>
        )}
      </dd>
    </div>
  );
}

export function ProfilePage() {
  const session = useAuthStore((s) => s.session);
  const authUser = useAuthStore((s) => s.user);
  const { profile, updateProfile } = useSettingsStore();
  const accounts = useAccountStore((s) => s.accounts);
  const loadAccounts = useAccountStore((s) => s.loadAccounts);
  const addToast = useToastStore((s) => s.addToast);

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

  const [selectedPreset, setSelectedPreset] = useState(profile.avatarPreset || '');
  const [previewAvatar, setPreviewAvatar] = useState(profile.avatarUrl || '');
  const [bioLength, setBioLength] = useState((profile.brandDescription || '').length);

  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const editSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (session?.isVerified) {
      void loadAccounts();
    }
  }, [session?.isVerified, loadAccounts]);

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(target)) {
        setAvatarMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAvatarMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [avatarMenuOpen]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onSubmit',
    defaultValues: {
      fullName: profile.fullName,
      email: profile.email,
      handle: profile.handle,
      brandName: profile.brandName,
      industry: profile.industry,
      website: profile.website,
      country: profile.country,
      city: profile.city,
      phone: profile.phone,
      preferredLanguage: INDIAN_LANGUAGES.some((l) => l.value === profile.preferredLanguage)
        ? profile.preferredLanguage
        : 'English',
      brandDescription: profile.brandDescription,
    },
  });

  const hydratedSignatureRef = useRef<string>('');

  useEffect(() => {
    if (!profile.id || isEditing) return;
    const signature = [
      profile.id,
      profile.fullName,
      profile.handle,
      profile.brandName,
      profile.industry,
      profile.website,
      profile.country,
      profile.city,
      profile.phone,
      profile.preferredLanguage,
      profile.brandDescription,
      profile.avatarUrl,
      profile.avatarPreset,
    ].join('|');

    if (hydratedSignatureRef.current === signature) return;
    hydratedSignatureRef.current = signature;

    reset({
      fullName: profile.fullName,
      email: profile.email,
      handle: profile.handle,
      brandName: profile.brandName,
      industry: profile.industry,
      website: profile.website,
      country: profile.country,
      city: profile.city,
      phone: profile.phone,
      preferredLanguage: INDIAN_LANGUAGES.some((l) => l.value === profile.preferredLanguage)
        ? profile.preferredLanguage
        : 'English',
      brandDescription: profile.brandDescription,
    });
    setSelectedPreset(profile.avatarPreset || '');
    setPreviewAvatar(profile.avatarUrl || '');
    setBioLength((profile.brandDescription || '').length);
  }, [profile, isEditing, reset]);

  const handleOpenEdit = () => {
    setSaveError(null);
    setAvatarMenuOpen(false);
    reset({
      fullName: profile.fullName,
      email: profile.email,
      handle: profile.handle,
      brandName: profile.brandName,
      industry: profile.industry,
      website: profile.website,
      country: profile.country,
      city: profile.city,
      phone: profile.phone,
      preferredLanguage: INDIAN_LANGUAGES.some((l) => l.value === profile.preferredLanguage)
        ? profile.preferredLanguage
        : 'English',
      brandDescription: profile.brandDescription,
    });
    setSelectedPreset(profile.avatarPreset || '');
    setPreviewAvatar(profile.avatarUrl || '');
    setBioLength((profile.brandDescription || '').length);
    setIsEditing(true);
    window.requestAnimationFrame(() => {
      editSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleCancelEdit = () => {
    setSaveError(null);
    setAvatarMenuOpen(false);
    setSelectedPreset(profile.avatarPreset || '');
    setPreviewAvatar(profile.avatarUrl || '');
    setBioLength((profile.brandDescription || '').length);
    setIsEditing(false);
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast({ title: 'Please choose an image file', variant: 'error' });
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file, {
        targetWidth: 256,
        targetHeight: 256,
        cropSquare: true,
      });
      setSelectedPreset('');
      setPreviewAvatar(compressed);
      setAvatarMenuOpen(false);
      if (!isEditing) {
        await updateProfile({ avatarUrl: compressed, avatarPreset: '' });
        addToast({ title: 'Profile photo updated', variant: 'success' });
      }
    } catch {
      addToast({ title: 'Unable to load image', variant: 'error' });
    } finally {
      e.target.value = '';
    }
  };

  const handleSelectAvatarPreset = async (presetId: string, url: string) => {
    setSelectedPreset(presetId);
    setPreviewAvatar(url);
    setAvatarMenuOpen(false);
    if (!isEditing) {
      try {
        await updateProfile({ avatarPreset: presetId, avatarUrl: url });
        addToast({ title: 'Profile photo updated', variant: 'success' });
      } catch (err) {
        addToast({
          title: 'Could not update avatar',
          description: getApiErrorMessage(err),
          variant: 'error',
        });
      }
    }
  };

  const handleRemoveAvatar = async () => {
    setSelectedPreset('');
    setPreviewAvatar('');
    setAvatarMenuOpen(false);
    if (!isEditing) {
      try {
        await updateProfile({ avatarPreset: '', avatarUrl: '' });
        addToast({ title: 'Profile photo removed', variant: 'info' });
      } catch (err) {
        addToast({
          title: 'Could not remove photo',
          description: getApiErrorMessage(err),
          variant: 'error',
        });
      }
    }
  };

  const onSaveSubmit = async (values: ProfileFormValues) => {
    if (saving) return;
    setSaveError(null);
    setSaving(true);
    try {
      await Promise.all([
        updateProfile({
          fullName: values.fullName.trim(),
          handle: values.handle.trim().replace(/^@+/, ''),
          brandName: values.brandName.trim(),
          industry: values.industry.trim(),
          website: values.website.trim(),
          country: values.country.trim(),
          city: values.city.trim(),
          phone: values.phone.trim(),
          preferredLanguage: values.preferredLanguage,
          brandDescription: values.brandDescription.trim(),
          avatarPreset: selectedPreset,
          avatarUrl: previewAvatar,
        }),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, 350);
        }),
      ]);

      setIsEditing(false);
      addToast({
        title: 'Profile updated successfully!',
        description: 'Your changes have been saved.',
        variant: 'success',
      });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to save profile changes.');
      setSaveError(msg);
      addToast({
        title: 'Could not save profile',
        description: msg,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const displayName = profile.fullName || session?.fullName || 'Creator';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const connectedAccounts = accounts.filter((a) => a.connected);
  const displayedAvatar = isEditing ? previewAvatar : profile.avatarUrl;
  const locationText = [profile.city, profile.country].filter(Boolean).join(', ');
  const websiteHref = normalizeDisplayUrl(profile.website);

  return (
    <div className="mx-auto max-w-4xl space-y-4 sm:space-y-5">
      {/* Official Profile Header Card (Profile photo + identity + Edit action, no cover banner) */}
      <section className="overflow-visible rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-sm">
        <div className="p-5 sm:p-6">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
            <div className="flex flex-col items-center gap-3.5 sm:flex-row sm:items-center sm:gap-5">
              {/* Avatar + Photo Picker */}
              <div ref={avatarMenuRef} className="relative z-10 shrink-0">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xl font-bold text-[var(--fg-ink)] shadow-sm ring-2 ring-[var(--accent)]/25 sm:h-24 sm:w-24 sm:text-2xl">
                  {displayedAvatar ? (
                    <img
                      src={displayedAvatar}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setAvatarMenuOpen((v) => !v)}
                  aria-expanded={avatarMenuOpen}
                  aria-label="Edit profile photo"
                  title="Edit profile photo"
                  className="absolute right-0 bottom-0 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] shadow-md transition hover:scale-105 hover:bg-[var(--surface-hover)]"
                >
                  <Camera size={14} />
                </button>

                {avatarMenuOpen && (
                  <div className="absolute top-full left-1/2 z-30 mt-2 w-[min(16rem,calc(100vw-2.5rem))] -translate-x-1/2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-left text-[var(--fg-ink)] shadow-xl sm:left-0 sm:w-64 sm:translate-x-0">
                    <p className="text-[11px] font-semibold tracking-wide text-[var(--fg-muted)] uppercase">
                      Profile Photo
                    </p>

                    <label
                      htmlFor="avatar-upload-hero"
                      className="mt-2 flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] px-3 text-xs font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
                    >
                      <Camera size={14} /> Upload Photo
                      <input
                        id="avatar-upload-hero"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="visually-hidden"
                      />
                    </label>

                    <div className="mt-3">
                      <span className="text-[11px] font-medium text-[var(--fg-muted)]">
                        Quick Avatars
                      </span>
                      <div className="mt-1.5 flex items-center justify-between gap-1.5">
                        {AVATAR_PRESETS.map((avatar) => {
                          const active =
                            selectedPreset === avatar.id || displayedAvatar === avatar.url;
                          return (
                            <button
                              key={avatar.id}
                              type="button"
                              onClick={() => void handleSelectAvatarPreset(avatar.id, avatar.url)}
                              title={avatar.label}
                              aria-label={`Select ${avatar.label} avatar`}
                              className={`h-9 w-9 overflow-hidden rounded-full border transition hover:scale-105 ${
                                active
                                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]'
                                  : 'border-[var(--border-strong)]'
                              }`}
                            >
                              <img
                                src={avatar.url}
                                alt={avatar.label}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {displayedAvatar && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveAvatar()}
                        className="mt-3 flex min-h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 text-[11px] font-semibold text-[var(--fg-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)]"
                      >
                        <Trash2 size={12} /> Remove Photo
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Identity shown once: Full Name & @username */}
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[var(--fg-ink)] sm:text-2xl">
                  {displayName}
                </h1>
                {profile.handle && (
                  <p className="mt-0.5 text-xs font-medium text-[var(--fg-muted)] sm:text-sm">
                    @{profile.handle}
                  </p>
                )}
              </div>
            </div>

            {/* Single Edit Profile button (hidden while editing so no duplicate action buttons appear) */}
            {!isEditing && (
              <div className="w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleOpenEdit}
                  className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 active:scale-[0.985] sm:w-auto sm:text-sm"
                >
                  <Pencil size={14} />
                  <span>Edit Profile</span>
                </button>
              </div>
            )}
          </div>

          {/* Bio summary shown once */}
          {profile.brandDescription && !isEditing && (
            <p className="mt-4 max-w-2xl border-t border-[var(--border-subtle)] pt-3.5 text-center text-xs leading-relaxed text-[var(--fg-ink)] sm:text-left sm:text-sm">
              {profile.brandDescription}
            </p>
          )}
        </div>
      </section>

      {/* Main Content Area: Single Edit Form OR Clean Official View Cards */}
      {isEditing ? (
        <section
          ref={editSectionRef}
          className="overflow-visible rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-sm"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3.5 sm:px-6">
            <div>
              <h2 className="text-base font-bold tracking-tight sm:text-lg">Edit Profile</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Update your profile details below, or tap your profile photo above to change it.
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleCancelEdit}
              aria-label="Close editor"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg-ink)]"
            >
              <X size={15} />
            </button>
          </div>

          <form
            id="profile-edit-form"
            onSubmit={handleSubmit(onSaveSubmit)}
            noValidate
            className="divide-y divide-[var(--border-subtle)]"
          >
            {saveError && (
              <div className="px-4 py-3 sm:px-6">
                <div
                  role="alert"
                  className="rounded-xl border border-dashed border-rose-500/70 bg-rose-500/10 p-3 text-xs font-medium text-[var(--fg-ink)]"
                >
                  {saveError}
                </div>
              </div>
            )}

            {/* Section 1: Basic Identity */}
            <div className="space-y-4 px-4 py-4 sm:px-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-name" className="mb-1.5 block text-xs font-semibold">
                    Full Name *
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    placeholder="Your display name"
                    {...register('fullName')}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm sm:min-h-10"
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs font-medium text-rose-500">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prof-email"
                    className="mb-1.5 flex items-center justify-between text-xs font-semibold"
                  >
                    <span>Account Email</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--fg-muted)]">
                      <Lock size={11} /> Cannot be changed
                    </span>
                  </label>
                  <div
                    title="Primary account email cannot be changed"
                    className="relative cursor-not-allowed"
                  >
                    <input
                      id="prof-email"
                      type="email"
                      disabled
                      aria-readonly="true"
                      {...register('email')}
                      className="min-h-11 w-full cursor-not-allowed select-none rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] pr-9 pl-3 text-sm text-[var(--fg-muted)] opacity-80 sm:min-h-10"
                    />
                    <Lock
                      size={14}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[var(--fg-subtle)]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="prof-handle" className="mb-1.5 block text-xs font-semibold">
                    Username / Handle
                  </label>
                  <div className="relative">
                    <AtSign
                      size={14}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--fg-muted)]"
                    />
                    <input
                      id="prof-handle"
                      type="text"
                      placeholder="yourhandle"
                      {...register('handle')}
                      className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] pr-3 pl-8 text-sm sm:min-h-10"
                    />
                  </div>
                  {errors.handle && (
                    <p className="mt-1 text-xs font-medium text-rose-500">
                      {errors.handle.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="prof-brand" className="mb-1.5 block text-xs font-semibold">
                    Brand / Studio Name
                  </label>
                  <input
                    id="prof-brand"
                    type="text"
                    placeholder="Your studio, brand, or business name"
                    {...register('brandName')}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm sm:min-h-10"
                  />
                  {errors.brandName && (
                    <p className="mt-1 text-xs font-medium text-rose-500">
                      {errors.brandName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="prof-industry" className="mb-1.5 block text-xs font-semibold">
                    Category / Industry
                  </label>
                  <input
                    id="prof-industry"
                    type="text"
                    placeholder="e.g. Digital Creator, SaaS, Media"
                    {...register('industry')}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm sm:min-h-10"
                  />
                  {errors.industry && (
                    <p className="mt-1 text-xs font-medium text-rose-500">
                      {errors.industry.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="prof-website" className="mb-1.5 block text-xs font-semibold">
                    Website / Portfolio Link
                  </label>
                  <input
                    id="prof-website"
                    type="url"
                    placeholder="https://yourbrand.com"
                    {...register('website')}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm sm:min-h-10"
                  />
                  {errors.website && (
                    <p className="mt-1 text-xs font-medium text-rose-500">
                      {errors.website.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="prof-desc" className="text-xs font-semibold">
                    Bio
                  </label>
                  <span className="text-[11px] text-[var(--fg-muted)]">{bioLength}/500</span>
                </div>
                <textarea
                  id="prof-desc"
                  rows={3}
                  maxLength={500}
                  placeholder="Tell people about yourself or your studio..."
                  {...register('brandDescription', {
                    onChange: (e: ChangeEvent<HTMLTextAreaElement>) =>
                      setBioLength(e.target.value.length),
                  })}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 text-sm leading-relaxed"
                />
                {errors.brandDescription && (
                  <p className="mt-1 text-xs font-medium text-rose-500">
                    {errors.brandDescription.message}
                  </p>
                )}
              </div>
            </div>

            {/* Section 2: Location, Contact & Language */}
            <div className="px-4 py-4 sm:px-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-city" className="mb-1.5 block text-xs font-semibold">
                    City
                  </label>
                  <input
                    id="prof-city"
                    type="text"
                    placeholder="e.g. Hyderabad, Bengaluru, Mumbai"
                    {...register('city')}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm sm:min-h-10"
                  />
                  {errors.city && (
                    <p className="mt-1 text-xs font-medium text-rose-500">{errors.city.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="prof-country" className="mb-1.5 block text-xs font-semibold">
                    Country
                  </label>
                  <input
                    id="prof-country"
                    type="text"
                    placeholder="India"
                    {...register('country')}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm sm:min-h-10"
                  />
                  {errors.country && (
                    <p className="mt-1 text-xs font-medium text-rose-500">
                      {errors.country.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="prof-phone" className="mb-1.5 block text-xs font-semibold">
                    Business Phone (Optional)
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    {...register('phone')}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm sm:min-h-10"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs font-medium text-rose-500">{errors.phone.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="prof-lang" className="mb-1.5 block text-xs font-semibold">
                    Preferred Language
                  </label>
                  <select
                    id="prof-lang"
                    {...register('preferredLanguage')}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm sm:min-h-10"
                  >
                    {INDIAN_LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Single Action Footer (Sticky on mobile above bottom nav) */}
            <div className="sticky bottom-16 z-20 flex flex-row items-center gap-2.5 rounded-b-2xl bg-[var(--surface-card)]/95 px-4 py-3 backdrop-blur sm:static sm:justify-end sm:px-6 sm:py-4">
              <button
                type="button"
                disabled={saving}
                onClick={handleCancelEdit}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-5 text-xs font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)] sm:min-h-10 sm:flex-initial sm:text-sm"
              >
                <X size={15} /> Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 active:scale-[0.985] disabled:opacity-70 sm:min-h-10 sm:flex-initial sm:text-sm"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Connected Accounts Card */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-sm font-bold tracking-tight">
                Connected Social Channels ({connectedAccounts.length})
              </h2>
              <div className="flex items-center gap-3">
                {connectedAccounts.length > 0 && (
                  <Link
                    to="/app/connects/accounts"
                    className="text-xs font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)]"
                  >
                    View all
                  </Link>
                )}
                <Link
                  to="/app/connects"
                  className="text-xs font-semibold text-[var(--accent)] underline underline-offset-4"
                >
                  Manage
                </Link>
              </div>
            </div>

            {connectedAccounts.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                  Link your Instagram, YouTube, X, or Facebook Page to publish straight from your
                  social accounts.
                </p>
                <Link
                  to="/app/connects"
                  className="mt-3.5 inline-flex min-h-9 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90"
                >
                  Connect a Platform
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] pt-1">
                {connectedAccounts.map((acc) => (
                  <li key={acc.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PlatformIcon platform={acc.platform} size={18} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[var(--fg-ink)]">
                          {acc.accountName || PLATFORM_LABELS[acc.platform]}
                        </p>
                        <p className="truncate text-[11px] text-[var(--fg-muted)]">
                          {acc.username || PLATFORM_LABELS[acc.platform]}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fg-ink)]">
                      <CheckCircle2 size={11} className="text-[var(--accent)]" /> Connected
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* About & Contact Details (no duplicate fields, no second Edit button) */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:p-5 lg:col-span-7">
            <div className="border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-sm font-bold tracking-tight">About &amp; Contact Details</h2>
            </div>

            <dl className="divide-y divide-[var(--border-subtle)] pt-1">
              {(profile.email || session?.email) && (
                <ProfileDetailRow
                  icon={<Mail size={13} />}
                  label="Account Email"
                  value={profile.email || session?.email || ''}
                  locked
                />
              )}
              {profile.brandName.trim() && (
                <ProfileDetailRow
                  icon={<Building2 size={13} />}
                  label="Brand / Studio"
                  value={profile.brandName.trim()}
                />
              )}
              {profile.industry.trim() && (
                <ProfileDetailRow
                  icon={<Briefcase size={13} />}
                  label="Category / Industry"
                  value={profile.industry.trim()}
                />
              )}
              {profile.website.trim() && (
                <ProfileDetailRow
                  icon={<Globe size={13} />}
                  label="Website"
                  value={profile.website.trim().replace(/^https?:\/\//i, '')}
                  href={websiteHref || undefined}
                />
              )}
              {locationText.trim() && (
                <ProfileDetailRow
                  icon={<MapPin size={13} />}
                  label="Location"
                  value={locationText.trim()}
                />
              )}
              {profile.phone.trim() && (
                <ProfileDetailRow
                  icon={<Phone size={13} />}
                  label="Business Phone"
                  value={profile.phone.trim()}
                />
              )}
              {profile.preferredLanguage.trim() && (
                <ProfileDetailRow
                  icon={<Languages size={13} />}
                  label="Language & Timezone"
                  value={`${profile.preferredLanguage.trim()} • IST (Asia/Kolkata)`}
                />
              )}
              {authUser?.last_login_at && (
                <ProfileDetailRow
                  icon={<Clock size={13} />}
                  label="Last Active (IST)"
                  value={formatIstDateTime(authUser.last_login_at)}
                />
              )}
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}
