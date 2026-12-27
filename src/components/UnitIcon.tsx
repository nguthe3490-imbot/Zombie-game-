import { memo } from 'react';
import type { EvolutionKey, UnitId } from '../game/types';

interface UnitIconProps {
  unitId: UnitId;
  evolution?: EvolutionKey;
  className?: string;
}

export const UnitIcon = memo(function UnitIcon({ unitId, evolution, className = 'w-11 h-11' }: UnitIconProps) {
  switch (unitId) {
    case 'militia': {
      const isIron = evolution === 'a';
      const isBaseball = evolution === 'b';
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Bat behind */}
          <g transform="rotate(24 44 36)">
            {isIron ? (
              <>
                <rect x="41" y="4" width="11" height="38" rx="4" fill="#94a3b8" stroke="#181411" strokeWidth="3" />
                <rect x="42" y="29" width="9" height="13" rx="2.5" fill="#f97316" stroke="#181411" strokeWidth="2.4" />
                <polygon points="41,10 35,12 41,15" fill="#e2e8f0" stroke="#181411" strokeWidth="1.8" />
                <polygon points="41,19 35,21 41,24" fill="#e2e8f0" stroke="#181411" strokeWidth="1.8" />
              </>
            ) : isBaseball ? (
              <>
                <rect x="42" y="7" width="10" height="35" rx="5" fill="#f8fafc" stroke="#181411" strokeWidth="3" />
                <rect x="42.5" y="13" width="9" height="5" fill="#dc2626" />
                <rect x="43" y="29" width="8" height="13" rx="2.5" fill="#dc2626" stroke="#181411" strokeWidth="2.2" />
              </>
            ) : (
              <rect x="42" y="10" width="9" height="32" rx="4.5" fill="#d97706" stroke="#181411" strokeWidth="3" />
            )}
          </g>
          {/* Baseball icon */}
          {isBaseball && (
            <g>
              <circle cx="13" cy="46" r="7" fill="#fef2f2" stroke="#181411" strokeWidth="2.5" />
              <path d="M9 42 Q12 46 9 50" fill="none" stroke="#dc2626" strokeWidth="1.6" />
              <path d="M17 42 Q14 46 17 50" fill="none" stroke="#dc2626" strokeWidth="1.6" />
            </g>
          )}
          {/* Body */}
          <rect
            x="18"
            y="38"
            width="26"
            height="22"
            rx="7"
            fill={isIron ? '#475569' : isBaseball ? '#fef2f2' : '#3b82f6'}
            stroke="#181411"
            strokeWidth="3"
          />
          <rect
            x="19"
            y="37"
            width="24"
            height="6"
            rx="3"
            fill={isIron ? '#f97316' : isBaseball ? '#ef4444' : '#f59e0b'}
            stroke="#181411"
            strokeWidth="2.4"
          />
          {/* Head */}
          <circle cx="30" cy="26" r="13" fill="#fde6c4" stroke="#181411" strokeWidth="3" />
          {/* Cap */}
          <path
            d="M17 24 A13 13 0 0 1 43 24 Z"
            fill={isIron ? '#334155' : isBaseball ? '#dc2626' : '#1d4ed8'}
            stroke="#181411"
            strokeWidth="3"
          />
          <rect
            x="9"
            y="21"
            width="21"
            height="5"
            rx="2.5"
            fill={isIron ? '#f97316' : isBaseball ? '#991b1b' : '#1e40af'}
            stroke="#181411"
            strokeWidth="2.4"
          />
          {/* Eyes */}
          <circle cx="25" cy="29" r="2.2" fill="#181411" />
          <circle cx="33" cy="29" r="2" fill="#181411" />
        </svg>
      );
    }

    case 'shield': {
      const isProtect = evolution === 'a';
      const isAssault = evolution === 'b';
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Shoulders */}
          <rect
            x="24"
            y="36"
            width="28"
            height="22"
            rx="8"
            fill={isProtect ? '#15803d' : isAssault ? '#0284c7' : '#065f46'}
            stroke="#181411"
            strokeWidth="3"
          />
          {/* Helmet */}
          <circle cx="36" cy="25" r="12" fill="#f5d0a9" stroke="#181411" strokeWidth="3" />
          <path
            d="M23 25 A13 13 0 0 1 49 25 Z"
            fill={isProtect ? '#22c55e' : isAssault ? '#0ea5e9' : '#10b981'}
            stroke="#181411"
            strokeWidth="3"
          />
          <rect
            x="24"
            y="20"
            width="16"
            height="8"
            rx="2.5"
            fill={isAssault ? '#fef08a' : '#bae6fd'}
            stroke="#181411"
            strokeWidth="2.2"
          />
          {/* Shield */}
          <rect
            x="10"
            y="16"
            width="20"
            height="42"
            rx="6"
            fill={isProtect ? '#facc15' : '#334155'}
            stroke="#181411"
            strokeWidth="3"
          />
          <rect
            x="14"
            y="21"
            width="12"
            height="32"
            rx="3"
            fill={isProtect ? '#22c55e' : isAssault ? '#0ea5e9' : '#10b981'}
          />
          {isAssault ? (
            <>
              <polygon points="4,35 12,26 12,44" fill="#38bdf8" stroke="#181411" strokeWidth="2.2" />
              <polyline points="22,36 16,42 22,48" fill="none" stroke="#fef08a" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <>
              <rect x="13" y="24" width="14" height="8" rx="2" fill="#e0f2fe" stroke="#181411" strokeWidth="2" />
              <rect x="18" y="37" width="4" height="12" fill={isProtect ? '#fef9c3' : '#f8fafc'} />
              <rect x="14" y="41" width="12" height="4" fill={isProtect ? '#fef9c3' : '#f8fafc'} />
            </>
          )}
        </svg>
      );
    }

    case 'sniper': {
      const isRail = evolution === 'a';
      const isMedic = evolution === 'b';
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M35 38 Q50 36 57 44 L51 50 Q42 44 33 44 Z"
            fill={isRail ? '#38bdf8' : isMedic ? '#facc15' : '#ef4444'}
            stroke="#181411"
            strokeWidth="2.6"
          />
          <rect
            x="20"
            y="38"
            width="25"
            height="22"
            rx="7"
            fill={isRail ? '#1d4ed8' : isMedic ? '#f8fafc' : '#0284c7'}
            stroke="#181411"
            strokeWidth="3"
          />
          {isMedic && (
            <>
              <rect x="30" y="45" width="4" height="10" fill="#ef4444" />
              <rect x="27" y="48" width="10" height="4" fill="#ef4444" />
            </>
          )}
          <circle cx="32" cy="25" r="13" fill="#fde6c4" stroke="#181411" strokeWidth="3" />
          <path
            d="M21 21 A12 12 0 0 1 44 22 Z"
            fill={isRail ? '#1e293b' : isMedic ? '#b45309' : '#78350f'}
            stroke="#181411"
            strokeWidth="2.8"
          />
          <rect
            x="18"
            y="21"
            width="19"
            height="8"
            rx="4"
            fill={isMedic ? '#facc15' : '#38bdf8'}
            stroke="#181411"
            strokeWidth="2.6"
          />
          <rect
            x={isRail ? 2 : 4}
            y="42"
            width={isRail ? 40 : 38}
            height="8"
            rx="3"
            fill={isRail ? '#1e293b' : isMedic ? '#facc15' : '#334155'}
            stroke="#181411"
            strokeWidth="2.8"
          />
          {isRail && <rect x="5" y="44.5" width="24" height="3" fill="#38bdf8" />}
          <rect
            x="16"
            y="36"
            width="14"
            height="6"
            rx="2"
            fill={isRail ? '#0284c7' : '#0f172a'}
            stroke="#181411"
            strokeWidth="2.2"
          />
        </svg>
      );
    }

    case 'flamer': {
      const isBurn = evolution === 'a';
      const isOrb = evolution === 'b';
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect
            x={isBurn ? 38 : 40}
            y="30"
            width={isBurn ? 17 : 14}
            height="26"
            rx="6"
            fill={isOrb ? '#991b1b' : '#dc2626'}
            stroke="#181411"
            strokeWidth="2.8"
          />
          <rect
            x="18"
            y="38"
            width="26"
            height="22"
            rx="7"
            fill={isOrb ? '#dc2626' : isBurn ? '#ea580c' : '#f97316'}
            stroke="#181411"
            strokeWidth="3"
          />
          <circle cx="30" cy="29" r="12" fill="#fde6c4" stroke="#181411" strokeWidth="3" />
          <circle cx="23" cy="14" r="6.5" fill={isOrb ? '#fee2e2' : '#f8fafc'} stroke="#181411" strokeWidth="2.6" />
          <circle cx="31" cy="11" r="7.5" fill={isOrb ? '#fee2e2' : '#f8fafc'} stroke="#181411" strokeWidth="2.6" />
          <circle cx="38" cy="14" r="6" fill={isOrb ? '#fee2e2' : '#f8fafc'} stroke="#181411" strokeWidth="2.6" />
          <rect x="20" y="15" width="20" height="9" rx="3" fill={isOrb ? '#fef2f2' : '#f8fafc'} stroke="#181411" strokeWidth="2.4" />
          {isOrb && <circle cx="31" cy="11" r="4" fill="#f97316" />}
          <rect
            x="19"
            y="25"
            width="15"
            height="6"
            rx="2"
            fill={isBurn ? '#fb923c' : '#18181b'}
            stroke="#181411"
            strokeWidth="2"
          />
          <circle
            cx="10"
            cy="43"
            r={isOrb ? 10 : 8}
            fill={isOrb ? '#ef4444' : '#fb923c'}
            stroke="#181411"
            strokeWidth="2.2"
          />
          <circle cx="11" cy="43" r="4.5" fill="#fef08a" />
          <rect
            x="16"
            y={isOrb ? 38 : 40}
            width="16"
            height={isOrb ? 11 : 7}
            rx="3"
            fill={isOrb ? '#7f1d1d' : '#475569'}
            stroke="#181411"
            strokeWidth="2.4"
          />
        </svg>
      );
    }

    case 'grenadier': {
      const isFirework = evolution === 'a';
      const isBarrage = evolution === 'b';
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect
            x="18"
            y="38"
            width="28"
            height="22"
            rx="7"
            fill={isFirework ? '#db2777' : isBarrage ? '#ca8a04' : '#eab308'}
            stroke="#181411"
            strokeWidth="3"
          />
          <line x1="20" y1="40" x2="43" y2="57" stroke={isFirework ? '#fde047' : '#3f3f46'} strokeWidth="5" />
          <circle cx="31" cy="26" r="12.5" fill="#f5d0a9" stroke="#181411" strokeWidth="3" />
          <path
            d="M16 25 A15 15 0 0 1 46 25 Z"
            fill={isFirework ? '#1e3a8a' : isBarrage ? '#475569' : '#65a30d'}
            stroke="#181411"
            strokeWidth="3"
          />
          {isFirework && <circle cx="31" cy="18" r="3.5" fill="#fde047" />}
          <circle cx="25" cy="29" r="2.2" fill="#181411" />
          <g transform="rotate(14 26 42)">
            <rect
              x="4"
              y="36"
              width="38"
              height="14"
              rx="5"
              fill={isFirework ? '#f472b6' : isBarrage ? '#ef4444' : '#334155'}
              stroke="#181411"
              strokeWidth="2.8"
            />
            <rect x="3" y="35" width="7" height="16" rx="2.5" fill="#facc15" stroke="#181411" strokeWidth="2.2" />
          </g>
        </svg>
      );
    }

    case 'mecha': {
      const isZaku = evolution === 'a';
      const isRx78 = evolution === 'b';
      if (isZaku) {
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Zaku II Bazooka */}
            <rect x="3" y="34" width="32" height="11" rx="4" fill="#334155" stroke="#181411" strokeWidth="2.8" />
            <rect x="2" y="32" width="7" height="15" rx="2" fill="#f97316" stroke="#181411" strokeWidth="2.2" />
            {/* Spiked shoulder shield */}
            <rect x="44" y="22" width="16" height="18" rx="5" fill="#4d7c0f" stroke="#181411" strokeWidth="2.6" />
            <polygon points="48,22 52,13 56,22" fill="#e5e7eb" stroke="#181411" strokeWidth="2" />
            {/* Green body */}
            <rect x="20" y="28" width="34" height="30" rx="8" fill="#65a30d" stroke="#181411" strokeWidth="3.2" />
            <rect x="25" y="34" width="22" height="18" rx="4" fill="#1f2937" stroke="#181411" strokeWidth="2.4" />
            {/* Round Zaku head with pink mono-eye */}
            <rect x="22" y="11" width="28" height="19" rx="9" fill="#65a30d" stroke="#181411" strokeWidth="3" />
            <rect x="20" y="17" width="22" height="8" rx="4" fill="#09090b" stroke="#181411" strokeWidth="2" />
            <circle cx="29" cy="21" r="3.6" fill="#f43f5e" />
            <circle cx="28" cy="20" r="1.3" fill="#fecdd3" />
          </svg>
        );
      }
      if (isRx78) {
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            {/* Pink Beam Saber */}
            <rect x="8" y="4" width="5" height="34" rx="2.5" fill="#f472b6" stroke="#fdf2f8" strokeWidth="1.6" />
            {/* Tricolor shield */}
            <rect x="46" y="24" width="14" height="30" rx="4" fill="#dc2626" stroke="#181411" strokeWidth="2.6" />
            <rect x="49" y="28" width="8" height="22" rx="2" fill="#f8fafc" />
            <rect x="52" y="34" width="2" height="10" fill="#facc15" />
            {/* Blue/red torso with yellow vents */}
            <rect x="20" y="28" width="30" height="22" rx="6" fill="#2563eb" stroke="#181411" strokeWidth="3" />
            <rect x="20" y="48" width="30" height="10" rx="3" fill="#dc2626" stroke="#181411" strokeWidth="2.6" />
            <rect x="23" y="34" width="9" height="6" rx="1.5" fill="#facc15" stroke="#181411" strokeWidth="1.6" />
            <rect x="37" y="34" width="9" height="6" rx="1.5" fill="#facc15" stroke="#181411" strokeWidth="1.6" />
            {/* White head + golden V-fin */}
            <rect x="23" y="13" width="24" height="16" rx="5" fill="#f8fafc" stroke="#181411" strokeWidth="2.8" />
            <rect x="23" y="20" width="16" height="5" rx="2" fill="#fde047" stroke="#181411" strokeWidth="1.8" />
            <polygon points="35,16 17,6 30,20 51,6" fill="#facc15" stroke="#181411" strokeWidth="2" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <g transform="rotate(-18 16 32)">
            <rect x="12" y="18" width="7" height="36" rx="3" fill="#334155" stroke="#181411" strokeWidth="2.6" />
            <rect x="4" y="6" width="24" height="16" rx="5" fill="#f59e0b" stroke="#181411" strokeWidth="2.8" />
            <rect x="3" y="8" width="6" height="12" rx="2" fill="#ef4444" stroke="#181411" strokeWidth="2.2" />
          </g>
          <rect x="20" y="28" width="34" height="30" rx="8" fill="#dc2626" stroke="#181411" strokeWidth="3.2" />
          <rect x="25" y="34" width="22" height="18" rx="4" fill="#f8fafc" stroke="#181411" strokeWidth="2.4" />
          <circle cx="35" cy="43" r="5" fill="#38bdf8" stroke="#181411" strokeWidth="2.4" />
          <rect x="24" y="13" width="26" height="16" rx="6" fill="#b91c1c" stroke="#181411" strokeWidth="3" />
          <rect x="22" y="18" width="18" height="7" rx="3" fill="#fde047" stroke="#181411" strokeWidth="2.2" />
        </svg>
      );
    }
  }
});
