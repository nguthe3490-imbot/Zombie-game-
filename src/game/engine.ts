import { soundEngine } from './audio';
import {
  BASE_HIT_RADIUS,
  ENEMY_BASE_X,
  EVOLUTION_LEVEL,
  GROUND_Y,
  MAX_PLAYER_UNITS,
  MAX_WALLET_LEVEL,
  PLAYER_BASE_X,
  UNITS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  ZOMBIES,
  getBaseMaxHp,
  getEvolutionOption,
  getUnitScaledStats,
  getWalletCapForLevel,
  getWalletIncomeForLevel,
  getWalletUpgradeCost,
} from './data';
import { drawEnemyBase, drawEntity, drawMeatDrop, drawPlayerBase } from './sprites';
import type {
  Entity,
  FloatingText,
  HudSnapshot,
  MeatDrop,
  Particle,
  Projectile,
  SaveData,
  StageDefinition,
  UnitId,
  ZombieId,
} from './types';

interface ActiveWave {
  zombieId: ZombieId;
  remaining: number;
  timer: number;
  interval: number;
  triggered: boolean;
  baseHpThreshold?: number;
  isBossWave?: boolean;
  hpMult: number;
  dmgMult: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onVictory: (summary: { zombiesDefeated: number; unitsDeployed: number; elapsedSeconds: number; coinsEarned: number }) => void;
  onDefeat: (summary: { zombiesDefeated: number; unitsDeployed: number; elapsedSeconds: number; coinsEarned: number }) => void;
}

const CANNON_CHARGE_SECONDS = 18;
const SHIELD_AURA_RADIUS = 155;
const MAX_PARTICLES = 100;
const MAX_FLOATS = 24;

