import type { SaveData, StageDefinition, UnitDefinition, UnitId, ZombieDefinition, ZombieId } from './types';

export const WORLD_WIDTH = 1440;
export const WORLD_HEIGHT = 760;
export const GROUND_Y = 588;
export const ENEMY_BASE_X = 148;
export const PLAYER_BASE_X = 1292;
export const BASE_HIT_RADIUS = 72;
export const MAX_PLAYER_UNITS = 18;
export const MAX_WALLET_LEVEL = 8;
export const MAX_UPGRADE_LEVEL = 10;

export const UNIT_ORDER: UnitId[] = [
  'militia',
  'shield',
  'sniper',
  'flamer',
  'grenadier',
  'mecha',
];

export const UNITS: Record<UnitId, UnitDefinition> = {
  militia: {
    id: 'militia',
    name: 'Dân Phòng',
    role: 'Cận chiến',
    cost: 50,
    cooldown: 1.8,
    hp: 150,
    damage: 24,
    range: 64,
    attackRate: 0.95,
    windup: 0.25,
    speed: 108,
    knockbacks: 2,
    aoe: false,
    ranged: false,
    knockbackPower: 14,
    width: 44,
    height: 70,
    accent: '#3b82f6',
    hotkey: '1',
  },
  shield: {
    id: 'shield',
    name: 'Khiên Thép',
    role: 'Chắn đòn',
    cost: 120,
    cooldown: 3.4,
    hp: 520,
    damage: 18,
    range: 58,
    attackRate: 1.35,
    windup: 0.35,
    speed: 62,
    knockbacks: 2,
    aoe: false,
    ranged: false,
    knockbackPower: 26,
    width: 56,
    height: 80,
    accent: '#10b981',
    hotkey: '2',
  },
  sniper: {
    id: 'sniper',
    name: 'Xạ Thủ',
    role: 'Tầm xa',
    cost: 210,
    cooldown: 4.2,
    hp: 190,
    damage: 68,
    range: 340,
    attackRate: 1.65,
    windup: 0.32,
    speed: 78,
    knockbacks: 3,
    aoe: false,
    ranged: true,
    projectileType: 'bullet',
    knockbackPower: 20,
    width: 46,
    height: 74,
    accent: '#0ea5e9',
    hotkey: '3',
  },
  flamer: {
    id: 'flamer',
    name: 'Bếp Lửa',
    role: 'Quét vùng',
    cost: 340,
    cooldown: 6.0,
    hp: 380,
    damage: 56,
    range: 170,
    attackRate: 1.25,
    windup: 0.3,
    speed: 82,
    knockbacks: 3,
    aoe: true,
    ranged: true,
    projectileType: 'flame',
    knockbackPower: 12,
    width: 54,
    height: 78,
    accent: '#f97316',
    hotkey: '4',
  },
  grenadier: {
    id: 'grenadier',
    name: 'Pháo Thủ',
    role: 'Nổ rộng',
    cost: 520,
    cooldown: 8.5,
    hp: 310,
    damage: 145,
    range: 410,
    attackRate: 2.55,
    windup: 0.45,
    speed: 68,
    knockbacks: 3,
    aoe: true,
    ranged: true,
    projectileType: 'grenade',
    knockbackPower: 42,
    width: 52,
    height: 78,
    accent: '#eab308',
    hotkey: '5',
  },
  mecha: {
    id: 'mecha',
    name: 'Cơ Giáp Búa',
    role: 'Hạng nặng',
    cost: 900,
    cooldown: 14.0,
    hp: 1380,
    damage: 320,
    range: 155,
    attackRate: 2.8,
    windup: 0.72,
    speed: 52,
    knockbacks: 2,
    aoe: true,
    ranged: false,
    knockbackPower: 68,
    width: 84,
    height: 112,
    accent: '#ef4444',
    hotkey: '6',
  },
};

