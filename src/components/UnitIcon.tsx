import type { UnitId } from '../game/types';

interface UnitIconProps {
  unitId: UnitId;
  className?: string;
}

export function UnitIcon({ unitId, className = 'w-11 h-11' }: UnitIconProps) {
  switch (unitId) {
    case 'militia':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Wooden bat behind */}
          <g transform="rotate(24 44 36)">
            <rect x="42" y="10" width="9" height="32" rx="4.5" fill="#d97706" stroke="#181411" strokeWidth="3" />
          </g>
          {/* Body */}
          <rect x="18" y="38" width="26" height="22" rx="7" fill="#3b82f6" stroke="#181411" strokeWidth="3" />
          <rect x="19" y="37" width="24" height="6" rx="3" fill="#f59e0b" stroke="#181411" strokeWidth="2.4" />
          {/* Head */}
          <circle cx="30" cy="26" r="13" fill="#fde6c4" stroke="#181411" strokeWidth="3" />
          {/* Blue cap */}
          <path d="M17 24 A13 13 0 0 1 43 24 Z" fill="#1d4ed8" stroke="#181411" strokeWidth="3" />
          <rect x="9" y="21" width="21" height="5" rx="2.5" fill="#1e40af" stroke="#181411" strokeWidth="2.4" />
          {/* Eyes */}
          <circle cx="25" cy="29" r="2.2" fill="#181411" />
          <circle cx="33" cy="29" r="2" fill="#181411" />
        </svg>
      );

    case 'shield':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Shoulders */}
          <rect x="24" y="36" width="28" height="22" rx="8" fill="#065f46" stroke="#181411" strokeWidth="3" />
          {/* Helmet */}
          <circle cx="36" cy="25" r="12" fill="#f5d0a9" stroke="#181411" strokeWidth="3" />
          <path d="M23 25 A13 13 0 0 1 49 25 Z" fill="#10b981" stroke="#181411" strokeWidth="3" />
          <rect x="24" y="20" width="16" height="8" rx="2.5" fill="#bae6fd" stroke="#181411" strokeWidth="2.2" />
          {/* Big riot shield */}
          <rect x="10" y="16" width="20" height="42" rx="6" fill="#334155" stroke="#181411" strokeWidth="3" />
          <rect x="14" y="21" width="12" height="32" rx="3" fill="#10b981" />
          <rect x="13" y="24" width="14" height="8" rx="2" fill="#e0f2fe" stroke="#181411" strokeWidth="2" />
          <rect x="18" y="37" width="4" height="12" fill="#f8fafc" />
          <rect x="14" y="41" width="12" height="4" fill="#f8fafc" />
        </svg>
      );

    case 'sniper':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Red scarf tail */}
          <path d="M35 38 Q50 36 57 44 L51 50 Q42 44 33 44 Z" fill="#ef4444" stroke="#181411" strokeWidth="2.6" />
          {/* Body */}
          <rect x="20" y="38" width="25" height="22" rx="7" fill="#0284c7" stroke="#181411" strokeWidth="3" />
          {/* Head */}
          <circle cx="32" cy="25" r="13" fill="#fde6c4" stroke="#181411" strokeWidth="3" />
          <path d="M21 21 A12 12 0 0 1 44 22 Z" fill="#78350f" stroke="#181411" strokeWidth="2.8" />
          {/* Tactical visor */}
          <rect x="18" y="21" width="19" height="8" rx="4" fill="#38bdf8" stroke="#181411" strokeWidth="2.6" />
          {/* Rifle barrel */}
          <rect x="4" y="42" width="38" height="8" rx="3" fill="#334155" stroke="#181411" strokeWidth="2.8" />
          <rect x="16" y="36" width="14" height="6" rx="2" fill="#0f172a" stroke="#181411" strokeWidth="2.2" />
        </svg>
      );

    case 'flamer':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Fuel tank */}
          <rect x="40" y="30" width="14" height="26" rx="6" fill="#dc2626" stroke="#181411" strokeWidth="2.8" />
          {/* Body */}
          <rect x="18" y="38" width="26" height="22" rx="7" fill="#f97316" stroke="#181411" strokeWidth="3" />
          {/* Head */}
          <circle cx="30" cy="29" r="12" fill="#fde6c4" stroke="#181411" strokeWidth="3" />
          {/* Chef hat */}
          <circle cx="23" cy="14" r="6.5" fill="#f8fafc" stroke="#181411" strokeWidth="2.6" />
          <circle cx="31" cy="11" r="7.5" fill="#f8fafc" stroke="#181411" strokeWidth="2.6" />
          <circle cx="38" cy="14" r="6" fill="#f8fafc" stroke="#181411" strokeWidth="2.6" />
          <rect x="20" y="15" width="20" height="9" rx="3" fill="#f8fafc" stroke="#181411" strokeWidth="2.4" />
          {/* Sunglasses */}
          <rect x="19" y="25" width="15" height="6" rx="2" fill="#18181b" stroke="#181411" strokeWidth="2" />
          {/* Flame puff */}
          <circle cx="10" cy="43" r="8" fill="#fb923c" stroke="#181411" strokeWidth="2.2" />
          <circle cx="11" cy="43" r="4" fill="#fef08a" />
          <rect x="16" y="40" width="16" height="7" rx="3" fill="#475569" stroke="#181411" strokeWidth="2.4" />
        </svg>
      );

    case 'grenadier':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Body */}
          <rect x="18" y="38" width="28" height="22" rx="7" fill="#eab308" stroke="#181411" strokeWidth="3" />
          <line x1="20" y1="40" x2="43" y2="57" stroke="#3f3f46" strokeWidth="5" />
          {/* Head & Helmet */}
          <circle cx="31" cy="26" r="12.5" fill="#f5d0a9" stroke="#181411" strokeWidth="3" />
          <path d="M16 25 A15 15 0 0 1 46 25 Z" fill="#65a30d" stroke="#181411" strokeWidth="3" />
          <circle cx="25" cy="29" r="2.2" fill="#181411" />
          {/* Launcher tube */}
          <g transform="rotate(14 26 42)">
            <rect x="4" y="36" width="38" height="14" rx="5" fill="#334155" stroke="#181411" strokeWidth="2.8" />
            <rect x="3" y="35" width="7" height="16" rx="2.5" fill="#facc15" stroke="#181411" strokeWidth="2.2" />
          </g>
        </svg>
      );

    case 'mecha':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Rocket Hammer */}
          <g transform="rotate(-18 16 32)">
            <rect x="12" y="18" width="7" height="36" rx="3" fill="#334155" stroke="#181411" strokeWidth="2.6" />
            <rect x="4" y="6" width="24" height="16" rx="5" fill="#f59e0b" stroke="#181411" strokeWidth="2.8" />
            <rect x="3" y="8" width="6" height="12" rx="2" fill="#ef4444" stroke="#181411" strokeWidth="2.2" />
          </g>
          {/* Massive red chassis */}
          <rect x="20" y="28" width="34" height="30" rx="8" fill="#dc2626" stroke="#181411" strokeWidth="3.2" />
          <rect x="25" y="34" width="22" height="18" rx="4" fill="#f8fafc" stroke="#181411" strokeWidth="2.4" />
          <circle cx="35" cy="43" r="5" fill="#38bdf8" stroke="#181411" strokeWidth="2.4" />
          {/* Head dome */}
          <rect x="24" y="13" width="26" height="16" rx="6" fill="#b91c1c" stroke="#181411" strokeWidth="3" />
          <rect x="22" y="18" width="18" height="7" rx="3" fill="#fde047" stroke="#181411" strokeWidth="2.2" />
        </svg>
      );
  }
}
