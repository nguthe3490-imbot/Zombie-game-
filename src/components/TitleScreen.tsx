import { Play, Shield, Star, Volume2, VolumeX, Wrench } from 'lucide-react';
import { STAGES } from '../game/data';
import type { SaveData, StageId } from '../game/types';

interface TitleScreenProps {
  selectedStageId: StageId;
  save: SaveData;
  onSelectStage: (stageId: StageId) => void;
  onStart: () => void;
  onOpenUpgrades: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  selectedStageId,
  save,
  onSelectStage,
  onStart,
  onOpenUpgrades,
  onToggleMute,
}: TitleScreenProps) {
  const activeStage = STAGES.find((s) => s.id === selectedStageId) ?? STAGES[0];
  const activeChapter = activeStage.chapter;
  const chapterStages = STAGES.filter((s) => s.chapter === activeChapter);
  const ch1Cleared = STAGES.filter((s) => s.chapter === 1 && save.clearedStages.includes(s.id)).length;
  const ch2Cleared = STAGES.filter((s) => s.chapter === 2 && save.clearedStages.includes(s.id)).length;
  const ch3Cleared = STAGES.filter((s) => s.chapter === 3 && save.clearedStages.includes(s.id)).length;

  const switchChapter = (chapter: 1 | 2 | 3) => {
    const first = STAGES.find((s) => s.chapter === chapter);
    if (first && first.chapter !== activeChapter) {
      onSelectStage(first.id);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#2b2117]">
      {/* Illustrated Key Art Backdrop */}
      <img
        src="/src/assets/images/title_backdrop_1798339773806.jpg"
        alt="Pháo đài phòng thủ ngăn chặn đàn thây ma lúc hoàng hôn"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Measured contrast scrim strictly on left/bottom for legible typography while leaving right fortress clear */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(108deg, rgba(24,18,12,0.72) 0%, rgba(24,18,12,0.42) 38%, rgba(24,18,12,0.08) 68%, rgba(24,18,12,0.18) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36"
        style={{
          background: 'linear-gradient(to top, rgba(20,16,12,0.82) 0%, rgba(20,16,12,0.32) 60%, transparent 100%)',
        }}
      />

      {/* Top right minimal utility strip: coins + mute */}
      <div className="absolute right-3.5 top-3.5 z-20 flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-lg border-2 border-[#181411] bg-[#2a221b]/90 px-2.5 py-1.5 text-xs font-bold text-[#fde047] comic-shadow tabular-nums">
          <Star className="h-3.5 w-3.5 fill-[#facc15] text-[#facc15]" aria-hidden="true" />
          <span>{save.coins} xu</span>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={save.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 border-[#181411] bg-[#2a221b]/90 text-[#fdf6e9] transition-transform hover:scale-105 active:translate-y-0.5 comic-shadow"
        >
          {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Main Left-Aligned Title Lockup & Controls over calm upper-left golden sky */}
      <div className="relative z-10 flex h-full flex-col justify-between overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="max-w-xl pt-1">
          {/* Bespoke inline SVG Comic Title Lockup */}
          <svg
            viewBox="0 0 560 150"
            className="h-auto w-full max-w-[280px] drop-shadow-[0_5px_0_rgba(24,20,17,0.95)] sm:max-w-[340px] lg:max-w-[380px]"
            role="img"
            aria-label="Chiến Tuyến Xác Sống"
          >
            <defs>
              <linearGradient id="titleGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="titleGreen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d9f99d" />
                <stop offset="60%" stopColor="#84cc16" />
                <stop offset="100%" stopColor="#4d7c0f" />
              </linearGradient>
            </defs>

            {/* Crossed emblem mark */}
            <g transform="translate(8, 12)">
              <rect x="0" y="0" width="6" height="122" rx="3" fill="#f59e0b" stroke="#181411" strokeWidth="2.5" />
            </g>

            <text
              x="28"
              y="68"
              fontFamily="'Barlow Condensed', 'Be Vietnam Pro', sans-serif"
              fontWeight="800"
              fontSize="66"
              letterSpacing="1"
              fill="url(#titleGold)"
              stroke="#181411"
              strokeWidth="10"
              paintOrder="stroke fill"
              strokeLinejoin="round"
            >
              CHIẾN TUYẾN
            </text>
            <text
              x="28"
              y="134"
              fontFamily="'Barlow Condensed', 'Be Vietnam Pro', sans-serif"
              fontWeight="800"
              fontSize="74"
              letterSpacing="1.5"
              fill="url(#titleGreen)"
              stroke="#181411"
              strokeWidth="11"
              paintOrder="stroke fill"
              strokeLinejoin="round"
            >
              XÁC SỐNG
            </text>
          </svg>

          <p className="mt-1.5 max-w-sm text-xs font-medium leading-snug text-[#fdf6e9]/95 comic-text-shadow sm:text-[13px]">
            Triển khai đội hình phòng thủ, nâng cấp ví năng lượng và khai hỏa pháo xung kích bảo vệ căn cứ.
          </p>

          {/* Segmented Chapter Switcher */}
          <div className="mt-3 inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border-2 border-[#181411] bg-[#2a221b]/90 p-0.5 comic-shadow">
            <button
              type="button"
              onClick={() => switchChapter(1)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 tabular-nums sm:text-xs ${
                activeChapter === 1
                  ? 'bg-[#f59e0b] text-[#181411]'
                  : 'text-[#fdf6e9]/85 hover:bg-[#3a3027]'
              }`}
            >
              Chương 1 · {ch1Cleared}/3
            </button>
            <button
              type="button"
              onClick={() => switchChapter(2)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 tabular-nums sm:text-xs ${
                activeChapter === 2
                  ? 'bg-[#a855f7] text-[#fdf6e9]'
                  : 'text-[#fdf6e9]/85 hover:bg-[#3a3027]'
              }`}
            >
              Chương 2 · {ch2Cleared}/4
            </button>
            <button
              type="button"
              onClick={() => switchChapter(3)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 tabular-nums sm:text-xs ${
                activeChapter === 3
                  ? 'bg-[#dc2626] text-[#fef08a]'
                  : 'text-[#fdf6e9]/85 hover:bg-[#3a3027]'
              }`}
            >
              Chương 3 · {ch3Cleared}/3
            </button>
          </div>

          {/* Compact Stage Selector Grid */}
          <div
            className={`mt-2 grid max-w-[540px] gap-1.5 ${
              chapterStages.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
            }`}
          >
            {chapterStages.map((stage) => {
              const active = stage.id === selectedStageId;
              const cleared = save.clearedStages.includes(stage.id);
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => onSelectStage(stage.id)}
                  className={`flex cursor-pointer flex-col items-start rounded-lg border-2 px-2.5 py-1.5 text-left transition-transform active:translate-y-0.5 comic-shadow ${
                    active
                      ? 'border-[#181411] bg-[#f59e0b] text-[#181411]'
                      : 'border-[#181411] bg-[#2a221b]/88 text-[#fdf6e9] hover:bg-[#3a3027]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1 text-[10px] font-bold tabular-nums">
                    <span className="whitespace-nowrap">Màn {stage.index}</span>
                    <span className={`truncate ${active ? 'text-[#181411]/85' : 'text-[#fde047]'}`}>
                      {cleared ? 'Đã qua' : stage.difficultyLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 w-full truncate text-xs font-extrabold leading-tight">
                    {stage.name}
                  </div>
                  {(stage.reanimateCurse || stage.meatDropHazard || stage.explosiveMeatDeath) && (
                    <div
                      className={`mt-0.5 w-full truncate text-[10px] font-semibold leading-tight ${
                        active ? 'text-[#3b0764]' : 'text-[#d8b4fe]'
                      }`}
                    >
                      {[
                        stage.reanimateCurse ? 'Biến xác' : null,
                        stage.meatDropHazard ? 'Thịt độc' : null,
                        stage.explosiveMeatDeath ? 'Nổ thịt' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Primary CTAs */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onStart}
              className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-[#181411] bg-[#22c55e] px-5 py-2.5 text-sm font-extrabold text-[#181411] transition-transform hover:bg-[#4ade80] active:translate-y-0.5 comic-shadow whitespace-nowrap shrink-0 sm:text-base"
            >
              <Play className="h-4 w-4 fill-[#181411]" aria-hidden="true" />
              <span>Bắt đầu chơi</span>
            </button>

            <button
              type="button"
              onClick={onOpenUpgrades}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#181411] bg-[#fdf6e9] px-4 py-2.5 text-xs font-bold text-[#181411] transition-transform hover:bg-[#fef3c7] active:translate-y-0.5 comic-shadow whitespace-nowrap shrink-0 sm:text-sm"
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Nâng cấp đội hình</span>
            </button>
          </div>
        </div>

        {/* Single flat control-hint line */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-[11px] font-semibold text-[#fdf6e9]/88 comic-text-shadow sm:text-xs">
          <div className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 shrink-0 text-[#fde047]" aria-hidden="true" />
            <span>1–6 Triển khai · Q Nâng ví · W Bắn pháo · Space Tạm dừng · Enter Bắt đầu</span>
          </div>
        </div>
      </div>
    </div>
  );
}
