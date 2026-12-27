import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Crosshair,
  FastForward,
  Home,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import { TitleScreen } from './components/TitleScreen';
import { UnitIcon } from './components/UnitIcon';
import { UpgradeModal } from './components/UpgradeModal';
import { soundEngine } from './game/audio';
import {
  EVOLUTION_LEVEL,
  MAX_PLAYER_UNITS,
  MAX_UPGRADE_LEVEL,
  MAX_WALLET_LEVEL,
  STAGES,
  UNIT_ORDER,
  UNITS,
  getEvolutionOption,
  getUnitUpgradeCost,
  loadSaveData,
  persistSaveData,
} from './game/data';
import { BattleEngine } from './game/engine';
import type { EvolutionKey, GameScreen, HudSnapshot, SaveData, StageId, UnitId } from './game/types';

interface RunSummary {
  zombiesDefeated: number;
  unitsDeployed: number;
  elapsedSeconds: number;
  coinsEarned: number;
}

const INITIAL_HUD: HudSnapshot = {
  wallet: 180,
  maxWallet: 450,
  walletLevel: 1,
  walletUpgradeCost: 110,
  maxWalletLevel: MAX_WALLET_LEVEL,
  incomePerSec: 38,
  cannonCharge: 0.35,
  playerBaseHp: 1600,
  playerBaseMaxHp: 1600,
  enemyBaseHp: 1800,
  enemyBaseMaxHp: 1800,
  unitCooldowns: {
    militia: 0,
    shield: 0,
    sniper: 0,
    flamer: 0,
    grenadier: 0,
    mecha: 0,
  },
  unitMaxCooldowns: {
    militia: UNITS.militia.cooldown,
    shield: UNITS.shield.cooldown,
    sniper: UNITS.sniper.cooldown,
    flamer: UNITS.flamer.cooldown,
    grenadier: UNITS.grenadier.cooldown,
    mecha: UNITS.mecha.cooldown,
  },
  zombiesDefeated: 0,
  unitsDeployed: 0,
  elapsedSeconds: 0,
  speedMultiplier: 1,
  bossWarning: null,
  playerUnitCount: 0,
  enemyUnitCount: 0,
  maxPlayerUnits: MAX_PLAYER_UNITS,
  coinsEarnedInRun: 0,
};

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [selectedStageId, setSelectedStageId] = useState<StageId>('suburbs');
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    soundEngine.setMuted(loaded.muted);
    return loaded;
  });
  const [showUpgrades, setShowUpgrades] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BattleEngine | null>(null);
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const selectedStage = STAGES.find((s) => s.id === selectedStageId) ?? STAGES[0];
  const stageIndex = STAGES.findIndex((s) => s.id === selectedStageId);
  const nextStage = stageIndex >= 0 && stageIndex < STAGES.length - 1 ? STAGES[stageIndex + 1] : null;

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      soundEngine.setMuted(next.muted);
      engineRef.current?.updateSave(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    commitSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, [commitSave]);

  const startStage = useCallback(
    (stageId: StageId = selectedStageId) => {
      soundEngine.unlock();
      setSelectedStageId(stageId);
      setSummary(null);
      setShowUpgrades(false);
      setScreen('PLAYING');
    },
    [selectedStageId]
  );

  // Mount & manage isolated 60fps Canvas BattleEngine whenever playing
  useEffect(() => {
    if (screen === 'TITLE_MENU') {
      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create engine only when entering a fresh battle session
    if (!engineRef.current) {
      const stage = STAGES.find((s) => s.id === selectedStageId) ?? STAGES[0];
      const engine = new BattleEngine(canvas, stage, saveRef.current, {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onVictory: (run) => {
          setSummary(run);
          setScreen('VICTORY');
          commitSave((prev) => ({
            ...prev,
            coins: prev.coins + run.coinsEarned,
            clearedStages: prev.clearedStages.includes(stage.id)
              ? prev.clearedStages
              : [...prev.clearedStages, stage.id],
          }));
        },
        onDefeat: (run) => {
          setSummary(run);
          setScreen('DEFEAT');
          if (run.coinsEarned > 0) {
            commitSave((prev) => ({
              ...prev,
              coins: prev.coins + run.coinsEarned,
            }));
          }
        },
      });
      engineRef.current = engine;
      engine.resize(window.innerWidth, window.innerHeight);
      engine.start();
    }

    const onResize = () => {
      engineRef.current?.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, [screen, selectedStageId, commitSave]);

  // Keep engine paused state synced with React screen state
  useEffect(() => {
    engineRef.current?.setPaused(screen !== 'PLAYING');
  }, [screen]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleRestartStage = useCallback(() => {
    soundEngine.unlock();
    const stage = STAGES.find((s) => s.id === selectedStageId) ?? STAGES[0];
    setSummary(null);
    setScreen('PLAYING');
    engineRef.current?.loadStage(stage, saveRef.current);
  }, [selectedStageId]);

  const handleNextStage = useCallback(() => {
    if (!nextStage) return;
    soundEngine.unlock();
    setSelectedStageId(nextStage.id);
    setSummary(null);
    setScreen('PLAYING');
    engineRef.current?.loadStage(nextStage, saveRef.current);
  }, [nextStage]);

  const handleReturnTitle = useCallback(() => {
    setShowUpgrades(false);
    setSummary(null);
    setScreen('TITLE_MENU');
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showUpgrades) {
        if (e.key === 'Escape') setShowUpgrades(false);
        return;
      }

      if (screen === 'TITLE_MENU') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startStage(selectedStageId);
        }
        return;
      }

      if (screen === 'PLAYING') {
        const key = e.key.toLowerCase();
        if (key === '1') engineRef.current?.deployUnit('militia');
        else if (key === '2') engineRef.current?.deployUnit('shield');
        else if (key === '3') engineRef.current?.deployUnit('sniper');
        else if (key === '4') engineRef.current?.deployUnit('flamer');
        else if (key === '5') engineRef.current?.deployUnit('grenadier');
        else if (key === '6') engineRef.current?.deployUnit('mecha');
        else if (key === 'q') engineRef.current?.upgradeWallet();
        else if (key === 'w') engineRef.current?.fireCannon();
        else if (key === ' ' || key === 'escape') {
          e.preventDefault();
          setScreen('PAUSED');
        }
      } else if (screen === 'PAUSED') {
        if (e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          setScreen('PLAYING');
        }
      } else if (screen === 'VICTORY' || screen === 'DEFEAT') {
        if (e.key === 'Enter') {
          if (screen === 'VICTORY' && nextStage) handleNextStage();
          else handleRestartStage();
        }
      }
    };

    const onBlur = () => {
      if (screen === 'PLAYING') {
        setScreen('PAUSED');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [screen, selectedStageId, showUpgrades, startStage, nextStage, handleNextStage, handleRestartStage]);

  const handleUpgradeUnit = useCallback(
    (unitId: UnitId) => {
      soundEngine.unlock();
      const currentLv = saveRef.current.unitLevels[unitId] ?? 1;
      if (currentLv >= MAX_UPGRADE_LEVEL) return;
      const cost = getUnitUpgradeCost(currentLv);
      if (saveRef.current.coins < cost) return;
      soundEngine.playUpgrade();
      commitSave((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        unitLevels: { ...prev.unitLevels, [unitId]: currentLv + 1 },
      }));
    },
    [commitSave]
  );

  const handleSelectEvolution = useCallback(
    (unitId: UnitId, choice: EvolutionKey) => {
      soundEngine.unlock();
      if ((saveRef.current.unitLevels[unitId] ?? 1) < EVOLUTION_LEVEL) return;
      soundEngine.playUpgrade();
      commitSave((prev) => ({
        ...prev,
        evolutionChoices: { ...prev.evolutionChoices, [unitId]: choice },
      }));
    },
    [commitSave]
  );

  const handleUpgradeBase = useCallback(() => {
    soundEngine.unlock();
    const lv = saveRef.current.baseLevel;
    const cost = Math.round(90 + (lv - 1) * 95);
    if (lv >= MAX_UPGRADE_LEVEL || saveRef.current.coins < cost) return;
    soundEngine.playUpgrade();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      baseLevel: lv + 1,
    }));
  }, [commitSave]);

  const handleUpgradeWalletBoost = useCallback(() => {
    soundEngine.unlock();
    const lv = saveRef.current.walletBoostLevel;
    const cost = Math.round(100 + (lv - 1) * 105);
    if (lv >= MAX_UPGRADE_LEVEL || saveRef.current.coins < cost) return;
    soundEngine.playUpgrade();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      walletBoostLevel: lv + 1,
    }));
  }, [commitSave]);

  const cannonReady = hud.cannonCharge >= 1;
  const walletCanUpgrade = hud.walletLevel < hud.maxWalletLevel && hud.wallet >= hud.walletUpgradeCost;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1c1917]">
      {screen === 'TITLE_MENU' ? (
        <TitleScreen
          selectedStageId={selectedStageId}
          save={save}
          onSelectStage={(id) => {
            soundEngine.unlock();
            setSelectedStageId(id);
          }}
          onStart={() => startStage(selectedStageId)}
          onOpenUpgrades={() => {
            soundEngine.unlock();
            setShowUpgrades(true);
          }}
          onToggleMute={handleToggleMute}
        />
      ) : (
        <div className="relative h-full w-full overflow-hidden">
          {/* Isolated 60fps Canvas Viewport */}
          <canvas ref={canvasRef} className="block h-full w-full" />

          {/* Ultra-Slim Top HUD Cluster (Low Occlusion, no backdrop-filter over canvas) */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-1.5 px-2 py-1.5 sm:px-3.5 sm:py-2">
            {/* Left: Stage info unboxed text */}
            <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-lg border-2 border-[#181411] bg-[#2a221b]/92 px-2.5 py-1 text-[11px] font-bold text-[#fdf6e9] comic-shadow sm:text-xs">
              <span className="truncate text-[#fde047] max-w-[140px] sm:max-w-none whitespace-nowrap">
                Ch.{selectedStage.chapter} · Màn {selectedStage.index}: {selectedStage.name}
              </span>
              <span aria-hidden="true" className="text-[#fdf6e9]/35">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap">{formatTime(hud.elapsedSeconds)}</span>
              <span aria-hidden="true" className="hidden text-[#fdf6e9]/35 sm:inline">·</span>
              <span className="hidden font-mono tabular-nums text-[#bef264] whitespace-nowrap sm:inline">
                Hạ {hud.zombiesDefeated}
              </span>
              {(selectedStage.reanimateCurse || selectedStage.meatDropHazard || selectedStage.explosiveMeatDeath) && (
                <>
                  <span aria-hidden="true" className="hidden text-[#fdf6e9]/35 lg:inline">·</span>
                  <span className="hidden text-[#d8b4fe] whitespace-nowrap lg:inline">
                    {[
                      selectedStage.reanimateCurse ? <span key="r">Biến xác</span> : null,
                      selectedStage.meatDropHazard ? (
                        <span key="m" className="text-[#a3e635]">
                          Thịt độc
                        </span>
                      ) : null,
                      selectedStage.explosiveMeatDeath ? (
                        <span key="e" className="text-[#fb923c]">
                          Nổ thịt
                        </span>
                      ) : null,
                    ]
                      .filter(Boolean)
                      .flatMap((item, idx) => (idx === 0 ? [item] : [' · ', item]))}
                  </span>
                </>
              )}
            </div>

            {/* Right: Wallet readout + Speed + Mute + Pause */}
            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
              <div className="flex items-center gap-1 rounded-lg border-2 border-[#181411] bg-[#2a221b]/92 px-2.5 py-1 text-xs font-extrabold text-[#fde047] comic-shadow tabular-nums whitespace-nowrap sm:text-sm">
                <Zap className="h-3.5 w-3.5 fill-[#facc15] text-[#facc15]" aria-hidden="true" />
                <span className="font-mono">{hud.wallet}</span>
                <span className="font-mono text-[10px] text-[#fdf6e9]/60 sm:text-xs">/{hud.maxWallet}</span>
              </div>

              <button
                type="button"
                onClick={() => engineRef.current?.toggleSpeed()}
                aria-label="Đổi tốc độ trận đấu"
                className={`flex h-8 cursor-pointer items-center gap-1 rounded-lg border-2 border-[#181411] px-2 text-[11px] font-extrabold comic-shadow whitespace-nowrap shrink-0 ${
                  hud.speedMultiplier === 2
                    ? 'bg-[#f59e0b] text-[#181411]'
                    : 'bg-[#2a221b]/92 text-[#fdf6e9] hover:bg-[#3d3228]'
                }`}
              >
                <FastForward className="h-3 w-3" aria-hidden="true" />
                <span className="font-mono tabular-nums">{hud.speedMultiplier}×</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={save.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 border-[#181411] bg-[#2a221b]/92 text-[#fdf6e9] hover:bg-[#3d3228] comic-shadow shrink-0"
              >
                {save.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setScreen(screen === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                aria-label="Tạm dừng"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 border-[#181411] bg-[#2a221b]/92 text-[#fdf6e9] hover:bg-[#3d3228] comic-shadow shrink-0"
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Boss Wave Warning Banner */}
          {hud.bossWarning && (
            <div className="pointer-events-none fixed inset-x-0 top-12 z-30 flex justify-center px-3">
              <div
                className="animate-banner-sweep rounded-lg border-2 border-[#181411] bg-[#dc2626] px-4 py-1 text-center text-base font-extrabold tracking-wide text-[#fef08a] comic-shadow-lg sm:text-xl"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {hud.bossWarning}
              </div>
            </div>
          )}

          {/* Compact Battle Cats Bottom Deploy Deck */}
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-center px-1.5 pb-1.5 sm:px-3 sm:pb-2">
            <div className="pointer-events-auto flex w-full max-w-[820px] items-stretch gap-1 rounded-xl border-2 border-[#181411] bg-[#2a221b]/95 p-1 comic-shadow-lg sm:gap-1.5 sm:p-1.5">
              {/* LEFT: Upgrade Wallet Button (Q) */}
              <button
                type="button"
                onClick={() => engineRef.current?.upgradeWallet()}
                disabled={!walletCanUpgrade}
                className={`relative flex w-[60px] shrink-0 cursor-pointer flex-col items-center justify-between rounded-lg border-2 border-[#181411] px-1 py-1 text-center transition-transform active:translate-y-0.5 sm:w-[74px] ${
                  walletCanUpgrade
                    ? 'bg-[#f59e0b] text-[#181411] hover:bg-[#fbbf24]'
                    : 'cursor-not-allowed bg-[#40372f] text-[#b8afa5]'
                }`}
              >
                <span className="absolute left-1 top-0.5 font-mono text-[8px] font-bold opacity-75">Q</span>
                <Wallet className="mt-1 h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                <span className="text-[9px] font-extrabold leading-tight sm:text-[10px] whitespace-nowrap">
                  Ví Lv.{hud.walletLevel}
                </span>
                <span className="font-mono text-[9px] font-bold tabular-nums sm:text-[10px]">
                  {hud.walletLevel >= hud.maxWalletLevel ? 'MAX' : `${hud.walletUpgradeCost}`}
                </span>
              </button>

              {/* CENTER: 6 Defender Deploy Cards (1–6) */}
              <div className="grid flex-1 grid-cols-6 gap-1 sm:gap-1">
                {UNIT_ORDER.map((id) => {
                  const def = UNITS[id];
                  const cdLeft = hud.unitCooldowns[id];
                  const cdMax = hud.unitMaxCooldowns[id];
                  const cdRatio = cdMax > 0 ? Math.min(1, cdLeft / cdMax) : 0;
                  const canAfford = hud.wallet >= def.cost;
                  const armyFull = hud.playerUnitCount >= hud.maxPlayerUnits;
                  const ready = canAfford && cdLeft <= 0 && !armyFull;
                  const level = save.unitLevels[id] ?? 1;
                  const evo = level >= EVOLUTION_LEVEL ? save.evolutionChoices[id] : undefined;
                  const evoOpt = getEvolutionOption(id, evo);

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => engineRef.current?.deployUnit(id)}
                      disabled={!ready}
                      className={`relative flex flex-col items-center justify-between overflow-hidden rounded-lg border-2 border-[#181411] px-0.5 py-0.5 transition-transform active:translate-y-0.5 sm:px-1 sm:py-1 ${
                        ready
                          ? 'cursor-pointer bg-[#fdf6e9] text-[#181411] hover:bg-[#fef3c7]'
                          : 'cursor-not-allowed bg-[#574e46] text-[#d6cfc7]'
                      }`}
                    >
                      {/* Cooldown vertical curtain overlay */}
                      {cdRatio > 0 && (
                        <div
                          className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#181411]/62"
                          style={{ height: `${cdRatio * 100}%` }}
                        />
                      )}

                      {/* Hotkey & Level */}
                      <div className="relative z-10 flex w-full items-center justify-between px-0.5 font-mono text-[8px] font-bold leading-none opacity-80 sm:text-[9px]">
                        <span>{def.hotkey}</span>
                        <span className="hidden sm:inline">Lv.{level}</span>
                      </div>

                      {/* Portrait */}
                      <UnitIcon
                        unitId={id}
                        evolution={evo}
                        className={`relative z-10 h-7 w-7 sm:h-9 sm:w-9 ${ready ? '' : 'opacity-65 grayscale-[35%]'}`}
                      />

                      {/* Name & Cost */}
                      <div className="relative z-10 flex w-full flex-col items-center leading-none">
                        <span className="max-w-full truncate text-[8px] font-extrabold sm:text-[10px]">
                          {evoOpt ? evoOpt.name : def.name}
                        </span>
                        <span
                          className={`mt-0.5 font-mono text-[9px] font-bold tabular-nums sm:text-[10px] ${
                            ready ? 'text-[#b45309]' : 'text-[#e5ded6]'
                          }`}
                        >
                          {cdLeft > 0 ? `${cdLeft.toFixed(1)}s` : def.cost}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* RIGHT: Base Shockwave Cannon (W) */}
              <button
                type="button"
                onClick={() => engineRef.current?.fireCannon()}
                disabled={!cannonReady}
                className={`relative flex w-[60px] shrink-0 flex-col items-center justify-between overflow-hidden rounded-lg border-2 border-[#181411] px-1 py-1 text-center transition-transform active:translate-y-0.5 sm:w-[74px] ${
                  cannonReady
                    ? 'cursor-pointer bg-[#0ea5e9] text-[#181411] hover:bg-[#38bdf8]'
                    : 'cursor-not-allowed bg-[#334155] text-[#cbd5e1]'
                }`}
              >
                {/* Live charge fill */}
                {!cannonReady && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#0284c7]/55"
                    style={{ height: `${Math.round(hud.cannonCharge * 100)}%` }}
                  />
                )}
                <span className="relative z-10 self-start font-mono text-[8px] font-bold leading-none opacity-80">W</span>
                <Crosshair className="relative z-10 h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                <span className="relative z-10 text-[9px] font-extrabold leading-tight sm:text-[10px] whitespace-nowrap">
                  Pháo Xung
                </span>
                <span className="relative z-10 font-mono text-[9px] font-bold tabular-nums sm:text-[10px]">
                  {cannonReady ? 'BẮN!' : `${Math.round(hud.cannonCharge * 100)}%`}
                </span>
              </button>
            </div>
          </div>

          {/* Pause Modal */}
          {screen === 'PAUSED' && !showUpgrades && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#120e0b]/70 p-3">
              <div className="animate-modal-pop w-full max-w-xs rounded-xl border-2 border-[#181411] bg-[#2a221b] p-4 text-center text-[#fdf6e9] comic-shadow-lg sm:p-5">
                <h2
                  className="text-2xl font-extrabold text-[#fde047]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Đang Tạm Dừng
                </h2>
                <p className="mt-0.5 text-xs text-[#fdf6e9]/75 tabular-nums">
                  Màn {selectedStage.index}: {selectedStage.name} · {formatTime(hud.elapsedSeconds)}
                </p>

                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setScreen('PLAYING')}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#181411] bg-[#22c55e] py-2 text-sm font-extrabold text-[#181411] hover:bg-[#4ade80] comic-shadow"
                  >
                    <Play className="h-4 w-4 fill-[#181411]" aria-hidden="true" />
                    <span>Tiếp tục</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartStage}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#181411] bg-[#fdf6e9] py-2 text-xs font-bold text-[#181411] hover:bg-[#fef3c7] comic-shadow sm:text-sm"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Chơi lại màn này</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReturnTitle}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#181411] bg-[#40372f] py-2 text-xs font-bold text-[#fdf6e9] hover:bg-[#52463b] comic-shadow sm:text-sm"
                  >
                    <Home className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Về trang chủ</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Victory / Defeat Modal */}
          {(screen === 'VICTORY' || screen === 'DEFEAT') && !showUpgrades && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#120e0b]/75 p-3">
              <div className="animate-modal-pop w-full max-w-sm rounded-xl border-2 border-[#181411] bg-[#2a221b] p-4 text-center text-[#fdf6e9] comic-shadow-lg sm:p-5">
                <h2
                  className={`text-3xl font-extrabold ${
                    screen === 'VICTORY' ? 'text-[#4ade80]' : 'text-[#f87171]'
                  }`}
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {screen === 'VICTORY' ? 'CHIẾN THẮNG!' : 'CĂN CỨ THẤT THỦ'}
                </h2>
                <p className="mt-0.5 text-xs text-[#fdf6e9]/80">
                  Màn {selectedStage.index}: {selectedStage.name}
                </p>

                {summary && (
                  <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-lg border-2 border-[#181411] bg-[#1f1914] p-2.5 text-center tabular-nums">
                    <div>
                      <div className="text-[10px] font-semibold text-[#fdf6e9]/65">Thây ma hạ</div>
                      <div className="mt-0.5 font-mono text-base font-extrabold text-[#bef264]">
                        {summary.zombiesDefeated}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#fdf6e9]/65">Thời gian</div>
                      <div className="mt-0.5 font-mono text-base font-extrabold text-[#fdf6e9]">
                        {formatTime(summary.elapsedSeconds)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#fdf6e9]/65">Xu thưởng</div>
                      <div className="mt-0.5 flex items-center justify-center gap-1 font-mono text-base font-extrabold text-[#fde047]">
                        <Star className="h-3.5 w-3.5 fill-[#facc15] text-[#facc15]" aria-hidden="true" />
                        <span>+{summary.coinsEarned}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-3.5 flex flex-col gap-2">
                  {screen === 'VICTORY' && nextStage && (
                    <button
                      type="button"
                      onClick={handleNextStage}
                      className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#181411] bg-[#22c55e] py-2 text-sm font-extrabold text-[#181411] hover:bg-[#4ade80] comic-shadow"
                    >
                      <span>Màn tiếp theo</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setShowUpgrades(true)}
                      className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#181411] bg-[#f59e0b] py-2 text-xs font-extrabold text-[#181411] hover:bg-[#fbbf24] comic-shadow sm:text-sm"
                    >
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Nâng cấp</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartStage}
                      className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#181411] bg-[#fdf6e9] py-2 text-xs font-bold text-[#181411] hover:bg-[#fef3c7] comic-shadow sm:text-sm"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Chơi lại</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleReturnTitle}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#181411] bg-[#40372f] py-1.5 text-xs font-bold text-[#fdf6e9] hover:bg-[#52463b] comic-shadow sm:text-sm"
                  >
                    <Home className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Về trang chủ</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Upgrade Hangar Modal (accessible from Title or Victory/Defeat) */}
      {showUpgrades && (
        <UpgradeModal
          save={save}
          onClose={() => setShowUpgrades(false)}
          onUpgradeUnit={handleUpgradeUnit}
          onSelectEvolution={handleSelectEvolution}
          onUpgradeBase={handleUpgradeBase}
          onUpgradeWalletBoost={handleUpgradeWalletBoost}
        />
      )}
    </div>
  );
}
