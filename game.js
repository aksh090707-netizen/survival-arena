const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const startScreen = document.getElementById('startScreen');
const gameOver = document.getElementById('gameOver');

const keys = {};
let running = false;
let last = 0;
let elapsed = 0;
let spawnTimer = 0;
let crystalTimer = 0;
let score = 0;
let best = Number(localStorage.getItem('survivalArenaBest') || 0);
let enemies = [];
let crystals = [];
let particles = [];
let touchMove = { x: 0, y: 0 };

const player = { x: 480, y: 270, r: 13, speed: 230, invulnerable: 0 };
bestEl.textContent = String(best).padStart(4, '0');

function reset() {
  player.x = 480;
  player.y = 270;
  player.invulnerable = 0;
  enemies = [];
  crystals = [];
  particles = [];
  elapsed = 0;
  score = 0;
  spawnTimer = 0;
  crystalTimer = 0;
  running = true;
  last = performance.now();
  startScreen.classList.add('hidden');
  gameOver.classList.add('hidden');
  requestAnimationFrame(loop);
}

function spawnEnemy() {
  const side = Math.floor(Math.random() * 4);
  let x, y;
  if (side === 0) { x = -20; y = Math.random() * canvas.height; }
  if (side === 1) { x = canvas.width + 20; y = Math.random() * canvas.height; }
  if (side === 2) { x = Math.random() * canvas.width; y = -20; }
  if (side === 3) { x = Math.random() * canvas.width; y = canvas.height + 20; }
  const level = Math.min(elapsed / 30, 1);
  enemies.push({ x, y, r: 8 + Math.random() * 8, speed: 55 + level * 75 + Math.random() * 30 });
}

function spawnCrystal() {
  crystals.push({
    x: 30 + Math.random() * (canvas.width - 60),
    y: 30 + Math.random() * (canvas.height - 60),
    r: 7,
    life: 9
  });
}

function burst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 130;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .4 + Math.random() * .5, color });
  }
}

function loop(now) {
  if (!running) return;
  const dt = Math.min((now - last) / 1000, .033);
  last = now;
  elapsed += dt;
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  let dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + touchMove.x;
  let dy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0) + touchMove.y;
  const mag = Math.hypot(dx, dy);
  if (mag > 1) { dx /= mag; dy /= mag; }
  player.x = Math.max(player.r, Math.min(canvas.width - player.r, player.x + dx * player.speed * dt));
  player.y = Math.max(player.r, Math.min(canvas.height - player.r, player.y + dy * player.speed * dt));

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEnemy();
    spawnTimer = Math.max(.18, .75 - elapsed * .008);
  }
  crystalTimer -= dt;
  if (crystalTimer <= 0) {
    spawnCrystal();
    crystalTimer = 5;
  }

  for (const enemy of enemies) {
    const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    enemy.x += Math.cos(angle) * enemy.speed * dt;
    enemy.y += Math.sin(angle) * enemy.speed * dt;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (Math.hypot(player.x - e.x, player.y - e.y) < player.r + e.r) {
      endGame();
      return;
    }
  }

  for (let i = crystals.length - 1; i >= 0; i--) {
    const c = crystals[i];
    c.life -= dt;
    if (Math.hypot(player.x - c.x, player.y - c.y) < player.r + c.r) {
      score += 250;
      burst(c.x, c.y, '#72e8c2', 18);
      crystals.splice(i, 1);
    } else if (c.life <= 0) {
      crystals.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= .98;
    p.vy *= .98;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  score += dt * 10;
  draw();
  scoreEl.textContent = String(Math.floor(score)).padStart(4, '0');
  requestAnimationFrame(loop);
}

function draw() {
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#11182c';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y < canvas.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

  for (const c of crystals) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(performance.now() / 500);
    ctx.fillStyle = '#72e8c2';
    ctx.shadowColor = '#72e8c2';
    ctx.shadowBlur = 18;
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  for (const enemy of enemies) {
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5577';
    ctx.shadowColor = '#ff5577';
    ctx.shadowBlur = 12;
    ctx.fill();
  }

  ctx.shadowBlur = 18;
  ctx.shadowColor = '#a9baff';
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
  ctx.fillStyle = '#dce5ff';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(player.x - 4, player.y - 4, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#7185c7';
  ctx.fill();

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function endGame() {
  running = false;
  burst(player.x, player.y, '#dce5ff', 28);
  draw();
  const finalScore = Math.floor(score);
  if (finalScore > best) {
    best = finalScore;
    localStorage.setItem('survivalArenaBest', String(best));
  }
  bestEl.textContent = String(best).padStart(4, '0');
  document.getElementById('finalTime').textContent = elapsed.toFixed(1);
  document.getElementById('finalScore').textContent = finalScore;
  gameOver.classList.remove('hidden');
}

window.addEventListener('keydown', event => {
  keys[event.code] = true;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(event.code)) event.preventDefault();
});
window.addEventListener('keyup', event => { keys[event.code] = false; });

const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
function moveStick(event) {
  const rect = joystick.getBoundingClientRect();
  const touch = event.touches[0];
  let x = touch.clientX - (rect.left + rect.width / 2);
  let y = touch.clientY - (rect.top + rect.height / 2);
  const length = Math.hypot(x, y);
  const limit = 32;
  if (length > limit) { x = x / length * limit; y = y / length * limit; }
  stick.style.transform = `translate(${x}px, ${y}px)`;
  touchMove = { x: x / limit, y: y / limit };
}
joystick.addEventListener('touchstart', moveStick, { passive: true });
joystick.addEventListener('touchmove', moveStick, { passive: true });
joystick.addEventListener('touchend', () => {
  stick.style.transform = 'translate(0, 0)';
  touchMove = { x: 0, y: 0 };
});

document.getElementById('startButton').addEventListener('click', reset);
document.getElementById('restartButton').addEventListener('click', reset);
draw();