export const ZOMBIES: Record<ZombieId, ZombieDefinition> = {
  walker: {
    id: 'walker',
    name: 'Xác Lết',
    hp: 140,
    damage: 16,
    range: 56,
    attackRate: 1.15,
    windup: 0.35,
    speed: 58,
    knockbacks: 2,
    aoe: false,
    ranged: false,
    bounty: 35,
    knockbackPower: 10,
    width: 44,
    height: 70,
    accent: '#84cc16',
  },
  sprinter: {
    id: 'sprinter',
    name: 'Xác Chạy',
    hp: 115,
    damage: 24,
    range: 54,
    attackRate: 0.75,
    windup: 0.2,
    speed: 126,
    knockbacks: 2,
    aoe: false,
    ranged: false,
    bounty: 50,
    knockbackPower: 12,
    width: 42,
    height: 68,
    accent: '#a855f7',
  },
  conehead: {
    id: 'conehead',
    name: 'Xác Nón',
    hp: 440,
    damage: 32,
    range: 62,
    attackRate: 1.4,
    windup: 0.42,
    speed: 48,
    knockbacks: 2,
    aoe: false,
    ranged: false,
    bounty: 85,
    knockbackPower: 18,
    width: 50,
    height: 82,
    accent: '#f97316',
  },
  spitter: {
    id: 'spitter',
    name: 'Xác Phun Độc',
    hp: 260,
    damage: 42,
    range: 270,
    attackRate: 2.2,
    windup: 0.52,
    speed: 44,
    knockbacks: 3,
    aoe: true,
    ranged: true,
    bounty: 110,
    knockbackPower: 12,
    width: 48,
    height: 72,
    accent: '#22c55e',
  },
  brute: {
    id: 'brute',
    name: 'Xác Gù',
    hp: 1050,
    damage: 98,
    range: 88,
    attackRate: 2.15,
    windup: 0.65,
    speed: 38,
    knockbacks: 2,
    aoe: true,
    ranged: false,
    bounty: 240,
    knockbackPower: 52,
    width: 74,
    height: 104,
    accent: '#4d7c0f',
  },
  boss: {
    id: 'boss',
    name: 'Trùm Xác Chúa',
    hp: 2950,
    damage: 165,
    range: 132,
    attackRate: 2.65,
    windup: 0.85,
    speed: 32,
    knockbacks: 3,
    aoe: true,
    ranged: false,
    bounty: 650,
    knockbackPower: 76,
    width: 106,
    height: 142,
    isBoss: true,
    accent: '#dc2626',
  },
};

export const STAGES: StageDefinition[] = [
  {
    id: 'suburbs',
    index: 1,
    name: 'Ngoại Ô Bình Minh',
    subtitle: 'Dọn sạch con phố đầu tiên và đẩy lùi xác khổng lồ',
    backgroundUrl: '/src/assets/images/stage_suburbs_1798339773572.jpg',
    groundTint: 'rgba(180, 140, 82, 0.08)',
    roadTopColor: '#5c554d',
    roadLineColor: 'rgba(255, 244, 214, 0.55)',
    ambientGlow: 'rgba(255, 214, 130, 0.16)',
    enemyBaseHp: 1800,
    rewardCoins: 180,
    startingWallet: 180,
    difficultyLabel: 'Dễ',
    waves: [
      { zombieId: 'walker', delay: 2, count: 4, interval: 4.5 },
      { zombieId: 'walker', delay: 22, count: 8, interval: 3.6 },
      { zombieId: 'conehead', delay: 30, count: 2, interval: 14 },
      { zombieId: 'sprinter', delay: 44, count: 5, interval: 4.2 },
      { zombieId: 'walker', delay: 62, count: 14, interval: 3.2 },
      { zombieId: 'conehead', delay: 70, count: 4, interval: 11 },
      // Base hit trigger
      {
        zombieId: 'brute',
        delay: 0,
        count: 1,
        interval: 1,
        baseHpThreshold: 0.72,
        isBossWave: true,
      },
      {
        zombieId: 'walker',
        delay: 0,
        count: 6,
        interval: 2.2,
        baseHpThreshold: 0.72,
      },
      {
        zombieId: 'sprinter',
        delay: 0,
        count: 3,
        interval: 3.0,
        baseHpThreshold: 0.45,
      },
    ],
  },
  {
    id: 'overpass',
    index: 2,
    name: 'Cầu Vượt Hoàng Hôn',
    subtitle: 'Xác chạy và xác phun độc áp sát không ngừng',
    backgroundUrl: '/src/assets/images/stage_overpass_1798339773862.jpg',
    groundTint: 'rgba(249, 115, 22, 0.08)',
    roadTopColor: '#3f3d47',
    roadLineColor: 'rgba(255, 210, 150, 0.45)',
    ambientGlow: 'rgba(249, 115, 22, 0.14)',
    enemyBaseHp: 3200,
    rewardCoins: 320,
    startingWallet: 240,
    difficultyLabel: 'Vừa',
    waves: [
      { zombieId: 'walker', delay: 1.5, count: 5, interval: 3.6, hpMult: 1.15, dmgMult: 1.1 },
      { zombieId: 'sprinter', delay: 12, count: 4, interval: 4.2, hpMult: 1.1, dmgMult: 1.1 },
      { zombieId: 'conehead', delay: 18, count: 3, interval: 10.5, hpMult: 1.15, dmgMult: 1.1 },
      { zombieId: 'spitter', delay: 28, count: 3, interval: 9.5, hpMult: 1.15, dmgMult: 1.1 },
      { zombieId: 'walker', delay: 42, count: 16, interval: 2.6, hpMult: 1.2, dmgMult: 1.12 },
      { zombieId: 'sprinter', delay: 50, count: 8, interval: 3.4, hpMult: 1.15, dmgMult: 1.15 },
      { zombieId: 'brute', delay: 64, count: 2, interval: 18, hpMult: 1.1, dmgMult: 1.1 },
      {
        zombieId: 'brute',
        delay: 0,
        count: 2,
        interval: 6.5,
        baseHpThreshold: 0.78,
        isBossWave: true,
        hpMult: 1.25,
        dmgMult: 1.2,
      },
      {
        zombieId: 'spitter',
        delay: 0,
        count: 3,
        interval: 4.5,
        baseHpThreshold: 0.78,
        hpMult: 1.15,
        dmgMult: 1.15,
      },
      {
        zombieId: 'conehead',
        delay: 0,
        count: 4,
        interval: 3.5,
        baseHpThreshold: 0.4,
        hpMult: 1.2,
        dmgMult: 1.15,
      },
    ],
  },
  {
    id: 'cemetery',
    index: 3,
    name: 'Nghĩa Trang Trăng Sáng',
    subtitle: 'Trận quyết chiến với Trùm Xác Chúa hùng mạnh',
    backgroundUrl: '/src/assets/images/stage_cemetery_1798339775309.jpg',
    groundTint: 'rgba(148, 163, 184, 0.08)',
    roadTopColor: '#2d313d',
    roadLineColor: 'rgba(253, 230, 138, 0.35)',
    ambientGlow: 'rgba(253, 224, 150, 0.12)',
    enemyBaseHp: 4800,
    rewardCoins: 550,
    startingWallet: 320,
    difficultyLabel: 'Khó',
    waves: [
      { zombieId: 'walker', delay: 1.5, count: 6, interval: 3.0, hpMult: 1.35, dmgMult: 1.2 },
      { zombieId: 'conehead', delay: 10, count: 4, interval: 8.5, hpMult: 1.3, dmgMult: 1.2 },
      { zombieId: 'sprinter', delay: 18, count: 6, interval: 3.2, hpMult: 1.25, dmgMult: 1.2 },
      { zombieId: 'spitter', delay: 26, count: 4, interval: 8.5, hpMult: 1.25, dmgMult: 1.2 },
      { zombieId: 'brute', delay: 40, count: 2, interval: 16, hpMult: 1.2, dmgMult: 1.2 },
      { zombieId: 'walker', delay: 56, count: 18, interval: 2.3, hpMult: 1.35, dmgMult: 1.25 },
      {
        zombieId: 'boss',
        delay: 0,
        count: 1,
        interval: 1,
        baseHpThreshold: 0.85,
        isBossWave: true,
        hpMult: 1.0,
        dmgMult: 1.0,
      },
      {
        zombieId: 'sprinter',
        delay: 0,
        count: 5,
        interval: 2.8,
        baseHpThreshold: 0.85,
        hpMult: 1.25,
        dmgMult: 1.2,
      },
      {
        zombieId: 'spitter',
        delay: 0,
        count: 3,
        interval: 4.5,
        baseHpThreshold: 0.65,
        hpMult: 1.25,
        dmgMult: 1.2,
      },
      {
        zombieId: 'brute',
        delay: 0,
        count: 2,
        interval: 7.5,
        baseHpThreshold: 0.42,
        hpMult: 1.25,
        dmgMult: 1.2,
      },
    ],
  },
];

