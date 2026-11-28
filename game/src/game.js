// Gobble Dash — a turkey escape game.
// The player is a turkey running from the farmer across a farmyard: jump the
// ovens, hay bales and fences, duck under the swinging carving knife, grab
// corn, and reach the forest gate 1500 m away before the farmer catches up.
// Keyboard (Space / arrows) and mouse both work; every picture is drawn on
// one canvas, no files are loaded, no network is used.
import { mulberry32, intBetween } from './rng.js';
import { sfx } from './audio.js';
import {
  VIEW_W,
  VIEW_H,
  GROUND_Y,
  drawSky,
  drawBackdrop,
  drawGround,
  drawTurkey,
  drawFarmer,
  drawOven,
  drawKnife,
  drawHay,
  drawCorn,
  drawHeart,
} from './draw.js';

const ESCAPE_DISTANCE_M = 1500;
const PX_PER_M = 24;
const TURKEY_X = 220;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1');

// The world. In shot mode the world is posed once and frozen, so a
// screenshot always shows the same scene.
const world = {
  state: 'title', // title | playing | over
  endReason: null, // caught | escaped
  t: 0,
  camX: 0,
  distanceM: 0,
  score: 0,
  bonus: 0, // +5 per obstacle cleared; folded into score below
  corn: 0,
  hearts: 3,
  speed: 260,
  turkeyY: 0, // height above the ground, 0 = standing on it
  turkeyVy: 0,
  ducking: false,
  invincibleUntil: 0,
  obstacles: [],
  corns: [],
  spawnIn: 0,
  farmerX: 48,
  best: 0,
  muted: false,
};

let rng = mulberry32((Date.now() % 2147483647) || 7);
try {
  world.best = Number(window.localStorage.getItem('gobble-best') || '0') || 0;
} catch {
  world.best = 0;
}

function resetRun() {
  rng = mulberry32((Date.now() % 2147483647) || 7);
  world.state = 'playing';
  world.endReason = null;
  world.t = 0;
  world.camX = 0;
  world.distanceM = 0;
  world.score = 0;
  world.bonus = 0;
  world.corn = 0;
  world.hearts = 3;
  world.speed = 260;
  world.turkeyY = 0;
  world.turkeyVy = 0;
  world.ducking = false;
  world.invincibleUntil = 0;
  world.obstacles = [];
  world.corns = [];
  world.spawnIn = 0.9;
  world.farmerX = 48;
}

function startGame() {
  resetRun();
  sfx.jump();
}

function endRun(reason) {
  world.state = 'over';
  world.endReason = reason;
  if (reason === 'escaped') sfx.escape();
  else sfx.caught();
  if (world.score > world.best) {
    world.best = world.score;
    try {
      window.localStorage.setItem('gobble-best', String(world.best));
    } catch {
      // Private browsing or blocked storage: the best score just does not persist.
    }
  }
}

function spawnObstacle() {
  const roll = rng();
  const x = VIEW_W + 60;
  if (roll < 0.4) {
    world.obstacles.push({ kind: 'oven', x, w: 68, h: 64, passed: false });
  } else if (roll < 0.65) {
    world.obstacles.push({ kind: 'hay', x, w: 56, h: 48, passed: false });
  } else if (roll < 0.85) {
    world.obstacles.push({ kind: 'knife', x, w: 56, h: 90, phase: rng() * Math.PI * 2, passed: false });
  } else if (world.distanceM > 150) {
    // A fence followed quickly by a hay bale: a double jump. Only once the
    // player has had a few single jumps to learn on — never as the first
    // obstacle of a run.
    world.obstacles.push({ kind: 'hay', x, w: 56, h: 48, passed: false });
    world.obstacles.push({ kind: 'oven', x: x + 190, w: 68, h: 64, passed: false });
  } else {
    world.obstacles.push({ kind: 'hay', x, w: 56, h: 48, passed: false });
  }
  // A little corn to reward the jump arc.
  const n = intBetween(rng, 2, 4);
  for (let i = 0; i < n; i++) {
    world.corns.push({ x: x + 90 + i * 42, y: GROUND_Y - 96 - (i % 2) * 26, taken: false });
  }
  world.spawnIn = 1.05 + rng() * 0.55;
}

