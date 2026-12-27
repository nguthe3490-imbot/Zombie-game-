import { ArrowUp, Castle, Check, Star, Wallet, X } from 'lucide-react';
import {
  EVOLUTION_LEVEL,
  MAX_UPGRADE_LEVEL,
  UNIT_EVOLUTIONS,
  UNIT_ORDER,
  UNITS,
  getBaseMaxHp,
  getUnitScaledStats,
  getUnitUpgradeCost,
  getWalletIncomeForLevel,
} from '../game/data';
import type { EvolutionKey, SaveData, UnitId } from '../game/types';
import { UnitIcon } from './UnitIcon';

interface UpgradeModalProps {
  save: SaveData;
  onClose: () => void;
  onUpgradeUnit: (unitId: UnitId) => void;
  onSelectEvolution: (unitId: UnitId, choice: EvolutionKey) => void;
  onUpgradeBase: () => void;
  onUpgradeWalletBoost: () => void;
}

export function UpgradeModal({
  save,
  onClose,
  onUpgradeUnit,
  onSelectEvolution,
  onUpgradeBase,
  onUpgradeWalletBoost,
}: UpgradeModalProps) {
  const baseUpgradeCost = Math.round(90 + (save.baseLevel - 1) * 95);
  const walletUpgradeCost = Math.round(100 + (save.walletBoostLevel - 1) * 105);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#120e0b]/78 p-3">
      <div className="animate-modal-pop flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border-2 border-[#181411] bg-[#2a231d] text-[#fdf6e9] comic-shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#181411] bg-[#3a3027] px-4 py-2.5">
          <div>
            <h2
              className="text-xl font-extrabold tracking-wide text-[#fde047]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Xưởng Nâng Cấp Đội Hình
            </h2>
            <p className="text-[11px] font-medium text-[#fdf6e9]/75">
              Dùng xu để tăng vĩnh viễn sức mạnh nhân vật và căn cứ
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border-2 border-[#181411] bg-[#1e1915] px-2.5 py-1 text-xs font-bold text-[#fde047] tabular-nums">
              <Star className="h-3.5 w-3.5 fill-[#facc15] text-[#facc15]" aria-hidden="true" />
              <span>{save.coins} xu</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng xưởng nâng cấp"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 border-[#181411] bg-[#4a3e33] text-[#fdf6e9] hover:bg-[#5c4e40]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-3 sm:p-4">
          {/* Base & Wallet Row */}
          <div className="mb-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#181411] bg-[#362d25] p-2.5 comic-shadow">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-[#181411] bg-[#1e3a5f] text-[#bae6fd]">
                  <Castle className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <span className="truncate">Pháo Đài Căn Cứ</span>
                    <span className="font-mono text-[11px] text-[#fde047] tabular-nums">Lv.{save.baseLevel}</span>
                  </div>
                  <div className="truncate text-[11px] text-[#fdf6e9]/70 tabular-nums">
                    Máu: {getBaseMaxHp(save.baseLevel)} · Tăng sát thương pháo
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={save.baseLevel >= MAX_UPGRADE_LEVEL || save.coins < baseUpgradeCost}
                onClick={onUpgradeBase}
                className="flex cursor-pointer items-center gap-1 rounded-md border-2 border-[#181411] bg-[#22c55e] px-2.5 py-1.5 text-[11px] font-extrabold text-[#181411] transition-colors hover:bg-[#4ade80] disabled:cursor-not-allowed disabled:bg-[#4a4139] disabled:text-[#a89f96] whitespace-nowrap shrink-0 tabular-nums"
              >
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                <span>{save.baseLevel >= MAX_UPGRADE_LEVEL ? 'Tối đa' : `${baseUpgradeCost} xu`}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#181411] bg-[#362d25] p-2.5 comic-shadow">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-[#181411] bg-[#713f12] text-[#fde047]">
                  <Wallet className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <span className="truncate">Tốc Độ Ví Năng Lượng</span>
                    <span className="font-mono text-[11px] text-[#fde047] tabular-nums">Lv.{save.walletBoostLevel}</span>
                  </div>
                  <div className="truncate text-[11px] text-[#fdf6e9]/70 tabular-nums">
                    Thu nhập: {getWalletIncomeForLevel(1, save.walletBoostLevel)}/giây
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={save.walletBoostLevel >= MAX_UPGRADE_LEVEL || save.coins < walletUpgradeCost}
                onClick={onUpgradeWalletBoost}
                className="flex cursor-pointer items-center gap-1 rounded-md border-2 border-[#181411] bg-[#f59e0b] px-2.5 py-1.5 text-[11px] font-extrabold text-[#181411] transition-colors hover:bg-[#fbbf24] disabled:cursor-not-allowed disabled:bg-[#4a4139] disabled:text-[#a89f96] whitespace-nowrap shrink-0 tabular-nums"
              >
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                <span>{save.walletBoostLevel >= MAX_UPGRADE_LEVEL ? 'Tối đa' : `${walletUpgradeCost} xu`}</span>
              </button>
            </div>
          </div>

          {/* 6 Defenders Grid */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {UNIT_ORDER.map((id) => {
              const def = UNITS[id];
              const level = save.unitLevels[id] ?? 1;
              const stats = getUnitScaledStats(id, level);
              const cost = getUnitUpgradeCost(level);
              const canAfford = level < MAX_UPGRADE_LEVEL && save.coins >= cost;
              const unlockedEvo = level >= EVOLUTION_LEVEL;
              const chosenEvo = unlockedEvo ? save.evolutionChoices[id] : undefined;
              const evoOptions = UNIT_EVOLUTIONS[id];

              return (
                <div
                  key={id}
                  className="flex flex-col gap-1.5 rounded-lg border-2 border-[#181411] bg-[#362d25] p-2 comic-shadow"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-[#181411] bg-[#fdf6e9]">
                        <UnitIcon unitId={id} evolution={chosenEvo} className="h-8 w-8" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold">
                          <span className="truncate">{def.name}</span>
                          <span className="font-mono text-[11px] text-[#fde047] tabular-nums">Lv.{level}</span>
                        </div>
                        <div className="truncate text-[11px] text-[#fdf6e9]/75 tabular-nums">
                          {def.role} · Máu {stats.hp} · Công {stats.damage}
                          {!unlockedEvo && ' · Lv.5 chọn dạng'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgradeUnit(id)}
                      className="flex cursor-pointer items-center gap-1 rounded-md border-2 border-[#181411] bg-[#22c55e] px-2.5 py-1.5 text-[11px] font-extrabold text-[#181411] transition-colors hover:bg-[#4ade80] disabled:cursor-not-allowed disabled:bg-[#4a4139] disabled:text-[#a89f96] whitespace-nowrap shrink-0 tabular-nums"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                      <span>{level >= MAX_UPGRADE_LEVEL ? 'Tối đa' : `${cost} xu`}</span>
                    </button>
                  </div>

                  {/* Level 5 Dual Evolution Branch Picker */}
                  {unlockedEvo && (
                    <div className="grid grid-cols-2 gap-1.5 border-t border-[#fdf6e9]/10 pt-1.5">
                      {evoOptions.map((opt) => {
                        const selected = chosenEvo === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => onSelectEvolution(id, opt.key)}
                            className={`flex cursor-pointer flex-col items-start rounded-md border px-2 py-1 text-left transition-colors ${
                              selected
                                ? 'border-[#fde047] bg-[#1e1915] text-[#fdf6e9]'
                                : 'border-[#181411] bg-[#2a221b] text-[#fdf6e9]/75 hover:bg-[#3f342b] hover:text-[#fdf6e9]'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-1 text-[10px] font-extrabold">
                              <span className="truncate" style={{ color: selected ? opt.accent : undefined }}>
                                {opt.name}
                              </span>
                              {selected && <Check className="h-3 w-3 shrink-0 text-[#fde047]" aria-hidden="true" />}
                            </div>
                            <span className="w-full truncate text-[9px] text-[#fdf6e9]/65">{opt.shortDesc}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t-2 border-[#181411] bg-[#3a3027] px-4 py-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border-2 border-[#181411] bg-[#fdf6e9] px-4 py-1.5 text-xs font-bold text-[#181411] hover:bg-[#fef3c7] comic-shadow whitespace-nowrap shrink-0 sm:text-sm"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