export const DEFAULT_SAVE: SaveData = {
  coins: 0,
  clearedStages: [],
  unitLevels: {
    militia: 1,
    shield: 1,
    sniper: 1,
    flamer: 1,
    grenadier: 1,
    mecha: 1,
  },
  baseLevel: 1,
  walletBoostLevel: 1,
  muted: false,
};

const SAVE_KEY = 'chien_tuyen_xac_song_save_v1';

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      coins: typeof parsed.coins === 'number' ? Math.max(0, Math.floor(parsed.coins)) : 0,
      clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages : [],
      unitLevels: { ...DEFAULT_SAVE.unitLevels, ...(parsed.unitLevels ?? {}) },
      baseLevel: typeof parsed.baseLevel === 'number' ? Math.max(1, Math.min(MAX_UPGRADE_LEVEL, parsed.baseLevel)) : 1,
      walletBoostLevel:
        typeof parsed.walletBoostLevel === 'number'
          ? Math.max(1, Math.min(MAX_UPGRADE_LEVEL, parsed.walletBoostLevel))
          : 1,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function getUnitScaledStats(unitId: UnitId, level: number): { hp: number; damage: number } {
  const base = UNITS[unitId];
  const mult = 1 + (level - 1) * 0.16;
  return {
    hp: Math.round(base.hp * mult),
    damage: Math.round(base.damage * mult),
  };
}

export function getUnitUpgradeCost(level: number): number {
  return Math.round(60 + (level - 1) * 75 + Math.pow(level - 1, 1.45) * 28);
}

export function getBaseMaxHp(baseLevel: number): number {
  return Math.round(1600 + (baseLevel - 1) * 350);
}

export function getWalletCapForLevel(walletLevel: number): number {
  return 450 + (walletLevel - 1) * 260;
}

export function getWalletIncomeForLevel(walletLevel: number, boostLevel: number): number {
  const baseIncome = 38 + (walletLevel - 1) * 22;
  const boostMult = 1 + (boostLevel - 1) * 0.12;
  return Math.round(baseIncome * boostMult);
}

export function getWalletUpgradeCost(walletLevel: number): number {
  return 110 + (walletLevel - 1) * 115;
}