function turkeyBox() {
  const h = world.ducking ? 26 : 62;
  return {
    x: TURKEY_X - 26,
    y: GROUND_Y - world.turkeyY - h,
    w: 56,
    h,
  };
}

function hitObstacle(ob) {
  const tb = turkeyBox();
  if (ob.kind === 'knife') {
    // The blade hangs at head height: only a ducking turkey clears it.
    const bladeY = GROUND_Y - 70 + Math.sin(world.t * 2.2 + ob.phase) * 10;
    const blade = { x: ob.x - 8, y: bladeY, w: 62, h: 28 };
    return !world.ducking && tb.x < blade.x + blade.w && tb.x + tb.w > blade.x &&
      tb.y < blade.y + blade.h && tb.y + tb.h > blade.y;
  }
  const obBox = { x: ob.x - ob.w / 2, y: GROUND_Y - (ob.h - 12), w: ob.w, h: ob.h - 12 };
  // Forgiving edges: shaving 8 px off each side feels fair.
  return tb.x + 8 < obBox.x + obBox.w && tb.x + tb.w - 8 > obBox.x &&
    tb.y + 6 < obBox.y + obBox.h && tb.y + tb.h > obBox.y;
}

function takeHit() {
  if (world.t < world.invincibleUntil) return;
  world.hearts -= 1;
  world.invincibleUntil = world.t + 1.4;
  world.farmerX += 52;
  sfx.thud();
  if (world.hearts <= 0) endRun('caught');
}

function update(dt) {
  world.t += dt;
  if (world.state !== 'playing') return;

  world.speed = 260 + Math.min(260, world.distanceM * 0.16);
  world.camX += world.speed * dt;
  world.distanceM = world.camX / PX_PER_M;
  world.score = Math.floor(world.distanceM) + world.corn * 25 + world.bonus;

  // Jump physics: a floaty jump, so an obstacle can be cleared even when the
  // player jumps a little early.
  if (world.turkeyY > 0 || world.turkeyVy !== 0) {
    world.turkeyVy -= 1900 * dt;
    world.turkeyY += world.turkeyVy * dt;
    if (world.turkeyY <= 0) {
      world.turkeyY = 0;
      world.turkeyVy = 0;
    }
  }

  // Spawn and scroll obstacles and corn.
  world.spawnIn -= dt;
  if (world.spawnIn <= 0) spawnObstacle();
  for (const ob of world.obstacles) ob.x -= world.speed * dt;
  for (const c of world.corns) c.x -= world.speed * dt;
  world.obstacles = world.obstacles.filter((o) => o.x > -120);
  world.corns = world.corns.filter((c) => c.x > -40 && !c.taken);

  // Corn pickup.
  const tb = turkeyBox();
  for (const c of world.corns) {
    if (!c.taken && Math.abs(c.x - TURKEY_X) < 34 && Math.abs(c.y - (tb.y + tb.h / 2)) < 44) {
      c.taken = true;
      world.corn += 1;
      sfx.corn();
    }
  }

  // Collisions.
  for (const ob of world.obstacles) {
    if (!ob.passed && ob.x + ob.w / 2 < TURKEY_X - 26) {
      ob.passed = true;
      world.bonus += 5;
    }
    if (hitObstacle(ob)) {
      takeHit();
      // Remove the obstacle so one hit cannot take two hearts.
      ob.x = -200;
      if (world.state !== 'playing') return;
    }
  }

  // The farmer closes in as hearts are lost, and drifts back a little when
  // the turkey runs clean.
  const targetFarmer = 48 + (3 - world.hearts) * 52;
  world.farmerX += (targetFarmer - world.farmerX) * dt * 0.6;

  if (world.distanceM >= ESCAPE_DISTANCE_M) endRun('escaped');
}

// ---------- drawing ----------

