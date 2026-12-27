import { soundEngine } from './audio';
import {
  BASE_HIT_RADIUS,
  ENEMY_BASE_X,
  GROUND_Y,
  MAX_PLAYER_UNITS,
  MAX_WALLET_LEVEL,
  PLAYER_BASE_X,
  UNITS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  ZOMBIES,
  getBaseMaxHp,
  getUnitScaledStats,
  getWalletCapForLevel,
  getWalletIncomeForLevel,
  getWalletUpgradeCost,
} from './data';
import { drawEnemyBase, drawEntity, drawPlayerBase } from './sprites';
import type {
  Entity,
  FloatingText,
  HudSnapshot,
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

  // World visual assets
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;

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
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private floats: FloatingText[] = [];
  private waves: ActiveWave[] = [];

  // Resize tracking
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;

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

    this.cooldowns = {
      militia: 0,
      shield: 0,
      sniper: 0,
      flamer: 0,
      grenadier: 0,
      mecha: 0,
    };

    this.entities = [];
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
    const img = new Image();
    img.onload = () => {
      if (this.stage.backgroundUrl === stage.backgroundUrl) {
        this.bgImage = img;
        this.bgLoaded = true;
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
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.render();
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
      hp: scaled.hp,
      maxHp: scaled.hp,
      damage: scaled.damage,
      range: def.range,
      attackRate: def.attackRate,
      windup: def.windup,
      speed: def.speed,
      knockbacks: def.knockbacks,
      kbRemaining: def.knockbacks,
      nextKbHp: def.knockbacks > 1 ? scaled.hp * ((def.knockbacks - 1) / def.knockbacks) : -1,
      aoe: def.aoe,
      ranged: def.ranged,
      bounty: 0,
      knockbackPower: def.knockbackPower,
      width: def.width,
      height: def.height,
      isBoss: false,
      accent: def.accent,
      state: 'walk',
      stateTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      kbVx: 0,
      kbVy: 0,
      attackExecuted: false,
      scaleX: 1.18,
      scaleY: 0.85,
    };

    this.entities.push(unit);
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
    }

    this.render();

    this.hudTimer += clampedDt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.pushHud();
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

    // Update particles & floating text
    this.updateParticles(dt);

    // Clean dead entities
    this.entities = this.entities.filter((e) => {
      if (e.hp > 0) return true;
      if (e.side === 'enemy') {
        this.zombiesDefeated += 1;
        const maxW = getWalletCapForLevel(this.walletLevel);
        this.wallet = Math.min(maxW, this.wallet + e.bounty);
        const coinDrop = e.isBoss ? 120 : e.defId === 'brute' ? 30 : 8;
        this.coinsEarnedInRun += coinDrop;
        this.addFloat(e.x, GROUND_Y - e.height - 10, `+${e.bounty}`, '#fde047', e.isBoss ? 1.4 : 0.95);
        this.spawnSparkBurst(e.x, GROUND_Y - e.height * 0.5, e.isBoss ? 22 : 10, e.accent);
        soundEngine.playZombieDie();
      } else {
        this.spawnDust(e.x, GROUND_Y + e.laneOffset - 22, 8, '#e7e5e4');
      }
      return false;
    });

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
          this.triggerBossWave(w.zombieId === 'boss' ? 'Trùm Xác Chúa xuất hiện!' : 'Quái khổng lồ tiến công!');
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

  private spawnZombie(id: ZombieId, hpMult = 1, dmgMult = 1): void {
    const def = ZOMBIES[id];
    const hp = Math.round(def.hp * hpMult);
    const dmg = Math.round(def.damage * dmgMult);
    const z: Entity = {
      uid: this.uidCounter++,
      side: 'enemy',
      defId: id,
      x: ENEMY_BASE_X + 54,
      yOffset: 0,
      laneOffset: (Math.random() - 0.5) * 18,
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
      bounty: def.bounty,
      knockbackPower: def.knockbackPower,
      width: def.width,
      height: def.height,
      isBoss: Boolean(def.isBoss),
      accent: def.accent,
      state: 'walk',
      stateTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      kbVx: 0,
      kbVy: 0,
      attackExecuted: false,
      scaleX: 1.15,
      scaleY: 0.88,
    };
    this.entities.push(z);
    this.spawnDust(z.x, GROUND_Y + z.laneOffset, def.isBoss ? 14 : 4, '#a8a29e');
  }

  private updateEntities(dt: number): void {
    for (const e of this.entities) {
      // Smooth squash-and-stretch recovery
      e.scaleX += (1 - e.scaleX) * Math.min(1, dt * 14);
      e.scaleY += (1 - e.scaleY) * Math.min(1, dt * 14);
      e.hitFlash = Math.max(0, e.hitFlash - dt);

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
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'walk';
        }
      }
    }
  }

  private findTargetsInRange(attacker: Entity): Entity[] {
    const out: Entity[] = [];
    for (const t of this.entities) {
      if (t.side === attacker.side || t.hp <= 0 || t.state === 'knockback') continue;
      if (attacker.side === 'player') {
        const dist = attacker.x - t.x;
        if (dist >= -24 && dist <= attacker.range) out.push(t);
      } else {
        const dist = t.x - attacker.x;
        if (dist >= -24 && dist <= attacker.range) out.push(t);
      }
    }
    // Sort closest first
    out.sort((a, b) => Math.abs(attacker.x - a.x) - Math.abs(attacker.x - b.x));
    return out;
  }

  private executeAttack(
    e: Entity,
    targets: Entity[],
    hitEnemyBase: boolean,
    hitPlayerBase: boolean
  ): void {
    // Ranged projectile attackers
    if (e.ranged) {
      if (e.side === 'player' && e.defId === 'sniper') {
        soundEngine.playShoot();
        this.projectiles.push({
          uid: this.uidCounter++,
          side: 'player',
          kind: 'bullet',
          x: e.x - 44,
          y: GROUND_Y + e.laneOffset - 38,
          vx: -960,
          vy: 0,
          gravity: 0,
          damage: e.damage,
          splashRadius: 0,
          knockbackPower: e.knockbackPower,
          life: 0.7,
          maxLife: 0.7,
        });
        this.spawnSparkBurst(e.x - 48, GROUND_Y + e.laneOffset - 38, 4, '#fef08a');
        return;
      }

      if (e.side === 'player' && e.defId === 'flamer') {
        soundEngine.playFlame();
        // Immediate cone burn across all targets in range + flame puff visuals
        for (const t of targets) {
          this.applyDamage(t, e.damage, false);
        }
        if (hitEnemyBase) this.damageEnemyBase(e.damage);
        for (let i = 0; i < 7; i++) {
          this.particles.push({
            x: e.x - 44,
            y: GROUND_Y + e.laneOffset - 36 + (Math.random() - 0.5) * 14,
            vx: -230 - Math.random() * 140,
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
        const targetX = targets.length > 0 ? targets[0].x : ENEMY_BASE_X + 24;
        const dist = Math.max(80, e.x - targetX);
        const flightTime = Math.min(0.95, Math.max(0.45, dist / 410));
        const g = 780;
        const vx = -dist / flightTime;
        const vy = -0.5 * g * flightTime;
        this.projectiles.push({
          uid: this.uidCounter++,
          side: 'player',
          kind: 'grenade',
          x: e.x - 32,
          y: GROUND_Y + e.laneOffset - 46,
          vx,
          vy,
          gravity: g,
          damage: e.damage,
          splashRadius: 96,
          knockbackPower: e.knockbackPower,
          life: flightTime + 0.15,
          maxLife: flightTime + 0.15,
          targetX,
        });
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
          damage: e.damage,
          splashRadius: 56,
          knockbackPower: e.knockbackPower,
          life: flightTime + 0.15,
          maxLife: flightTime + 0.15,
        });
        return;
      }
    }

    // Melee attacks (single target or AoE slam)
    const heavy = e.defId === 'mecha' || e.defId === 'brute' || e.isBoss;
    const hitList = e.aoe ? targets : targets.slice(0, 1);

    for (const t of hitList) {
      this.applyDamage(t, e.damage, heavy);
      if (e.knockbackPower >= 35 && t.hp > 0 && t.state !== 'knockback') {
        // Big heavy units can shove lightly on big hits
        t.x += (e.side === 'player' ? -1 : 1) * Math.min(18, e.knockbackPower * 0.28);
      }
    }

    if (e.side === 'player' && hitEnemyBase) {
      this.damageEnemyBase(e.damage);
    }
    if (e.side === 'enemy' && hitPlayerBase) {
      this.damagePlayerBase(e.damage);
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

  private updateProjectiles(dt: number): void {
    const alive: Projectile[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let detonated = false;

      if (p.kind === 'bullet') {
        // Check first enemy collision or enemy base
        const hit = this.entities.find(
          (e) => e.side === 'enemy' && e.hp > 0 && e.state !== 'knockback' && Math.abs(e.x - p.x) < e.width * 0.58
        );
        if (hit) {
          this.applyDamage(hit, p.damage, false);
          this.spawnSparkBurst(p.x, p.y, 6, '#fde047');
          soundEngine.playHit(false);
          detonated = true;
        } else if (p.x <= ENEMY_BASE_X + BASE_HIT_RADIUS) {
          this.damageEnemyBase(p.damage);
          this.spawnSparkBurst(p.x, p.y, 6, '#fde047');
          detonated = true;
        }
      } else if (p.kind === 'grenade') {
        if (p.y >= GROUND_Y - 12 || p.life <= 0) {
          soundEngine.playExplosion();
          this.shakeIntensity = Math.max(this.shakeIntensity, 10);
          this.spawnSparkBurst(p.x, GROUND_Y - 18, 18, '#f97316');
          this.spawnDust(p.x, GROUND_Y, 10, '#78716c');
          this.particles.push({
            x: p.x,
            y: GROUND_Y - 18,
            vx: 0,
            vy: 0,
            gravity: 0,
            size: 24,
            color: '#facc15',
            alpha: 0.95,
            life: 0.34,
            maxLife: 0.34,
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

  private applyDamage(target: Entity, dmg: number, heavy: boolean): void {
    if (target.hp <= 0) return;
    target.hp -= dmg;
    target.hitFlash = 0.16;
    target.scaleX = heavy ? 1.24 : 1.12;
    target.scaleY = heavy ? 0.78 : 0.9;

    this.spawnSparkBurst(
      target.x,
      GROUND_Y + target.laneOffset - target.height * 0.55,
      heavy ? 7 : 3,
      target.side === 'enemy' ? '#fef08a' : '#fca5a5'
    );

    if (heavy || dmg >= 60) {
      this.addFloat(
        target.x + (Math.random() - 0.5) * 20,
        GROUND_Y + target.laneOffset - target.height - 6,
        `${dmg}`,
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

  private damageEnemyBase(dmg: number): void {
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
    for (let i = 0; i < count; i++) {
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
    for (let i = 0; i < count; i++) {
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
    for (const p of this.particles) {
      p.life -= dt;
      if (p.shape === 'ring') {
        p.size += dt * 320;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const f of this.floats) {
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= 0.94;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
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

    // Clear with stage-matched neutral tone
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // 1. Illustrated stage backdrop (always full cover with zero letterboxing)
    const bgScale = Math.max(this.viewW / WORLD_WIDTH, this.viewH / WORLD_HEIGHT);
    const bgDrawW = WORLD_WIDTH * bgScale;
    const bgDrawH = WORLD_HEIGHT * bgScale;
    const bgOffsetX = (this.viewW - bgDrawW) / 2;
    const bgOffsetY = (this.viewH - bgDrawH) * 0.55;

    // Decaying camera shake
    const sx = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    const sy = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;

    ctx.save();
    ctx.translate(bgOffsetX + sx, bgOffsetY + sy);
    ctx.scale(bgScale, bgScale);
    if (this.bgLoaded && this.bgImage) {
      ctx.drawImage(this.bgImage, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.fillStyle = this.stage.ambientGlow;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
      grad.addColorStop(0, '#f5d08a');
      grad.addColorStop(0.68, '#d9e3c8');
      grad.addColorStop(0.68, this.stage.roadTopColor);
      grad.addColorStop(1, '#292524');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
    ctx.restore();

    // Gameplay world transform: fit horizontally so BOTH bases are always visible,
    // while aligning GROUND_Y cleanly above the compact bottom deploy deck.
    const worldScale = Math.min(this.viewW / WORLD_WIDTH, (this.viewH * 0.92) / (GROUND_Y + 95));
    const clampedScale = Math.max(0.28, Math.min(bgScale, worldScale));
    const offsetX = (this.viewW - WORLD_WIDTH * clampedScale) / 2;
    const targetGroundScreenY = Math.min(this.viewH - 126, Math.max(this.viewH * 0.66, this.viewH - 150));
    const offsetY = targetGroundScreenY - GROUND_Y * clampedScale;

    ctx.translate(offsetX + sx, offsetY + sy);
    ctx.scale(clampedScale, clampedScale);

    // Subtle ground darkening band directly under character feet so units pop razor-sharp
    const roadGrad = ctx.createLinearGradient(0, GROUND_Y - 22, 0, GROUND_Y + 46);
    roadGrad.addColorStop(0, 'rgba(20, 16, 12, 0)');
    roadGrad.addColorStop(0.55, 'rgba(20, 16, 12, 0.24)');
    roadGrad.addColorStop(1, 'rgba(20, 16, 12, 0.08)');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(-400, GROUND_Y - 22, WORLD_WIDTH + 800, 68);

    // 2. Enemy Nest & Player Fortress
    drawEnemyBase(ctx, this.stage.id, this.enemyBaseShake, this.time);
    drawPlayerBase(
      ctx,
      this.playerBaseHp / this.playerBaseMaxHp,
      this.cannonCharge,
      this.playerBaseShake,
      this.cannonFlash,
      this.time
    );

    // 3. Draw units & zombies sorted by laneOffset for crisp depth overlap
    const sorted = [...this.entities].sort((a, b) => a.laneOffset - b.laneOffset);
    for (const e of sorted) {
      drawEntity(ctx, e, this.time);
    }

    // 4. Shockwave cannon laser beam
    if (this.cannonBeamActive) {
      const grad = ctx.createLinearGradient(this.cannonBeamX, GROUND_Y - 240, this.cannonBeamX + 220, GROUND_Y - 240);
      grad.addColorStop(0, 'rgba(224, 242, 254, 0.96)');
      grad.addColorStop(0.35, 'rgba(56, 189, 248, 0.85)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(this.cannonBeamX, GROUND_Y - 290, 260, 310);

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
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#181411';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-14, -4, 28, 8, 4);
        ctx.fill();
        ctx.stroke();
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
    this.drawBaseHpBar(ctx, ENEMY_BASE_X, GROUND_Y - 262, this.enemyBaseHp, this.enemyBaseMaxHp, 'Ổ XÁC SỐNG', '#ef4444');
    this.drawBaseHpBar(ctx, PLAYER_BASE_X, GROUND_Y - 364, this.playerBaseHp, this.playerBaseMaxHp, 'CĂN CỨ', '#22c55e');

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
    color: string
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
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(label, x, y - 6);

    // Bar frame
    ctx.fillStyle = '#181411';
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
    const txt = `${Math.ceil(hp)}/${maxHp}`;
    ctx.strokeText(txt, x, y + 12.5);
    ctx.fillText(txt, x, y + 12.5);
    ctx.restore();
  }
}
