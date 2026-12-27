import { ArrowUp, Castle, Star, Wallet, X } from 'lucide-react';
import {
  MAX_UPGRADE_LEVEL,
  UNIT_ORDER,
  UNITS,
  getBaseMaxHp,
  getUnitScaledStats,
  getUnitUpgradeCost,
  getWalletIncomeForLevel,
} from '../game/data';
import type { SaveData, UnitId } from '../game/types';
import { UnitIcon } from './UnitIcon';

interface UpgradeModalProps {
  save: SaveData;
  onClose: () => void;
  onUpgradeUnit: (unitId: UnitId) => void;
  onUpgradeBase: () => void;
  onUpgradeWalletBoost: () => void;
}

export function UpgradeModal({
  save,
  onClose,
  onUpgradeUnit,
  onUpgradeBase,
  onUpgradeWalletBoost,
}: UpgradeModalProps) {
  const baseUpgradeCost = Math.round(90 + (save.baseLevel - 1) * 95);
  const walletUpgradeCost = Math.round(100 + (save.walletBoostLevel - 1) * 105);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#120e0b]/78 p-4">
      <div className="animate-modal-pop flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-3 border-[#181411] bg-[#2a231d] text-[#fdf6e9] comic-shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#181411] bg-[#3a3027] px-5 py-4">
          <div>
            <h2
              className="text-2xl font-extrabold tracking-wide text-[#fde047]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Xưởng Nâng Cấp Đội Hình
            </h2>
            <p className="text-xs font-medium text-[#fdf6e9]/75">
              Dùng xu kiếm được để tăng vĩnh viễn sức mạnh nhân vật và căn cứ
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-lg border-2 border-[#181411] bg-[#1e1915] px-3 py-1.5 text-sm font-bold text-[#fde047] tabular-nums">
              <Star className="h-4 w-4 fill-[#facc15] text-[#facc15]" aria-hidden="true" />
              <span>{save.coins} xu</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng xưởng nâng cấp"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border-2 border-[#181411] bg-[#4a3e33] text-[#fdf6e9] hover:bg-[#5c4e40]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5">
          {/* Base & Wallet Row */}
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#181411] bg-[#362d25] p-3.5 comic-shadow">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#181411] bg-[#1e3a5f] text-[#bae6fd]">
                  <Castle className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <span>Pháo Đài Căn Cứ</span>
                    <span className="font-mono text-xs text-[#fde047] tabular-nums">Lv.{save.baseLevel}</span>
                  </div>
                  <div className="text-xs text-[#fdf6e9]/70 tabular-nums">
                    Máu: {getBaseMaxHp(save.baseLevel)} · Tăng sát thương pháo
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={save.baseLevel >= MAX_UPGRADE_LEVEL || save.coins < baseUpgradeCost}
                onClick={onUpgradeBase}
                className="flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#181411] bg-[#22c55e] px-3 py-2 text-xs font-extrabold text-[#181411] transition-colors hover:bg-[#4ade80] disabled:cursor-not-allowed disabled:bg-[#4a4139] disabled:text-[#a89f96] whitespace-nowrap shrink-0 tabular-nums"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{save.baseLevel >= MAX_UPGRADE_LEVEL ? 'Tối đa' : `${baseUpgradeCost} xu`}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#181411] bg-[#362d25] p-3.5 comic-shadow">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#181411] bg-[#713f12] text-[#fde047]">
                  <Wallet className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <span>Tốc Độ Ví Năng Lượng</span>
                    <span className="font-mono text-xs text-[#fde047] tabular-nums">Lv.{save.walletBoostLevel}</span>
                  </div>
                  <div className="text-xs text-[#fdf6e9]/70 tabular-nums">
                    Thu nhập khởi đầu: {getWalletIncomeForLevel(1, save.walletBoostLevel)}/giây
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={save.walletBoostLevel >= MAX_UPGRADE_LEVEL || save.coins < walletUpgradeCost}
                onClick={onUpgradeWalletBoost}
                className="flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#181411] bg-[#f59e0b] px-3 py-2 text-xs font-extrabold text-[#181411] transition-colors hover:bg-[#fbbf24] disabled:cursor-not-allowed disabled:bg-[#4a4139] disabled:text-[#a89f96] whitespace-nowrap shrink-0 tabular-nums"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{save.walletBoostLevel >= MAX_UPGRADE_LEVEL ? 'Tối đa' : `${walletUpgradeCost} xu`}</span>
              </button>
            </div>
          </div>

          {/* 6 Defenders Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {UNIT_ORDER.map((id) => {
              const def = UNITS[id];
              const level = save.unitLevels[id] ?? 1;
              const stats = getUnitScaledStats(id, level);
              const cost = getUnitUpgradeCost(level);
              const canAfford = level < MAX_UPGRADE_LEVEL && save.coins >= cost;
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#181411] bg-[#362d25] p-3 comic-shadow"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-13 w-13 shrink-0 items-center justify-center rounded-lg border-2 border-[#181411] bg-[#fdf6e9]"
                    >
                      <UnitIcon unitId={id} className="h-11 w-11" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-bold">
                        <span className="truncate">{def.name}</span>
                        <span className="font-mono text-xs text-[#fde047] tabular-nums">Lv.{level}</span>
                      </div>
                      <div className="text-xs text-[#fdf6e9]/75 tabular-nums">
                        {def.role} · Máu {stats.hp} · Công {stats.damage}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUpgradeUnit(id)}
                    className="flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#181411] bg-[#22c55e] px-3 py-2 text-xs font-extrabold text-[#181411] transition-colors hover:bg-[#4ade80] disabled:cursor-not-allowed disabled:bg-[#4a4139] disabled:text-[#a89f96] whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{level >= MAX_UPGRADE_LEVEL ? 'Tối đa' : `${cost} xu`}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t-2 border-[#181411] bg-[#3a3027] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border-2 border-[#181411] bg-[#fdf6e9] px-5 py-2 text-sm font-bold text-[#181411] hover:bg-[#fef3c7] comic-shadow whitespace-nowrap shrink-0"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