function drawPanel(x, y, w, h) {
  ctx.fillStyle = 'rgba(40, 24, 12, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#f3e2c7';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawButton(x, y, w, h, label) {
  ctx.fillStyle = '#e8862e';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff7ea';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return { x, y, w, h };
}

let startButton = null;
let againButton = null;

function drawHUD() {
  ctx.fillStyle = 'rgba(40, 24, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, 52);
  ctx.fillStyle = '#fff7ea';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${world.score}`, 18, 27);
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(world.distanceM)} m  /  ${ESCAPE_DISTANCE_M} m`, VIEW_W / 2, 27);
  // Mute state, so M does something visible as well as audible.
  if (world.muted) {
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED', VIEW_W - 130, 27);
  }
  // Hearts, top right.
  for (let i = 0; i < 3; i++) drawHeart(ctx, VIEW_W - 34 - i * 30, 27, i < world.hearts);
  // Escape progress bar.
  ctx.fillStyle = 'rgba(255, 247, 234, 0.35)';
  ctx.fillRect(18, 46, VIEW_W - 36, 4);
  ctx.fillStyle = '#7da65c';
  ctx.fillRect(18, 46, (VIEW_W - 36) * Math.min(1, world.distanceM / ESCAPE_DISTANCE_M), 4);
}

function drawTitle() {
  drawPanel(230, 92, 500, 312);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOBBLE DASH', VIEW_W / 2, 152);
  ctx.fillStyle = '#fff7ea';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('A turkey escape', VIEW_W / 2, 188);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', VIEW_W / 2, 228);
  ctx.fillText('Jump the ovens and hay bales, duck the carving knife,', VIEW_W / 2, 254);
  ctx.fillText('grab corn — and reach the forest gate at 1500 m.', VIEW_W / 2, 278);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('SPACE / CLICK — jump      ↓ — duck      M — mute', VIEW_W / 2, 316);
  startButton = drawButton(380, 336, 200, 44, 'START RUNNING');
  ctx.fillStyle = '#fff7ea';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Best score: ${world.best}`, VIEW_W / 2, 394);
}

function drawEnd() {
  const escaped = world.endReason === 'escaped';
  drawPanel(240, 110, 480, 280);
  ctx.fillStyle = escaped ? '#8fd07a' : '#ff7a6b';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 168);
  ctx.fillStyle = '#fff7ea';
  ctx.font = '19px Georgia, serif';
  ctx.fillText(
    escaped
      ? 'The turkey made it to the forest. Dinner is cancelled.'
      : 'The farmer got his turkey. Better luck next Thanksgiving.',
    VIEW_W / 2, 206,
  );
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`Score ${world.score}   •   ${Math.floor(world.distanceM)} m`, VIEW_W / 2, 248);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Corn ${world.corn}   •   Best ${world.best}`, VIEW_W / 2, 280);
  againButton = drawButton(380, 312, 200, 44, 'PLAY AGAIN');
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Press R or click the button', VIEW_W / 2, 366);
}

function drawScene() {
  drawSky(ctx, world.camX, world.t);
  drawBackdrop(ctx, world.camX, world.t);
  drawGround(ctx, world.camX);

  // Obstacles and corn, behind the turkey.
  for (const ob of world.obstacles) {
    if (ob.kind === 'oven') drawOven(ctx, ob.x, GROUND_Y);
    else if (ob.kind === 'hay') drawHay(ctx, ob.x, GROUND_Y);
    else if (ob.kind === 'knife') {
      drawKnife(ctx, ob.x, GROUND_Y - 40, Math.sin(world.t * 2.2 + ob.phase) * 0.35);
    }
  }
  for (const c of world.corns) {
    if (!c.taken) drawCorn(ctx, c.x, c.y, world.t);
  }

  // The farmer, chasing from the left.
  const farmerBob = Math.sin(world.t * 16) * 2;
  drawFarmer(ctx, world.farmerX, GROUND_Y + farmerBob, world.t);

  // The turkey, blinking while invincible after a hit.
  const blink = world.t < world.invincibleUntil && Math.floor(world.t * 12) % 2 === 0;
  if (!blink) {
    drawTurkey(ctx, TURKEY_X, GROUND_Y - world.turkeyY, { ducking: world.ducking, legSwing: 0 }, world.t);
  }

  if (world.state === 'playing' || world.state === 'over') drawHUD();
  if (world.state === 'title') drawTitle();
  if (world.state === 'over') drawEnd();
}

