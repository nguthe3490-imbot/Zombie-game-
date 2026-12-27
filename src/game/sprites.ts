import { ENEMY_BASE_X, GROUND_Y, PLAYER_BASE_X } from './data';
import type { Entity, StageId } from './types';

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

  const mainWall = stageId === 'suburbs' ? '#5e6b58' : stageId === 'overpass' ? '#4a4158' : '#3a4052';
  const roofColor = stageId === 'suburbs' ? '#3f4f3b' : stageId === 'overpass' ? '#2e2738' : '#232836';
  const glowColor = stageId === 'suburbs' ? '#a3e635' : stageId === 'overpass' ? '#f97316' : '#ef4444';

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

export function drawEntity(ctx: CanvasRenderingContext2D, e: Entity, time: number): void {
  ctx.save();
  const baseY = GROUND_Y + e.laneOffset;
  // Ground shadow stays on road
  const shadowScale = Math.max(0.45, 1 - Math.abs(e.yOffset) / 140);
  ctx.fillStyle = 'rgba(20, 15, 10, 0.30)';
  ctx.beginPath();
  ctx.ellipse(e.x, baseY + 2, e.width * 0.52 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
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

  ctx.scale(e.scaleX, e.scaleY);

  // Apply brief comic white hit flash strictly to this sprite (no background rectangle artifact)
  if (e.hitFlash > 0) {
    ctx.filter = `brightness(${1 + Math.min(1.6, e.hitFlash * 10)})`;
  }

  // Dispatch bespoke comic character draw
  if (e.side === 'player') {
    drawDefenderSprite(ctx, e, time);
  } else {
    drawZombieSprite(ctx, e, time);
  }

  if (e.hitFlash > 0) {
    ctx.filter = 'none';
  }

  ctx.restore();

  // Crisp HP bar only when injured or boss
  if (e.hp < e.maxHp || e.isBoss) {
    const barW = e.isBoss ? 92 : Math.max(38, e.width * 0.85);
    const barH = e.isBoss ? 8 : 5;
    const bx = e.x - barW / 2;
    const by = baseY - e.yOffset - e.height - (e.isBoss ? 24 : 16);
    ctx.fillStyle = INK;
    drawRoundedRect(ctx, bx - 1.5, by - 1.5, barW + 3, barH + 3, 4);
    ctx.fill();
    ctx.fillStyle = '#292524';
    drawRoundedRect(ctx, bx, by, barW, barH, 3);
    ctx.fill();
    const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
    ctx.fillStyle = e.side === 'player' ? '#22c55e' : e.isBoss ? '#ef4444' : '#f97316';
    if (ratio > 0) {
      drawRoundedRect(ctx, bx, by, barW * ratio, barH, 3);
      ctx.fill();
    }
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
      drawLegs(ctx, e.walkPhase, walking, '#334155');
      // Body shirt
      drawRoundedRect(ctx, -14, -46, 28, 28, 8);
      drawInkShape(ctx, '#3b82f6', 2.6);
      // Scarf accent
      drawRoundedRect(ctx, -12, -48, 24, 7, 3);
      drawInkShape(ctx, '#f59e0b', 2);
      // Head
      ctx.beginPath();
      ctx.arc(-1, -59, 14, 0, Math.PI * 2);
      drawInkShape(ctx, '#fde6c4', 2.6);
      // Blue cap facing left
      ctx.beginPath();
      ctx.arc(0, -63, 14, Math.PI, 0, false);
      drawInkShape(ctx, '#1d4ed8', 2.5);
      drawRoundedRect(ctx, -21, -65, 22, 5, 2);
      drawInkShape(ctx, '#1e40af', 2.2);
      // Determined eyes
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-6, -57, 2.4, 0, Math.PI * 2);
      ctx.arc(2, -57, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Wooden baseball bat arm
      ctx.save();
      ctx.translate(-8, -36);
      const batAngle = e.state === 'windup' ? 0.9 + windupRatio * 0.6 : striking ? -1.45 : -0.35;
      ctx.rotate(batAngle);
      drawRoundedRect(ctx, -4, -34, 8, 34, 4);
      drawInkShape(ctx, '#d97706', 2.4);
      drawRoundedRect(ctx, -5, -40, 10, 16, 5);
      drawInkShape(ctx, '#b45309', 2.4);
      ctx.restore();
      break;
    }

    case 'shield': {
      drawLegs(ctx, e.walkPhase, walking, '#1f2937');
      // Heavy vest
      drawRoundedRect(ctx, -18, -54, 36, 36, 9);
      drawInkShape(ctx, '#065f46', 2.8);
      // Head + riot helmet
      ctx.beginPath();
      ctx.arc(-1, -65, 14, 0, Math.PI * 2);
      drawInkShape(ctx, '#f5d0a9', 2.6);
      ctx.beginPath();
      ctx.arc(0, -68, 16, Math.PI * 0.95, 0.05, false);
      drawInkShape(ctx, '#10b981', 2.8);
      // Visor
      drawRoundedRect(ctx, -16, -69, 18, 9, 3);
      drawInkShape(ctx, '#bae6fd', 2);
      // Giant riot shield held on LEFT
      ctx.save();
      const bashX = striking ? -14 : e.state === 'windup' ? 6 : 0;
      ctx.translate(-22 + bashX, -42);
      drawRoundedRect(ctx, -9, -30, 18, 66, 7);
      drawInkShape(ctx, '#334155', 3);
      drawRoundedRect(ctx, -6, -22, 12, 50, 4);
      ctx.fillStyle = '#10b981';
      ctx.fill();
      // Viewport slit
      drawRoundedRect(ctx, -7, -14, 14, 10, 2);
      drawInkShape(ctx, '#e0f2fe', 1.8);
      // White cross badge
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-2, 4, 4, 14);
      ctx.fillRect(-5, 9, 10, 4);
      ctx.restore();
      break;
    }

    case 'sniper': {
      drawLegs(ctx, e.walkPhase, walking, '#1e3a5f');
      // Coat
      drawRoundedRect(ctx, -13, -50, 28, 32, 7);
      drawInkShape(ctx, '#0284c7', 2.6);
      // Flying red scarf
      const scarfWave = Math.sin(time * 9 + e.uid) * 4;
      ctx.beginPath();
      ctx.moveTo(4, -48);
      ctx.quadraticCurveTo(22, -46 + scarfWave, 32, -38 - scarfWave);
      ctx.lineTo(26, -30 - scarfWave);
      ctx.quadraticCurveTo(14, -38 + scarfWave, 2, -41);
      ctx.closePath();
      drawInkShape(ctx, '#ef4444', 2);
      // Head
      ctx.beginPath();
      ctx.arc(-1, -62, 13.5, 0, Math.PI * 2);
      drawInkShape(ctx, '#fde6c4', 2.6);
      // Hair & tactical goggles
      ctx.beginPath();
      ctx.arc(2, -66, 13, Math.PI * 1.1, 0.25, false);
      drawInkShape(ctx, '#78350f', 2.4);
      drawRoundedRect(ctx, -15, -66, 18, 8, 4);
      drawInkShape(ctx, '#38bdf8', 2.2);
      // Long sniper rifle
      ctx.save();
      const recoil = striking ? 7 : 0;
      ctx.translate(-6 + recoil, -37);
      if (e.state === 'windup') ctx.rotate(-0.08 * windupRatio);
      drawRoundedRect(ctx, -40, -4, 48, 8, 3);
      drawInkShape(ctx, '#334155', 2.4);
      // Scope
      drawRoundedRect(ctx, -18, -11, 16, 6, 2);
      drawInkShape(ctx, '#0f172a', 2);
      // Muzzle flash on strike
      if (striking) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-44, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'flamer': {
      drawLegs(ctx, e.walkPhase, walking, '#3f3f46');
      // Gas tank backpack on right
      drawRoundedRect(ctx, 10, -56, 16, 36, 7);
      drawInkShape(ctx, '#dc2626', 2.6);
      drawRoundedRect(ctx, 12, -46, 12, 6, 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      // Apron chef/firefighter body
      drawRoundedRect(ctx, -16, -54, 32, 36, 8);
      drawInkShape(ctx, '#f97316', 2.8);
      drawRoundedRect(ctx, -14, -42, 16, 24, 3);
      drawInkShape(ctx, '#fef3c7', 2);
      // Head
      ctx.beginPath();
      ctx.arc(-2, -66, 14, 0, Math.PI * 2);
      drawInkShape(ctx, '#fde6c4', 2.6);
      // Tall white chef hat!
      drawRoundedRect(ctx, -13, -88, 22, 14, 6);
      drawInkShape(ctx, '#f8fafc', 2.4);
      ctx.beginPath();
      ctx.arc(-8, -88, 8, 0, Math.PI * 2);
      ctx.arc(0, -91, 9, 0, Math.PI * 2);
      ctx.arc(8, -88, 7, 0, Math.PI * 2);
      drawInkShape(ctx, '#f8fafc', 2.2);
      // Cool shades
      drawRoundedRect(ctx, -15, -69, 16, 6, 2);
      drawInkShape(ctx, '#18181b', 1.8);
      // Flamethrower nozzle
      ctx.save();
      ctx.translate(-8, -36);
      drawRoundedRect(ctx, -36, -6, 38, 12, 4);
      drawInkShape(ctx, '#475569', 2.5);
      // Pilot flame tip
      ctx.fillStyle = striking ? '#fef08a' : '#fb923c';
      ctx.beginPath();
      ctx.arc(-40, 0, striking ? 10 : 4.5 + Math.sin(time * 20) * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'grenadier': {
      drawLegs(ctx, e.walkPhase, walking, '#292524');
      // Heavy yellow-olive coat
      drawRoundedRect(ctx, -17, -56, 34, 38, 9);
      drawInkShape(ctx, '#eab308', 2.8);
      // Bandolier belt
      ctx.beginPath();
      ctx.moveTo(-14, -52);
      ctx.lineTo(14, -24);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#3f3f46';
      ctx.stroke();
      // Head + hard helmet
      ctx.beginPath();
      ctx.arc(-1, -67, 14, 0, Math.PI * 2);
      drawInkShape(ctx, '#f5d0a9', 2.6);
      ctx.beginPath();
      ctx.arc(0, -71, 16, Math.PI, 0, false);
      drawInkShape(ctx, '#65a30d', 2.6);
      // Eye
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-7, -66, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Big grenade launcher tube
      ctx.save();
      ctx.translate(-6, -40);
      ctx.rotate(e.state === 'windup' ? 0.35 + windupRatio * 0.2 : 0.22);
      drawRoundedRect(ctx, -38, -10, 46, 20, 6);
      drawInkShape(ctx, '#334155', 2.8);
      drawRoundedRect(ctx, -40, -11, 8, 22, 3);
      drawInkShape(ctx, '#facc15', 2.2);
      ctx.restore();
      break;
    }

    case 'mecha': {
      // Heavy mechanical legs
      const step = walking ? Math.sin(e.walkPhase) * 10 : 0;
      drawRoundedRect(ctx, -20 - step, -34, 20, 28, 6);
      drawInkShape(ctx, '#475569', 3);
      drawRoundedRect(ctx, -26 - step, -11, 28, 12, 5);
      drawInkShape(ctx, '#334155', 3);

      drawRoundedRect(ctx, 2 + step, -34, 20, 28, 6);
      drawInkShape(ctx, '#64748b', 3);
      drawRoundedRect(ctx, -4 + step, -11, 28, 12, 5);
      drawInkShape(ctx, '#1e293b', 3);

      // Massive armored red torso
      drawRoundedRect(ctx, -34, -92, 68, 62, 14);
      drawInkShape(ctx, '#dc2626', 3.4);
      // Chest armor plate
      drawRoundedRect(ctx, -26, -80, 42, 36, 8);
      drawInkShape(ctx, '#f8fafc', 2.6);
      // Core glowing lamp
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-8, -62, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Head dome with amber visor
      drawRoundedRect(ctx, -20, -114, 42, 26, 10);
      drawInkShape(ctx, '#b91c1c', 3);
      drawRoundedRect(ctx, -22, -106, 26, 10, 4);
      drawInkShape(ctx, '#fde047', 2.2);

      // Colossal rocket hammer!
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
  }
}
