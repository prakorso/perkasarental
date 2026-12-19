import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="M8 14.5h3" /></>,
  zap: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />,
  shield: <><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6L12 3z" /><path d="m8.8 12 2.3 2.3 4.2-4.6" /></>,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></>,
  car: <><path d="M5 16V11l1.8-4.2A2 2 0 0 1 8.6 5.600h6.800a2 2 0 0 1 1.800 1.200L19 11v5" /><rect x="3.500" y="11" width="17" height="6" rx="2" /><circle cx="7.500" cy="14" r=".6" /><circle cx="16.500" cy="14" r=".6" /><path d="M6.500 17v2M17.500 17v2" /></>,
  chat: <><path d="M4 20l1.200-4A8.500 8.500 0 1 1 8.200 19L4 20z" /><path d="M9 9.500c.2 2.300 2.300 4.400 5 5l1.200-1.300-1.800-1-.8.700c-.8-.3-1.800-1.200-2.100-2.100l.7-.8-1-1.800L9 9.500z" /></>,
  key: <><circle cx="8" cy="15.500" r="4" /><path d="m11 12.500 8.500-8.500M16 7.500l2.500 2.500M14 9.500l2 2" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.500M12 7.600v.1" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  instagram: <><rect x="3.500" y="3.500" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17" cy="7" r=".8" fill="currentColor" /></>,
  tiktok: <path d="M14 3v11.500a3.500 3.500 0 1 1-3.500-3.500M14 3c.3 2.600 2 4.300 4.500 4.500" />,
  website: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.200 3 14.800 0 18M12 3c-3 3.200-3 14.800 0 18" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7.500 8 6 8-6" /></>,
  pin: <><path d="M12 21s6.500-5.700 6.500-11A6.500 6.500 0 0 0 5.500 10c0 5.300 6.500 11 6.500 11z" /><circle cx="12" cy="10" r="2.300" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  wrench: <path d="M14.500 6.500a4 4 0 0 0 4.800 5l-1.500-1.500-2.300.3-.3-2.300L17 6.500a4 4 0 0 0-2.500 0zM14 12 5 21l-2-2 9-9" />,
  reply: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.500 2" /></>,
  lock: <><rect x="5" y="10.500" width="14" height="10" rx="3" /><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.500v2" /></>,
  home: <><path d="M4 11 12 4l8 7" /><path d="M6 10v10h12V10M10 20v-6h4v6" /></>,
  inbox: <><path d="M4 13 6.500 5h11L20 13v6H4v-6z" /><path d="M4 13h4.500a3.500 3.500 0 0 0 7 0H20" /></>,
  boxes: <><path d="M12 3 4 7v10l8 4 8-4V7l-8-4z" /><path d="m4 7 8 4 8-4M12 11v10" /></>,
  users: <><circle cx="9" cy="8" r="3.200" /><path d="M3 20c.5-3.300 3-5 6-5s5.500 1.700 6 5" /><circle cx="17" cy="9" r="2.500" /><path d="M17 14.500c2.300.2 3.700 1.600 4 4.500" /></>,
  clipboard: <><rect x="5" y="4" width="14" height="17" rx="2.500" /><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6" /></>,
  receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" /><path d="M9 8h6M9 12h6" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M3 10h18M16 15h2" /><path d="M6 6l9-3v3" /></>,
  chart: <><path d="M4 20V4M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></>,
  tag: <><path d="M3 12V4h8l10 10-8 8L3 12z" /><circle cx="7.500" cy="8.500" r="1.200" /></>,
  bell: <><path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15L6 17z" /><path d="M10 21h4" /></>,
  search: <><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="m13.500 6.500 4 4" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.800" /><path d="m4 18 5-5 4 4 3-3 4 4" /></>,
  file: <><path d="M6 3h8l5 5v13H6V3z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  trend: <path d="m3 17 6-6 4 4 8-8M15 7h6v6" />,
  logout: <><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" /></>,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  filter: <path d="M4 5h16l-6 8v6l-4-2v-4L4 5z" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  more: <><circle cx="12" cy="5" r="1.200" fill="currentColor" /><circle cx="12" cy="12" r="1.200" fill="currentColor" /><circle cx="12" cy="19" r="1.200" fill="currentColor" /></>,
  eye: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="3" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 24, stroke = 1.7 }: { name: IconName; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}