export class BattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private stage: StageDefinition;
  private save: SaveData;

  private rafId: number | null = null;
  private lastTime = 0;
  private running = false;
  private paused = false;
  private ended = false;
  private hudTimer = 0;
  private uidCounter = 1;

  // World visual assets + offscreen baked background cache
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;
  private bgCache: HTMLCanvasElement | null = null;
  private bgCacheDirty = true;
  private targetScratch: Entity[] = [];

  // Juice / FX
  private time = 0;
  private hitstop = 0;
  private shakeIntensity = 0;
  private playerBaseShake = 0;
  private enemyBaseShake = 0;
  private cannonFlash = 0;
  private cannonBeamX = 0;
  private cannonBeamActive = false;
  private bossShockwaveTimer = 0;
  private bossWarningText: string | null = null;
  private bossWarningTimer = 0;
  private whiteFlash = 0;

  // Game resources & state
  private wallet = 0;
  private walletLevel = 1;
  private cannonCharge = 0.25;
  private speedMultiplier: 1 | 2 = 1;
  private playerBaseHp = 1600;
  private playerBaseMaxHp = 1600;
  private enemyBaseHp = 1800;
  private enemyBaseMaxHp = 1800;
  private elapsedSeconds = 0;
  private zombiesDefeated = 0;
  private unitsDeployed = 0;
  private coinsEarnedInRun = 0;

  private cooldowns: Record<UnitId, number> = {
    militia: 0,
    shield: 0,
    sniper: 0,
    flamer: 0,
    grenadier: 0,
    mecha: 0,
  };

  private entities: Entity[] = [];
  private meatDrops: MeatDrop[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private floats: FloatingText[] = [];
  private waves: ActiveWave[] = [];

  // Resize tracking
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private baseImmuneFloatAt = -1;

  constructor(canvas: HTMLCanvasElement, stage: StageDefinition, save: SaveData, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context');
    }
    this.ctx = ctx;
    this.stage = stage;
    this.save = save;
    this.callbacks = callbacks;
    this.loadStage(stage, save);
  }

  public loadStage(stage: StageDefinition, save: SaveData): void {
    this.stage = stage;
    this.save = save;
    this.ended = false;
    this.paused = false;

    this.walletLevel = 1;
    this.wallet = stage.startingWallet;
    this.cannonCharge = 0.35;
    this.speedMultiplier = 1;

    this.playerBaseMaxHp = getBaseMaxHp(save.baseLevel);
    this.playerBaseHp = this.playerBaseMaxHp;
    this.enemyBaseMaxHp = stage.enemyBaseHp;
    this.enemyBaseHp = stage.enemyBaseHp;

    this.elapsedSeconds = 0;
    this.zombiesDefeated = 0;
    this.unitsDeployed = 0;
    this.coinsEarnedInRun = 0;
    this.hitstop = 0;
    this.shakeIntensity = 0;
    this.playerBaseShake = 0;
    this.enemyBaseShake = 0;
    this.cannonFlash = 0;
    this.cannonBeamActive = false;
    this.bossShockwaveTimer = 0;
    this.bossWarningText = null;
    this.bossWarningTimer = 0;
    this.whiteFlash = 0;
    this.baseImmuneFloatAt = -1;

    this.cooldowns = {
      militia: 0,
      shield: 0,
      sniper: 0,
      flamer: 0,
      grenadier: 0,
      mecha: 0,
    };

    this.entities = [];
    this.meatDrops = [];
    this.projectiles = [];
    this.particles = [];
    this.floats = [];

    this.waves = stage.waves.map((w) => ({
      zombieId: w.zombieId,
      remaining: w.count,
      timer: w.delay,
      interval: w.interval,
      triggered: w.baseHpThreshold === undefined,
      baseHpThreshold: w.baseHpThreshold,
      isBossWave: w.isBossWave,
      hpMult: w.hpMult ?? 1,
      dmgMult: w.dmgMult ?? 1,
    }));

    this.bgLoaded = false;
    this.bgCacheDirty = true;
    const img = new Image();
    img.onload = () => {
      if (this.stage.backgroundUrl === stage.backgroundUrl) {
        this.bgImage = img;
        this.bgLoaded = true;
        this.bgCacheDirty = true;
      }
    };
    img.src = stage.backgroundUrl;

    this.pushHud();
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public destroy(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.bgCache = null;
    this.bgImage = null;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.lastTime = performance.now();
  }

  public toggleSpeed(): 1 | 2 {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.pushHud();
    return this.speedMultiplier;
  }

  public updateSave(save: SaveData): void {
    this.save = save;
  }

  public resize(width: number, height: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.bgCacheDirty = true;
    this.render();
  }

  private rebuildBgCache(): void {
    if (!this.bgCache) {
      this.bgCache = document.createElement('canvas');
    }
    const bw = Math.round(this.viewW * this.dpr);
    const bh = Math.round(this.viewH * this.dpr);
    if (this.bgCache.width !== bw) this.bgCache.width = bw;
    if (this.bgCache.height !== bh) this.bgCache.height = bh;

    const bctx = this.bgCache.getContext('2d');
    if (!bctx) return;

    bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    bctx.fillStyle = '#1c1917';
    bctx.fillRect(0, 0, this.viewW, this.viewH);

    const bgScale = Math.max(this.viewW / WORLD_WIDTH, this.viewH / WORLD_HEIGHT);
    const bgDrawW = WORLD_WIDTH * bgScale;
    const bgDrawH = WORLD_HEIGHT * bgScale;
    const bgOffsetX = (this.viewW - bgDrawW) / 2;
    const bgOffsetY = (this.viewH - bgDrawH) * 0.55;

    bctx.save();
    bctx.translate(bgOffsetX, bgOffsetY);
    bctx.scale(bgScale, bgScale);
    if (this.bgLoaded && this.bgImage) {
      bctx.drawImage(this.bgImage, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      bctx.fillStyle = this.stage.ambientGlow;
      bctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    } else {
      const grad = bctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
      grad.addColorStop(0, '#f5d08a');
      grad.addColorStop(0.68, '#d9e3c8');
      grad.addColorStop(0.68, this.stage.roadTopColor);
      grad.addColorStop(1, '#292524');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
    bctx.restore();

    // Bake subtle ground darkening strip once too
    const worldScale = Math.min(this.viewW / WORLD_WIDTH, (this.viewH * 0.92) / (GROUND_Y + 95));
    const clampedScale = Math.max(0.28, Math.min(bgScale, worldScale));
    const targetGroundScreenY = Math.min(this.viewH - 102, Math.max(this.viewH * 0.68, this.viewH - 118));
    const roadTop = targetGroundScreenY - 22 * clampedScale;
    const roadH = 68 * clampedScale;
    const roadGrad = bctx.createLinearGradient(0, roadTop, 0, roadTop + roadH);
    roadGrad.addColorStop(0, 'rgba(20, 16, 12, 0)');
    roadGrad.addColorStop(0.55, 'rgba(20, 16, 12, 0.24)');
    roadGrad.addColorStop(1, 'rgba(20, 16, 12, 0.08)');
    bctx.fillStyle = roadGrad;
    bctx.fillRect(0, roadTop, this.viewW, roadH);

    this.bgCacheDirty = false;
  }

  private insertEntitySorted(entity: Entity): void {
    let i = this.entities.length;
    while (i > 0 && this.entities[i - 1].laneOffset > entity.laneOffset) {
      i -= 1;
    }
    this.entities.splice(i, 0, entity);
  }

  private insertMeatSorted(meat: MeatDrop): void {
    let i = this.meatDrops.length;
    while (i > 0 && this.meatDrops[i - 1].laneOffset > meat.laneOffset) {
      i -= 1;
    }
    this.meatDrops.splice(i, 0, meat);
  }

  public deployUnit(unitId: UnitId): boolean {
    if (this.paused || this.ended) return false;
    const def = UNITS[unitId];
    if (this.cooldowns[unitId] > 0) return false;
    if (this.wallet < def.cost) return false;
    const playerCount = this.entities.reduce((n, e) => n + (e.side === 'player' ? 1 : 0), 0);
    if (playerCount >= MAX_PLAYER_UNITS) {
      this.addFloat(PLAYER_BASE_X - 90, GROUND_Y - 150, 'Đầy quân!', '#fca5a5', 1.0);
      return false;
    }

    const level = this.save.unitLevels[unitId] ?? 1;
    const scaled = getUnitScaledStats(unitId, level);
    const evo = level >= EVOLUTION_LEVEL ? this.save.evolutionChoices[unitId] : undefined;
    const evoOpt = getEvolutionOption(unitId, evo);

    let hp = scaled.hp;
    let damage = scaled.damage;
    let range = def.range;
    let attackRate = def.attackRate;
    let aoe = def.aoe;
    let ranged = def.ranged;
    let knockbackPower = def.knockbackPower;

    // Apply Level 5 Evolution upgrades
    if (evo === 'a') {
      switch (unitId) {
        case 'militia': // Gậy Sắt: tăng sát thương & tầm đánh
          damage = Math.round(damage * 1.45);
          range = 112;
          knockbackPower = 26;
          break;
        case 'shield': // Khiên Bảo Vệ: hồi máu & giảm 35% sát thương đồng minh quanh
          hp = Math.round(hp * 1.32);
          damage = Math.round(damage * 1.15);
          knockbackPower = 30;
          break;
        case 'sniper': // Xạ Kích: bắn xuyên nhiều zombie
          damage = Math.round(damage * 1.12);
          range += 45;
          knockbackPower = 26;
          break;
        case 'flamer': // Súng Phun Lửa: gây cháy liên tục
          damage = Math.round(damage * 1.2);
          range += 25;
          break;
        case 'grenadier': // Pháo Hoa: nổ màu sắc & tăng sĩ khí đồng đội
          damage = Math.round(damage * 1.15);
          range += 30;
          break;
        case 'mecha': // Cơ Giáp Hạng Nặng (Zaku II): hỏa lực bazooka & sức mạnh cận chiến
          hp = Math.round(hp * 1.4);
          damage = Math.round(damage * 1.32);
          range = 295;
          ranged = true;
          aoe = true;
          knockbackPower = 82;
          break;
      }
    } else if (evo === 'b') {
      switch (unitId) {
        case 'militia': // Gậy Bóng Chày: đánh bóng tầm xa & hất văng zombie gần
          range = 310;
          ranged = true;
          knockbackPower = 48;
          break;
        case 'shield': // Khiên Xung Kích: lao húc sát thương lớn & miễn thịt độc quanh
          hp = Math.round(hp * 1.25);
          damage = Math.round(damage * 1.2);
          knockbackPower = 56;
          aoe = true;
          break;
        case 'sniper': // Xạ Y: bắn nhanh hơn & sát thương cao hơn
          damage = Math.round(damage * 1.42);
          attackRate *= 0.65;
          break;
        case 'flamer': // Cầu Lửa: tầm bắn xa hơn & nổ cực to
          range += 155;
          damage = Math.round(damage * 1.32);
          attackRate = Math.max(1.45, attackRate * 1.16);
          knockbackPower = 38;
          break;
        case 'grenadier': // Pháo Kích: bắn nhanh hơn nhưng dễ nóng họng pháo
          damage = Math.round(damage * 1.18);
          attackRate *= 0.54;
          break;
        case 'mecha': // Cơ Giáp Tấn Công (RX-78): Beam Rifle & Beam Saber
          hp = Math.round(hp * 1.28);
          damage = Math.round(damage * 1.26);
          range = 345;
          attackRate *= 0.82;
          ranged = true;
          aoe = true;
          knockbackPower = 72;
          break;
      }
    }

    this.wallet -= def.cost;
    this.cooldowns[unitId] = def.cooldown;
    this.unitsDeployed += 1;

    const unit: Entity = {
      uid: this.uidCounter++,
      side: 'player',
      defId: unitId,
      x: PLAYER_BASE_X - 58,
      yOffset: 0,
      laneOffset: (Math.random() - 0.5) * 18,
      hp,
      maxHp: hp,
      damage,
      range,
      attackRate,
      windup: def.windup,
      speed: def.speed,
      knockbacks: def.knockbacks,
      kbRemaining: def.knockbacks,
      nextKbHp: def.knockbacks > 1 ? hp * ((def.knockbacks - 1) / def.knockbacks) : -1,
      aoe,
      ranged,
      bounty: 0,
      knockbackPower,
      width: def.width,
      height: def.height,
      isBoss: false,
      accent: evoOpt?.accent ?? def.accent,
      state: 'walk',
      stateTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      kbVx: 0,
      kbVy: 0,
      attackExecuted: false,
      scaleX: 1.18,
      scaleY: 0.85,
      buffStacks: 0,
      buffScale: 1,
      poisonTimer: 0,
      poisonTick: 0,
      burnTimer: 0,
      burnTick: 0,
      moraleTimer: 0,
      heat: 0,
      overheatTimer: 0,
      revivesRemaining: 0,
      resistTimer: 0,
      axeCleaveTimer: 0,
      specialCooldown: unitId === 'shield' && (evo === 'a' || evo === 'b') ? 2.2 : 0,
      chargeWindup: 0,
      evolution: evo,
    };

    this.insertEntitySorted(unit);
    soundEngine.playDeploy();
    this.spawnDust(unit.x, GROUND_Y + unit.laneOffset, 5, '#e7e5e4');
    this.pushHud();
    return true;
  }

  public upgradeWallet(): boolean {
    if (this.paused || this.ended) return false;
    if (this.walletLevel >= MAX_WALLET_LEVEL) return false;
    const cost = getWalletUpgradeCost(this.walletLevel);
    if (this.wallet < cost) return false;

    this.wallet -= cost;
    this.walletLevel += 1;
    soundEngine.playUpgrade();
    this.addFloat(PLAYER_BASE_X - 20, GROUND_Y - 230, `Ví Lv.${this.walletLevel}!`, '#fde047', 1.25);
    this.spawnSparkBurst(PLAYER_BASE_X - 20, GROUND_Y - 190, 12, '#facc15');
    this.pushHud();
    return true;
  }

  public fireCannon(): boolean {
    if (this.paused || this.ended) return false;
    if (this.cannonCharge < 1) return false;

    this.cannonCharge = 0;
    this.cannonFlash = 1.0;
    this.cannonBeamActive = true;
    this.cannonBeamX = PLAYER_BASE_X - 96;
    this.whiteFlash = 0.45;
    this.hitstop = 0.06;
    this.shakeIntensity = 18;
    soundEngine.playCannonFire();

    // Damage & knock back ALL zombies across the lane
    const cannonDamage = 135 + (this.save.baseLevel - 1) * 45;
    for (const e of this.entities) {
      if (e.side !== 'enemy') continue;
      this.applyDamage(e, cannonDamage, true);
      if (e.hp > 0) {
        this.triggerKnockback(e, e.isBoss ? 85 : 155, 1.0);
      }
    }

    // Visual ring at muzzle
    this.particles.push({
      x: PLAYER_BASE_X - 102,
      y: GROUND_Y - 160,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: 26,
      color: '#38bdf8',
      alpha: 0.95,
      life: 0.45,
      maxLife: 0.45,
      shape: 'ring',
    });

    this.pushHud();
    return true;
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const clampedDt = Math.min(Math.max(rawDt, 0), 0.05);

    if (!this.paused && !this.ended) {
      const simDt = clampedDt * this.speedMultiplier;
      this.step(simDt);
      this.render();

      this.hudTimer += clampedDt;
      if (this.hudTimer >= 0.1) {
        this.hudTimer = 0;
        this.pushHud();
      }
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private step(dt: number): void {
    this.time += dt;

    // Decay visual juice even during hitstop
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 42);
    this.playerBaseShake = Math.max(0, this.playerBaseShake - dt * 3.8);
    this.enemyBaseShake = Math.max(0, this.enemyBaseShake - dt * 3.8);
    this.cannonFlash = Math.max(0, this.cannonFlash - dt * 2.8);
    this.whiteFlash = Math.max(0, this.whiteFlash - dt * 2.2);

    if (this.bossWarningTimer > 0) {
      this.bossWarningTimer -= dt;
      if (this.bossWarningTimer <= 0) {
        this.bossWarningText = null;
      }
    }

    if (this.bossShockwaveTimer > 0) {
      this.bossShockwaveTimer = Math.max(0, this.bossShockwaveTimer - dt);
    }

    if (this.cannonBeamActive) {
      this.cannonBeamX -= dt * 2400;
      if (this.cannonBeamX < ENEMY_BASE_X - 60) {
        this.cannonBeamActive = false;
      }
    }

    // Brief hitstop freeze for heavy impacts
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }

    this.elapsedSeconds += dt;

    // Regenerate wallet energy
    const maxWallet = getWalletCapForLevel(this.walletLevel);
    const income = getWalletIncomeForLevel(this.walletLevel, this.save.walletBoostLevel);
    this.wallet = Math.min(maxWallet, this.wallet + income * dt);

    // Charge shockwave cannon
    this.cannonCharge = Math.min(1, this.cannonCharge + dt / CANNON_CHARGE_SECONDS);

    // Unit cooldowns
    (Object.keys(this.cooldowns) as UnitId[]).forEach((id) => {
      if (this.cooldowns[id] > 0) {
        this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
      }
    });

    // Update wave spawner
    this.updateWaves(dt);

    // Update entities
    this.updateEntities(dt);

    // Update projectiles
    this.updateProjectiles(dt);

    // Update toxic meat drops (zombies eat to empower, player units step to get poisoned)
    this.updateMeatDrops(dt);

    // Update particles & floating text
    this.updateParticles(dt);

    // Clean dead entities in-place (and on cursed stages, reanimate fallen player units as zombies!)
    const reanimations: Array<{ defId: UnitId; x: number; laneOffset: number }> = [];
    const newMeatSpawns: Array<{ x: number; laneOffset: number; vx?: number; vy?: number }> = [];
    const meatExplosions: Array<{ x: number; laneOffset: number; maxHp: number; isBoss: boolean; defId: string }> = [];
    let writeIdx = 0;
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      if (e.hp > 0) {
        this.entities[writeIdx++] = e;
        continue;
      }
      // Chúa Tể Chiến Rìu (Stage 10): revives TWICE with escalating skills!
      if (e.side === 'enemy' && e.defId === 'axe_boss' && e.revivesRemaining > 0) {
        this.triggerAxeBossRevive(e);
        this.entities[writeIdx++] = e;
        continue;
      }
      if (e.side === 'enemy') {
        this.zombiesDefeated += 1;
        const maxW = getWalletCapForLevel(this.walletLevel);
        this.wallet = Math.min(maxW, this.wallet + e.bounty);
        const coinDrop = e.isBoss ? 120 : e.defId === 'brute' ? 30 : 8;
        this.coinsEarnedInRun += coinDrop;
        this.addFloat(e.x, GROUND_Y - e.height * e.buffScale - 10, `+${e.bounty}`, '#fde047', e.isBoss ? 1.4 : 0.95);
        this.spawnSparkBurst(e.x, GROUND_Y - e.height * e.buffScale * 0.5, e.isBoss ? 16 : 8, e.accent);
        soundEngine.playZombieDie();
        if (e.defId === 'axe_boss') {
          this.bossWarningText = 'Ổ xác đã mất khiên bất tử!';
          this.bossWarningTimer = 3.0;
          this.addFloat(ENEMY_BASE_X, GROUND_Y - 295, 'Phá khiên!', '#fde047', 1.32);
          this.spawnSparkBurst(ENEMY_BASE_X, GROUND_Y - 120, 22, '#c084fc');
          this.particles.push({
            x: ENEMY_BASE_X,
            y: GROUND_Y - 110,
            vx: 0,
            vy: 0,
            gravity: 0,
            size: 56,
            color: '#c084fc',
            alpha: 0.96,
            life: 0.55,
            maxLife: 0.55,
            shape: 'ring',
          });
        }
        if (this.stage.explosiveMeatDeath) {
          meatExplosions.push({
            x: e.x,
            laneOffset: e.laneOffset,
            maxHp: e.maxHp,
            isBoss: e.isBoss,
            defId: e.defId,
          });
        } else if (this.stage.meatDropHazard) {
          newMeatSpawns.push({ x: e.x, laneOffset: e.laneOffset });
        }
      } else if (this.stage.reanimateCurse) {
        reanimations.push({ defId: e.defId as UnitId, x: e.x, laneOffset: e.laneOffset });
      } else {
        this.spawnDust(e.x, GROUND_Y + e.laneOffset - 22, 6, '#e7e5e4');
      }
    }
    this.entities.length = writeIdx;

    for (const boom of meatExplosions) {
      this.triggerExplosiveMeatDeath(boom.x, boom.laneOffset, boom.maxHp, boom.isBoss, boom.defId);
    }

    for (const spot of newMeatSpawns) {
      this.spawnMeatDrop(spot.x, spot.laneOffset, spot.vx, spot.vy);
    }

    for (const fallen of reanimations) {
      this.reanimateAsZombie(fallen.defId, fallen.x, fallen.laneOffset);
    }

    // Check victory / defeat
    if (this.enemyBaseHp <= 0 && !this.ended) {
      this.enemyBaseHp = 0;
      this.ended = true;
      this.coinsEarnedInRun += this.stage.rewardCoins;
      this.shakeIntensity = 20;
      this.spawnSparkBurst(ENEMY_BASE_X, GROUND_Y - 120, 34, '#f59e0b');
      soundEngine.playVictory();
      this.pushHud();
      this.callbacks.onVictory({
        zombiesDefeated: this.zombiesDefeated,
        unitsDeployed: this.unitsDeployed,
        elapsedSeconds: Math.round(this.elapsedSeconds),
        coinsEarned: this.coinsEarnedInRun,
      });
    } else if (this.playerBaseHp <= 0 && !this.ended) {
      this.playerBaseHp = 0;
      this.ended = true;
      this.shakeIntensity = 20;
      this.spawnSparkBurst(PLAYER_BASE_X, GROUND_Y - 120, 30, '#ef4444');
      soundEngine.playDefeat();
      this.pushHud();
      this.callbacks.onDefeat({
        zombiesDefeated: this.zombiesDefeated,
        unitsDeployed: this.unitsDeployed,
        elapsedSeconds: Math.round(this.elapsedSeconds),
        coinsEarned: this.coinsEarnedInRun,
      });
    }
  }

  private updateWaves(dt: number): void {
    const enemyRatio = this.enemyBaseHp / this.enemyBaseMaxHp;
    for (const w of this.waves) {
      if (w.remaining <= 0) continue;
      if (!w.triggered && w.baseHpThreshold !== undefined && enemyRatio <= w.baseHpThreshold) {
        w.triggered = true;
        w.timer = 0.1;
        if (w.isBossWave) {
          const msg =
            w.zombieId === 'axe_boss'
              ? 'Chúa Tể Chiến Rìu xuất hiện!'
              : w.zombieId === 'knight_boss'
              ? 'Hiệp Sĩ Xác Sống xuất hiện!'
              : w.zombieId === 'boss'
              ? 'Trùm Xác Chúa xuất hiện!'
              : 'Quái khổng lồ tiến công!';
          this.triggerBossWave(msg);
        }
      }
      if (!w.triggered) continue;
      w.timer -= dt;
      if (w.timer <= 0) {
        this.spawnZombie(w.zombieId, w.hpMult, w.dmgMult);
        w.remaining -= 1;
        w.timer = w.interval;
      }
    }
  }

  private triggerBossWave(message: string): void {
    this.bossWarningText = message;
    this.bossWarningTimer = 3.2;
    this.bossShockwaveTimer = 0.7;
    this.shakeIntensity = 20;
    this.hitstop = 0.065;
    this.whiteFlash = 0.35;
    soundEngine.playBossHorn();

    // Classic Battle Cats boss knockback pushing ALL player defenders backward!
    for (const e of this.entities) {
      if (e.side === 'player') {
        this.triggerKnockback(e, 190, 1.0);
      }
    }

    this.particles.push({
      x: ENEMY_BASE_X + 20,
      y: GROUND_Y - 60,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: 40,
      color: '#ef4444',
      alpha: 0.95,
      life: 0.65,
      maxLife: 0.65,
      shape: 'ring',
    });
  }

  private reanimateAsZombie(unitId: UnitId, x: number, laneOffset: number): void {
    const map: Record<UnitId, ZombieId> = {
      militia: 'walker',
      shield: 'conehead',
      sniper: 'sprinter',
      flamer: 'spitter',
      grenadier: 'conehead',
      mecha: 'brute',
    };
    const zombieId = map[unitId];
    const hpMult = unitId === 'grenadier' ? 1.15 : 1.0;
    const dmgMult = unitId === 'grenadier' ? 1.1 : 1.0;

    this.spawnZombie(zombieId, hpMult, dmgMult, {
      x: Math.max(ENEMY_BASE_X + 54, Math.min(PLAYER_BASE_X - 64, x)),
      laneOffset,
      isTurned: true,
    });

    soundEngine.playZombieTurn();
    this.addFloat(x, GROUND_Y + laneOffset - 88, 'Biến thành xác!', '#d8b4fe', 1.02);
    this.spawnDust(x, GROUND_Y + laneOffset - 18, 9, '#a855f7');
    this.spawnSparkBurst(x, GROUND_Y + laneOffset - 36, 10, '#bef264');
    this.particles.push({
      x,
      y: GROUND_Y + laneOffset - 26,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: 16,
      color: '#c084fc',
      alpha: 0.9,
      life: 0.42,
      maxLife: 0.42,
      shape: 'ring',
    });
  }

  private spawnZombie(
    id: ZombieId,
    hpMult = 1,
    dmgMult = 1,
    override?: { x: number; laneOffset: number; isTurned: boolean }
  ): void {
    const def = ZOMBIES[id];
    const hp = Math.round(def.hp * hpMult);
    const dmg = Math.round(def.damage * dmgMult);
    const isTurned = Boolean(override?.isTurned);
    const z: Entity = {
      uid: this.uidCounter++,
      side: 'enemy',
      defId: id,
      x: override ? override.x : ENEMY_BASE_X + 54,
      yOffset: 0,
      laneOffset: override ? override.laneOffset : (Math.random() - 0.5) * 18,
      hp,
      maxHp: hp,
      damage: dmg,
      range: def.range,
      attackRate: def.attackRate,
      windup: def.windup,
      speed: def.speed,
      knockbacks: def.knockbacks,
      kbRemaining: def.knockbacks,
      nextKbHp: def.knockbacks > 1 ? hp * ((def.knockbacks - 1) / def.knockbacks) : -1,
      aoe: def.aoe,
      ranged: def.ranged,
      bounty: isTurned ? Math.round(def.bounty * 0.35) : def.bounty,
      knockbackPower: def.knockbackPower,
      width: def.width,
      height: def.height,
      isBoss: Boolean(def.isBoss),
      accent: def.accent,
      state: isTurned ? 'recover' : 'walk',
      stateTimer: isTurned ? 0.45 : 0,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: isTurned ? 0.16 : 0,
      kbVx: 0,
      kbVy: 0,
      attackExecuted: false,
      scaleX: isTurned ? 0.72 : 1.15,
      scaleY: isTurned ? 1.32 : 0.88,
      buffStacks: 0,
      buffScale: 1,
      poisonTimer: 0,
      poisonTick: 0,
      burnTimer: 0,
      burnTick: 0,
      moraleTimer: 0,
      heat: 0,
      overheatTimer: 0,
      revivesRemaining: id === 'axe_boss' ? 2 : 0,
      resistTimer: 0,
      axeCleaveTimer: 0,
      specialCooldown: id === 'knight_boss' ? 3.8 : id === 'axe_boss' ? 3.0 : 0,
      chargeWindup: 0,
    };
    this.insertEntitySorted(z);
    if (!isTurned) {
      this.spawnDust(z.x, GROUND_Y + z.laneOffset, def.isBoss ? 12 : 4, '#a8a29e');
    }
  }

  private triggerExplosiveMeatDeath(
    x: number,
    laneOffset: number,
    maxHp: number,
    isBoss: boolean,
    defId: string
  ): void {
    const radius = isBoss ? 140 : 96;
    const blastDamage = isBoss
      ? Math.min(300, Math.max(110, Math.round(maxHp * 0.05)))
      : Math.min(180, Math.max(40, Math.round(maxHp * 0.08)));

    soundEngine.playExplosion();
    this.shakeIntensity = Math.max(this.shakeIntensity, isBoss ? 14 : 6);
    this.addFloat(x, GROUND_Y + laneOffset - 68, 'Nổ thịt!', '#bef264', isBoss ? 1.32 : 0.98);
    this.spawnSparkBurst(x, GROUND_Y + laneOffset - 28, isBoss ? 18 : 10, '#84cc16');
    this.spawnSparkBurst(x, GROUND_Y + laneOffset - 28, isBoss ? 10 : 6, '#ef4444');
    this.particles.push({
      x,
      y: GROUND_Y + laneOffset - 22,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: isBoss ? 34 : 20,
      color: '#a3e635',
      alpha: 0.92,
      life: 0.4,
      maxLife: 0.4,
      shape: 'ring',
    });

    // Splash blast & brief poison onto nearby player units
    for (let i = 0; i < this.entities.length; i++) {
      const target = this.entities[i];
      if (target.side !== 'player' || target.hp <= 0) continue;
      if (Math.abs(target.x - x) <= radius) {
        this.applyDamage(target, blastDamage, isBoss);
        if (target.hp > 0 && !this.isNearShieldEvolution(target, 'b')) {
          target.poisonTimer = Math.max(target.poisonTimer, 3.8);
          target.poisonTick = Math.min(target.poisonTick > 0 ? target.poisonTick : 0.45, 0.45);
        }
      }
    }

    // Spray toxic meat chunks outward left and right across the lane
    const chunkCount = isBoss ? 4 : defId === 'brute' ? 3 : 2;
    for (let i = 0; i < chunkCount; i++) {
      const spreadDir = i % 2 === 0 ? 1 : -1;
      const vx = spreadDir * (95 + Math.random() * 115 + Math.floor(i / 2) * 55);
      const vy = 245 + Math.random() * 95;
      const offsetLane = Math.max(-12, Math.min(12, laneOffset + (Math.random() - 0.5) * 14));
      this.spawnMeatDrop(x, offsetLane, vx, vy);
    }
  }

  private spawnMeatDrop(x: number, laneOffset: number, vx = 0, vyOverride?: number): void {
    // Keep field readable while allowing extra chunks on explosive death stages
    const maxDrops = this.stage.explosiveMeatDeath ? 16 : 10;
    if (this.meatDrops.length >= maxDrops) {
      this.meatDrops.shift();
    }
    this.insertMeatSorted({
      uid: this.uidCounter++,
      x: Math.max(ENEMY_BASE_X + 70, Math.min(PLAYER_BASE_X - 75, x)),
      yOffset: 22,
      vx,
      vy: vyOverride ?? 195 + Math.random() * 40,
      laneOffset,
      life: 16,
      maxLife: 16,
      rotation: (Math.random() - 0.5) * 0.45,
    });
  }

  private updateMeatDrops(dt: number): void {
    const alive: MeatDrop[] = [];
    for (const m of this.meatDrops) {
      m.life -= dt;
      if (m.life <= 0) continue;

      if (m.yOffset > 0 || m.vy > 0) {
        if (m.vx) {
          m.x = Math.max(ENEMY_BASE_X + 70, Math.min(PLAYER_BASE_X - 75, m.x + m.vx * dt));
          m.rotation += Math.sign(m.vx) * dt * 4.2;
        }
        m.vy -= 720 * dt;
        m.yOffset += m.vy * dt;
        if (m.yOffset <= 0) {
          m.yOffset = 0;
          m.vx = 0;
          m.vy = 0;
        }
        alive.push(m);
        continue;
      }

      let consumed = false;
      // Check grounded entities colliding with the meat
      for (const e of this.entities) {
        if (e.hp <= 0 || e.state === 'knockback') continue;
        const reach = e.side === 'enemy' ? 34 : 30;
        if (Math.abs(e.x - m.x) <= reach) {
          if (e.side === 'enemy') {
            // Zombie eats meat -> empower size, durability, and damage!
            if (e.buffStacks < 3) {
              e.buffStacks += 1;
              e.maxHp = Math.round(e.maxHp * 1.32);
              e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.35));
              e.damage = Math.round(e.damage * 1.28);
              e.nextKbHp = e.kbRemaining > 1 ? e.maxHp * ((e.kbRemaining - 1) / e.knockbacks) : -1;
              e.scaleX = 1.28;
              e.scaleY = 0.8;
              this.addFloat(
                e.x,
                GROUND_Y + e.laneOffset - e.height * e.buffScale - 18,
                'Cường hóa!',
                '#fb923c',
                1.08
              );
            } else {
              // Already max stack: still heals a bit when eating
              e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.25));
              this.addFloat(e.x, GROUND_Y + e.laneOffset - e.height * e.buffScale - 18, 'Hồi máu!', '#facc15', 0.92);
            }
            this.spawnSparkBurst(m.x, GROUND_Y + m.laneOffset - 16, 10, '#f97316');
            this.particles.push({
              x: m.x,
              y: GROUND_Y + m.laneOffset - 14,
              vx: 0,
              vy: 0,
              gravity: 0,
              size: 14,
              color: '#ef4444',
              alpha: 0.85,
              life: 0.35,
              maxLife: 0.35,
              shape: 'ring',
            });
            soundEngine.playMeatEat();
          } else {
            // Player unit steps on meat -> immune if inside Khiên Xung Kích aura!
            if (this.isNearShieldEvolution(e, 'b')) {
              this.addFloat(e.x, GROUND_Y + e.laneOffset - e.height - 16, 'Miễn nhiễm!', '#7dd3fc', 0.96);
              this.spawnSparkBurst(m.x, GROUND_Y + m.laneOffset - 16, 7, '#38bdf8');
            } else {
              e.poisonTimer = 6.0;
              e.poisonTick = Math.min(e.poisonTick > 0 ? e.poisonTick : 0.45, 0.45);
              this.addFloat(e.x, GROUND_Y + e.laneOffset - e.height - 16, 'Nhiễm độc!', '#a3e635', 1.0);
              this.spawnSparkBurst(m.x, GROUND_Y + m.laneOffset - 16, 10, '#84cc16');
              soundEngine.playPoison();
            }
          }
          consumed = true;
          break;
        }
      }

      if (!consumed) alive.push(m);
    }
    this.meatDrops = alive;
  }

  private updateEntities(dt: number): void {
    for (const e of this.entities) {
      // Smooth squash-and-stretch recovery & empowerment growth
      e.scaleX += (1 - e.scaleX) * Math.min(1, dt * 14);
      e.scaleY += (1 - e.scaleY) * Math.min(1, dt * 14);
      const targetBuffScale = 1 + e.buffStacks * 0.18;
      e.buffScale += (targetBuffScale - e.buffScale) * Math.min(1, dt * 7);
      e.hitFlash = Math.max(0, e.hitFlash - dt);

      // Poison damage-over-time on player units (purged immediately by Khiên Xung Kích aura)
      if (e.poisonTimer > 0 && e.hp > 0) {
        if (this.isNearShieldEvolution(e, 'b')) {
          e.poisonTimer = 0;
        } else {
          e.poisonTimer = Math.max(0, e.poisonTimer - dt);
          e.poisonTick -= dt;
          if (Math.random() < dt * 3.5) {
            this.particles.push({
              x: e.x + (Math.random() - 0.5) * e.width * 0.6,
              y: GROUND_Y + e.laneOffset - e.height * 0.55,
              vx: (Math.random() - 0.5) * 18,
              vy: -36 - Math.random() * 24,
              gravity: -15,
              size: 3 + Math.random() * 2.5,
              color: '#a3e635',
              alpha: 0.85,
              life: 0.45,
              maxLife: 0.45,
              shape: 'circle',
            });
          }
          if (e.poisonTick <= 0) {
            e.poisonTick = 0.6;
            const poisonDmg = Math.max(8, Math.round(e.maxHp * 0.045));
            e.hp -= poisonDmg;
            e.hitFlash = 0.08;
            this.addFloat(
              e.x + (Math.random() - 0.5) * 14,
              GROUND_Y + e.laneOffset - e.height - 6,
              `-${poisonDmg}`,
              '#a3e635',
              0.8
            );
          }
        }
      }

      // Burn DoT on zombies ignited by Súng Phun Lửa
      if (e.burnTimer > 0 && e.hp > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        e.burnTick -= dt;
        if (Math.random() < dt * 4.5 && this.particles.length < MAX_PARTICLES) {
          this.particles.push({
            x: e.x + (Math.random() - 0.5) * e.width * 0.65,
            y: GROUND_Y + e.laneOffset - e.height * (0.35 + Math.random() * 0.45),
            vx: (Math.random() - 0.5) * 24,
            vy: -48 - Math.random() * 34,
            gravity: -25,
            size: 4 + Math.random() * 3.5,
            color: Math.random() < 0.5 ? '#f97316' : '#fde047',
            alpha: 0.9,
            life: 0.34,
            maxLife: 0.34,
            shape: 'circle',
          });
        }
        if (e.burnTick <= 0) {
          e.burnTick = 0.55;
          const burnDmg = Math.min(95, Math.max(10, Math.round(e.maxHp * 0.036)));
          e.hp -= burnDmg;
          e.hitFlash = 0.08;
          this.addFloat(
            e.x + (Math.random() - 0.5) * 14,
            GROUND_Y + e.laneOffset - e.height - 8,
            `-${burnDmg}`,
            '#fb923c',
            0.8
          );
        }
      }

      // Morale buff timer (from Pháo Hoa)
      if (e.moraleTimer > 0) {
        e.moraleTimer = Math.max(0, e.moraleTimer - dt);
      }

      // Barrel cooling / overheat pause for Pháo Kích
      if (e.side === 'player' && e.defId === 'grenadier' && e.evolution === 'b') {
        if (e.overheatTimer > 0) {
          e.overheatTimer = Math.max(0, e.overheatTimer - dt);
          e.heat = Math.max(0, e.overheatTimer / 2.7);
          if (Math.random() < dt * 7 && this.particles.length < MAX_PARTICLES) {
            this.particles.push({
              x: e.x - 32 + (Math.random() - 0.5) * 12,
              y: GROUND_Y + e.laneOffset - 48,
              vx: -18 + (Math.random() - 0.5) * 26,
              vy: -42 - Math.random() * 28,
              gravity: -18,
              size: 5 + Math.random() * 5,
              color: '#e5e7eb',
              alpha: 0.65,
              life: 0.48,
              maxLife: 0.48,
              shape: 'smoke',
            });
          }
          if (e.overheatTimer <= 0) {
            e.heat = 0;
          } else {
            continue;
          }
        } else if (e.heat > 0) {
          e.heat = Math.max(0, e.heat - dt * 0.085);
        }
      }

      if (e.resistTimer > 0) {
        e.resistTimer = Math.max(0, e.resistTimer - dt);
      }

      if (e.state === 'knockback') {
        e.x += e.kbVx * dt;
        e.kbVy -= 760 * dt;
        e.yOffset += e.kbVy * dt;
        // Keep inside bases
        e.x = Math.max(ENEMY_BASE_X + 36, Math.min(PLAYER_BASE_X - 36, e.x));
        if (e.yOffset <= 0) {
          e.yOffset = 0;
          e.kbVy = 0;
          e.state = 'walk';
          e.scaleX = 1.24;
          e.scaleY = 0.78;
          this.spawnDust(e.x, GROUND_Y + e.laneOffset, 4, '#d6d3d1');
        }
        continue;
      }

      // Shield Lv.5 "Khiên Bảo Vệ": periodic healing pulse for nearby allies (also grants 35% DR via applyDamage)
      if (e.side === 'player' && e.defId === 'shield' && e.evolution === 'a') {
        e.specialCooldown -= dt;
        if (e.specialCooldown <= 0) {
          e.specialCooldown = 2.4;
          let healedCount = 0;
          for (let i = 0; i < this.entities.length; i++) {
            const ally = this.entities[i];
            if (ally.side !== 'player' || ally.hp <= 0 || ally.hp >= ally.maxHp) continue;
            if (Math.abs(ally.x - e.x) <= SHIELD_AURA_RADIUS) {
              const healAmt = Math.max(12, Math.round(ally.maxHp * 0.065));
              ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              healedCount += 1;
            }
          }
          if (healedCount > 0) {
            this.addFloat(e.x, GROUND_Y + e.laneOffset - e.height - 18, `Hồi máu ×${healedCount}`, '#4ade80', 0.92);
            this.particles.push({
              x: e.x,
              y: GROUND_Y + e.laneOffset - 28,
              vx: 0,
              vy: 0,
              gravity: 0,
              size: 24,
              color: '#4ade80',
              alpha: 0.78,
              life: 0.42,
              maxLife: 0.42,
              shape: 'ring',
            });
          }
        }
      }

      // Shield Lv.5 "Khiên Xung Kích": periodic dash ram forward dealing big damage & knockback!
      if (e.side === 'player' && e.defId === 'shield' && e.evolution === 'b') {
        if (e.chargeWindup > 0) {
          e.chargeWindup -= dt;
          if (e.chargeWindup <= 0) {
            this.executeShieldDash(e);
            e.specialCooldown = 4.6;
            e.state = 'recover';
            e.stateTimer = 0.42;
            e.scaleX = 1.24;
            e.scaleY = 0.82;
          }
          continue;
        }
        e.specialCooldown = Math.max(0, e.specialCooldown - dt);
        if (e.specialCooldown <= 0 && e.state === 'walk' && this.hasDashTargetAhead(e)) {
          e.chargeWindup = 0.36;
          e.scaleX = 0.88;
          e.scaleY = 1.14;
          this.spawnDust(e.x + 14, GROUND_Y + e.laneOffset, 5, '#38bdf8');
          continue;
        }
      }

      // Zombie Knight signature skill: telegraph then ram nearby zombies RIGHT toward player's base!
      if (e.defId === 'knight_boss') {
        if (e.chargeWindup > 0) {
          e.chargeWindup -= dt;
          if (e.chargeWindup <= 0) {
            this.executeKnightRam(e);
            e.specialCooldown = 6.2;
            e.state = 'recover';
            e.stateTimer = 0.45;
            e.scaleX = 1.26;
            e.scaleY = 0.82;
          }
          continue;
        }
        e.specialCooldown = Math.max(0, e.specialCooldown - dt);
        if (e.specialCooldown <= 0 && e.state === 'walk' && this.hasLaunchableZombieNear(e)) {
          e.chargeWindup = 0.55;
          e.scaleX = 0.86;
          e.scaleY = 1.16;
          this.addFloat(e.x, GROUND_Y + e.laneOffset - e.height * e.buffScale - 24, 'Chuẩn bị húc!', '#fb923c', 1.15);
          this.spawnDust(e.x + 28, GROUND_Y + e.laneOffset, 8, '#f97316');
          continue;
        }
      }

      // Chúa Tể Chiến Rìu 2nd revive signature attack: telegraph then cleave 50% MAX HP across defenders!
      if (e.defId === 'axe_boss' && e.axeCleaveTimer > 0) {
        e.axeCleaveTimer -= dt;
        if (e.axeCleaveTimer <= 0) {
          this.executeAxeHalfHpCleave(e);
          e.state = 'recover';
          e.stateTimer = 0.55;
          e.scaleX = 1.28;
          e.scaleY = 0.8;
        }
        continue;
      }

      // Chúa Tể Chiến Rìu carries a zombie nest on its shoulder & cools down its counter-slash
      if (e.defId === 'axe_boss' && e.hp > 0) {
        if (e.chargeWindup > 0) {
          e.chargeWindup = Math.max(0, e.chargeWindup - dt);
        }
        e.specialCooldown -= dt;
        if (e.specialCooldown <= 0) {
          // Revive 1 empowers & summons zombies CONTINUOUSLY at high speed!
          const dropInterval = e.revivesRemaining === 1 ? 1.55 : e.revivesRemaining === 0 ? 2.4 : 4.5;
          e.specialCooldown = dropInterval;
          this.dropZombieFromBossNest(e);
        }
      }

      const targetsInRange = this.findTargetsInRange(e);
      const canHitEnemyBase = e.side === 'player' && e.x - e.range <= ENEMY_BASE_X + BASE_HIT_RADIUS;
      const canHitPlayerBase = e.side === 'enemy' && e.x + e.range >= PLAYER_BASE_X - BASE_HIT_RADIUS;
      const hasTarget = targetsInRange.length > 0 || canHitEnemyBase || canHitPlayerBase;

      if (e.state === 'walk') {
        if (hasTarget) {
          e.state = 'windup';
          e.stateTimer = e.windup;
          e.attackExecuted = false;
        } else {
          const dir = e.side === 'player' ? -1 : 1;
          e.x += dir * e.speed * dt;
          e.walkPhase += dt * (e.speed * 0.115);
          // Clamp nicely at opposing base front
          e.x = Math.max(ENEMY_BASE_X + 42, Math.min(PLAYER_BASE_X - 42, e.x));
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          this.executeAttack(e, targetsInRange, canHitEnemyBase, canHitPlayerBase);
          e.state = 'recover';
          e.stateTimer = Math.max(0.15, e.attackRate - e.windup);
          e.scaleX = 1.22;
          e.scaleY = 0.84;
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= e.moraleTimer > 0 ? dt * 1.24 : dt;
        if (e.stateTimer <= 0) {
          e.state = 'walk';
        }
      }
    }
  }

  private hasLaunchableZombieNear(knight: Entity): boolean {
    for (let i = 0; i < this.entities.length; i++) {
      const z = this.entities[i];
      if (z.side !== 'enemy' || z.uid === knight.uid || z.isBoss || z.hp <= 0 || z.state === 'knockback') {
        continue;
      }
      const dx = z.x - knight.x;
      if (dx >= -95 && dx <= 155) return true;
    }
    return false;
  }

  private dropZombieFromBossNest(boss: Entity): void {
    // Keep field readable & 60fps by capping active zombies
    let enemyCount = 0;
    for (let i = 0; i < this.entities.length; i++) {
      if (this.entities[i].side === 'enemy' && this.entities[i].hp > 0) enemyCount += 1;
    }
    if (enemyCount >= 28) return;

    const roll = Math.random();
    let zombieId: ZombieId = 'walker';
    if (boss.revivesRemaining === 0) {
      zombieId = roll < 0.34 ? 'sprinter' : roll < 0.72 ? 'conehead' : 'spitter';
    } else if (boss.revivesRemaining === 1) {
      zombieId = roll < 0.4 ? 'sprinter' : roll < 0.72 ? 'walker' : 'conehead';
    } else {
      zombieId = roll < 0.6 ? 'walker' : 'sprinter';
    }

    const def = ZOMBIES[zombieId];
    const hpMult = 1.35;
    const dmgMult = 1.25;
    const hp = Math.round(def.hp * hpMult);
    const dmg = Math.round(def.damage * dmgMult);
    const nestX = Math.max(ENEMY_BASE_X + 52, Math.min(PLAYER_BASE_X - 70, boss.x - 42));
    const nestLane = Math.max(-12, Math.min(12, boss.laneOffset + (Math.random() - 0.5) * 14));

    // Tumble arc right off the shoulder nest onto the battlefield!
    const dropped: Entity = {
      uid: this.uidCounter++,
      side: 'enemy',
      defId: zombieId,
      x: nestX,
      yOffset: 150,
      laneOffset: nestLane,
      hp,
      maxHp: hp,
      damage: dmg,
      range: def.range,
      attackRate: def.attackRate,
      windup: def.windup,
      speed: def.speed,
      knockbacks: def.knockbacks,
      kbRemaining: def.knockbacks,
      nextKbHp: def.knockbacks > 1 ? hp * ((def.knockbacks - 1) / def.knockbacks) : -1,
      aoe: def.aoe,
      ranged: def.ranged,
      bounty: Math.round(def.bounty * 0.45),
      knockbackPower: def.knockbackPower,
      width: def.width,
      height: def.height,
      isBoss: false,
      accent: def.accent,
      state: 'knockback',
      stateTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0.12,
      kbVx: Math.random() < 0.45 ? 95 + Math.random() * 55 : -65 - Math.random() * 45,
      kbVy: 135,
      attackExecuted: false,
      scaleX: 0.85,
      scaleY: 1.18,
      buffStacks: 0,
      buffScale: 1,
      poisonTimer: 0,
      poisonTick: 0,
      burnTimer: 0,
      burnTick: 0,
      moraleTimer: 0,
      heat: 0,
      overheatTimer: 0,
      revivesRemaining: 0,
      resistTimer: boss.resistTimer > 0 ? Math.min(boss.resistTimer, 10) : 0,
      axeCleaveTimer: 0,
      specialCooldown: 0,
      chargeWindup: 0,
    };

    this.insertEntitySorted(dropped);
    boss.scaleX = 1.07;
    boss.scaleY = 0.93;
    soundEngine.playZombieTurn();
    this.spawnSparkBurst(nestX, GROUND_Y + boss.laneOffset - 166, 7, '#a3e635');
    this.addFloat(nestX, GROUND_Y + boss.laneOffset - 196, 'Rớt xác!', '#bef264', 0.9);
  }

  private triggerAxeBossRevive(boss: Entity): void {
    const reviveNumber = boss.revivesRemaining === 2 ? 1 : 2;
    boss.revivesRemaining -= 1;
    boss.hp = Math.round(boss.maxHp * (reviveNumber === 1 ? 0.75 : 0.7));
    boss.kbRemaining = 2;
    boss.nextKbHp = Math.round(boss.maxHp * 0.35);
    boss.state = 'recover';
    boss.stateTimer = 0.55;
    boss.hitFlash = 0.35;
    boss.scaleX = 1.32;
    boss.scaleY = 0.76;
    boss.burnTimer = 0;

    soundEngine.playBossRevive();
    this.shakeIntensity = 20;
    this.hitstop = 0.06;
    this.whiteFlash = 0.4;

    // Dramatic shockwave ring at revive position
    this.particles.push({
      x: boss.x,
      y: GROUND_Y + boss.laneOffset - 56,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: 36,
      color: reviveNumber === 1 ? '#a855f7' : '#ef4444',
      alpha: 0.96,
      life: 0.65,
      maxLife: 0.65,
      shape: 'ring',
    });
    this.spawnSparkBurst(boss.x, GROUND_Y + boss.laneOffset - 68, 22, reviveNumber === 1 ? '#c084fc' : '#f43f5e');

    if (reviveNumber === 1) {
      // 1st Revive: empower damage & toughness of ALL living zombies AND summon continuously!
      this.bossWarningText = 'Chúa Tể Chiến Rìu hồi sinh (1/2) — Cường hóa & gọi xác liên tục!';
      this.bossWarningTimer = 3.4;
      this.addFloat(boss.x, GROUND_Y + boss.laneOffset - boss.height - 26, 'Hồi sinh 1/2!', '#c084fc', 1.32);

      for (let i = 0; i < this.entities.length; i++) {
        const z = this.entities[i];
        if (z.side !== 'enemy' || z.hp <= 0) continue;
        z.damage = Math.round(z.damage * 1.3);
        z.resistTimer = 22;
        if (z.uid !== boss.uid) {
          z.maxHp = Math.round(z.maxHp * 1.2);
          z.hp = Math.min(z.maxHp, z.hp + Math.round(z.maxHp * 0.25));
          z.hitFlash = 0.16;
          this.spawnSparkBurst(z.x, GROUND_Y + z.laneOffset - z.height * 0.5, 5, '#c084fc');
        }
      }
      // Kick off continuous summoning immediately with 2 zombies tumbling from the shoulder nest!
      boss.specialCooldown = 1.35;
      this.dropZombieFromBossNest(boss);
      this.dropZombieFromBossNest(boss);
      this.addFloat(boss.x, GROUND_Y + boss.laneOffset - boss.height - 56, 'Cường hóa & gọi xác!', '#f0abfc', 1.08);
    } else {
      // 2nd Revive: boost attack range, movement speed & unleash 50% MAX HP battle axe cleave!
      boss.range = 255;
      boss.speed = 52;
      boss.attackRate = Math.max(1.6, boss.attackRate * 0.8);
      this.bossWarningText = 'Chúa Tể Chiến Rìu hồi sinh (2/2) — Tăng tốc, tầm xa & trảm 50% máu!';
      this.bossWarningTimer = 3.4;
      this.addFloat(boss.x, GROUND_Y + boss.laneOffset - boss.height - 26, 'Hồi sinh 2/2!', '#fb7185', 1.34);
      this.addFloat(boss.x, GROUND_Y + boss.laneOffset - boss.height - 56, 'Tăng tốc & tầm đánh!', '#fde047', 1.06);
      boss.axeCleaveTimer = 0.72;
      boss.chargeWindup = 1.8;
      boss.state = 'windup';
      boss.stateTimer = 0.72;
      this.spawnDust(boss.x + 36, GROUND_Y + boss.laneOffset, 12, '#f43f5e');
    }
  }

  private executeAxeHalfHpCleave(boss: Entity, isCounter = false): void {
    soundEngine.playAxeCleave();
    this.shakeIntensity = Math.max(this.shakeIntensity, isCounter ? 15 : 22);
    this.hitstop = Math.max(this.hitstop, isCounter ? 0.04 : 0.065);
    if (!isCounter) this.whiteFlash = 0.28;

    const cleaveReach = isCounter ? (boss.revivesRemaining === 0 ? 310 : 250) : 390;
    let hits = 0;
    for (let i = 0; i < this.entities.length; i++) {
      const t = this.entities[i];
      if (t.side !== 'player' || t.hp <= 0) continue;
      const dx = t.x - boss.x;
      if (dx >= -45 && dx <= cleaveReach) {
        const halfHpDmg = Math.max(1, Math.round(t.maxHp * 0.5));
        t.hp -= halfHpDmg;
        t.hitFlash = 0.24;
        t.scaleX = 1.28;
        t.scaleY = 0.74;
        this.addFloat(t.x, GROUND_Y + t.laneOffset - t.height - 16, `-50% (${halfHpDmg})`, '#fb7185', 1.02);
        this.spawnSparkBurst(t.x, GROUND_Y + t.laneOffset - t.height * 0.5, isCounter ? 6 : 9, '#f43f5e');
        if (t.hp > 0) {
          this.triggerKnockback(t, isCounter ? 140 : 185, isCounter ? 0.75 : 0.92);
        }
        hits += 1;
      }
    }

    if (!isCounter && boss.x + cleaveReach >= PLAYER_BASE_X - BASE_HIT_RADIUS) {
      this.damagePlayerBase(Math.round(this.playerBaseMaxHp * 0.1));
    }

    this.addFloat(
      boss.x + (isCounter ? 78 : 120),
      GROUND_Y + boss.laneOffset - 150,
      isCounter ? 'Phản trảm 50%!' : 'Trảm 50% máu!',
      '#fda4af',
      isCounter ? 1.15 : 1.32
    );
    this.particles.push({
      x: boss.x + (isCounter ? 95 : 125),
      y: GROUND_Y + boss.laneOffset - 52,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: isCounter ? 42 : 56,
      color: '#e11d48',
      alpha: 0.96,
      life: 0.42,
      maxLife: 0.42,
      shape: 'ring',
    });
    this.spawnDust(boss.x + 120, GROUND_Y + boss.laneOffset, isCounter ? 10 : 16, '#fecdd3');
    if (hits > 0) {
      this.spawnSparkBurst(boss.x + 140, GROUND_Y + boss.laneOffset - 46, isCounter ? 12 : 20, '#f43f5e');
    }
  }

  private executeKnightRam(knight: Entity): void {
    soundEngine.playKnightCharge();
    this.shakeIntensity = Math.max(this.shakeIntensity, 13);
    this.hitstop = Math.max(this.hitstop, 0.045);

    // Small forward lunge by the knight
    knight.x = Math.min(PLAYER_BASE_X - 110, knight.x + 26);

    let launched = 0;
    for (let i = 0; i < this.entities.length && launched < 3; i++) {
      const z = this.entities[i];
      if (z.side !== 'enemy' || z.uid === knight.uid || z.isBoss || z.hp <= 0 || z.state === 'knockback') {
        continue;
      }
      const dx = z.x - knight.x;
      if (dx >= -110 && dx <= 170) {
        z.state = 'knockback';
        // Explicitly launch RIGHT toward the player's base!
        z.kbVx = 315 + Math.random() * 95;
        z.kbVy = 295 + Math.random() * 55;
        z.yOffset = Math.max(z.yOffset, 6);
        z.hitFlash = 0.14;
        z.scaleX = 0.8;
        z.scaleY = 1.25;
        launched += 1;
      }
    }

    if (launched > 0) {
      this.addFloat(knight.x + 36, GROUND_Y + knight.laneOffset - 130, `Húc ${launched} xác!`, '#fde047', 1.2);
    }

    this.spawnSparkBurst(knight.x + 56, GROUND_Y + knight.laneOffset - 56, 12, '#f97316');
    this.spawnDust(knight.x + 48, GROUND_Y + knight.laneOffset, 10, '#d6d3d1');
    this.particles.push({
      x: knight.x + 52,
      y: GROUND_Y + knight.laneOffset - 48,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: 22,
      color: '#f97316',
      alpha: 0.92,
      life: 0.36,
      maxLife: 0.36,
      shape: 'ring',
    });
  }

  private findTargetsInRange(attacker: Entity): Entity[] {
    const out = this.targetScratch;
    out.length = 0;
    const isPlayer = attacker.side === 'player';
    const ax = attacker.x;
    const range = attacker.range;
    for (let i = 0; i < this.entities.length; i++) {
      const t = this.entities[i];
      if (t.side === attacker.side || t.hp <= 0 || t.state === 'knockback') continue;
      const dist = isPlayer ? ax - t.x : t.x - ax;
      if (dist >= -24 && dist <= range) out.push(t);
    }
    if (out.length > 1 && !attacker.aoe) {
      // Pick closest target without full sort allocation for single-target attackers
      let closestIdx = 0;
      let closestDist = Math.abs(ax - out[0].x);
      for (let i = 1; i < out.length; i++) {
        const d = Math.abs(ax - out[i].x);
        if (d < closestDist) {
          closestDist = d;
          closestIdx = i;
        }
      }
      if (closestIdx > 0) {
        const tmp = out[0];
        out[0] = out[closestIdx];
        out[closestIdx] = tmp;
      }
    }
    return out;
  }

  private executeAttack(
    e: Entity,
    targets: Entity[],
    hitEnemyBase: boolean,
    hitPlayerBase: boolean
  ): void {
    let effectiveDmg = e.moraleTimer > 0 ? Math.round(e.damage * 1.25) : e.damage;
    // Chúa Tể Chiến Rìu: for every 1% HP lost, gain +1% attack damage
    if (e.defId === 'axe_boss') {
      const missingRatio = Math.max(0, Math.min(1, 1 - e.hp / Math.max(1, e.maxHp)));
      effectiveDmg = Math.round(effectiveDmg * (1 + missingRatio));
    }

    // Militia Lv.5 "Gậy Bóng Chày": melee home-run knockback at close range OR long-range baseball hit!
    if (e.side === 'player' && e.defId === 'militia' && e.evolution === 'b') {
      const closeTargets = targets.filter((t) => e.x - t.x <= 92);
      const closeBase = hitEnemyBase && e.x - ENEMY_BASE_X <= 118;
      if (closeTargets.length > 0 || closeBase) {
        soundEngine.playBatCrack();
        const hitList = closeTargets.slice(0, 2);
        const swingDmg = Math.round(effectiveDmg * 1.12);
        for (const t of hitList) {
          this.applyDamage(t, swingDmg, true);
          if (t.hp > 0) {
            this.triggerKnockback(t, t.isBoss ? 82 : 230, 1.05);
          }
        }
        if (closeBase) this.damageEnemyBase(swingDmg);
        this.addFloat(e.x - 16, GROUND_Y + e.laneOffset - 88, 'Hất văng!', '#fef08a', 0.95);
        this.spawnSparkBurst(e.x - 36, GROUND_Y + e.laneOffset - 40, 8, '#fef08a');
        this.particles.push({
          x: e.x - 38,
          y: GROUND_Y + e.laneOffset - 38,
          vx: 0,
          vy: 0,
          gravity: 0,
          size: 16,
          color: '#ef4444',
          alpha: 0.9,
          life: 0.28,
          maxLife: 0.28,
          shape: 'ring',
        });
        return;
      }

      // Otherwise smack a spinning baseball straight at distant zombies!
      soundEngine.playBatCrack();
      this.projectiles.push({
        uid: this.uidCounter++,
        side: 'player',
        kind: 'baseball',
        x: e.x - 30,
        y: GROUND_Y + e.laneOffset - 40,
        vx: -780,
        vy: -36,
        gravity: 95,
        damage: Math.round(effectiveDmg * 0.92),
        splashRadius: 0,
        knockbackPower: e.knockbackPower,
        life: 0.55,
        maxLife: 0.55,
      });
      this.spawnSparkBurst(e.x - 32, GROUND_Y + e.laneOffset - 40, 5, '#fef2f2');
      return;
    }

    // Mecha Lv.5 "Cơ Giáp Hạng Nặng" (Zaku II) & "Cơ Giáp Tấn Công" (RX-78)
    if (e.side === 'player' && e.defId === 'mecha' && (e.evolution === 'a' || e.evolution === 'b')) {
      const isZaku = e.evolution === 'a';
      const closeDist = isZaku ? 128 : 140;
      const closeTargets = targets.filter((t) => e.x - t.x <= closeDist);
      const closeBase = hitEnemyBase && e.x - ENEMY_BASE_X <= closeDist + 24;

      if (closeTargets.length > 0 || closeBase) {
        // Close-quarters Gundam melee: Zaku II Heat Hawk slam OR RX-78 pink Beam Saber sweep!
        soundEngine.playHit(true);
        this.shakeIntensity = Math.max(this.shakeIntensity, isZaku ? 11 : 9);
        this.hitstop = Math.max(this.hitstop, 0.036);
        const meleeDmg = Math.round(effectiveDmg * (isZaku ? 1.18 : 1.12));
        for (const t of closeTargets) {
          this.applyDamage(t, meleeDmg, true);
          if (t.hp > 0 && !t.isBoss) {
            this.triggerKnockback(t, isZaku ? 170 : 120, 0.72);
          }
        }
        if (closeBase) this.damageEnemyBase(meleeDmg);
        const impactX = e.x - closeDist * 0.65;
        this.addFloat(
          impactX,
          GROUND_Y + e.laneOffset - 108,
          isZaku ? 'Rìu nhiệt!' : 'Kiếm ánh sáng!',
          isZaku ? '#fb923c' : '#f472b6',
          1.08
        );
        this.spawnSparkBurst(impactX, GROUND_Y + e.laneOffset - 46, 12, isZaku ? '#f97316' : '#f472b6');
        this.particles.push({
          x: impactX,
          y: GROUND_Y + e.laneOffset - 42,
          vx: 0,
          vy: 0,
          gravity: 0,
          size: 28,
          color: isZaku ? '#fb923c' : '#ec4899',
          alpha: 0.92,
          life: 0.3,
          maxLife: 0.3,
          shape: 'ring',
        });
        return;
      }

      // Ranged Gundam weapon: Zaku II Bazooka shell OR RX-78 piercing Beam Rifle shot!
      soundEngine.playShoot();
      if (isZaku) {
        this.projectiles.push({
          uid: this.uidCounter++,
          side: 'player',
          kind: 'shell',
          x: e.x - 54,
          y: GROUND_Y + e.laneOffset - 76,
          vx: -690,
          vy: 0,
          gravity: 40,
          damage: effectiveDmg,
          splashRadius: 112,
          knockbackPower: e.knockbackPower,
          life: 0.75,
          maxLife: 0.75,
        });
        this.spawnSparkBurst(e.x - 56, GROUND_Y + e.laneOffset - 76, 8, '#fb923c');
        this.spawnDust(e.x + 26, GROUND_Y + e.laneOffset - 76, 5, '#d6d3d1');
      } else {
        this.projectiles.push({
          uid: this.uidCounter++,
          side: 'player',
          kind: 'beam',
          x: e.x - 54,
          y: GROUND_Y + e.laneOffset - 68,
          vx: -1120,
          vy: 0,
          gravity: 0,
          damage: effectiveDmg,
          splashRadius: 0,
          knockbackPower: e.knockbackPower,
          life: 0.55,
          maxLife: 0.55,
          pierceRemaining: 3,
          hitIds: [],
        });
        this.spawnSparkBurst(e.x - 56, GROUND_Y + e.laneOffset - 68, 7, '#f472b6');
      }
      return;
    }

    // Ranged projectile attackers
    if (e.ranged) {
      if (e.side === 'player' && e.defId === 'sniper') {
        soundEngine.playShoot();
        const isPierce = e.evolution === 'a';
        this.projectiles.push({
          uid: this.uidCounter++,
          side: 'player',
          kind: 'bullet',
          x: e.x - 44,
          y: GROUND_Y + e.laneOffset - 38,
          vx: isPierce ? -1080 : -980,
          vy: 0,
          gravity: 0,
          damage: effectiveDmg,
          splashRadius: 0,
          knockbackPower: e.knockbackPower,
          life: isPierce ? 0.85 : 0.7,
          maxLife: isPierce ? 0.85 : 0.7,
          pierceRemaining: isPierce ? 4 : 1,
          hitIds: isPierce ? [] : undefined,
        });
        this.spawnSparkBurst(
          e.x - 48,
          GROUND_Y + e.laneOffset - 38,
          isPierce ? 6 : 4,
          isPierce ? '#7dd3fc' : '#fef08a'
        );
        return;
      }

      if (e.side === 'player' && e.defId === 'flamer') {
        if (e.evolution === 'b') {
          // Cầu Lửa: launch a big fiery orb that travels far and explodes wide!
          soundEngine.playFlame();
          const targetX = targets.length > 0 ? targets[0].x : ENEMY_BASE_X + 24;
          const dist = Math.max(90, e.x - targetX);
          const flightTime = Math.min(0.85, Math.max(0.32, dist / 460));
          const g = 340;
          this.projectiles.push({
            uid: this.uidCounter++,
            side: 'player',
            kind: 'fireball',
            x: e.x - 44,
            y: GROUND_Y + e.laneOffset - 40,
            vx: -dist / flightTime,
            vy: -0.5 * g * flightTime,
            gravity: g,
            damage: effectiveDmg,
            splashRadius: 142,
            knockbackPower: e.knockbackPower,
            life: flightTime + 0.14,
            maxLife: flightTime + 0.14,
            targetX,
          });
          this.spawnSparkBurst(e.x - 46, GROUND_Y + e.laneOffset - 40, 6, '#f97316');
          return;
        }

        soundEngine.playFlame();
        // Immediate cone burn across all targets in range + flame puff visuals
        for (const t of targets) {
          this.applyDamage(t, effectiveDmg, false);
          if (e.evolution === 'a' && t.hp > 0) {
            t.burnTimer = 4.5;
            t.burnTick = Math.min(t.burnTick > 0 ? t.burnTick : 0.45, 0.45);
          }
        }
        if (hitEnemyBase) this.damageEnemyBase(effectiveDmg);
        for (let i = 0; i < (e.evolution === 'a' ? 10 : 7); i++) {
          this.particles.push({
            x: e.x - 44,
            y: GROUND_Y + e.laneOffset - 36 + (Math.random() - 0.5) * 14,
            vx: -230 - Math.random() * 160,
            vy: -40 + (Math.random() - 0.5) * 60,
            gravity: -40,
            size: 12 + Math.random() * 12,
            color: i % 2 === 0 ? '#f97316' : '#fde047',
            alpha: 0.92,
            life: 0.34 + Math.random() * 0.14,
            maxLife: 0.48,
            shape: 'circle',
          });
        }
        return;
      }

      if (e.side === 'player' && e.defId === 'grenadier') {
        soundEngine.playShoot();
        const isFirework = e.evolution === 'a';
        const isBarrage = e.evolution === 'b';
        const targetX = targets.length > 0 ? targets[0].x : ENEMY_BASE_X + 24;
        const dist = Math.max(80, e.x - targetX);
        const flightTime = Math.min(0.95, Math.max(0.42, dist / (isBarrage ? 470 : 410)));
        const g = 780;
        const vx = -dist / flightTime;
        const vy = -0.5 * g * flightTime;
        this.projectiles.push({
          uid: this.uidCounter++,
          side: 'player',
          kind: isFirework ? 'firework' : 'grenade',
          x: e.x - 32,
          y: GROUND_Y + e.laneOffset - 46,
          vx,
          vy,
          gravity: g,
          damage: effectiveDmg,
          splashRadius: isFirework ? 110 : 96,
          knockbackPower: e.knockbackPower,
          life: flightTime + 0.15,
          maxLife: flightTime + 0.15,
          targetX,
        });

        // Pháo Hoa: boost morale of allies near the grenadier on launch too
        if (isFirework) {
          this.applyMoraleAura(e.x, 290, 6.0);
        }

        // Pháo Kích: rapid fire heats up the barrel quickly
        if (isBarrage) {
          e.heat = Math.min(1, e.heat + 0.27);
          if (e.heat >= 1) {
            e.overheatTimer = 2.7;
            this.addFloat(e.x, GROUND_Y + e.laneOffset - e.height - 20, 'Quá nhiệt!', '#f87171', 1.05);
            this.spawnDust(e.x - 30, GROUND_Y + e.laneOffset - 48, 8, '#e5e7eb');
          }
        }
        return;
      }

      if (e.side === 'enemy' && e.defId === 'spitter') {
        soundEngine.playAcid();
        const targetX = targets.length > 0 ? targets[0].x : PLAYER_BASE_X - 24;
        const dist = Math.max(70, targetX - e.x);
        const flightTime = Math.min(0.8, Math.max(0.38, dist / 370));
        const g = 650;
        this.projectiles.push({
          uid: this.uidCounter++,
          side: 'enemy',
          kind: 'acid',
          x: e.x + 22,
          y: GROUND_Y + e.laneOffset - 56,
          vx: dist / flightTime,
          vy: -0.5 * g * flightTime,
          gravity: g,
          damage: effectiveDmg,
          splashRadius: 56,
          knockbackPower: e.knockbackPower,
          life: flightTime + 0.15,
          maxLife: flightTime + 0.15,
        });
        return;
      }
    }

    // Melee attacks (single target or AoE slam)
    const isIronBat = e.side === 'player' && e.defId === 'militia' && e.evolution === 'a';
    const heavy = e.defId === 'mecha' || e.defId === 'brute' || e.isBoss || isIronBat;
    const hitList = e.aoe ? targets : targets.slice(0, 1);

    for (const t of hitList) {
      this.applyDamage(t, effectiveDmg, heavy);
      if (e.knockbackPower >= 35 && t.hp > 0 && t.state !== 'knockback') {
        // Big heavy units can shove lightly on big hits
        t.x += (e.side === 'player' ? -1 : 1) * Math.min(18, e.knockbackPower * 0.28);
      }
    }

    if (e.side === 'player' && hitEnemyBase) {
      this.damageEnemyBase(effectiveDmg);
    }
    if (e.side === 'enemy' && hitPlayerBase) {
      this.damagePlayerBase(effectiveDmg);
    }

    if (heavy) {
      soundEngine.playHit(true);
      this.shakeIntensity = Math.max(this.shakeIntensity, e.isBoss ? 12 : 9);
      this.hitstop = Math.max(this.hitstop, e.defId === 'mecha' ? 0.042 : 0.025);
      const impactX = e.x + (e.side === 'player' ? -e.range * 0.6 : e.range * 0.6);
      this.particles.push({
        x: impactX,
        y: GROUND_Y + e.laneOffset - 10,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: e.isBoss ? 34 : 26,
        color: e.side === 'player' ? '#f59e0b' : '#dc2626',
        alpha: 0.9,
        life: 0.32,
        maxLife: 0.32,
        shape: 'ring',
      });
      this.spawnDust(impactX, GROUND_Y + e.laneOffset, 10, '#d6d3d1');
    } else if (hitList.length > 0 || hitEnemyBase || hitPlayerBase) {
      soundEngine.playHit(false);
    }
  }

  private applyMoraleAura(centerX: number, radius: number, duration: number): void {
    let buffed = 0;
    for (let i = 0; i < this.entities.length; i++) {
      const ally = this.entities[i];
      if (ally.side !== 'player' || ally.hp <= 0) continue;
      if (Math.abs(ally.x - centerX) <= radius) {
        ally.moraleTimer = Math.max(ally.moraleTimer, duration);
        buffed += 1;
      }
    }
    if (buffed > 0) {
      this.addFloat(centerX, GROUND_Y - 126, 'Tăng sĩ khí!', '#f9a8d4', 0.95);
    }
  }

  private updateProjectiles(dt: number): void {
    const alive: Projectile[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let detonated = false;

      if (p.kind === 'bullet' || p.kind === 'beam') {
        const isBeam = p.kind === 'beam';
        const hitIds = p.hitIds;
        let rem = p.pierceRemaining ?? 1;
        for (const e of this.entities) {
          if (e.side !== 'enemy' || e.hp <= 0 || e.state === 'knockback') continue;
          if (hitIds && hitIds.includes(e.uid)) continue;
          if (Math.abs(e.x - p.x) < e.width * 0.62) {
            this.applyDamage(e, p.damage, isBeam);
            this.spawnSparkBurst(p.x, p.y, isBeam ? 7 : 5, isBeam ? '#f472b6' : hitIds ? '#7dd3fc' : '#fde047');
            soundEngine.playHit(isBeam);
            if (hitIds) hitIds.push(e.uid);
            rem -= 1;
            p.pierceRemaining = rem;
            if (rem <= 0) {
              detonated = true;
              break;
            }
          }
        }
        if (!detonated && p.x <= ENEMY_BASE_X + BASE_HIT_RADIUS) {
          this.damageEnemyBase(p.damage);
          this.spawnSparkBurst(p.x, p.y, 7, isBeam ? '#f472b6' : '#fde047');
          detonated = true;
        }
      } else if (p.kind === 'baseball') {
        const hit = this.entities.find(
          (e) =>
            e.side === 'enemy' &&
            e.hp > 0 &&
            e.state !== 'knockback' &&
            Math.abs(e.x - p.x) < Math.max(e.width * 0.62, 26)
        );
        if (hit) {
          this.applyDamage(hit, p.damage, false);
          if (hit.hp > 0 && hit.state !== 'knockback') {
            if (!hit.isBoss && Math.random() < 0.35) {
              this.triggerKnockback(hit, 145, 0.85);
            } else {
              hit.x = Math.max(ENEMY_BASE_X + 42, hit.x - 18);
            }
          }
          this.spawnSparkBurst(p.x, p.y, 6, '#fecaca');
          soundEngine.playBatCrack();
          detonated = true;
        } else if (p.x <= ENEMY_BASE_X + BASE_HIT_RADIUS) {
          this.damageEnemyBase(p.damage);
          this.spawnSparkBurst(p.x, p.y, 6, '#fecaca');
          detonated = true;
        }
      } else if (p.kind === 'shell') {
        const hit = this.entities.find(
          (e) => e.side === 'enemy' && e.hp > 0 && e.state !== 'knockback' && Math.abs(e.x - p.x) < e.width * 0.65
        );
        if (hit || p.x <= ENEMY_BASE_X + BASE_HIT_RADIUS || p.life <= 0) {
          soundEngine.playExplosion();
          this.shakeIntensity = Math.max(this.shakeIntensity, 11);
          this.spawnSparkBurst(p.x, p.y, 16, '#fb923c');
          this.spawnDust(p.x, GROUND_Y, 8, '#78716c');
          this.particles.push({
            x: p.x,
            y: p.y,
            vx: 0,
            vy: 0,
            gravity: 0,
            size: 28,
            color: '#f97316',
            alpha: 0.94,
            life: 0.32,
            maxLife: 0.32,
            shape: 'ring',
          });
          for (const e of this.entities) {
            if (e.side !== 'enemy' || e.hp <= 0) continue;
            if (Math.abs(e.x - p.x) <= p.splashRadius) {
              this.applyDamage(e, p.damage, true);
              if (e.hp > 0 && !e.isBoss && Math.random() < 0.45) {
                this.triggerKnockback(e, 145, 0.68);
              }
            }
          }
          if (Math.abs(p.x - ENEMY_BASE_X) <= p.splashRadius + BASE_HIT_RADIUS * 0.7) {
            this.damageEnemyBase(p.damage);
          }
          detonated = true;
        }
      } else if (p.kind === 'fireball') {
        const hit = this.entities.find(
          (e) => e.side === 'enemy' && e.hp > 0 && e.state !== 'knockback' && Math.abs(e.x - p.x) < e.width * 0.6
        );
        if (hit || p.y >= GROUND_Y - 14 || p.x <= ENEMY_BASE_X + BASE_HIT_RADIUS || p.life <= 0) {
          soundEngine.playExplosion();
          this.shakeIntensity = Math.max(this.shakeIntensity, 12);
          this.spawnSparkBurst(p.x, Math.min(p.y, GROUND_Y - 18), 20, '#f97316');
          this.spawnSparkBurst(p.x, Math.min(p.y, GROUND_Y - 18), 10, '#fef08a');
          this.particles.push({
            x: p.x,
            y: Math.min(p.y, GROUND_Y - 18),
            vx: 0,
            vy: 0,
            gravity: 0,
            size: 38,
            color: '#ef4444',
            alpha: 0.96,
            life: 0.4,
            maxLife: 0.4,
            shape: 'ring',
          });
          for (const e of this.entities) {
            if (e.side !== 'enemy' || e.hp <= 0) continue;
            if (Math.abs(e.x - p.x) <= p.splashRadius) {
              this.applyDamage(e, p.damage, true);
              if (e.hp > 0 && !e.isBoss) {
                this.triggerKnockback(e, 110, 0.55);
              }
            }
          }
          if (Math.abs(p.x - ENEMY_BASE_X) <= p.splashRadius + BASE_HIT_RADIUS * 0.72) {
            this.damageEnemyBase(p.damage);
          }
          detonated = true;
        }
      } else if (p.kind === 'grenade' || p.kind === 'firework') {
        const isFirework = p.kind === 'firework';
        if (p.y >= GROUND_Y - 12 || p.life <= 0) {
          soundEngine.playExplosion();
          this.shakeIntensity = Math.max(this.shakeIntensity, isFirework ? 11 : 10);
          if (isFirework) {
            this.spawnSparkBurst(p.x, GROUND_Y - 34, 12, '#f472b6');
            this.spawnSparkBurst(p.x, GROUND_Y - 34, 12, '#38bdf8');
            this.spawnSparkBurst(p.x, GROUND_Y - 34, 10, '#fde047');
            this.applyMoraleAura(p.x, 220, 6.0);
          } else {
            this.spawnSparkBurst(p.x, GROUND_Y - 18, 18, '#f97316');
            this.spawnDust(p.x, GROUND_Y, 10, '#78716c');
          }
          this.particles.push({
            x: p.x,
            y: isFirework ? GROUND_Y - 30 : GROUND_Y - 18,
            vx: 0,
            vy: 0,
            gravity: 0,
            size: isFirework ? 30 : 24,
            color: isFirework ? '#f472b6' : '#facc15',
            alpha: 0.95,
            life: 0.36,
            maxLife: 0.36,
            shape: 'ring',
          });
          for (const e of this.entities) {
            if (e.side !== 'enemy' || e.hp <= 0) continue;
            if (Math.abs(e.x - p.x) <= p.splashRadius) {
              this.applyDamage(e, p.damage, true);
            }
          }
          if (Math.abs(p.x - ENEMY_BASE_X) <= p.splashRadius + BASE_HIT_RADIUS * 0.7) {
            this.damageEnemyBase(p.damage);
          }
          detonated = true;
        }
      } else if (p.kind === 'acid') {
        if (p.y >= GROUND_Y - 10 || p.life <= 0) {
          this.spawnSparkBurst(p.x, GROUND_Y - 14, 10, '#84cc16');
          for (const e of this.entities) {
            if (e.side !== 'player' || e.hp <= 0) continue;
            if (Math.abs(e.x - p.x) <= p.splashRadius) {
              this.applyDamage(e, p.damage, false);
            }
          }
          if (Math.abs(p.x - PLAYER_BASE_X) <= p.splashRadius + BASE_HIT_RADIUS * 0.65) {
            this.damagePlayerBase(p.damage);
          }
          detonated = true;
        }
      }

      if (!detonated && p.life > 0 && p.x > 0 && p.x < WORLD_WIDTH) {
        alive.push(p);
      }
    }
    this.projectiles = alive;
  }

  private isNearShieldEvolution(unit: Entity, choice: 'a' | 'b'): boolean {
    if (unit.side !== 'player') return false;
    for (let i = 0; i < this.entities.length; i++) {
      const s = this.entities[i];
      if (
        s.side === 'player' &&
        s.defId === 'shield' &&
        s.evolution === choice &&
        s.hp > 0 &&
        Math.abs(s.x - unit.x) <= SHIELD_AURA_RADIUS
      ) {
        return true;
      }
    }
    return false;
  }

  private hasDashTargetAhead(shield: Entity): boolean {
    if (shield.x - ENEMY_BASE_X <= 210) return true;
    for (let i = 0; i < this.entities.length; i++) {
      const z = this.entities[i];
      if (z.side !== 'enemy' || z.hp <= 0 || z.state === 'knockback') continue;
      const dist = shield.x - z.x;
      if (dist >= 20 && dist <= 235) return true;
    }
    return false;
  }

  private executeShieldDash(shield: Entity): void {
    const startX = shield.x;
    const dashDist = 115;
    const targetX = Math.max(ENEMY_BASE_X + 54, startX - dashDist);
    shield.x = targetX;

    const dashDmg = Math.round(shield.damage * 4.8);
    let hitCount = 0;
    for (let i = 0; i < this.entities.length; i++) {
      const z = this.entities[i];
      if (z.side !== 'enemy' || z.hp <= 0) continue;
      if (z.x <= startX + 24 && z.x >= targetX - 68) {
        this.applyDamage(z, dashDmg, true);
        if (z.hp > 0 && z.state !== 'knockback') {
          this.triggerKnockback(z, z.isBoss ? 72 : 195, 0.95);
        }
        hitCount += 1;
      }
    }
    if (targetX <= ENEMY_BASE_X + BASE_HIT_RADIUS + 18) {
      this.damageEnemyBase(dashDmg);
      hitCount += 1;
    }

    soundEngine.playHit(true);
    this.shakeIntensity = Math.max(this.shakeIntensity, hitCount > 0 ? 10 : 4);
    this.addFloat(targetX, GROUND_Y + shield.laneOffset - shield.height - 16, 'Xung kích!', '#7dd3fc', 1.08);
    this.spawnSparkBurst(targetX - 24, GROUND_Y + shield.laneOffset - 42, 10, '#38bdf8');
    this.spawnDust(startX, GROUND_Y + shield.laneOffset, 7, '#bae6fd');
    this.particles.push({
      x: targetX - 18,
      y: GROUND_Y + shield.laneOffset - 38,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: 20,
      color: '#38bdf8',
      alpha: 0.9,
      life: 0.34,
      maxLife: 0.34,
      shape: 'ring',
    });
  }

  private applyDamage(target: Entity, dmg: number, heavy: boolean): void {
    if (target.hp <= 0) return;
    // Khiên Bảo Vệ Lv.5 aura reduces incoming zombie damage by 35%; Revive #1 zombie resist aura reduces player dmg by 35%
    let finalDmg = dmg;
    if (target.side === 'player' && this.isNearShieldEvolution(target, 'a')) {
      finalDmg = Math.max(1, Math.round(dmg * 0.65));
    } else if (target.side === 'enemy' && target.resistTimer > 0) {
      finalDmg = Math.max(1, Math.round(dmg * 0.65));
    }
    target.hp -= finalDmg;
    target.hitFlash = 0.16;
    target.scaleX = heavy ? 1.24 : 1.12;
    target.scaleY = heavy ? 0.78 : 0.9;

    this.spawnSparkBurst(
      target.x,
      GROUND_Y + target.laneOffset - target.height * 0.55,
      heavy ? 7 : 3,
      target.side === 'enemy' ? '#fef08a' : '#fca5a5'
    );

    if (heavy || finalDmg >= 60) {
      this.addFloat(
        target.x + (Math.random() - 0.5) * 20,
        GROUND_Y + target.laneOffset - target.height - 6,
        `${finalDmg}`,
        target.side === 'enemy' ? '#fff7ed' : '#fca5a5',
        heavy ? 1.05 : 0.85
      );
    }

    // Authentic Battle Cats knockback threshold!
    if (target.hp > 0 && target.kbRemaining > 1 && target.hp <= target.nextKbHp) {
      target.kbRemaining -= 1;
      target.nextKbHp = target.kbRemaining > 1 ? target.maxHp * ((target.kbRemaining - 1) / target.knockbacks) : -1;
      this.triggerKnockback(target, target.isBoss ? 72 : 112, 0.85);
    }

    // Chúa Tể Chiến Rìu counter-slashes 50% MAX HP when attacked by player troops!
    if (
      target.side === 'enemy' &&
      target.defId === 'axe_boss' &&
      target.hp > 0 &&
      target.axeCleaveTimer <= 0 &&
      target.chargeWindup <= 0
    ) {
      const hasFrontTarget = this.entities.some(
        (u) =>
          u.side === 'player' &&
          u.hp > 0 &&
          u.x - target.x >= -45 &&
          u.x - target.x <= (target.revivesRemaining === 0 ? 310 : 250)
      );
      if (hasFrontTarget) {
        target.chargeWindup = target.revivesRemaining === 0 ? 1.35 : target.revivesRemaining === 1 ? 2.5 : 3.2;
        this.executeAxeHalfHpCleave(target, true);
      }
    }
  }

  private triggerKnockback(target: Entity, pushSpeed: number, jumpScale = 1): void {
    const dir = target.side === 'player' ? 1 : -1;
    target.state = 'knockback';
    target.kbVx = dir * pushSpeed;
    target.kbVy = 250 * jumpScale;
    target.yOffset = Math.max(target.yOffset, 4);
    soundEngine.playKnockback();
    this.spawnDust(target.x, GROUND_Y + target.laneOffset, 6, '#e7e5e4');
  }

  private getActiveAxeBoss(): Entity | undefined {
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      if (e.side === 'enemy' && e.defId === 'axe_boss' && e.hp > 0) {
        return e;
      }
    }
    return undefined;
  }

  private damageEnemyBase(dmg: number): void {
    if (this.getActiveAxeBoss()) {
      this.spawnSparkBurst(ENEMY_BASE_X + 66, GROUND_Y - 90, 4, '#c084fc');
      if (this.time - this.baseImmuneFloatAt >= 0.72) {
        this.baseImmuneFloatAt = this.time;
        this.addFloat(ENEMY_BASE_X + 18, GROUND_Y - 188, 'Bất tử!', '#e879f9', 1.05);
      }
      return;
    }
    this.enemyBaseHp = Math.max(0, this.enemyBaseHp - dmg);
    this.enemyBaseShake = Math.min(1, this.enemyBaseShake + 0.55);
    soundEngine.playBaseHit();
    this.spawnSparkBurst(ENEMY_BASE_X + 52, GROUND_Y - 70, 6, '#fde047');
  }

  private damagePlayerBase(dmg: number): void {
    this.playerBaseHp = Math.max(0, this.playerBaseHp - dmg);
    this.playerBaseShake = Math.min(1, this.playerBaseShake + 0.65);
    this.shakeIntensity = Math.max(this.shakeIntensity, 6);
    soundEngine.playBaseHit();
    this.spawnSparkBurst(PLAYER_BASE_X - 58, GROUND_Y - 68, 6, '#fca5a5');
  }

  private spawnDust(x: number, y: number, count: number, color: string): void {
    const room = MAX_PARTICLES - this.particles.length;
    if (room <= 0) return;
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y - Math.random() * 10,
        vx: (Math.random() - 0.5) * 90,
        vy: -30 - Math.random() * 70,
        gravity: 90,
        size: 6 + Math.random() * 8,
        color,
        alpha: 0.72,
        life: 0.32 + Math.random() * 0.25,
        maxLife: 0.57,
        shape: 'smoke',
      });
    }
  }

  private spawnSparkBurst(x: number, y: number, count: number, color: string): void {
    const room = MAX_PARTICLES - this.particles.length;
    if (room <= 0) return;
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        gravity: 420,
        size: 3.5 + Math.random() * 4.5,
        color,
        alpha: 1,
        life: 0.22 + Math.random() * 0.26,
        maxLife: 0.48,
        shape: i % 3 === 0 ? 'star' : 'circle',
      });
    }
  }

  private addFloat(x: number, y: number, text: string, color: string, scale = 1): void {
    if (this.floats.length >= MAX_FLOATS) {
      this.floats.shift();
    }
    this.floats.push({
      x,
      y,
      vy: -58,
      text,
      color,
      scale,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private updateParticles(dt: number): void {
    let pw = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.shape === 'ring') {
        p.size += dt * 320;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
      }
      this.particles[pw++] = p;
    }
    this.particles.length = pw;

    let fw = 0;
    for (let i = 0; i < this.floats.length; i++) {
      const f = this.floats[i];
      f.life -= dt;
      if (f.life <= 0) continue;
      f.y += f.vy * dt;
      f.vy *= 0.94;
      this.floats[fw++] = f;
    }
    this.floats.length = fw;
  }

  private pushHud(): void {
    const playerUnitCount = this.entities.reduce((n, e) => n + (e.side === 'player' ? 1 : 0), 0);
    const enemyUnitCount = this.entities.reduce((n, e) => n + (e.side === 'enemy' ? 1 : 0), 0);
    this.callbacks.onHudUpdate({
      wallet: Math.floor(this.wallet),
      maxWallet: getWalletCapForLevel(this.walletLevel),
      walletLevel: this.walletLevel,
      walletUpgradeCost: getWalletUpgradeCost(this.walletLevel),
      maxWalletLevel: MAX_WALLET_LEVEL,
      incomePerSec: getWalletIncomeForLevel(this.walletLevel, this.save.walletBoostLevel),
      cannonCharge: this.cannonCharge,
      playerBaseHp: Math.ceil(this.playerBaseHp),
      playerBaseMaxHp: this.playerBaseMaxHp,
      enemyBaseHp: Math.ceil(this.enemyBaseHp),
      enemyBaseMaxHp: this.enemyBaseMaxHp,
      unitCooldowns: { ...this.cooldowns },
      unitMaxCooldowns: {
        militia: UNITS.militia.cooldown,
        shield: UNITS.shield.cooldown,
        sniper: UNITS.sniper.cooldown,
        flamer: UNITS.flamer.cooldown,
        grenadier: UNITS.grenadier.cooldown,
        mecha: UNITS.mecha.cooldown,
      },
      zombiesDefeated: this.zombiesDefeated,
      unitsDeployed: this.unitsDeployed,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      speedMultiplier: this.speedMultiplier,
      bossWarning: this.bossWarningText,
      playerUnitCount,
      enemyUnitCount,
      maxPlayerUnits: MAX_PLAYER_UNITS,
      coinsEarnedInRun: this.coinsEarnedInRun,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.bgCacheDirty || !this.bgCache) {
      this.rebuildBgCache();
    }

    // Decaying camera shake
    const sx = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    const sy = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;

    // Clear edge margin only during camera shake so zero stale edge trails appear
    if (sx !== 0 || sy !== 0) {
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    // 1. Single fast blit of cached backdrop + ground darkening band
    if (this.bgCache) {
      ctx.drawImage(this.bgCache, sx, sy, this.viewW, this.viewH);
    }

    // Gameplay world transform: fit horizontally so BOTH bases are always visible,
    // while aligning GROUND_Y cleanly above the compact bottom deploy deck.
    const bgScale = Math.max(this.viewW / WORLD_WIDTH, this.viewH / WORLD_HEIGHT);
    const worldScale = Math.min(this.viewW / WORLD_WIDTH, (this.viewH * 0.92) / (GROUND_Y + 95));
    const clampedScale = Math.max(0.28, Math.min(bgScale, worldScale));
    const offsetX = (this.viewW - WORLD_WIDTH * clampedScale) / 2;
    const targetGroundScreenY = Math.min(this.viewH - 102, Math.max(this.viewH * 0.68, this.viewH - 118));
    const offsetY = targetGroundScreenY - GROUND_Y * clampedScale;

    ctx.translate(offsetX + sx, offsetY + sy);
    ctx.scale(clampedScale, clampedScale);

    // 2. Enemy Nest & Player Fortress
    const activeAxeBoss = this.getActiveAxeBoss();
    drawEnemyBase(ctx, this.stage.id, this.enemyBaseShake, this.time);

    // Immortal barrier dome protecting the Zombie Nest while Chúa Tể Chiến Rìu is alive!
    if (activeAxeBoss) {
      const pulse = 0.88 + Math.sin(this.time * 5.5) * 0.12;
      ctx.save();
      // Subtle pulsing energy tether linking the boss to the protected nest
      ctx.strokeStyle = `rgba(192, 132, 252, ${0.28 + Math.sin(this.time * 8) * 0.1})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(ENEMY_BASE_X, GROUND_Y - 120);
      ctx.quadraticCurveTo(
        (ENEMY_BASE_X + activeAxeBoss.x) * 0.5,
        GROUND_Y - 210,
        activeAxeBoss.x,
        GROUND_Y + activeAxeBoss.laneOffset - 96
      );
      ctx.stroke();
      ctx.setLineDash([]);

      // Translucent violet-crimson shield dome around the nest
      ctx.fillStyle = `rgba(168, 85, 247, ${0.14 * pulse})`;
      ctx.strokeStyle = `rgba(232, 121, 249, ${0.78 * pulse})`;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(ENEMY_BASE_X, GROUND_Y - 20, 128, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = `rgba(244, 63, 94, ${0.42 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ENEMY_BASE_X, GROUND_Y - 20, 114, Math.PI * 1.04, -0.04, false);
      ctx.stroke();
      ctx.restore();
    }

    drawPlayerBase(
      ctx,
      this.playerBaseHp / this.playerBaseMaxHp,
      this.cannonCharge,
      this.playerBaseShake,
      this.cannonFlash,
      this.time
    );

    // 3. Draw toxic meat drops, units & zombies (already depth-sorted on insert!)
    for (let i = 0; i < this.meatDrops.length; i++) {
      drawMeatDrop(ctx, this.meatDrops[i], this.time);
    }

    for (let i = 0; i < this.entities.length; i++) {
      drawEntity(ctx, this.entities[i], this.time);
    }

    // 4. Shockwave cannon laser beam (zero gradient allocation per frame)
    if (this.cannonBeamActive) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fillRect(this.cannonBeamX + 120, GROUND_Y - 290, 140, 310);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.58)';
      ctx.fillRect(this.cannonBeamX + 46, GROUND_Y - 290, 84, 310);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
      ctx.fillRect(this.cannonBeamX, GROUND_Y - 290, 50, 310);

      // Leading vertical shock edge
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(this.cannonBeamX - 6, GROUND_Y - 300, 14, 320);
    }

    // 5. Boss wave crimson shockwave ring sweeping right
    if (this.bossShockwaveTimer > 0) {
      const progress = 1 - this.bossShockwaveTimer / 0.7;
      const rx = ENEMY_BASE_X + progress * 1200;
      ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - progress) * 0.85})`;
      ctx.lineWidth = 14 * (1 - progress) + 3;
      ctx.beginPath();
      ctx.moveTo(rx, GROUND_Y - 280);
      ctx.quadraticCurveTo(rx + 60, GROUND_Y - 120, rx, GROUND_Y + 20);
      ctx.stroke();
    }

    // 6. Projectiles
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.kind === 'bullet') {
        const isPierce = Boolean(p.hitIds);
        ctx.fillStyle = isPierce ? '#38bdf8' : '#fef08a';
        ctx.strokeStyle = '#181411';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(isPierce ? -20 : -14, -4, isPierce ? 40 : 28, 8, 4);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'beam') {
        ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
        ctx.beginPath();
        ctx.roundRect(-28, -9, 56, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#fdf2f8';
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-22, -4.5, 44, 9, 4.5);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'shell') {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(16, 0, 6 + Math.sin(this.time * 40) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#181411';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-16, -6, 30, 12, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-14, 0, 5, Math.PI * 0.5, Math.PI * 1.5);
        ctx.fill();
      } else if (p.kind === 'fireball') {
        const pulse = 1 + Math.sin(this.time * 28) * 0.12;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
        ctx.beginPath();
        ctx.arc(0, 0, 21 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = '#181411';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 14 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-2, -2, 7.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'firework') {
        ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI);
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = '#181411';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-12, -5.5, 22, 11, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(-19, 0);
        ctx.lineTo(-10, -7);
        ctx.lineTo(-10, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(13, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'grenade') {
        ctx.rotate(this.time * 12);
        ctx.fillStyle = '#3f6212';
        ctx.strokeStyle = '#181411';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-2, -3, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'baseball') {
        ctx.rotate(this.time * 22);
        ctx.fillStyle = '#fef2f2';
        ctx.strokeStyle = '#181411';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-4.5, 0, 4.5, -1.0, 1.0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(4.5, 0, 4.5, Math.PI - 1.0, Math.PI + 1.0);
        ctx.stroke();
      } else if (p.kind === 'acid') {
        ctx.fillStyle = '#84cc16';
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Particles
    for (const p of this.particles) {
      const t = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.alpha * t;
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(2, 8 * t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.translate(p.x, p.y);
        ctx.rotate(t * 4);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.3);
        ctx.lineTo(p.size * 0.45, -p.size * 0.45);
        ctx.lineTo(p.size * 1.3, 0);
        ctx.lineTo(p.size * 0.45, p.size * 0.45);
        ctx.lineTo(0, p.size * 1.3);
        ctx.lineTo(-p.size * 0.45, p.size * 0.45);
        ctx.lineTo(-p.size * 1.3, 0);
        ctx.lineTo(-p.size * 0.45, -p.size * 0.45);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.shape === 'smoke' ? 1.4 - t * 0.4 : t), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Floating damage / bounty numbers
    for (const f of this.floats) {
      const t = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.font = `800 ${Math.round(22 * f.scale)}px "Barlow Condensed", "Be Vietnam Pro", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#181411';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    // 9. Diegetic overhead Base HP bars right above the fortress and crypt
    this.drawBaseHpBar(
      ctx,
      ENEMY_BASE_X,
      GROUND_Y - 262,
      this.enemyBaseHp,
      this.enemyBaseMaxHp,
      activeAxeBoss ? 'Ổ XÁC SỐNG • BẤT TỬ' : 'Ổ XÁC SỐNG',
      activeAxeBoss ? '#a855f7' : '#ef4444',
      Boolean(activeAxeBoss)
    );
    this.drawBaseHpBar(ctx, PLAYER_BASE_X, GROUND_Y - 364, this.playerBaseHp, this.playerBaseMaxHp, 'CĂN CỨ', '#22c55e', false);

    ctx.restore();

    // Screen-wide subtle flash on cannon fire or boss arrival
    if (this.whiteFlash > 0) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = `rgba(255, 250, 235, ${this.whiteFlash * 0.45})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }
  }

  private drawBaseHpBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    hp: number,
    maxHp: number,
    label: string,
    color: string,
    immune = false
  ): void {
    const w = 136;
    const h = 16;
    const bx = x - w / 2;
    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));

    // Crisp label
    ctx.save();
    ctx.font = '700 14px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#181411';
    ctx.strokeText(label, x, y - 6);
    ctx.fillStyle = immune ? '#f0abfc' : '#fef3c7';
    ctx.fillText(label, x, y - 6);

    // Bar frame
    ctx.fillStyle = immune ? '#7e22ce' : '#181411';
    ctx.beginPath();
    ctx.roundRect(bx - 3, y - 3, w + 6, h + 6, 8);
    ctx.fill();

    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.roundRect(bx, y, w, h, 5);
    ctx.fill();

    if (ratio > 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(bx, y, w * ratio, h, 5);
      ctx.fill();
    }

    // Numeric HP inside bar
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#181411';
    ctx.lineWidth = 3;
    const txt = immune ? 'BẤT TỬ' : `${Math.ceil(hp)}/${maxHp}`;
    ctx.strokeText(txt, x, y + 12.5);
    ctx.fillText(txt, x, y + 12.5);
    ctx.restore();
  }
}
