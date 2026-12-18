function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEMO_THUMBNAILS = {
  launch: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
      <rect width="480" height="320" fill="#1B1B1B"/>
      <circle cx="360" cy="90" r="64" fill="none" stroke="#7FB23A" stroke-width="4"/>
      <circle cx="360" cy="90" r="32" fill="#7FB23A"/>
      <rect x="36" y="48" width="180" height="16" rx="8" fill="#F4F1E9"/>
      <rect x="36" y="80" width="130" height="12" rx="6" fill="#F4F1E9" opacity="0.55"/>
      <rect x="36" y="190" width="408" height="84" rx="12" fill="none" stroke="#F4F1E9" stroke-opacity="0.3" stroke-width="2"/>
      <rect x="56" y="216" width="140" height="14" rx="7" fill="#7FB23A"/>
      <rect x="56" y="242" width="260" height="10" rx="5" fill="#F4F1E9" opacity="0.65"/>
    </svg>
  `),
  workflow: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
      <rect width="480" height="320" fill="#F4F1E9"/>
      <rect x="28" y="28" width="424" height="264" rx="18" fill="none" stroke="#1B1B1B" stroke-width="3"/>
      <rect x="56" y="64" width="104" height="104" rx="16" fill="#1B1B1B"/>
      <circle cx="108" cy="116" r="22" fill="#7FB23A"/>
      <rect x="188" y="64" width="104" height="104" rx="16" fill="#7FB23A"/>
      <rect x="216" y="102" width="48" height="28" rx="6" fill="#1B1B1B"/>
      <rect x="320" y="64" width="104" height="104" rx="16" fill="none" stroke="#1B1B1B" stroke-width="3"/>
      <rect x="348" y="102" width="48" height="28" rx="6" fill="#1B1B1B"/>
      <rect x="56" y="202" width="240" height="16" rx="8" fill="#1B1B1B"/>
      <rect x="56" y="232" width="320" height="12" rx="6" fill="#1B1B1B" opacity="0.45"/>
    </svg>
  `),
  analytics: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
      <rect width="480" height="320" fill="#1B1B1B"/>
      <rect x="36" y="36" width="408" height="248" rx="16" fill="none" stroke="#F4F1E9" stroke-opacity="0.25" stroke-width="2"/>
      <rect x="74" y="170" width="44" height="82" rx="6" fill="#F4F1E9" opacity="0.35"/>
      <rect x="142" y="138" width="44" height="114" rx="6" fill="#F4F1E9" opacity="0.6"/>
      <rect x="210" y="110" width="44" height="142" rx="6" fill="#7FB23A"/>
      <rect x="278" y="88" width="44" height="164" rx="6" fill="#F4F1E9"/>
      <rect x="346" y="68" width="44" height="184" rx="6" fill="#7FB23A"/>
      <circle cx="96" cy="74" r="14" fill="#7FB23A"/>
      <rect x="122" y="66" width="120" height="16" rx="8" fill="#F4F1E9"/>
    </svg>
  `),
  videoReel: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
      <rect width="480" height="320" fill="#1B1B1B"/>
      <circle cx="240" cy="144" r="56" fill="#7FB23A"/>
      <polygon points="226,120 226,168 268,144" fill="#1B1B1B"/>
      <rect x="64" y="242" width="352" height="10" rx="5" fill="#F4F1E9" opacity="0.3"/>
      <rect x="64" y="242" width="210" height="10" rx="5" fill="#7FB23A"/>
      <rect x="36" y="32" width="90" height="24" rx="12" fill="#F4F1E9"/>
    </svg>
  `),
};