// ---------- posed scenes for screenshots ----------

function poseShot() {
  const r = mulberry32(seed);
  world.t = 1.6;
  if (shot === 'start') {
    world.state = 'title';
    world.camX = 0;
  } else if (shot === 'play') {
    world.state = 'playing';
    world.distanceM = 340;
    world.camX = world.distanceM * PX_PER_M;
    world.score = 340 + 6 * 25; // distance + corn, matching the live formula
    world.corn = 6;
    world.hearts = 3;
    world.turkeyY = 74;
    world.turkeyVy = 120;
    world.obstacles = [
      { kind: 'oven', x: 330, w: 68, h: 64, passed: false },
      { kind: 'knife', x: 640, w: 56, h: 90, phase: 0.8, passed: false },
      { kind: 'hay', x: 880, w: 56, h: 48, passed: false },
    ];
    world.corns = [
      { x: 420, y: GROUND_Y - 130, taken: false },
      { x: 462, y: GROUND_Y - 150, taken: false },
      { x: 760, y: GROUND_Y - 110, taken: false },
    ];
  } else if (shot === 'play2') {
    world.state = 'playing';
    world.distanceM = 820;
    world.camX = world.distanceM * PX_PER_M;
    world.score = 820 + 14 * 25; // distance + corn, matching the live formula
    world.corn = 14;
    world.hearts = 2;
    world.ducking = true;
    world.farmerX = 48 + 52;
    world.obstacles = [
      { kind: 'knife', x: 330, w: 56, h: 90, phase: 2.1, passed: false },
      { kind: 'oven', x: 700, w: 68, h: 64, passed: false },
    ];
    world.corns = [
      { x: 470, y: GROUND_Y - 40, taken: false },
      { x: 512, y: GROUND_Y - 40, taken: false },
      { x: 554, y: GROUND_Y - 40, taken: false },
    ];
  } else if (shot === 'end') {
    world.state = 'over';
    world.endReason = 'caught';
    world.distanceM = 486;
    world.camX = world.distanceM * PX_PER_M;
    world.score = 486 + 8 * 25;
    world.corn = 8;
    world.hearts = 0;
    world.farmerX = 150;
    world.obstacles = [{ kind: 'oven', x: 700, w: 68, h: 64, passed: false }];
  }
  void r;
}

// ---------- input ----------

function pressJump() {
  if (world.state === 'title') startGame();
  else if (world.state === 'over') resetRun();
  else if (world.turkeyY === 0 && world.turkeyVy === 0) {
    world.turkeyVy = 880;
    sfx.jump();
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    pressJump();
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    world.ducking = true;
  } else if (e.code === 'KeyR' && world.state === 'over') {
    resetRun();
  } else if (e.code === 'KeyM') {
    world.muted = sfx.toggleMute();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown' || e.code === 'KeyS') world.ducking = false;
});

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
  const y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  if (world.state === 'title' && startButton &&
      x >= startButton.x && x <= startButton.x + startButton.w &&
      y >= startButton.y && y <= startButton.y + startButton.h) {
    startGame();
    return;
  }
  if (world.state === 'over' && againButton &&
      x >= againButton.x && x <= againButton.x + againButton.w &&
      y >= againButton.y && y <= againButton.y + againButton.h) {
    resetRun();
    return;
  }
  pressJump();
});

// ---------- main loop ----------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene();
  requestAnimationFrame(frame);
}

// For automated checks and screenshot tooling.
window.__game = world;

if (shot) {
  poseShot();
  drawScene();
} else {
  requestAnimationFrame(frame);
}
