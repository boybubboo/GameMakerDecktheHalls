import React from 'react';

export interface DrawnIconProps {
  size?: number;
  className?: string;
  accent?: string;
}

/** Studio pine-and-sparkle badge icon */
export const DrawnStudioBadgeIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M12 3L6.5 11H10L5.5 17H18.5L14 11H17.5L12 3Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12 17V21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M8.5 21H15.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Major Tab: World (mountain island + rising sun) */
export const DrawnWorldIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <circle cx="17.5" cy="6.5" r="2.5" stroke="currentColor" strokeWidth="1.9" />
    <path
      d="M3 18.5L8.5 9.5L13 15.5L15.8 12.2L21 18.5H3Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M2.5 21C6 19.8 9.5 19.8 12 20.6C14.8 21.4 18 21.2 21.5 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Major Tab: Cast (friendly characters) */
export const DrawnCastIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <circle cx="9.5" cy="8" r="3.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" />
    <path d="M3.5 19.5C3.5 16.2 6.2 14 9.5 14C12.8 14 15.5 16.2 15.5 19.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="17" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M16 14.5C18.5 14.8 20.5 16.6 20.5 19.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Major Tab: Motion (sparkling movement / star trail) */
export const DrawnMotionIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M14 4L15.6 8.4L20 10L15.6 11.6L14 16L12.4 11.6L8 10L12.4 8.4L14 4Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M4 13H8M3 17H10M6 20H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Major Tab: Logic (lightning / puzzle rule spark) */
export const DrawnLogicIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M13 3L5.5 13.5H12L11 21L18.5 10.5H12L13 3Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Major Tab: Audio (cheerful music note) */
export const DrawnAudioIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path d="M10 17V6L19 4.5V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="7.5" cy="17.5" r="2.8" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
    <circle cx="16.5" cy="15.5" r="2.8" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
  </svg>
);

/** Major Tab: Interface (game HUD / heart + bar) */
export const DrawnInterfaceIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <rect x="3" y="4.5" width="18" height="15" rx="3.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="2" />
    <path d="M7.5 10.2C7.5 9.2 8.3 8.5 9.2 8.5C9.8 8.5 10.3 8.8 10.6 9.3C10.9 8.8 11.4 8.5 12 8.5C12.9 8.5 13.7 9.2 13.7 10.2C13.7 11.8 10.6 13.7 10.6 13.7C10.6 13.7 7.5 11.8 7.5 10.2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M7.5 16H16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Play Rocket / Game CTA icon */
