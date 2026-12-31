const c = document.getElementById('fx');
const x = c.getContext('2d');
const COLOURS = ['#4D7CFE', '#FF5FA2', '#FFD23F', '#2ED19A', '#F4F1EA'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let bits = [], until = 0, next = 0, running = false;

function frame(now) {
  x.clearRect(0, 0, c.width, c.height);
  if (now < until && now > next) {
    next = now + 260;
    const px = c.width * (0.1 + Math.random() * 0.8), py = c.height * (0.1 + Math.random() * 0.5);
    const col = COLOURS[Math.floor(Math.random() * COLOURS.length)];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 6.283, v = (1 + Math.random() * 5) * c.width / 1400;
      bits.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, col });
    }
  }
  bits = bits.filter(b => b.life > 0);
  for (const b of bits) {
    b.x += b.vx; b.y += b.vy; b.vx *= 0.98; b.vy = b.vy * 0.98 + 0.05; b.life -= 0.012;
    x.globalAlpha = Math.max(0, b.life); x.fillStyle = b.col;
    x.fillRect(b.x, b.y, c.width / 350, c.width / 350);
  }
  x.globalAlpha = 1;
  if (now < until || bits.length) requestAnimationFrame(frame); else { running = false; x.clearRect(0, 0, c.width, c.height); }
}
export function fireworks(ms = 1500) {
  if (calm) return;
  c.width = innerWidth; c.height = innerHeight;
  until = performance.now() + ms; next = 0;
  if (!running) { running = true; requestAnimationFrame(frame); }
}
