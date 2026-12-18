const svgToDataUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export interface AvatarPreset {
  id: string;
  label: string;
  url: string;
}

export interface CoverTheme {
  id: string;
  label: string;
  gradientClass: string;
  swatchColor: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'avatar-dog',
    label: 'Pup',
    url: svgToDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#2A7A6F"/><path d="M55 80h25V58c-5 2-9 4-13 8V22L57 4l-7 12H42L36 4l-6 18c-5 3-13 6-17 10 0 6 4 10 10 11 1 8 6 14 14 17l-2 20z" fill="#E8CEAD"/><path d="M56 10l6 12-7 3zM36 9l3 11-6 2z" fill="#D2A77D"/><path d="M22 45c2 5 6 8 10 8 3 0 6-2 8-5" fill="none" stroke="#3B2B23" stroke-width="2.2" stroke-linecap="round"/><path d="M23 48c0 6 4 10 8 9 4-1 6-4 5-8z" fill="#E46A4D"/><ellipse cx="14" cy="34" rx="2.8" ry="2.2" fill="#2B2118"/><path d="M28 29c2-2.5 5-2.5 7 0M41 29c2-2.5 5-2.5 7 0" fill="none" stroke="#2B2118" stroke-width="2.4" stroke-linecap="round"/></svg>',
    ),
  },
  {
    id: 'avatar-cat',
    label: 'Cat',
    url: svgToDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#FCE36D"/><path d="M12 80c3-18 8-32 13-40L19 6l15 12h12L61 6l-6 34c5 8 10 22 13 40z" fill="#BA8B63"/><path d="M22 12l9 8-8 4zM58 12l-9 8 8 4z" fill="#9E714B"/><circle cx="32" cy="34" r="2.6" fill="#231915"/><circle cx="48" cy="34" r="2.6" fill="#231915"/><polygon points="37,40 43,40 40,44" fill="#231915"/><circle cx="27" cy="40" r="1.2" fill="#4A3222"/><circle cx="31" cy="43" r="1.2" fill="#4A3222"/><circle cx="49" cy="43" r="1.2" fill="#4A3222"/><circle cx="53" cy="40" r="1.2" fill="#4A3222"/><path d="M35 48c2.5 2.5 7.5 2.5 10 0" fill="none" stroke="#4A3222" stroke-width="2.2" stroke-linecap="round"/></svg>',
    ),
  },
  {
    id: 'avatar-hedgehog',
    label: 'Hedgehog',
    url: svgToDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#F3C58E"/><path d="M12 50L8 42l5-6-3-8 7-5-1-8 8-3 2-7 8 1 6-6 6 6 8-1 2 7 8 3-1 8 7 5-3 8 5 6-4 8c-4 16-14 26-28 26S16 66 12 50z" fill="#6F4E37"/><path d="M16 48c0-15 10-25 24-25s24 10 24 25c0 16-10 26-24 26S16 64 16 48z" fill="#EBD0B3"/><ellipse cx="19" cy="24" rx="6" ry="9" transform="rotate(-30 19 24)" fill="#5C4033"/><ellipse cx="61" cy="24" rx="6" ry="9" transform="rotate(30 61 24)" fill="#5C4033"/><circle cx="29" cy="42" r="2.8" fill="#1F1A17"/><circle cx="51" cy="42" r="2.8" fill="#1F1A17"/><ellipse cx="40" cy="52" rx="5.5" ry="4.5" fill="#2B2118"/></svg>',
    ),
  },
  {
    id: 'avatar-astronaut',
    label: 'Astronaut',
    url: svgToDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#6E57A5"/><path d="M10 80c3-16 14-24 30-24s27 8 30 24z" fill="#9ED7EE"/><rect x="29" y="65" width="22" height="10" rx="3" fill="#DCF2FB"/><circle cx="40" cy="36" r="22" fill="#DCF2FB"/><rect x="15" y="30" width="5" height="13" rx="2.5" fill="#9ED7EE"/><rect x="60" y="30" width="5" height="13" rx="2.5" fill="#9ED7EE"/><ellipse cx="40" cy="38" rx="15" ry="13" fill="#2A2628"/><path d="M29 31c4-3 10-4 16-3" fill="none" stroke="#4D484B" stroke-width="2.2" stroke-linecap="round"/></svg>',
    ),
  },
  {
    id: 'avatar-ninja',
    label: 'Ninja',
    url: svgToDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#E8B9A3"/><path d="M12 52l20 18-5 5L7 57z" fill="#71717A"/><path d="M14 80c4-16 13-24 26-24s22 8 26 24z" fill="#4B4B52"/><circle cx="40" cy="38" r="21" fill="#63636B"/><path d="M19 27c13-5 29-5 42 0v6c-13-4-29-4-42 0z" fill="#E86E34"/><path d="M58 31l10 20-5 2-8-18z" fill="#E86E34"/><rect x="25" y="34" width="30" height="12" rx="6" fill="#E8B9A3"/><ellipse cx="33" cy="40" rx="2.4" ry="3.2" fill="#2B2118"/><ellipse cx="47" cy="40" rx="2.4" ry="3.2" fill="#2B2118"/></svg>',
    ),
  },
];

export const COVER_THEMES: CoverTheme[] = [
  {
    id: 'canopy',
    label: 'Canopy Green',
    gradientClass: 'bg-gradient-to-r from-[#1d3311] via-[#345c1b] to-[#7fb23a]',
    swatchColor: '#568d28',
  },
  {
    id: 'obsidian',
    label: 'Obsidian Carbon',
    gradientClass: 'bg-gradient-to-r from-[#18181b] via-[#27272a] to-[#3f4d36]',
    swatchColor: '#27272a',
  },
  {
    id: 'sunset',
    label: 'Creator Sunset',
    gradientClass: 'bg-gradient-to-r from-[#4c1d95] via-[#be185d] to-[#f59e0b]',
    swatchColor: '#be185d',
  },
  {
    id: 'cobalt',
    label: 'Ocean Slate',
    gradientClass: 'bg-gradient-to-r from-[#0f172a] via-[#1d4ed8] to-[#06b6d4]',
    swatchColor: '#1d4ed8',
  },
];

export function resolveAvatarUrl(params: {
  backendAvatarUrl?: string | null;
  avatarPreset?: string | null;
  localAvatarDataUrl?: string | null;
}): string {
  if (params.localAvatarDataUrl) {
    return params.localAvatarDataUrl;
  }
  if (params.avatarPreset) {
    const preset = AVATAR_PRESETS.find((p) => p.id === params.avatarPreset);
    if (preset) return preset.url;
  }
  return params.backendAvatarUrl || '';
}

export function getCoverTheme(themeId?: string | null): CoverTheme {
  return COVER_THEMES.find((t) => t.id === themeId) || COVER_THEMES[0];
}
