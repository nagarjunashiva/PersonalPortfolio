import { useId } from 'react';

export function WindowsFolderIcon({ size = 56 }: { size?: number }) {
  const gradId = useId();
  const height = Math.round(size * 0.82);
  return (
    <svg width={size} height={height} viewBox="0 0 56 46" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <path
        d="M3 7 C3 4.8 4.8 3 7 3 H20.5 L25.5 8 H49 C51.2 8 53 9.8 53 12 V39 C53 41.2 51.2 43 49 43 H7 C4.8 43 3 41.2 3 39 Z"
        fill="#D99B16"
      />
      <rect x="6" y="10" width="44" height="6" rx="2" fill="#FEF3C7" opacity="0.72" />
      <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <rect x="3" y="13" width="50" height="30" rx="4" fill={`url(#${gradId})`} />
      <rect x="4" y="14" width="48" height="1.5" rx="0.75" fill="rgba(255,255,255,0.55)" />
    </svg>
  );
}

export function WindowsPcIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <rect x="4" y="6" width="32" height="22" rx="3" fill="#0EA5E9" stroke="#0284C7" strokeWidth="1.5" />
      <rect x="7" y="9" width="26" height="16" rx="1.5" fill="#0F172A" />
      <path d="M10 21 C15 14 23 18 30 11" stroke="#38BDF8" strokeWidth="2" fill="none" />
      <rect x="16" y="28" width="8" height="4" fill="#94A3B8" />
      <rect x="12" y="32" width="16" height="2.5" rx="1.2" fill="#64748B" />
    </svg>
  );
}

export function WindowsRecycleBinIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <path d="M10 12 L13 33 C13.2 34.2 14.2 35 15.4 35 H24.6 C25.8 35 26.8 34.2 27 33 L30 12 Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
      <rect x="8" y="9" width="24" height="3" rx="1.5" fill="#94A3B8" />
      <line x1="16" y1="16" x2="17" y2="30" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="20" y1="16" x2="20" y2="30" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="24" y1="16" x2="23" y2="30" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function WindowsNotepadIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <rect x="8" y="6" width="24" height="29" rx="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
      <rect x="8" y="6" width="24" height="7" rx="2" fill="#0284C7" />
      <line x1="13" y1="18" x2="27" y2="18" stroke="#0369A1" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="13" y1="23" x2="27" y2="23" stroke="#0369A1" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="13" y1="28" x2="22" y2="28" stroke="#0369A1" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function WindowsTerminalIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <rect x="5" y="7" width="30" height="26" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
      <rect x="5" y="7" width="30" height="6" rx="3" fill="#27272A" />
      <polyline points="11,18 16,22 11,26" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="19" y1="26" x2="27" y2="26" stroke="#E4E4E7" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function WindowsChromeIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <circle cx="20" cy="20" r="14" fill="#0EA5E9" />
      <path d="M20 6 A14 14 0 0 1 32.1 13 H20 Z" fill="#EF4444" />
      <path d="M32.1 13 A14 14 0 0 1 20 34 L26 23 Z" fill="#FACC15" />
      <path d="M20 34 A14 14 0 0 1 7.9 13 L14 23 Z" fill="#22C55E" />
      <circle cx="20" cy="20" r="6" fill="#FFFFFF" />
      <circle cx="20" cy="20" r="4.2" fill="#0284C7" />
    </svg>
  );
}

export function WindowsBreakerIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <rect x="5" y="7" width="30" height="26" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
      <rect x="9" y="12" width="10" height="4" rx="1" fill="#EF4444" />
      <rect x="21" y="12" width="10" height="4" rx="1" fill="#38BDF8" />
      <rect x="9" y="18" width="10" height="4" rx="1" fill="#F59E0B" />
      <circle cx="25" cy="22" r="2.2" fill="#FACC15" />
      <rect x="13" y="28" width="14" height="3" rx="1.5" fill="#38BDF8" />
    </svg>
  );
}

export function WindowsBooksIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <rect x="6" y="7" width="9" height="26" rx="2" fill="#0EA5E9" />
      <rect x="7.5" y="11" width="6" height="2" rx="1" fill="#E0F2FE" />
      <rect x="16.5" y="5" width="9" height="28" rx="2" fill="#FF4B2B" />
      <rect x="18" y="9" width="6" height="2" rx="1" fill="#FEE2E2" />
      <rect x="27" y="9" width="8" height="24" rx="2" fill="#F59E0B" transform="rotate(-6 31 21)" />
      <rect x="5" y="33" width="30" height="2.5" rx="1" fill="#64748B" />
    </svg>
  );
}
