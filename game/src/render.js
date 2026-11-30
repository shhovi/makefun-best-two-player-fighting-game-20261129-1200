import { ARENA, FLOOR_Y, VIEW } from './config.js';

function drawArena(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#2a3468');
  sky.addColorStop(0.55, '#3d4a8a');
  sky.addColorStop(1, '#1a2038');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Bulan dan gedung latar.
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath(); ctx.arc(1080, 110, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,26,54,0.9)';
  const buildings = [[40, 250, 120], [190, 320, 90], [330, 210, 140], [520, 300, 100], [690, 230, 150], [890, 310, 95], [1020, 260, 130], [1170, 330, 90]];
  for (const [x, h, w] of buildings) ctx.fillRect(x, FLOOR_Y - h, w, h);
  ctx.fillStyle = 'rgba(255,230,140,0.85)';
  for (let i = 0; i < 42; i++) {
    const bx = buildings[i % buildings.length];
    const x = bx[0] + 12 + ((i * 37) % Math.max(20, bx[2] - 24));
    const y = FLOOR_Y - bx[1] + 18 + ((i * 53) % Math.max(30, bx[1] - 40));
    ctx.fillRect(x, y, 9, 12);
  }

  // Lantai arena.
  ctx.fillStyle = '#4a3b2c';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.fillStyle = '#6b543a';
  ctx.fillRect(ARENA.left - 30, FLOOR_Y, ARENA.right - ARENA.left + 60, 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ARENA.left - 30, FLOOR_Y + 46); ctx.lineTo(ARENA.right + 30, FLOOR_Y + 46); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.ellipse(VIEW.width / 2, FLOOR_Y + 34, 260, 22, 0, 0, Math.PI * 2); ctx.fill();

  // Dinding batas.
  ctx.fillStyle = 'rgba(255,230,109,0.8)';
  ctx.fillRect(ARENA.left - 6, FLOOR_Y - 220, 5, 220);
  ctx.fillRect(ARENA.right + 1, FLOOR_Y - 220, 5, 220);
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function drawFighter(ctx, f, time) {
  const c = f.colors;
  const groundY = FLOOR_Y - f.y;
  const bob = f.state === 'idle' ? Math.sin(time * 4 + f.x) * 3 : 0;

  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(f.x, FLOOR_Y + 8, 52, 10, 0, 0, Math.PI * 2); ctx.fill();

  if (f.state === 'ko') {
    // Tergeletak di lantai.
    limb(ctx, f.x - 70, FLOOR_Y - 14, f.x + 40, FLOOR_Y - 16, 22, c.body);
    limb(ctx, f.x + 40, FLOOR_Y - 16, f.x + 95, FLOOR_Y - 10, 14, c.dark);
    limb(ctx, f.x - 40, FLOOR_Y - 16, f.x - 95, FLOOR_Y - 30, 12, c.skin);
    ctx.fillStyle = c.skin;
    ctx.beginPath(); ctx.arc(f.x - 88, FLOOR_Y - 20, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('× ×', f.x - 98, FLOOR_Y - 16);
    return;
  }

  const hipY = groundY - 78 + bob;
  const chestY = groundY - 132 + bob;
  const headY = groundY - 160 + bob;
  const dir = f.facing;
  const lean = f.state === 'hitstun' ? -dir * 12 : f.state === 'punch' || f.state === 'special' ? dir * 8 : 0;

  // Kaki.
  const step = f.state === 'walk' ? Math.sin(time * 10) * 16 : 14;
  const kickOut = f.state === 'kick' && f.stateTime > 0.1 && f.stateTime < 0.3;
  limb(ctx, f.x, hipY, f.x - step, groundY - 2, 16, c.dark);
  if (kickOut) limb(ctx, f.x, hipY, f.x + dir * 88, groundY - 58, 16, c.dark);
  else limb(ctx, f.x, hipY, f.x + step, groundY - 2, 16, c.dark);

  // Badan.
  limb(ctx, f.x, hipY, f.x + lean, chestY, 26, f.flash > 0 ? '#ffffff' : c.body);
  // Sabuk.
  ctx.fillStyle = '#ffe66d';
  ctx.fillRect(f.x - 16, hipY - 6, 32, 8);

  // Lengan sesuai jurus.
  const shoulderX = f.x + lean;
  const punchOut = (f.state === 'punch' || f.state === 'special') && f.stateTime > 0.05 && f.stateTime < 0.3;
  if (f.state === 'block' || f.state === 'blockstun') {
    limb(ctx, shoulderX, chestY + 6, shoulderX + dir * 26, chestY - 16, 13, c.skin);
    limb(ctx, shoulderX, chestY + 8, shoulderX + dir * 28, chestY + 24, 13, c.skin);
    ctx.strokeStyle = 'rgba(155,231,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(shoulderX + dir * 34, chestY + 4, 30, -1.1, 1.1, dir < 0); ctx.stroke();
  } else if (punchOut) {
    const reach = f.state === 'special' ? 108 : 78;
    limb(ctx, shoulderX, chestY + 6, shoulderX + dir * reach, chestY - 2, 14, c.skin);
    limb(ctx, shoulderX, chestY + 8, shoulderX - dir * 22, chestY + 26, 13, c.skin);
    if (f.state === 'special') {
      const glow = ctx.createRadialGradient(shoulderX + dir * (reach + 22), chestY - 2, 4, shoulderX + dir * (reach + 22), chestY - 2, 42);
      glow.addColorStop(0, 'rgba(255,255,255,0.95)');
      glow.addColorStop(0.4, 'rgba(77,227,255,0.75)');
      glow.addColorStop(1, 'rgba(77,227,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(shoulderX + dir * (reach + 22), chestY - 2, 42, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    limb(ctx, shoulderX, chestY + 6, shoulderX + dir * 30, chestY + 18, 13, c.skin);
    limb(ctx, shoulderX, chestY + 8, shoulderX - dir * 24, chestY + 24, 13, c.skin);
  }

  // Kepala + ikat kepala.
  ctx.fillStyle = c.skin;
  ctx.beginPath(); ctx.arc(f.x + lean, headY, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.body;
  ctx.fillRect(f.x + lean - 21, headY - 14, 42, 9);
  limb(ctx, f.x + lean - dir * 20, headY - 10, f.x + lean - dir * 42, headY + 4 + Math.sin(time * 6) * 3, 6, c.body);
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(f.x + lean + dir * 9, headY - 1, 3, 0, Math.PI * 2); ctx.fill();
}

function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    const t = s.life / s.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const r1 = 10, r2 = 10 + 30 * (1 - t) + 14;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(a) * r1, s.y + Math.sin(a) * r1);
      ctx.lineTo(s.x + Math.cos(a) * r2, s.y + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawArena(ctx, world.time);
  drawFighter(ctx, world.p1, world.time);
  drawFighter(ctx, world.p2, world.time);
  drawSparks(ctx, world.sparks);
}

export function syncHud(world, els) {
  els.hpP1.style.width = `${Math.max(0, world.p1.hp)}%`;
  els.hpP2.style.width = `${Math.max(0, world.p2.hp)}%`;
  els.meterP1.style.width = `${world.p1.meter}%`;
  els.meterP2.style.width = `${world.p2.meter}%`;
  els.roundsP1.textContent = '●'.repeat(world.p1.roundsWon);
  els.roundsP2.textContent = '●'.repeat(world.p2.roundsWon);
  els.timer.textContent = String(Math.max(0, Math.ceil(world.timer)));
  els.roundLabel.textContent = `RONDE ${world.round}`;
  els.banner.textContent = world.banner;
  els.banner.classList.toggle('small', Boolean(world.bannerSmall));
}