export const DrawnRocketPlayIcon: React.FC<DrawnIconProps> = ({
  size = 18,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M7 5.2L19 12L7 18.8V5.2Z"
      fill="currentColor"
      fillOpacity="0.25"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

/** World Map Tool: Paint Land (paintbrush + golden island) */
export const DrawnPaintLandIcon: React.FC<DrawnIconProps> = ({
  size = 26,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M4 21.5C6.5 16.2 11.5 15.2 15.8 16.5C19.5 17.6 22 18.4 24 21.5C19.5 23.2 9.5 23.2 4 21.5Z"
      fill="#F3C454"
      fillOpacity="0.85"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19.8 4.6L23.4 8.2L14.5 17.1L10.3 17.7L10.9 13.5L19.8 4.6Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path d="M17.2 7.2L20.8 10.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** World Map Tool: Ocean Eraser (waves + eraser) */
export const DrawnOceanEraseIcon: React.FC<DrawnIconProps> = ({
  size = 26,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M3.5 17.5C6 15.2 8.5 15.2 10.8 17.5C13 19.7 15.3 19.7 17.5 17.5C19.8 15.2 22.2 15.2 24.5 17.5"
      stroke="#38BDF8"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
    <path
      d="M5 22C7.3 20 9.6 20 11.8 22C14 24 16.2 24 18.4 22C20.6 20 22.8 20 24.5 21.6"
      stroke="#38BDF8"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M13 5.5L19.5 12L15.2 15.5L9.5 15.5L7.5 11.5L13 5.5Z"
      fill="#F87171"
      fillOpacity="0.35"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
  </svg>
);

/** World Map Tool: Pick / Select Land (friendly pointing hand) */
export const DrawnPickHandIcon: React.FC<DrawnIconProps> = ({
  size = 26,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M12.5 5.5C12.5 4.4 13.4 3.5 14.5 3.5C15.6 3.5 16.5 4.4 16.5 5.5V12.5H18C19.1 12.5 20 13.4 20 14.5V15.5C21.1 15.5 22 16.4 22 17.5V19C22 22.3 19.3 24.5 15.8 24.5H12.8C10.2 24.5 8 22.9 7 20.5L4.8 15.4C4.3 14.3 4.8 13.1 5.9 12.6C6.9 12.2 8.1 12.6 8.6 13.6L10.5 16.8V5.5Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** World Map Tool: Color Land (flag on island hill) */
export const DrawnFlagLandIcon: React.FC<DrawnIconProps> = ({
  size = 26,
  className = '',
  accent = '#2BB673',
}) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M4.5 22.5C7.2 18.2 10.8 17 14 17C17.2 17 20.8 18.2 23.5 22.5H4.5Z"
      fill="#F3C454"
      fillOpacity="0.65"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M13 17V5.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <path
      d="M13 5.5L22.5 8.5L13 12.2V5.5Z"
      fill={accent}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

/** World Map Tool: Clear Land Tint (broom / sparkle clear) */
export const DrawnClearTintIcon: React.FC<DrawnIconProps> = ({
  size = 26,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path d="M17.5 4.5L13.5 12" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    <path
      d="M9.5 12.5L17.5 14.5L15.5 22.5C12.5 22.8 9.2 21.8 6.5 19.5L9.5 12.5Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path d="M21 7.5L21.7 9.3L23.5 10L21.7 10.7L21 12.5L20.3 10.7L18.5 10L20.3 9.3L21 7.5Z" fill="currentColor" />
  </svg>
);

/** World Map Tool: Add New Island */
export const DrawnAddIslandIcon: React.FC<DrawnIconProps> = ({
  size = 26,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M4 21.5C6.8 17.4 10.4 16.5 14 16.5C17.6 16.5 21.2 17.4 24 21.5H4Z"
      fill="#2BB673"
      fillOpacity="0.35"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <circle cx="14" cy="9.5" r="5" fill="#2BB673" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.9" />
    <path d="M14 7V12M11.5 9.5H16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** 2D Treasure Map Icon */
export const DrawnMap2DIcon: React.FC<DrawnIconProps> = ({
  size = 18,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M3.5 6L9 3.8L15 6.2L20.5 4V18L15 20.2L9 17.8L3.5 20V6Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M9 4V17.8M15 6.2V20" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

/** 3D Cube View Icon */
export const DrawnCube3DIcon: React.FC<DrawnIconProps> = ({
  size = 18,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M12 12L20 7.5M12 12L4 7.5M12 12V21" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

/** Fog Cloud Icon */
export const DrawnFogCloudIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M6.5 15.5H17.5C19.4 15.5 21 14 21 12.1C21 10.3 19.6 8.8 17.8 8.7C17.1 6.3 14.9 4.5 12.2 4.5C9.1 4.5 6.6 6.8 6.3 9.8C4.4 10.1 3 11.7 3 13.6C3 14.7 4.6 15.5 6.5 15.5Z"
      fill="currentColor"
      fillOpacity="0.15"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path d="M5 19H14M16.5 19H19.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

/** Save Stone / Plinth Icon */
export const DrawnSavePlinthIcon: React.FC<DrawnIconProps> = ({
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M8.5 5.5L12 3L15.5 5.5L16.5 17H7.5L8.5 5.5Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <rect x="5" y="17" width="14" height="3.5" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.9" />
    <circle cx="12" cy="10" r="1.7" fill="currentColor" />
  </svg>
);

/** Lightbulb Tip Icon */
export const DrawnLightbulbIcon: React.FC<DrawnIconProps> = ({
  size = 18,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M9 17.5H15M9.5 20.5H14.5M12 3.5C8.7 3.5 6 6.1 6 9.3C6 11.4 7.1 13.2 8.8 14.2C9.2 14.5 9.5 15 9.5 15.6V17.5H14.5V15.6C14.5 15 14.8 14.5 15.2 14.2C16.9 13.2 18 11.4 18 9.3C18 6.1 15.3 3.5 12 3.5Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const EMBOSSED_TAB_BASE =
  'border-[3px] transition-all active:translate-y-[1px]';

export const EMBOSSED_TAB_YELLOW =
  'bg-[#F3C454] hover:bg-[#F7CF6A] border-[#2F503B] text-[#171C18] uppercase font-black tracking-wide shadow-[inset_0_2px_0_rgba(255,255,255,0.72),inset_0_-3px_0_rgba(168,112,12,0.45),0_4px_0_rgba(10,20,14,0.5)]';

export const EMBOSSED_TAB_DARK =
  'bg-[#F1F7EF] dark:bg-[#243C2E] hover:bg-[#F8FCF7] dark:hover:bg-[#2D4A39] border-[#365B43] text-slate-900 dark:text-[#EFE9DB] font-extrabold shadow-[inset_0_2px_0_rgba(255,255,255,0.28),inset_0_-3px_0_rgba(0,0,0,0.34),0_4px_0_rgba(10,20,14,0.48)]';

export const EMBOSSED_TAB_DARKER =
  'bg-[#E4EFE2] dark:bg-[#17291E] hover:bg-[#EDF4EB] dark:hover:bg-[#1E3527] border-[#365B43] text-slate-900 dark:text-[#EFE9DB] font-extrabold shadow-[inset_0_2px_0_rgba(255,255,255,0.2),inset_0_-3px_0_rgba(0,0,0,0.42),0_4px_0_rgba(10,20,14,0.5)]';

export const EMBOSSED_TAB_GREEN =
  'bg-[#2BB673] hover:bg-[#23A064] border-[#264733] text-white font-black shadow-[inset_0_2px_0_rgba(255,255,255,0.4),inset_0_-3px_0_rgba(15,82,48,0.45),0_4px_0_rgba(10,20,14,0.5)]';

export const EMBOSSED_PANEL_CLASS =
  'bg-[#E6F0E4] dark:bg-[#15251B] border-[3px] border-[#365B43] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_5px_0_rgba(10,20,14,0.45)]';
