// Every picture in Gobble Dash is drawn with canvas paths: no image files,
// so the game ships as plain text and renders the same on any machine.
// Coordinates are in the game's own 960 x 540 space; the page scales it.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 468;

// ---------- scenery ----------

export function drawSky(ctx, camX, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#ffd98f');
  sky.addColorStop(0.55, '#ffb877');
  sky.addColorStop(1, '#ff9d6b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Low autumn sun.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(790, 96, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ctx.beginPath();
  ctx.arc(790, 96, 64, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds (two parallax layers).
  ctx.fillStyle = 'rgba(255, 244, 224, 0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 - camX * 0.12 + t * 6) % 1150 + 1150) % 1150 - 90;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38, cy + 6, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Falling leaves.
  ctx.fillStyle = '#c96f2e';
  for (let i = 0; i < 10; i++) {
    const lx = (i * 173 + t * 22) % 1000 - 20;
    const ly = (i * 97 + t * 34) % 460 + 20;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(t * 2 + i) * 0.7);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBarn(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#a63a2e';
  ctx.fillRect(0, 0, 150, 104);
  ctx.fillStyle = '#7e2a20';
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(75, -52);
  ctx.lineTo(158, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f3e2c7';
  ctx.lineWidth = 5;
  ctx.strokeRect(52, 44, 46, 60);
  ctx.beginPath();
  ctx.moveTo(52, 44);
  ctx.lineTo(98, 104);
  ctx.moveTo(98, 44);
  ctx.lineTo(52, 104);
  ctx.stroke();
  ctx.fillStyle = '#f3e2c7';
  ctx.beginPath();
  ctx.arc(75, -34, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTree(ctx, x, y, scale, hue) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-7, -30, 14, 62);
  ctx.fillStyle = hue;
  ctx.beginPath();
  ctx.arc(0, -58, 44, 0, Math.PI * 2);
  ctx.arc(-34, -30, 30, 0, Math.PI * 2);
  ctx.arc(34, -30, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGround(ctx, camX) {
  // Grass band.
  ctx.fillStyle = '#7da65c';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#6b9448';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  // Dirt path the turkey runs on.
  ctx.fillStyle = '#c89b6a';
  ctx.fillRect(0, GROUND_Y + 26, VIEW_W, VIEW_H - GROUND_Y - 26);
  ctx.fillStyle = '#b3854f';
  for (let i = 0; i < 24; i++) {
    const px = ((i * 173 - camX) % 1050 + 1050) % 1050 - 40;
    ctx.beginPath();
    ctx.ellipse(px, GROUND_Y + 46 + (i % 3) * 14, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fence posts scrolling past.
  ctx.fillStyle = '#8a6b45';
  for (let i = 0; i < 8; i++) {
    const fx = ((i * 160 - camX * 1.0) % 1120 + 1120) % 1120 - 60;
    ctx.fillRect(fx, GROUND_Y - 34, 8, 36);
  }
  ctx.fillStyle = '#a08055';
  ctx.fillRect(0, GROUND_Y - 30, VIEW_W, 5);
  ctx.fillRect(0, GROUND_Y - 14, VIEW_W, 5);
}

export function drawBackdrop(ctx, camX, t) {
  // Distant barn and trees on the horizon, slow parallax, bases on the ground.
  const barnOff = (camX * 0.25) % 1400;
  drawBarn(ctx, 620 - barnOff, GROUND_Y - 104);
  drawBarn(ctx, 620 - barnOff - 1400, GROUND_Y - 104);
  // A pine forest edge along the horizon, behind the fence.
  ctx.save();
  ctx.fillStyle = '#3c5f2c';
  for (let i = 0; i < 16; i++) {
    const tx = ((i * 78 - camX * 0.55) % 1248 + 1248) % 1248 - 120;
    const th = 46 + (i % 3) * 14;
    ctx.beginPath();
    ctx.moveTo(tx, GROUND_Y);
    ctx.lineTo(tx + 24, GROUND_Y - th);
    ctx.lineTo(tx + 48, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Round autumn trees between the pines.
  const treeOff = (camX * 0.4) % 1200;
  drawTree(ctx, 180 - treeOff, GROUND_Y + 2, 1, '#d97b2f');
  drawTree(ctx, 180 - treeOff + 1200, GROUND_Y + 2, 1, '#d97b2f');
  drawTree(ctx, 520 - treeOff, GROUND_Y + 2, 0.8, '#b45a1e');
  drawTree(ctx, 520 - treeOff + 1200, GROUND_Y + 2, 0.8, '#b45a1e');
  void t;
}

// ---------- characters ----------

// The turkey: a plump brown bird with a fanned tail, drawn facing right.
// pose: { legSwing, ducking, flapping }
export function drawTurkey(ctx, x, y, pose, t) {
  ctx.save();
  ctx.translate(x, y);
  const bob = pose.ducking ? 0 : Math.sin(t * 14) * 2;
  ctx.translate(0, bob);

  // Tail fan. When ducking the fan folds down flat, so the drawn bird
  // matches its low ducking hitbox and the knife blade sweeps over it
  // instead of through the tail feathers.
  const tailDrop = pose.ducking ? 14 : 0;
  const tailLen = pose.ducking ? 20 : 30;
  const tailSpread = pose.ducking ? 0.16 : 0.34;
  ctx.fillStyle = '#6b3f1d';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * tailSpread);
    ctx.beginPath();
    ctx.ellipse(0, -34 + tailDrop, 9, tailLen, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a3d';
    ctx.beginPath();
    ctx.ellipse(0, -52 + tailDrop + (pose.ducking ? 6 : 0), 5, pose.ducking ? 8 : 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#6b3f1d';
  }

  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 26, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6b3f1d';
  ctx.beginPath();
  ctx.ellipse(-4, -2, 20, 13, -0.5 + Math.sin(t * 14) * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head.
  const headY = pose.ducking ? -14 : -34;
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(14, headY - 4, 12, 22);
  ctx.fillStyle = '#d9c1a3';
  ctx.beginPath();
  ctx.arc(24, headY - 8, 12, 0, Math.PI * 2);
  ctx.fill();
  // Beak and wattle.
  ctx.fillStyle = '#e8862e';
  ctx.beginPath();
  ctx.moveTo(34, headY - 10);
  ctx.lineTo(48, headY - 5);
  ctx.lineTo(34, headY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(30, headY + 4, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(27, headY - 11, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Legs, scissoring while running.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const swing = pose.ducking ? 0 : Math.sin(t * 14) * 9;
  ctx.beginPath();
  ctx.moveTo(-8, 22);
  ctx.lineTo(-8 + swing, 34);
  ctx.moveTo(8, 22);
  ctx.lineTo(8 - swing, 34);
  ctx.stroke();
  ctx.restore();
}

// The farmer: straw hat, red plaid shirt, blue overalls, pitchfork in hand,
// leaning forward as he runs. Drawn facing right.
export function drawFarmer(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  const run = Math.sin(t * 16);
  // Legs.
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -46);
  ctx.lineTo(-4 + run * 10, 0);
  ctx.moveTo(6, -46);
  ctx.lineTo(6 - run * 10, 0);
  ctx.stroke();
  // Body (overalls + shirt).
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(-14, -92, 30, 50);
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-14, -92, 30, 22);
  ctx.fillStyle = '#f3e2c7';
  ctx.fillRect(-14, -74, 30, 4);
  // Arm reaching forward, holding the pitchfork.
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(8, -84);
  ctx.lineTo(34, -66 + run * 4);
  ctx.stroke();
  // Pitchfork.
  ctx.strokeStyle = '#7a5a30';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -66 + run * 4);
  ctx.lineTo(52, -104 + run * 4);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(52 + i * 5, -104 + run * 4);
    ctx.lineTo(56 + i * 6, -118 + run * 4);
    ctx.stroke();
  }
  // Head and straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(4, -104, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b64a';
  ctx.beginPath();
  ctx.ellipse(4, -112, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -128, 24, 12);
  // Angry eye and moustache.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(11, -106, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, -96);
  ctx.lineTo(18, -96);
  ctx.stroke();
  ctx.restore();
}

// ---------- obstacles and pickups ----------

export function drawOven(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // A squat farmhouse oven, hot enough to roast a turkey.
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(-34, -58, 68, 58);
  ctx.fillStyle = '#333';
  ctx.fillRect(-38, -64, 76, 10);
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(0, -30, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(0, -30, 9, 0, Math.PI * 2);
  ctx.fill();
  // Chimney with smoke.
  ctx.fillStyle = '#5a5a5a';
  ctx.fillRect(14, -88, 14, 26);
  ctx.fillStyle = 'rgba(200, 200, 200, 0.7)';
  ctx.beginPath();
  ctx.arc(21, -98, 7, 0, Math.PI * 2);
  ctx.arc(26, -110, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawKnife(ctx, x, y, angle) {
  // A carving knife swinging from a wooden gallows frame: duck under it.
  // The frame's posts stand on the ground and the crossbeam holds the rope,
  // so the blade hangs at head height for a standing turkey.
  ctx.save();
  ctx.translate(x, y);
  // Gallows frame: two posts and a crossbeam.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-52, -198, 10, 198);
  ctx.fillRect(42, -198, 10, 198);
  ctx.fillRect(-52, -198, 104, 10);
  // Rope from the crossbeam down to the blade.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -188);
  ctx.lineTo(0, -30);
  ctx.stroke();
  ctx.save();
  ctx.translate(0, -30);
  ctx.rotate(angle);
  // Blade.
  ctx.fillStyle = '#d7dde3';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(52, 10);
  ctx.lineTo(48, 22);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.fillRect(0, 0, 4, 16);
  // Handle.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(-22, 2, 22, 12);
  ctx.restore();
  ctx.restore();
}

export function drawHay(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#d9b64a';
  ctx.beginPath();
  ctx.arc(0, -24, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8932e';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(0, -24, 18 + Math.abs(i) * 5, 0.4 + i * 0.5, 1.2 + i * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCorn(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3 + x) * 3);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a41a';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5, -12);
    ctx.lineTo(i * 5, 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b9448';
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.lineTo(0, 22);
  ctx.lineTo(8, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHeart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? '#e63946' : 'rgba(60, 40, 30, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-11, -2, -7, -11, 0, -5);
  ctx.bezierCurveTo(7, -11, 11, -2, 0, 8);
  ctx.fill();
  ctx.restore();
}
