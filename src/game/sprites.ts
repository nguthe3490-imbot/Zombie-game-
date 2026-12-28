import { ENEMY_BASE_X, GROUND_Y, PLAYER_BASE_X } from './data';
import type { Entity, MeatDrop, StageId } from './types';

const INK = '#181411';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawInkShape(ctx: CanvasRenderingContext2D, fill: string, lineWidth = 2.6): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function drawPlayerBase(
  ctx: CanvasRenderingContext2D,
  hpRatio: number,
  cannonCharge: number,
  hitShake: number,
  cannonFlash: number,
  time: number
): void {
  ctx.save();
  const shakeX = hitShake > 0 ? Math.sin(time * 70) * hitShake * 8 : 0;
  ctx.translate(PLAYER_BASE_X + shakeX, GROUND_Y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(20, 15, 10, 0.34)';
  ctx.beginPath();
  ctx.ellipse(6, 4, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rear watchtower legs
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.fillStyle = '#8b5e34';
  drawRoundedRect(ctx, -20, -210, 74, 140, 4);
  drawInkShape(ctx, '#8b5e34', 3.2);

  // Cross braces
  ctx.beginPath();
  ctx.moveTo(-16, -180);
  ctx.lineTo(50, -105);
  ctx.moveTo(50, -180);
  ctx.lineTo(-16, -105);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#5c3c1e';
  ctx.stroke();

  // Watchtower cabin
  drawRoundedRect(ctx, -34, -264, 104, 62, 6);
  drawInkShape(ctx, '#d4a373', 3.2);

  // Tower roof
  ctx.beginPath();
  ctx.moveTo(-48, -260);
  ctx.lineTo(18, -304);
  ctx.lineTo(84, -260);
  ctx.closePath();
  drawInkShape(ctx, '#3b5978', 3.2);

  // Waving heroic flag
  const wave = Math.sin(time * 5.2) * 5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(18, -304);
  ctx.lineTo(18, -348);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, -346);
  ctx.quadraticCurveTo(40, -352 + wave, 62, -338 - wave * 0.4);
  ctx.lineTo(54, -326 - wave * 0.2);
  ctx.lineTo(62, -318 + wave * 0.4);
  ctx.quadraticCurveTo(38, -322 + wave, 18, -320);
  ctx.closePath();
  drawInkShape(ctx, '#f59e0b', 2.4);

  // Main fortified stone/concrete wall
  drawRoundedRect(ctx, -56, -124, 134, 124, 8);
  drawInkShape(ctx, '#b8a99a', 3.6);

  // Stone trim blocks
  drawRoundedRect(ctx, -64, -134, 150, 20, 6);
  drawInkShape(ctx, '#948678', 3.2);

  // Armored gate
  drawRoundedRect(ctx, -44, -74, 54, 74, 8);
  drawInkShape(ctx, '#475569', 3.2);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-26, -72);
  ctx.lineTo(-26, 0);
  ctx.moveTo(-8, -72);
  ctx.lineTo(-8, 0);
  ctx.stroke();

  // Sandbags stacked in front
  for (let i = 0; i < 3; i++) {
    drawRoundedRect(ctx, -74 + i * 24, -18, 30, 18, 9);
    drawInkShape(ctx, '#cbb289', 2.5);
  }
  for (let i = 0; i < 2; i++) {
    drawRoundedRect(ctx, -62 + i * 24, -34, 28, 17, 8);
    drawInkShape(ctx, '#d9c39b', 2.5);
  }

  // Shockwave Cannon turret mounted on upper wall!
  ctx.save();
  ctx.translate(-22, -162);
  const recoil = cannonFlash * 16;
  ctx.translate(recoil, 0);

  // Turret base
  drawRoundedRect(ctx, -18, -12, 46, 38, 8);
  drawInkShape(ctx, '#334155', 3);

  // Cannon barrel pointing LEFT
  drawRoundedRect(ctx, -76, -12, 66, 26, 7);
  drawInkShape(ctx, '#64748b', 3);

  // Glowing charge coil rings
  const readyGlow = cannonCharge >= 1 ? 0.65 + Math.sin(time * 10) * 0.35 : cannonCharge;
  const coilColor = cannonCharge >= 1 ? '#38bdf8' : '#0284c7';
  for (let i = 0; i < 3; i++) {
    drawRoundedRect(ctx, -64 + i * 16, -15, 7, 32, 3);
    ctx.fillStyle = readyGlow > i * 0.33 ? coilColor : '#1e293b';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // Muzzle tip glow when charged or firing
  if (cannonCharge >= 1 || cannonFlash > 0) {
    const r = cannonFlash > 0 ? 32 * cannonFlash + 12 : 12 + Math.sin(time * 12) * 3;
    ctx.fillStyle = cannonFlash > 0 ? 'rgba(224, 242, 254, 0.95)' : 'rgba(56, 189, 248, 0.5)';
    ctx.beginPath();
    ctx.arc(-80, 1, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Warm watchtower window light
  drawRoundedRect(ctx, -12, -242, 26, 24, 4);
  drawInkShape(ctx, hpRatio > 0.35 ? '#fde68a' : '#fca5a5', 2.4);

  // Base label sign (small diegetic banner)
  ctx.restore();
}

export function drawEnemyBase(
  ctx: CanvasRenderingContext2D,
  stageId: StageId,
  hitShake: number,
  time: number
): void {
  ctx.save();
  const shakeX = hitShake > 0 ? Math.sin(time * 75) * hitShake * 9 : 0;
  ctx.translate(ENEMY_BASE_X + shakeX, GROUND_Y);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 12, 10, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-6, 4, 96, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  const nestColors: Record<StageId, { wall: string; roof: string; glow: string }> = {
    suburbs: { wall: '#5e6b58', roof: '#3f4f3b', glow: '#a3e635' },
    overpass: { wall: '#4a4158', roof: '#2e2738', glow: '#f97316' },
    cemetery: { wall: '#3a4052', roof: '#232836', glow: '#ef4444' },
    dockyard: { wall: '#374c5c', roof: '#23323e', glow: '#fbbf24' },
    factory: { wall: '#434b42', roof: '#2b322b', glow: '#84cc16' },
    station: { wall: '#473e52', roof: '#2b2434', glow: '#c084fc' },
    citadel: { wall: '#422c2a', roof: '#241716', glow: '#f97316' },
    quarantine: { wall: '#4b5240', roof: '#2d3326', glow: '#bef264' },
    reactor: { wall: '#34423f', roof: '#1e2927', glow: '#34d399' },
    abyss: { wall: '#3b1f24', roof: '#1f0d11', glow: '#ef4444' },
  };
  const { wall: mainWall, roof: roofColor, glow: glowColor } = nestColors[stageId];

  // Spooky ruined crypt / zombie nest tower
  drawRoundedRect(ctx, -84, -222, 152, 222, 12);
  drawInkShape(ctx, mainWall, 3.8);

  // Cracked parapet battlements
  for (let i = 0; i < 4; i++) {
    const h = i % 2 === 0 ? 32 : 20;
    drawRoundedRect(ctx, -90 + i * 40, -222 - h + 6, 32, h, 4);
    drawInkShape(ctx, roofColor, 3.2);
  }

  // Boarded crooked awning / sign
  ctx.save();
  ctx.translate(-8, -162);
  ctx.rotate(-0.07);
  drawRoundedRect(ctx, -64, -18, 128, 34, 4);
  drawInkShape(ctx, '#4a3b2c', 2.8);
  // Biohazard warning stripes
  ctx.fillStyle = '#eab308';
  ctx.fillRect(-52, -12, 16, 22);
  ctx.fillRect(-22, -12, 16, 22);
  ctx.fillRect(8, -12, 16, 22);
  ctx.fillRect(38, -12, 16, 22);
  ctx.restore();

  // Giant glowing monster archway
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.lineTo(-48, -86);
  ctx.quadraticCurveTo(-8, -138, 32, -86);
  ctx.lineTo(32, 0);
  ctx.closePath();
  drawInkShape(ctx, '#111013', 3.6);

  // Inner eerie pulsing glow
  const pulse = 0.25 + Math.sin(time * 3.5) * 0.1;
  ctx.fillStyle = glowColor;
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.ellipse(-8, -46, 32, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Two glowing eyes peeking out of the dark gate
  const blink = Math.sin(time * 2.1) > 0.96 ? 1.5 : 5.5;
  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.ellipse(-20, -68, 5, blink, 0, 0, Math.PI * 2);
  ctx.ellipse(4, -68, 5, blink, 0, 0, Math.PI * 2);
  ctx.fill();

  // Diagonal wooden planks sealing part of the base
  ctx.save();
  ctx.translate(46, -110);
  ctx.rotate(0.28);
  drawRoundedRect(ctx, -40, -9, 78, 16, 3);
  drawInkShape(ctx, '#7c5332', 2.4);
  ctx.restore();

  ctx.save();
  ctx.translate(48, -74);
  ctx.rotate(-0.18);
  drawRoundedRect(ctx, -38, -8, 74, 15, 3);
  drawInkShape(ctx, '#6b4528', 2.4);
  ctx.restore();

  ctx.restore();
}

export function drawMeatDrop(ctx: CanvasRenderingContext2D, m: MeatDrop, time: number): void {
  const fade = m.life < 2 ? Math.max(0, m.life / 2) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  const baseY = GROUND_Y + m.laneOffset;

  // Ground toxic glow pool beneath meat
  const pulse = 0.85 + Math.sin(time * 6 + m.uid) * 0.15;
  ctx.fillStyle = `rgba(132, 204, 22, ${0.28 * pulse})`;
  ctx.beginPath();
  ctx.ellipse(m.x, baseY + 2, 26 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rising toxic bubbles
  for (let i = 0; i < 2; i++) {
    const phase = (time * 1.6 + m.uid * 0.3 + i * 0.5) % 1;
    const bx = m.x + Math.sin(time * 4 + i * 2 + m.uid) * 10;
    const by = baseY - 12 - phase * 28;
    ctx.fillStyle = `rgba(163, 230, 53, ${(1 - phase) * 0.78})`;
    ctx.beginPath();
    ctx.arc(bx, by, 3.2 - phase * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bouncy steak body
  ctx.translate(m.x, baseY - m.yOffset - 11);
  ctx.rotate(m.rotation + Math.sin(time * 3 + m.uid) * 0.04);

  // Outer meat slab
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 12.5, -0.1, 0, Math.PI * 2);
  drawInkShape(ctx, '#991b1b', 2.8);

  // Raw crimson marbled center
  ctx.beginPath();
  ctx.ellipse(-2, -1, 14, 8, -0.1, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();

  // White marrow bone sticking through center
  ctx.beginPath();
  ctx.arc(4, 0, 5.2, 0, Math.PI * 2);
  drawInkShape(ctx, '#fef3c7', 2.2);
  ctx.beginPath();
  ctx.arc(4, 0, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = '#fca5a5';
  ctx.fill();

  // Bone nub on left edge
  drawRoundedRect(ctx, -26, -3, 10, 6, 3);
  drawInkShape(ctx, '#fef3c7', 2.2);

  // Dripping toxic green glaze spots
  ctx.fillStyle = '#84cc16';
  ctx.beginPath();
  ctx.arc(-8, -5, 3.2, 0, Math.PI * 2);
  ctx.arc(10, 4, 2.6, 0, Math.PI * 2);
  ctx.arc(-3, 6, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawEntity(ctx: CanvasRenderingContext2D, e: Entity, time: number): void {
  ctx.save();
  const baseY = GROUND_Y + e.laneOffset;
  const effectiveScale = e.buffScale;

  // Empowered zombie power aura (amber/crimson)
  if (e.buffStacks > 0) {
    const auraPulse = 0.85 + Math.sin(time * 8 + e.uid) * 0.15;
    ctx.fillStyle = `rgba(239, 68, 68, ${0.24 + e.buffStacks * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(e.x, baseY + 2, e.width * 0.68 * effectiveScale * auraPulse, 12 * auraPulse, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Poisoned player unit toxic aura (lime green)
  if (e.poisonTimer > 0) {
    const pPulse = 0.85 + Math.sin(time * 10 + e.uid) * 0.15;
    ctx.fillStyle = 'rgba(132, 204, 22, 0.34)';
    ctx.beginPath();
    ctx.ellipse(e.x, baseY + 2, e.width * 0.62 * pPulse, 10 * pPulse, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Morale buff aura from Pháo Hoa
  if (e.moraleTimer > 0) {
    const mPulse = 0.88 + Math.sin(time * 9 + e.uid) * 0.12;
    ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
    ctx.beginPath();
    ctx.ellipse(e.x, baseY + 2, e.width * 0.64 * mPulse, 10 * mPulse, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Zombie resistance & damage buff aura from Chúa Tể Chiến Rìu Revive #1
  if (e.resistTimer > 0) {
    const rPulse = 0.9 + Math.sin(time * 7 + e.uid) * 0.1;
    ctx.save();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(e.x, baseY + 2, e.width * 0.66 * effectiveScale * rPulse, 11 * rPulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.18)';
    ctx.fill();
    ctx.restore();
  }

  // Shield Lv.5 aura ring (Khiên Bảo Vệ emerald / Khiên Xung Kích sky-blue)
  if (e.side === 'player' && e.defId === 'shield' && (e.evolution === 'a' || e.evolution === 'b')) {
    const aPulse = 0.92 + Math.sin(time * 4.5 + e.uid) * 0.08;
    const isProtect = e.evolution === 'a';
    ctx.save();
    ctx.strokeStyle = isProtect ? 'rgba(74, 222, 128, 0.48)' : 'rgba(56, 189, 248, 0.52)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(e.x, baseY + 2, 128 * aPulse, 16 * aPulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isProtect ? 'rgba(34, 197, 94, 0.08)' : 'rgba(56, 189, 248, 0.08)';
    ctx.fill();
    ctx.restore();
  }

  // Ground shadow stays on road
  const shadowScale = Math.max(0.45, 1 - Math.abs(e.yOffset) / 140);
  ctx.fillStyle = 'rgba(20, 15, 10, 0.30)';
  ctx.beginPath();
  ctx.ellipse(e.x, baseY + 2, e.width * 0.52 * effectiveScale * shadowScale, 8 * effectiveScale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Apply bounce / knockback transform
  const isWalking = e.state === 'walk';
  const bob = isWalking ? Math.abs(Math.sin(e.walkPhase)) * 7 : 0;
  ctx.translate(e.x, baseY - e.yOffset - bob);

  if (e.state === 'knockback') {
    const dir = e.side === 'player' ? 1 : -1;
    ctx.rotate(dir * (0.45 + Math.sin(time * 26) * 0.25));
  } else if (e.state === 'windup') {
    const lean = e.side === 'player' ? 0.16 : -0.16;
    ctx.rotate(lean);
  } else if (e.state === 'recover' && e.stateTimer > e.attackRate - e.windup - 0.18) {
    const lunge = e.side === 'player' ? -0.14 : 0.14;
    ctx.rotate(lunge);
  }

  ctx.scale(e.scaleX * effectiveScale, e.scaleY * effectiveScale);

  // Dispatch bespoke comic character draw (no slow ctx.filter passes!)
  if (e.side === 'player') {
    drawDefenderSprite(ctx, e, time);
  } else {
    drawZombieSprite(ctx, e, time);
  }

  // Fast translucent comic hit flash overlay centered on body
  if (e.hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, e.hitFlash * 4.2)})`;
    ctx.beginPath();
    ctx.ellipse(0, -e.height * 0.48, e.width * 0.56, e.height * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fast translucent sickly green tint directly over poisoned defenders
  if (e.poisonTimer > 0) {
    ctx.fillStyle = 'rgba(132, 204, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, -e.height * 0.48, e.width * 0.52, e.height * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Burning zombie ember overlay from Súng Phun Lửa
  if (e.burnTimer > 0) {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, -e.height * 0.48, e.width * 0.54, e.height * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    const flick = Math.sin(time * 24 + e.uid) * 4;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-8 + flick * 0.3, -e.height * 0.65, 5.5, 0, Math.PI * 2);
    ctx.arc(9 - flick * 0.3, -e.height * 0.42, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Crisp HP bar when injured, boss, empowered, or poisoned
  if (e.hp < e.maxHp || e.isBoss || e.buffStacks > 0 || e.poisonTimer > 0) {
    const barW = e.isBoss ? 96 : Math.max(38, e.width * 0.85 * Math.min(1.25, effectiveScale));
    const barH = e.isBoss ? 8 : 5;
    const bx = e.x - barW / 2;
    const by = baseY - e.yOffset - e.height * effectiveScale - (e.isBoss ? 24 : 16);
    ctx.fillStyle = INK;
    drawRoundedRect(ctx, bx - 1.5, by - 1.5, barW + 3, barH + 3, 4);
    ctx.fill();
    ctx.fillStyle = '#292524';
    drawRoundedRect(ctx, bx, by, barW, barH, 3);
    ctx.fill();
    const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
    ctx.fillStyle =
      e.poisonTimer > 0
        ? '#a3e635'
        : e.side === 'player'
        ? '#22c55e'
        : e.isBoss || e.buffStacks > 0
        ? '#ef4444'
        : '#f97316';
    if (ratio > 0) {
      drawRoundedRect(ctx, bx, by, barW * ratio, barH, 3);
      ctx.fill();
    }

    // Small lime poison droplet badge next to poisoned unit HP bar
    if (e.poisonTimer > 0) {
      const px = bx + barW + 8;
      const py = by + barH * 0.5;
      ctx.fillStyle = '#a3e635';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py - 5);
      ctx.quadraticCurveTo(px + 5, py + 1, px, py + 5);
      ctx.quadraticCurveTo(px - 5, py + 1, px, py - 5);
      ctx.fill();
      ctx.stroke();
    }

    // Small crimson empowerment diamonds above empowered zombie HP bar
    if (e.buffStacks > 0) {
      const startX = e.x - ((e.buffStacks - 1) * 10) / 2;
      for (let i = 0; i < e.buffStacks; i++) {
        const dx = startX + i * 10;
        const dy = by - 7;
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(dx, dy - 4);
        ctx.lineTo(dx + 4, dy);
        ctx.lineTo(dx, dy + 4);
        ctx.lineTo(dx - 4, dy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Remaining revive soul orbs & berserker +% damage badge above Chúa Tể Chiến Rìu HP bar
    if (e.defId === 'axe_boss') {
      if (e.revivesRemaining > 0) {
        const startX = e.x - ((e.revivesRemaining - 1) * 18) / 2;
        for (let i = 0; i < e.revivesRemaining; i++) {
          const ox = startX + i * 18;
          const oy = by - 11;
          ctx.fillStyle = e.revivesRemaining === 2 && i === 0 ? '#a855f7' : '#f43f5e';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ox, oy, 5.5 + Math.sin(time * 10 + i) * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      const missingPct = Math.round(Math.max(0, Math.min(1, 1 - e.hp / Math.max(1, e.maxHp))) * 100);
      if (missingPct >= 1) {
        ctx.save();
        ctx.font = '800 11px "Barlow Condensed", "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'left';
        ctx.lineWidth = 3;
        ctx.strokeStyle = INK;
        const txt = `+${missingPct}% ST`;
        ctx.strokeText(txt, bx + barW + 6, by + barH + 1);
        ctx.fillStyle = missingPct >= 50 ? '#fb7185' : '#fde047';
        ctx.fillText(txt, bx + barW + 6, by + barH + 1);
        ctx.restore();
      }
    }
  }

  // Compact barrel heat gauge above Pháo Kích (grenadier 'b')
  if (e.side === 'player' && e.defId === 'grenadier' && e.evolution === 'b' && (e.heat > 0.08 || e.overheatTimer > 0)) {
    const hw = 40;
    const hh = 5;
    const hx = e.x - hw / 2;
    const hy = baseY - e.yOffset - e.height * effectiveScale - 26;
    ctx.fillStyle = INK;
    drawRoundedRect(ctx, hx - 1.5, hy - 1.5, hw + 3, hh + 3, 3);
    ctx.fill();
    ctx.fillStyle = '#292524';
    drawRoundedRect(ctx, hx, hy, hw, hh, 2.5);
    ctx.fill();
    const hRatio = Math.max(0, Math.min(1, e.heat));
    ctx.fillStyle = e.overheatTimer > 0 ? '#ef4444' : hRatio > 0.72 ? '#f97316' : '#facc15';
    drawRoundedRect(ctx, hx, hy, hw * hRatio, hh, 2.5);
    ctx.fill();
  }
}

function drawLegs(ctx: CanvasRenderingContext2D, phase: number, walking: boolean, color: string, shoeColor = '#27272a'): void {
  const swing = walking ? Math.sin(phase) * 9 : 0;
  // Back leg
  drawRoundedRect(ctx, -4 - swing, -22, 11, 18, 4);
  drawInkShape(ctx, color, 2.4);
  drawRoundedRect(ctx, -8 - swing, -7, 15, 8, 4);
  drawInkShape(ctx, shoeColor, 2.2);
  // Front leg
  drawRoundedRect(ctx, 2 + swing, -22, 11, 18, 4);
  drawInkShape(ctx, color, 2.4);
  drawRoundedRect(ctx, -2 + swing, -7, 15, 8, 4);
  drawInkShape(ctx, shoeColor, 2.2);
}

function drawDefenderSprite(ctx: CanvasRenderingContext2D, e: Entity, time: number): void {
  const walking = e.state === 'walk';
  const windupRatio = e.state === 'windup' ? 1 - e.stateTimer / Math.max(0.01, e.windup) : 0;
  const striking = e.state === 'recover' && e.stateTimer > e.attackRate - e.windup - 0.16;
  // Defenders face LEFT!
  switch (e.defId) {
    case 'militia': {
      const isIron = e.evolution === 'a';
      const isBaseball = e.evolution === 'b';
      drawLegs(ctx, e.walkPhase, walking, isIron ? '#1e293b' : isBaseball ? '#991b1b' : '#334155');
      // Body shirt
      drawRoundedRect(ctx, -14, -46, 28, 28, 8);
      drawInkShape(ctx, isIron ? '#475569' : isBaseball ? '#fef2f2' : '#3b82f6', 2.6);
      // Scarf / stripe accent
      drawRoundedRect(ctx, -12, -48, 24, 7, 3);
      drawInkShape(ctx, isIron ? '#f97316' : isBaseball ? '#ef4444' : '#f59e0b', 2);
      if (isBaseball) {
        // Jersey red pinstripes
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-7, -39, 3, 18);
        ctx.fillRect(4, -39, 3, 18);
      } else if (isIron) {
        // Chest armor plate
        drawRoundedRect(ctx, -9, -40, 18, 12, 3);
        drawInkShape(ctx, '#94a3b8', 1.8);
      }
      // Head
      ctx.beginPath();
      ctx.arc(-1, -59, 14, 0, Math.PI * 2);
      drawInkShape(ctx, '#fde6c4', 2.6);
      // Cap facing left
      ctx.beginPath();
      ctx.arc(0, -63, 14, Math.PI, 0, false);
      drawInkShape(ctx, isIron ? '#334155' : isBaseball ? '#dc2626' : '#1d4ed8', 2.5);
      drawRoundedRect(ctx, -21, -65, 22, 5, 2);
      drawInkShape(ctx, isIron ? '#f97316' : isBaseball ? '#991b1b' : '#1e40af', 2.2);
      // Determined eyes
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-6, -57, 2.4, 0, Math.PI * 2);
      ctx.arc(2, -57, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Weapon arm: Wooden bat / Longer Spiked Iron Bat / Baseball Bat + ball
      ctx.save();
      ctx.translate(-8, -36);
      const batAngle = e.state === 'windup' ? 0.95 + windupRatio * 0.65 : striking ? -1.55 : -0.35;
      ctx.rotate(batAngle);
      if (isIron) {
        // Longer heavy iron bat with orange grip & steel studs
        drawRoundedRect(ctx, -4, -46, 8, 46, 3);
        drawInkShape(ctx, '#64748b', 2.5);
        drawRoundedRect(ctx, -4, -14, 8, 14, 2);
        drawInkShape(ctx, '#f97316', 2);
        drawRoundedRect(ctx, -6, -52, 12, 22, 4);
        drawInkShape(ctx, '#94a3b8', 2.5);
        // Steel spikes along barrel
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        for (const sy of [-46, -37]) {
          ctx.beginPath();
          ctx.moveTo(-6, sy);
          ctx.lineTo(-12, sy - 2);
          ctx.lineTo(-6, sy + 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (isBaseball) {
        // Classic white-taped crimson baseball bat
        drawRoundedRect(ctx, -3.5, -36, 7, 36, 3.5);
        drawInkShape(ctx, '#fde68a', 2.3);
        drawRoundedRect(ctx, -3.5, -13, 7, 13, 2);
        drawInkShape(ctx, '#dc2626', 1.8);
        drawRoundedRect(ctx, -5.5, -42, 11, 18, 5);
        drawInkShape(ctx, '#f8fafc', 2.4);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-5, -36, 10, 4);
      } else {
        drawRoundedRect(ctx, -4, -34, 8, 34, 4);
        drawInkShape(ctx, '#d97706', 2.4);
        drawRoundedRect(ctx, -5, -40, 10, 16, 5);
        drawInkShape(ctx, '#b45309', 2.4);
      }
      ctx.restore();
      // Floating mini baseball ready to hit on windup
      if (isBaseball && e.state === 'windup') {
        ctx.fillStyle = '#fef2f2';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-28, -42 + Math.sin(windupRatio * Math.PI) * -8, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'shield': {
      const isProtect = e.evolution === 'a';
      const isAssault = e.evolution === 'b';
      drawLegs(ctx, e.walkPhase, walking, isAssault ? '#0c4a6e' : '#1f2937');
      // Heavy vest
      drawRoundedRect(ctx, -18, -54, 36, 36, 9);
      drawInkShape(ctx, isProtect ? '#15803d' : isAssault ? '#0284c7' : '#065f46', 2.8);
      if (isProtect) {
        drawRoundedRect(ctx, -14, -48, 28, 7, 3);
        drawInkShape(ctx, '#facc15', 1.8);
      }
      // Head + riot helmet
      ctx.beginPath();
      ctx.arc(-1, -65, 14, 0, Math.PI * 2);
      drawInkShape(ctx, '#f5d0a9', 2.6);
      ctx.beginPath();
      ctx.arc(0, -68, 16, Math.PI * 0.95, 0.05, false);
      drawInkShape(ctx, isProtect ? '#22c55e' : isAssault ? '#0ea5e9' : '#10b981', 2.8);
      // Visor
      drawRoundedRect(ctx, -16, -69, 18, 9, 3);
      drawInkShape(ctx, isAssault ? '#fef08a' : '#bae6fd', 2);
      // Giant riot / evolved shield held on LEFT
      ctx.save();
      const bashX = striking ? -14 : e.chargeWindup > 0 ? 8 : e.state === 'windup' ? 6 : 0;
      ctx.translate(-22 + bashX, -42);
      if (isAssault) {
        // Pointed sky-blue battering shield with cyan charge wedge
        drawRoundedRect(ctx, -10, -32, 20, 68, 7);
        drawInkShape(ctx, '#1e293b', 3);
        drawRoundedRect(ctx, -7, -24, 14, 52, 4);
        ctx.fillStyle = '#0ea5e9';
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(-16, -4);
        ctx.lineTo(-7, -14);
        ctx.lineTo(-7, 6);
        ctx.closePath();
        drawInkShape(ctx, '#38bdf8', 2.2);
        // Energy chevron badge
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(2, 10);
        ctx.lineTo(-4, 16);
        ctx.lineTo(2, 22);
        ctx.stroke();
      } else {
        drawRoundedRect(ctx, -9, -30, 18, 66, 7);
        drawInkShape(ctx, isProtect ? '#facc15' : '#334155', 3);
        drawRoundedRect(ctx, -6, -22, 12, 50, 4);
        ctx.fillStyle = isProtect ? '#22c55e' : '#10b981';
        ctx.fill();
        // Viewport slit
        drawRoundedRect(ctx, -7, -14, 14, 10, 2);
        drawInkShape(ctx, '#e0f2fe', 1.8);
        // White/gold cross badge
        ctx.fillStyle = isProtect ? '#fef9c3' : '#f8fafc';
        ctx.fillRect(-2, 4, 4, 14);
        ctx.fillRect(-5, 9, 10, 4);
      }
      ctx.restore();
      // Dash windup ring telegraph
      if (isAssault && e.chargeWindup > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-28, -42, 20 + Math.sin(time * 24) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'sniper': {
      const isRail = e.evolution === 'a'; // Xạ Kích: bắn xuyên nhiều zombie
      const isMedic = e.evolution === 'b'; // Xạ Y: bắn nhanh & sát thương cao
      drawLegs(ctx, e.walkPhase, walking, isRail ? '#0f172a' : isMedic ? '#334155' : '#1e3a5f');
      // Coat
      drawRoundedRect(ctx, -13, -50, 28, 32, 7);
      drawInkShape(ctx, isRail ? '#1d4ed8' : isMedic ? '#f8fafc' : '#0284c7', 2.6);
      if (isMedic) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-4, -40, 4, 12);
        ctx.fillRect(-8, -36, 12, 4);
      }
      // Flying scarf
      const scarfWave = Math.sin(time * 9 + e.uid) * 4;
      ctx.beginPath();
      ctx.moveTo(4, -48);
      ctx.quadraticCurveTo(22, -46 + scarfWave, 32, -38 - scarfWave);
      ctx.lineTo(26, -30 - scarfWave);
      ctx.quadraticCurveTo(14, -38 + scarfWave, 2, -41);
      ctx.closePath();
      drawInkShape(ctx, isRail ? '#38bdf8' : isMedic ? '#facc15' : '#ef4444', 2);
      // Head
      ctx.beginPath();
      ctx.arc(-1, -62, 13.5, 0, Math.PI * 2);
      drawInkShape(ctx, '#fde6c4', 2.6);
      // Hair & tactical goggles
      ctx.beginPath();
      ctx.arc(2, -66, 13, Math.PI * 1.1, 0.25, false);
      drawInkShape(ctx, isRail ? '#1e293b' : isMedic ? '#b45309' : '#78350f', 2.4);
      drawRoundedRect(ctx, -15, -66, 18, 8, 4);
      drawInkShape(ctx, isRail ? '#38bdf8' : isMedic ? '#facc15' : '#38bdf8', 2.2);
      // Rifle
      ctx.save();
      const recoil = striking ? 7 : 0;
      ctx.translate(-6 + recoil, -37);
      if (e.state === 'windup') ctx.rotate(-0.08 * windupRatio);
      if (isRail) {
        // Extra-long cyan piercing railgun
        drawRoundedRect(ctx, -50, -5, 58, 10, 3);
        drawInkShape(ctx, '#1e293b', 2.4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-46, -1.5, 36, 3);
        drawRoundedRect(ctx, -20, -12, 18, 6, 2);
        drawInkShape(ctx, '#0284c7', 2);
        if (striking) {
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath();
          ctx.arc(-54, 0, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isMedic) {
        // Gold-trimmed rapid rifle
        drawRoundedRect(ctx, -38, -4.5, 46, 9, 3);
        drawInkShape(ctx, '#facc15', 2.4);
        drawRoundedRect(ctx, -18, -11, 16, 6, 2);
        drawInkShape(ctx, '#0f172a', 2);
        if (striking) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-43, 0, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        drawRoundedRect(ctx, -40, -4, 48, 8, 3);
        drawInkShape(ctx, '#334155', 2.4);
        drawRoundedRect(ctx, -18, -11, 16, 6, 2);
        drawInkShape(ctx, '#0f172a', 2);
        if (striking) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-44, 0, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      break;
    }

    case 'flamer': {
      const isBurn = e.evolution === 'a'; // Súng Phun Lửa
      const isOrb = e.evolution === 'b'; // Cầu Lửa
      drawLegs(ctx, e.walkPhase, walking, '#3f3f46');
      // Gas tank backpack on right
      drawRoundedRect(ctx, 10, -56, isBurn ? 19 : 16, 36, 7);
      drawInkShape(ctx, isOrb ? '#991b1b' : '#dc2626', 2.6);
      if (isBurn) {
        // Twin pressurized stripe
        drawRoundedRect(ctx, 18, -54, 10, 32, 4);
        drawInkShape(ctx, '#f97316', 2.2);
      }
      drawRoundedRect(ctx, 12, -46, 12, 6, 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      // Body
      drawRoundedRect(ctx, -16, -54, 32, 36, 8);
      drawInkShape(ctx, isOrb ? '#dc2626' : isBurn ? '#ea580c' : '#f97316', 2.8);
      drawRoundedRect(ctx, -14, -42, 16, 24, 3);
      drawInkShape(ctx, isOrb ? '#fde047' : '#fef3c7', 2);
      // Head
      ctx.beginPath();
      ctx.arc(-2, -66, 14, 0, Math.PI * 2);
      drawInkShape(ctx, '#fde6c4', 2.6);
      // Tall white chef hat
      drawRoundedRect(ctx, -13, -88, 22, 14, 6);
      drawInkShape(ctx, isOrb ? '#fef2f2' : '#f8fafc', 2.4);
      ctx.beginPath();
      ctx.arc(-8, -88, 8, 0, Math.PI * 2);
      ctx.arc(0, -91, 9, 0, Math.PI * 2);
      ctx.arc(8, -88, 7, 0, Math.PI * 2);
      drawInkShape(ctx, isOrb ? '#fee2e2' : '#f8fafc', 2.2);
      if (isOrb) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(0, -92, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Visor / shades
      drawRoundedRect(ctx, -15, -69, 16, 6, 2);
      drawInkShape(ctx, isBurn ? '#fb923c' : '#18181b', 1.8);
      // Weapon
      ctx.save();
      ctx.translate(-8, -36);
      if (isOrb) {
        // Wide brass-crimson fireball cannon
        drawRoundedRect(ctx, -40, -10, 44, 20, 6);
        drawInkShape(ctx, '#7f1d1d', 2.6);
        drawRoundedRect(ctx, -44, -12, 10, 24, 4);
        drawInkShape(ctx, '#facc15', 2.2);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(-48, 0, 8.5 + Math.sin(time * 22) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-48, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawRoundedRect(ctx, -36 - (isBurn ? 8 : 0), -6, isBurn ? 46 : 38, isBurn ? 14 : 12, 4);
        drawInkShape(ctx, isBurn ? '#334155' : '#475569', 2.5);
        ctx.fillStyle = striking ? '#fef08a' : '#fb923c';
        ctx.beginPath();
        ctx.arc(isBurn ? -48 : -40, 0, striking ? 12 : 5 + Math.sin(time * 20) * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'grenadier': {
      const isFirework = e.evolution === 'a'; // Pháo Hoa
      const isBarrage = e.evolution === 'b'; // Pháo Kích
      drawLegs(ctx, e.walkPhase, walking, '#292524');
      // Coat
      drawRoundedRect(ctx, -17, -56, 34, 38, 9);
      drawInkShape(ctx, isFirework ? '#db2777' : isBarrage ? '#ca8a04' : '#eab308', 2.8);
      // Bandolier belt
      ctx.beginPath();
      ctx.moveTo(-14, -52);
      ctx.lineTo(14, -24);
      ctx.lineWidth = 6;
      ctx.strokeStyle = isFirework ? '#fef08a' : '#3f3f46';
      ctx.stroke();
      // Head + Helmet
      ctx.beginPath();
      ctx.arc(-1, -67, 14, 0, Math.PI * 2);
      drawInkShape(ctx, '#f5d0a9', 2.6);
      ctx.beginPath();
      ctx.arc(0, -71, 16, Math.PI, 0, false);
      drawInkShape(ctx, isFirework ? '#1e3a8a' : isBarrage ? '#475569' : '#65a30d', 2.6);
      if (isFirework) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(-2, -77, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Eye
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-7, -66, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Mortar / rapid artillery tube
      ctx.save();
      ctx.translate(-6, -40);
      ctx.rotate(e.state === 'windup' ? 0.35 + windupRatio * 0.2 : 0.22);
      if (isFirework) {
        drawRoundedRect(ctx, -40, -10, 48, 20, 6);
        drawInkShape(ctx, '#f472b6', 2.8);
        drawRoundedRect(ctx, -42, -11, 10, 22, 3);
        drawInkShape(ctx, '#fde047', 2.2);
      } else if (isBarrage) {
        const hotRed = e.overheatTimer > 0 || e.heat > 0.72;
        drawRoundedRect(ctx, -42, -11, 50, 22, 6);
        drawInkShape(ctx, hotRed ? '#ef4444' : '#1e293b', 2.8);
        drawRoundedRect(ctx, -44, -12, 9, 24, 3);
        drawInkShape(ctx, '#facc15', 2.2);
      } else {
        drawRoundedRect(ctx, -38, -10, 46, 20, 6);
        drawInkShape(ctx, '#334155', 2.8);
        drawRoundedRect(ctx, -40, -11, 8, 22, 3);
        drawInkShape(ctx, '#facc15', 2.2);
      }
      ctx.restore();
      break;
    }

    case 'mecha': {
      const isZaku = e.evolution === 'a'; // Cơ Giáp Hạng Nặng (Zaku II)
      const isRx78 = e.evolution === 'b'; // Cơ Giáp Tấn Công (RX-78)
      const step = walking ? Math.sin(e.walkPhase) * 10 : 0;

      if (isZaku) {
        // Zaku II olive-green heavy legs
        drawRoundedRect(ctx, -22 - step, -36, 22, 30, 6);
        drawInkShape(ctx, '#4d7c0f', 3);
        drawRoundedRect(ctx, -28 - step, -12, 30, 12, 5);
        drawInkShape(ctx, '#1f2937', 3);
        drawRoundedRect(ctx, 2 + step, -36, 22, 30, 6);
        drawInkShape(ctx, '#65a30d', 3);
        drawRoundedRect(ctx, -4 + step, -12, 30, 12, 5);
        drawInkShape(ctx, '#111827', 3);

        // Zaku II green torso + dark chest armor
        drawRoundedRect(ctx, -36, -94, 72, 62, 13);
        drawInkShape(ctx, '#65a30d', 3.4);
        drawRoundedRect(ctx, -24, -84, 40, 40, 7);
        drawInkShape(ctx, '#1f2937', 2.6);
        // Waist power pipe
        ctx.strokeStyle = '#365314';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-34, -42);
        ctx.quadraticCurveTo(0, -34, 34, -42);
        ctx.stroke();

        // Spiked shoulder armor (Zaku iconic pauldron)
        drawRoundedRect(ctx, 12, -104, 28, 30, 8);
        drawInkShape(ctx, '#4d7c0f', 2.8);
        ctx.fillStyle = '#e5e7eb';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        for (const [sx, sy] of [[24, -104], [36, -96]]) {
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy);
          ctx.lineTo(sx + 3, sy - 11);
          ctx.lineTo(sx + 6, sy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Round Zaku dome head + glowing pink mono-eye!
        drawRoundedRect(ctx, -22, -118, 44, 28, 12);
        drawInkShape(ctx, '#65a30d', 3);
        drawRoundedRect(ctx, -24, -108, 30, 9, 4);
        drawInkShape(ctx, '#09090b', 2.2);
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(-12 + Math.sin(time * 3) * 3, -103.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fecdd3';
        ctx.beginPath();
        ctx.arc(-13 + Math.sin(time * 3) * 3, -104.5, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Zaku shoulder Bazooka
        ctx.save();
        ctx.translate(-14, -76);
        const bzAngle = striking ? 0.08 : 0;
        ctx.rotate(bzAngle);
        drawRoundedRect(ctx, -50, -10, 74, 20, 6);
        drawInkShape(ctx, '#334155', 2.8);
        drawRoundedRect(ctx, -54, -12, 10, 24, 3);
        drawInkShape(ctx, '#f97316', 2.2);
        ctx.restore();

        // Glowing orange Heat Hawk axe on swing!
        if (striking) {
          ctx.save();
          ctx.translate(-34, -56);
          ctx.rotate(-1.2);
          drawRoundedRect(ctx, -4, -36, 8, 40, 3);
          drawInkShape(ctx, '#475569', 2.2);
          ctx.fillStyle = '#fb923c';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-4, -34);
          ctx.lineTo(-24, -26);
          ctx.lineTo(-22, -6);
          ctx.lineTo(-4, -14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        break;
      }

      if (isRx78) {
        // RX-78 white/red legs
        drawRoundedRect(ctx, -20 - step, -36, 20, 30, 5);
        drawInkShape(ctx, '#e2e8f0', 3);
        drawRoundedRect(ctx, -26 - step, -12, 28, 12, 4);
        drawInkShape(ctx, '#dc2626', 2.8);
        drawRoundedRect(ctx, 2 + step, -36, 20, 30, 5);
        drawInkShape(ctx, '#f8fafc', 3);
        drawRoundedRect(ctx, -4 + step, -12, 28, 12, 4);
        drawInkShape(ctx, '#dc2626', 2.8);

        // RX-78 royal-blue chest, red waist, yellow vents
        drawRoundedRect(ctx, -32, -92, 64, 58, 10);
        drawInkShape(ctx, '#2563eb', 3.4);
        drawRoundedRect(ctx, -28, -46, 56, 14, 4);
        drawInkShape(ctx, '#dc2626', 2.6);
        // Yellow twin chest vents
        drawRoundedRect(ctx, -22, -78, 16, 10, 2);
        drawInkShape(ctx, '#facc15', 2);
        drawRoundedRect(ctx, 6, -78, 16, 10, 2);
        drawInkShape(ctx, '#facc15', 2);

        // Tricolor RX-78 Shield (on front-right side)
        drawRoundedRect(ctx, 18, -86, 24, 56, 5);
        drawInkShape(ctx, '#dc2626', 2.8);
        drawRoundedRect(ctx, 22, -80, 16, 44, 3);
        drawInkShape(ctx, '#f8fafc', 2);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(28, -66, 4, 14);
        ctx.fillRect(24, -62, 12, 4);

        // White helmet with glowing yellow eyes & golden V-fin!
        drawRoundedRect(ctx, -20, -116, 40, 26, 8);
        drawInkShape(ctx, '#f8fafc', 3);
        drawRoundedRect(ctx, -18, -104, 24, 8, 3);
        drawInkShape(ctx, '#fde047', 2);
        // Red forehead crest + golden V-fin
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-4, -112);
        ctx.lineTo(-28, -126);
        ctx.lineTo(-10, -108);
        ctx.lineTo(16, -126);
        ctx.lineTo(4, -112);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Sleek black Beam Rifle
        ctx.save();
        ctx.translate(-14, -68);
        drawRoundedRect(ctx, -46, -6, 50, 12, 3);
        drawInkShape(ctx, '#1e293b', 2.6);
        drawRoundedRect(ctx, -22, -12, 14, 6, 2);
        drawInkShape(ctx, '#facc15', 1.8);
        if (striking) {
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(-50, 0, 11, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Blazing pink Beam Saber slash arc!
        ctx.save();
        ctx.translate(-22, -52);
        const saberAngle = striking ? -1.45 : -0.4;
        ctx.rotate(saberAngle);
        drawRoundedRect(ctx, -3, -8, 6, 16, 2);
        drawInkShape(ctx, '#e2e8f0', 2);
        if (striking || e.state === 'windup') {
          ctx.fillStyle = '#f472b6';
          ctx.strokeStyle = '#fdf2f8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-3.5, -72, 7, 66, 3.5);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        break;
      }

      // Base Mecha (rocket hammer)
      drawRoundedRect(ctx, -20 - step, -34, 20, 28, 6);
      drawInkShape(ctx, '#475569', 3);
      drawRoundedRect(ctx, -26 - step, -11, 28, 12, 5);
      drawInkShape(ctx, '#334155', 3);

      drawRoundedRect(ctx, 2 + step, -34, 20, 28, 6);
      drawInkShape(ctx, '#64748b', 3);
      drawRoundedRect(ctx, -4 + step, -11, 28, 12, 5);
      drawInkShape(ctx, '#1e293b', 3);

      drawRoundedRect(ctx, -34, -92, 68, 62, 14);
      drawInkShape(ctx, '#dc2626', 3.4);
      drawRoundedRect(ctx, -26, -80, 42, 36, 8);
      drawInkShape(ctx, '#f8fafc', 2.6);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-8, -62, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      drawRoundedRect(ctx, -20, -114, 42, 26, 10);
      drawInkShape(ctx, '#b91c1c', 3);
      drawRoundedRect(ctx, -22, -106, 26, 10, 4);
      drawInkShape(ctx, '#fde047', 2.2);

      ctx.save();
      ctx.translate(-14, -72);
      const hammerAngle =
        e.state === 'windup'
          ? 0.65 + windupRatio * 1.15
          : striking
          ? -1.65
          : -0.2 + Math.sin(time * 3) * 0.05;
      ctx.rotate(hammerAngle);
      drawRoundedRect(ctx, -6, -78, 12, 82, 4);
      drawInkShape(ctx, '#334155', 2.8);
      drawRoundedRect(ctx, -26, -102, 52, 32, 8);
      drawInkShape(ctx, '#f59e0b', 3.2);
      drawRoundedRect(ctx, -28, -98, 10, 24, 4);
      drawInkShape(ctx, '#ef4444', 2.4);
      ctx.restore();
      break;
    }
  }
}

function drawZombieSprite(ctx: CanvasRenderingContext2D, e: Entity, time: number): void {
  const walking = e.state === 'walk';
  const windupRatio = e.state === 'windup' ? 1 - e.stateTimer / Math.max(0.01, e.windup) : 0;
  const striking = e.state === 'recover' && e.stateTimer > e.attackRate - e.windup - 0.16;

  // Zombies face RIGHT!
  switch (e.defId) {
    case 'walker': {
      drawLegs(ctx, e.walkPhase, walking, '#44403c', '#1c1917');
      // Torn shirt
      drawRoundedRect(ctx, -14, -46, 28, 28, 7);
      drawInkShape(ctx, '#78716c', 2.6);
      // Outstretched zombie arm
      ctx.save();
      ctx.translate(8, -38);
      const armA = e.state === 'windup' ? -1.1 - windupRatio * 0.6 : striking ? 0.55 : -0.15 + Math.sin(time * 4 + e.uid) * 0.12;
      ctx.rotate(armA);
      drawRoundedRect(ctx, -2, -5, 24, 9, 4);
      drawInkShape(ctx, '#84cc16', 2.4);
      ctx.restore();
      // Zombie head
      ctx.beginPath();
      ctx.arc(2, -58, 14.5, 0, Math.PI * 2);
      drawInkShape(ctx, '#a3e635', 2.8);
      // Goofy menacing eyes
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(7, -60, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(8.5, -60, 1.8, 0, Math.PI * 2);
      ctx.fill();
      // Grinning mouth
      drawRoundedRect(ctx, 2, -52, 10, 5, 2);
      drawInkShape(ctx, '#3f6212', 1.8);
      break;
    }

    case 'sprinter': {
      drawLegs(ctx, e.walkPhase * 1.4, walking, '#3b0764', '#f8fafc');
      // Lean forward runner body
      ctx.save();
      ctx.rotate(0.24);
      drawRoundedRect(ctx, -13, -46, 26, 26, 7);
      drawInkShape(ctx, '#9333ea', 2.6);
      // Head
      ctx.beginPath();
      ctx.arc(4, -58, 13.5, 0, Math.PI * 2);
      drawInkShape(ctx, '#bef264', 2.6);
      // Headband
      drawRoundedRect(ctx, -9, -68, 26, 6, 3);
      drawInkShape(ctx, '#ef4444', 2);
      // Glowing eyes
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(9, -58, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(10.5, -58, 1.6, 0, Math.PI * 2);
      ctx.fill();
      // Swiping claws
      ctx.save();
      ctx.translate(8, -36);
      ctx.rotate(e.state === 'windup' ? -1.4 : striking ? 0.65 : -0.1);
      drawRoundedRect(ctx, 0, -4, 24, 8, 4);
      drawInkShape(ctx, '#bef264', 2.2);
      ctx.restore();
      ctx.restore();
      break;
    }

    case 'conehead': {
      drawLegs(ctx, e.walkPhase, walking, '#374151', '#18181b');
      drawRoundedRect(ctx, -16, -50, 32, 32, 8);
      drawInkShape(ctx, '#6b7280', 2.8);
      // Arm
      ctx.save();
      ctx.translate(8, -40);
      ctx.rotate(e.state === 'windup' ? -1.2 : striking ? 0.5 : -0.1);
      drawRoundedRect(ctx, 0, -5, 24, 10, 4);
      drawInkShape(ctx, '#84cc16', 2.4);
      ctx.restore();
      // Head
      ctx.beginPath();
      ctx.arc(2, -62, 15, 0, Math.PI * 2);
      drawInkShape(ctx, '#a3e635', 2.8);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(8, -62, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(9.5, -62, 1.8, 0, Math.PI * 2);
      ctx.fill();
      // Iconic Orange Traffic Cone Helmet!
      drawRoundedRect(ctx, -17, -74, 38, 7, 3);
      drawInkShape(ctx, '#ea580c', 2.5);
      ctx.beginPath();
      ctx.moveTo(-12, -73);
      ctx.lineTo(0, -104);
      ctx.lineTo(16, -73);
      ctx.closePath();
      drawInkShape(ctx, '#f97316', 2.8);
      // White reflective stripe
      ctx.beginPath();
      ctx.moveTo(-6, -86);
      ctx.lineTo(8, -86);
      ctx.lineTo(11, -79);
      ctx.lineTo(-9, -79);
      ctx.closePath();
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      break;
    }

    case 'spitter': {
      drawLegs(ctx, e.walkPhase, walking, '#14532d');
      drawRoundedRect(ctx, -15, -48, 30, 30, 9);
      drawInkShape(ctx, '#16a34a', 2.8);
      // Bubbling toxic sac on back
      ctx.beginPath();
      ctx.arc(-14, -44, 11 + Math.sin(time * 8 + e.uid) * 1.5, 0, Math.PI * 2);
      drawInkShape(ctx, '#84cc16', 2.4);
      // Head puffed up when winding up
      const puff = e.state === 'windup' ? 1 + windupRatio * 0.25 : 1;
      ctx.save();
      ctx.translate(4, -60);
      ctx.scale(puff, puff);
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
      drawInkShape(ctx, '#4ade80', 2.6);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(6, -3, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(10, 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'brute': {
      const step = walking ? Math.sin(e.walkPhase) * 8 : 0;
      drawRoundedRect(ctx, -20 - step, -32, 18, 28, 6);
      drawInkShape(ctx, '#292524', 3);
      drawRoundedRect(ctx, 4 + step, -32, 18, 28, 6);
      drawInkShape(ctx, '#1c1917', 3);
      // Massive hunched torso
      drawRoundedRect(ctx, -32, -88, 66, 62, 18);
      drawInkShape(ctx, '#4d7c0f', 3.4);
      // Torn purple shorts/belt
      drawRoundedRect(ctx, -28, -36, 56, 14, 5);
      drawInkShape(ctx, '#581c87', 2.6);
      // Small angry head
      ctx.beginPath();
      ctx.arc(16, -92, 17, 0, Math.PI * 2);
      drawInkShape(ctx, '#84cc16', 3);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(23, -94, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Giant fists clubbing forward
      ctx.save();
      ctx.translate(18, -68);
      const smash = e.state === 'windup' ? -1.3 - windupRatio * 0.65 : striking ? 0.95 : -0.15;
      ctx.rotate(smash);
      drawRoundedRect(ctx, -6, -8, 42, 22, 10);
      drawInkShape(ctx, '#65a30d', 3);
      ctx.beginPath();
      ctx.arc(38, 3, 15, 0, Math.PI * 2);
      drawInkShape(ctx, '#4d7c0f', 3);
      ctx.restore();
      break;
    }

    case 'boss': {
      // Towering crimson-mantled Zombie Overlord!
      const step = walking ? Math.sin(e.walkPhase) * 9 : 0;
      drawRoundedRect(ctx, -28 - step, -40, 24, 34, 8);
      drawInkShape(ctx, '#1f2937', 3.5);
      drawRoundedRect(ctx, 8 + step, -40, 24, 34, 8);
      drawInkShape(ctx, '#111827', 3.5);

      // Flowing crimson tattered cape
      const capeWave = Math.sin(time * 4) * 6;
      ctx.beginPath();
      ctx.moveTo(-26, -110);
      ctx.lineTo(-62 + capeWave, -22);
      ctx.lineTo(-10, -28);
      ctx.closePath();
      drawInkShape(ctx, '#991b1b', 3.2);

      // Huge body
      drawRoundedRect(ctx, -44, -120, 88, 86, 20);
      drawInkShape(ctx, '#3f6212', 3.8);
      // Spiked shoulder armor
      ctx.beginPath();
      ctx.arc(-28, -112, 22, 0, Math.PI * 2);
      ctx.arc(28, -112, 22, 0, Math.PI * 2);
      drawInkShape(ctx, '#334155', 3.2);

      // Crowned Overlord head
      ctx.beginPath();
      ctx.arc(10, -134, 24, 0, Math.PI * 2);
      drawInkShape(ctx, '#84cc16', 3.5);
      // Golden jagged crown
      ctx.beginPath();
      ctx.moveTo(-12, -148);
      ctx.lineTo(-8, -172);
      ctx.lineTo(4, -158);
      ctx.lineTo(14, -176);
      ctx.lineTo(24, -158);
      ctx.lineTo(34, -168);
      ctx.lineTo(30, -146);
      ctx.closePath();
      drawInkShape(ctx, '#f59e0b', 3);

      // Burning crimson eyes
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(18, -135, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(20, -135, 3, 0, Math.PI * 2);
      ctx.fill();

      // Massive spiked bone club!
      ctx.save();
      ctx.translate(22, -88);
      const clubAngle = e.state === 'windup' ? -1.45 - windupRatio * 0.6 : striking ? 1.15 : -0.25;
      ctx.rotate(clubAngle);
      drawRoundedRect(ctx, -6, -86, 16, 92, 6);
      drawInkShape(ctx, '#78350f', 3.2);
      drawRoundedRect(ctx, -18, -118, 40, 48, 12);
      drawInkShape(ctx, '#475569', 3.4);
      // Spikes
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(22, -108);
      ctx.lineTo(36, -100);
      ctx.lineTo(22, -92);
      ctx.moveTo(-18, -102);
      ctx.lineTo(-32, -94);
      ctx.lineTo(-18, -86);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'knight_boss': {
      // Towering Armored Zombie Knight with horned helm, cursed blade & spiked tower shield!
      const charging = e.chargeWindup > 0;
      const step = walking && !charging ? Math.sin(e.walkPhase) * 9 : 0;

      // Glowing charge ground ring during telegraph
      if (charging) {
        const pulse = 0.85 + Math.sin(time * 24) * 0.15;
        ctx.fillStyle = `rgba(249, 115, 22, ${0.42 * pulse})`;
        ctx.beginPath();
        ctx.ellipse(18, -6, 68 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Heavy iron greaves/legs
      drawRoundedRect(ctx, -26 - step, -42, 24, 36, 6);
      drawInkShape(ctx, '#334155', 3.4);
      drawRoundedRect(ctx, 6 + step, -42, 24, 36, 6);
      drawInkShape(ctx, '#1e293b', 3.4);
      drawRoundedRect(ctx, -22 - step, -12, 28, 12, 4);
      drawInkShape(ctx, '#475569', 3);
      drawRoundedRect(ctx, 10 + step, -12, 28, 12, 4);
      drawInkShape(ctx, '#334155', 3);

      // Flowing tattered royal-crimson knight cape
      const capeWave = Math.sin(time * (charging ? 14 : 4.5)) * (charging ? 10 : 6);
      ctx.beginPath();
      ctx.moveTo(-24, -118);
      ctx.lineTo(-72 + capeWave, -22);
      ctx.lineTo(-14, -30);
      ctx.closePath();
      drawInkShape(ctx, '#7f1d1d', 3.2);

      // Massive dark-steel breastplate torso
      drawRoundedRect(ctx, -40, -118, 82, 82, 16);
      drawInkShape(ctx, '#334155', 3.8);
      // Chest cross plate accent
      drawRoundedRect(ctx, -22, -108, 46, 56, 8);
      drawInkShape(ctx, '#475569', 2.8);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-3, -102, 8, 44);
      ctx.fillRect(-16, -86, 34, 8);

      // Heavy pauldrons (shoulders)
      ctx.beginPath();
      ctx.arc(-32, -108, 22, 0, Math.PI * 2);
      ctx.arc(32, -108, 22, 0, Math.PI * 2);
      drawInkShape(ctx, '#475569', 3.4);
      // Shoulder spikes
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(-42, -124);
      ctx.lineTo(-56, -142);
      ctx.lineTo(-30, -128);
      ctx.moveTo(40, -124);
      ctx.lineTo(54, -142);
      ctx.lineTo(28, -128);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Cursed broadsword behind/right hand
      ctx.save();
      ctx.translate(-8, -94);
      const swordAngle = charging ? -1.1 : e.state === 'windup' ? -1.35 - windupRatio * 0.55 : striking ? 1.15 : -0.45;
      ctx.rotate(swordAngle);
      drawRoundedRect(ctx, -5, -96, 12, 92, 4);
      drawInkShape(ctx, '#94a3b8', 3);
      // Glowing molten rune edge
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, -88, 4, 68);
      // Crossguard
      drawRoundedRect(ctx, -18, -14, 38, 11, 4);
      drawInkShape(ctx, '#f59e0b', 2.6);
      ctx.restore();

      // Horned dark-iron knight helmet
      drawRoundedRect(ctx, -20, -158, 48, 44, 14);
      drawInkShape(ctx, '#1e293b', 3.6);
      // Twin curved bone horns
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.moveTo(-12, -150);
      ctx.quadraticCurveTo(-36, -168, -28, -188);
      ctx.quadraticCurveTo(-18, -168, -2, -156);
      ctx.closePath();
      drawInkShape(ctx, '#e7e5e4', 2.8);
      ctx.beginPath();
      ctx.moveTo(18, -150);
      ctx.quadraticCurveTo(42, -168, 34, -188);
      ctx.quadraticCurveTo(24, -168, 10, -156);
      ctx.closePath();
      drawInkShape(ctx, '#e7e5e4', 2.8);

      // Visor slit with burning amber-red zombie eyes
      drawRoundedRect(ctx, -4, -142, 34, 14, 4);
      drawInkShape(ctx, '#09090b', 2.4);
      ctx.fillStyle = charging ? '#fef08a' : '#ef4444';
      ctx.beginPath();
      ctx.arc(8, -135, charging ? 5.2 : 4.2, 0, Math.PI * 2);
      ctx.arc(22, -135, charging ? 5.2 : 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Giant Spiked Tower Shield held forward on RIGHT (rams zombies toward player base!)
      ctx.save();
      const shieldPush = charging ? -6 + Math.sin(time * 38) * 3 : striking ? 18 : 0;
      ctx.translate(42 + shieldPush, -64);
      drawRoundedRect(ctx, -14, -48, 30, 98, 10);
      drawInkShape(ctx, '#334155', 3.6);
      drawRoundedRect(ctx, -8, -40, 18, 82, 6);
      drawInkShape(ctx, charging ? '#f97316' : '#7f1d1d', 2.6);
      // Forward ramming steel spikes on shield front!
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(16, -34);
      ctx.lineTo(34, -26);
      ctx.lineTo(16, -18);
      ctx.moveTo(16, -8);
      ctx.lineTo(38, 0);
      ctx.lineTo(16, 8);
      ctx.moveTo(16, 18);
      ctx.lineTo(34, 26);
      ctx.lineTo(16, 34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'axe_boss': {
      // Colossal Undead Warlord carrying a massive long battle axe (revives twice on Stage 10!)
      const cleaving = e.axeCleaveTimer > 0;
      const step = walking && !cleaving ? Math.sin(e.walkPhase) * 9 : 0;
      const reviveGlow = e.revivesRemaining === 0 ? '#f43f5e' : e.revivesRemaining === 1 ? '#c084fc' : '#fb7185';

      // Awakened enraged aura after 2nd revive (boosted speed & attack range)
      if (e.revivesRemaining === 0 && !cleaving) {
        const aPulse = 0.88 + Math.sin(time * 12) * 0.12;
        ctx.save();
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.72 * aPulse})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(28, -4, 96 * aPulse, 18 * aPulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(225, 29, 72, ${0.14 * aPulse})`;
        ctx.fill();
        ctx.restore();
      }

      // Massive crimson danger sweep telegraph before 50% HP cleave!
      if (cleaving) {
        const pulse = 0.78 + Math.sin(time * 28) * 0.22;
        ctx.save();
        ctx.fillStyle = `rgba(225, 29, 72, ${0.28 * pulse})`;
        ctx.strokeStyle = `rgba(251, 113, 133, ${0.88 * pulse})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(190, -10, 210, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Colossal armored legs
      drawRoundedRect(ctx, -32 - step, -46, 28, 40, 7);
      drawInkShape(ctx, '#27272a', 3.6);
      drawRoundedRect(ctx, 8 + step, -46, 28, 40, 7);
      drawInkShape(ctx, '#18181b', 3.6);
      drawRoundedRect(ctx, -28 - step, -14, 34, 14, 5);
      drawInkShape(ctx, '#3f3f46', 3.2);
      drawRoundedRect(ctx, 12 + step, -14, 34, 14, 5);
      drawInkShape(ctx, '#27272a', 3.2);

      // Tattered royal-violet warlord cape billowing behind
      const capeWave = Math.sin(time * (cleaving ? 16 : 4)) * (cleaving ? 14 : 7);
      ctx.beginPath();
      ctx.moveTo(-30, -134);
      ctx.lineTo(-92 + capeWave, -20);
      ctx.lineTo(-16, -34);
      ctx.closePath();
      drawInkShape(ctx, '#4c1d95', 3.4);

      // Chained ZOMBIE NEST strapped onto the boss's back-left shoulder!
      const nestDropInterval = e.revivesRemaining === 1 ? 1.55 : e.revivesRemaining === 0 ? 2.4 : 4.5;
      const justDropped = e.specialCooldown > nestDropInterval - 0.35;
      const nestPulse = justDropped ? 1.14 : 1 + Math.sin(time * 6 + e.uid) * 0.04;
      ctx.save();
      ctx.translate(-48, -144);
      ctx.rotate(-0.2);
      ctx.scale(nestPulse, nestPulse);
      // Twisted dark hive shell / crypt basket
      drawRoundedRect(ctx, -34, -44, 64, 66, 20);
      drawInkShape(ctx, '#292524', 3.4);
      drawRoundedRect(ctx, -28, -38, 52, 54, 16);
      drawInkShape(ctx, '#3f3f46', 2.4);
      // Rib-bone straps holding the nest
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 4;
      for (const ry of [-22, -4, 12]) {
        ctx.beginPath();
        ctx.moveTo(-30, ry);
        ctx.quadraticCurveTo(-2, ry + 6, 26, ry);
        ctx.stroke();
      }
      // Glowing oozing hive opening on top
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#84cc16';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-2, -38, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Peeking zombie eyes & claw reaching out of the nest!
      ctx.fillStyle = justDropped ? '#fef08a' : '#a3e635';
      ctx.beginPath();
      ctx.arc(-9, -39, 3.2, 0, Math.PI * 2);
      ctx.arc(4, -38, 3.0, 0, Math.PI * 2);
      ctx.fill();
      // Reaching green zombie hand peeking over the rim
      ctx.fillStyle = '#84cc16';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(8, -56 + Math.sin(time * 8) * 3, 9, 16, 4);
      ctx.fill();
      ctx.stroke();
      // Dripping purple-green goo
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.arc(-18, -28 + (time * 14) % 16, 3.2, 0, Math.PI * 2);
      ctx.arc(14, -26 + ((time * 12) + 8) % 14, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Towering zombie-warlord torso + chained iron ribs
      drawRoundedRect(ctx, -46, -136, 94, 94, 18);
      drawInkShape(ctx, '#3b4238', 4);
      drawRoundedRect(ctx, -34, -124, 70, 58, 10);
      drawInkShape(ctx, '#27272a', 3);
      // Heavy iron chain strapped across chest holding the shoulder nest!
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-42, -128);
      ctx.lineTo(28, -52);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(-42, -128);
      ctx.lineTo(28, -52);
      ctx.stroke();
      ctx.setLineDash([]);
      // Glowing soul core in chest
      ctx.fillStyle = reviveGlow;
      ctx.beginPath();
      ctx.arc(4, -94, 12 + Math.sin(time * 8) * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Spiked obsidian pauldrons
      ctx.beginPath();
      ctx.arc(-40, -122, 26, 0, Math.PI * 2);
      ctx.arc(40, -122, 26, 0, Math.PI * 2);
      drawInkShape(ctx, '#18181b', 3.6);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      for (const [sx, dir] of [[-48, -1], [48, 1]] as const) {
        ctx.beginPath();
        ctx.moveTo(sx, -138);
        ctx.lineTo(sx + dir * 24, -162);
        ctx.lineTo(sx - dir * 10, -142);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Crowned skull-zombie head
      drawRoundedRect(ctx, -24, -178, 56, 48, 16);
      drawInkShape(ctx, '#84a96c', 3.8);
      // Iron warlord crown with spikes
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-24, -170);
      ctx.lineTo(-28, -196);
      ctx.lineTo(-10, -178);
      ctx.lineTo(4, -204);
      ctx.lineTo(18, -178);
      ctx.lineTo(36, -196);
      ctx.lineTo(32, -170);
      ctx.closePath();
      drawInkShape(ctx, '#ca8a04', 2.8);
      // Burning eyes
      ctx.fillStyle = cleaving ? '#fef08a' : reviveGlow;
      ctx.beginPath();
      ctx.arc(10, -154, cleaving ? 6.5 : 5, 0, Math.PI * 2);
      ctx.arc(26, -154, cleaving ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fill();
      // Snarling jaw
      drawRoundedRect(ctx, 2, -141, 28, 10, 3);
      drawInkShape(ctx, '#18181b', 2);

      // Signature GIANT LONG BATTLE AXE held across body / raised overhead!
      ctx.save();
      ctx.translate(18, -96);
      const axeAngle = cleaving
        ? -1.65 - Math.sin(time * 28) * 0.08
        : e.state === 'windup'
        ? -1.42 - windupRatio * 0.55
        : striking
        ? 1.18
        : -0.35 + Math.sin(time * 3.2) * 0.05;
      ctx.rotate(axeAngle);

      // Extra-long iron-wrapped polearm shaft
      drawRoundedRect(ctx, -7, -152, 14, 198, 5);
      drawInkShape(ctx, '#57534e', 3.2);
      // Bottom pommel spike
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(-7, 46);
      ctx.lineTo(0, 66);
      ctx.lineTo(7, 46);
      ctx.closePath();
      drawInkShape(ctx, '#cbd5e1', 2.2);

      // Massive double-crescent obsidian & crimson battle axe head!
      ctx.beginPath();
      ctx.moveTo(7, -152);
      ctx.quadraticCurveTo(64, -172, 74, -124);
      ctx.quadraticCurveTo(62, -78, 7, -98);
      ctx.closePath();
      drawInkShape(ctx, '#18181b', 3.4);

      ctx.beginPath();
      ctx.moveTo(-7, -146);
      ctx.quadraticCurveTo(-48, -162, -52, -124);
      ctx.quadraticCurveTo(-46, -86, -7, -104);
      ctx.closePath();
      drawInkShape(ctx, '#18181b', 3.4);

      // Glowing molten-crimson razor edge along the front blade
      ctx.strokeStyle = cleaving ? '#fef08a' : '#f43f5e';
      ctx.lineWidth = cleaving ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(56, -156);
      ctx.quadraticCurveTo(78, -124, 56, -92);
      ctx.stroke();

      // Top spear tip
      ctx.beginPath();
      ctx.moveTo(-8, -150);
      ctx.lineTo(0, -186);
      ctx.lineTo(8, -150);
      ctx.closePath();
      drawInkShape(ctx, '#e2e8f0', 2.6);
      ctx.restore();
      break;
    }
  }
}
