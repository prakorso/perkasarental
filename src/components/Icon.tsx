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
