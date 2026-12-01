interface LogoMarkProps {
  className?: string;
}

/** Logo Celengin: celengan putih dengan slot koin, di atas kotak brand. */
export function LogoMark({ className = "h-9 w-9" }: LogoMarkProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="Celengin">
      <rect width="32" height="32" rx="9" fill="var(--brand)" />
      <g fill="#fff">
        <rect x="5.1" y="11.5" width="18.6" height="11.5" rx="5.8" />
        <ellipse cx="23.4" cy="17" rx="4.1" ry="4.8" />
        <rect x="23.7" y="14.1" width="5.1" height="5.1" rx="1.8" />
        <rect x="9" y="10.1" width="8.6" height="1.9" rx="0.95" />
        <rect x="8.3" y="21.8" width="2.6" height="3.8" rx="1.1" />
        <rect x="16.6" y="21.8" width="2.6" height="3.8" rx="1.1" />
      </g>
      <g fill="var(--brand)">
        <circle cx="21.8" cy="14.7" r="0.85" />
        <circle cx="25.1" cy="15.9" r="0.5" />
        <circle cx="26.7" cy="15.9" r="0.5" />
        <rect x="11.4" y="7.6" width="3.6" height="3.1" rx="0.7" />
      </g>
      <rect x="12.1" y="8.4" width="2.2" height="1.9" rx="0.4" fill="#fff" />
    </svg>
  );
}

export function LogoLockup({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      {!compact && (
        <span className="text-[15px] font-bold tracking-tight">Celengin</span>
      )}
    </div>
  );
}
