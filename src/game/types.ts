export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

export type UnitId = 'militia' | 'shield' | 'sniper' | 'flamer' | 'grenadier' | 'mecha';

export type EvolutionKey = 'a' | 'b';

export interface UnitEvolutionOption {
  key: EvolutionKey;
  name: string;
  shortDesc: string;
  accent: string;
}

export type ZombieId = 'walker' | 'sprinter' | 'conehead' | 'spitter' | 'brute' | 'boss' | 'knight_boss' | 'axe_boss';

export type StageId =
  | 'suburbs'
  | 'overpass'
  | 'cemetery'
  | 'dockyard'
  | 'factory'
  | 'station'
  | 'citadel'
  | 'quarantine'
  | 'reactor'
  | 'abyss';

export interface UnitDefinition {
  id: UnitId;
  name: string;
  role: string;
  cost: number;
  cooldown: number; // seconds
  hp: number;
  damage: number;
  range: number;
  attackRate: number; // seconds between full cycles
  windup: number; // seconds before damage lands
  speed: number; // logical px/sec
  knockbacks: number;
  aoe: boolean;
  ranged: boolean;
  projectileType?: 'bullet' | 'flame' | 'grenade' | 'baseball' | 'fireball' | 'firework' | 'beam' | 'shell';
  knockbackPower: number; // px push on target
  width: number;
  height: number;
  accent: string;
  hotkey: string;
}

export interface ZombieDefinition {
  id: ZombieId;
  name: string;
  hp: number;
  damage: number;
  range: number;
  attackRate: number;
  windup: number;
  speed: number;
  knockbacks: number;
  aoe: boolean;
  ranged: boolean;
  bounty: number;
  knockbackPower: number;
  width: number;
  height: number;
  isBoss?: boolean;
  accent: string;
}

export interface WaveEntry {
  zombieId: ZombieId;
  /** Seconds after stage start before spawning begins (ignored when baseHpThreshold is set) */
  delay: number;
  /** Number of zombies to spawn in this group */
  count: number;
  /** Seconds between consecutive spawns in this group */
  interval: number;
  /** If set, triggers once Enemy Base HP ratio drops to or below this value */
  baseHpThreshold?: number;
  /** Triggers dramatic boss warning + lane shockwave */
  isBossWave?: boolean;
  /** Stat multiplier for late stages */
  hpMult?: number;
  dmgMult?: number;
}

export interface StageDefinition {
  id: StageId;
  chapter: 1 | 2 | 3;
  index: number;
  name: string;
  subtitle: string;
  backgroundUrl: string;
  groundTint: string;
  roadTopColor: string;
  roadLineColor: string;
  ambientGlow: string;
  enemyBaseHp: number;
  rewardCoins: number;
  startingWallet: number;
  difficultyLabel: string;
  reanimateCurse?: boolean;
  meatDropHazard?: boolean;
  explosiveMeatDeath?: boolean;
  waves: WaveEntry[];
}

export interface Entity {
  uid: number;
  side: 'player' | 'enemy';
  defId: UnitId | ZombieId;
  x: number;
  yOffset: number; // vertical arc offset during knockback
  laneOffset: number; // tiny z-depth stagger so crowded units look natural
  hp: number;
  maxHp: number;
  damage: number;
  range: number;
  attackRate: number;
  windup: number;
  speed: number;
  knockbacks: number;
  kbRemaining: number;
  nextKbHp: number;
  aoe: boolean;
  ranged: boolean;
  bounty: number;
  knockbackPower: number;
  width: number;
  height: number;
  isBoss: boolean;
  accent: string;
  state: 'walk' | 'windup' | 'recover' | 'knockback';
  stateTimer: number;
  walkPhase: number;
  hitFlash: number;
  kbVx: number;
  kbVy: number;
  attackExecuted: boolean;
  scaleX: number;
  scaleY: number;
  buffStacks: number;
  buffScale: number;
  poisonTimer: number;
  poisonTick: number;
  burnTimer: number;
  burnTick: number;
  moraleTimer: number;
  heat: number;
  overheatTimer: number;
  revivesRemaining: number;
  resistTimer: number;
  axeCleaveTimer: number;
  specialCooldown: number;
  chargeWindup: number;
  evolution?: EvolutionKey;
}

export interface MeatDrop {
  uid: number;
  x: number;
  yOffset: number;
  vx?: number;
  vy: number;
  laneOffset: number;
  life: number;
  maxLife: number;
  rotation: number;
}

export interface Projectile {
  uid: number;
  side: 'player' | 'enemy';
  kind: 'bullet' | 'flame' | 'grenade' | 'acid' | 'baseball' | 'fireball' | 'firework' | 'beam' | 'shell';
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  damage: number;
  splashRadius: number;
  knockbackPower: number;
  life: number;
  maxLife: number;
  targetX?: number;
  pierceRemaining?: number;
  hitIds?: number[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'spark' | 'smoke' | 'star' | 'ring';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface HudSnapshot {
  wallet: number;
  maxWallet: number;
  walletLevel: number;
  walletUpgradeCost: number;
  maxWalletLevel: number;
  incomePerSec: number;
  cannonCharge: number; // 0 to 1
  playerBaseHp: number;
  playerBaseMaxHp: number;
  enemyBaseHp: number;
  enemyBaseMaxHp: number;
  unitCooldowns: Record<UnitId, number>; // remaining seconds
  unitMaxCooldowns: Record<UnitId, number>;
  zombiesDefeated: number;
  unitsDeployed: number;
  elapsedSeconds: number;
  speedMultiplier: 1 | 2;
  bossWarning: string | null;
  playerUnitCount: number;
  enemyUnitCount: number;
  maxPlayerUnits: number;
  coinsEarnedInRun: number;
}

export interface SaveData {
  coins: number;
  clearedStages: StageId[];
  unitLevels: Record<UnitId, number>;
  evolutionChoices: Partial<Record<UnitId, EvolutionKey>>;
  baseLevel: number;
  walletBoostLevel: number;
  muted: boolean;
}
