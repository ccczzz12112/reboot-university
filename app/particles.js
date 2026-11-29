/* A · 粒子反馈：滑卡爆点 + 结局彩带 / 灰雨 */
'use strict';

const Fx = {
  canvas: null, ctx: null, parts: [], raf: 0,

  init(canvas) {
    Fx.canvas = canvas;
    Fx.ctx = canvas.getContext('2d');
    Fx.resize();
    window.addEventListener('resize', Fx.resize);
  },

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    Fx.canvas.width = innerWidth * dpr;
    Fx.canvas.height = innerHeight * dpr;
    Fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  },

  burst(x, y, colors, n = 16) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
      Fx.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, g: 0.16, life: 1, decay: 0.02 + Math.random() * 0.02, size: 3 + Math.random() * 4, color: colors[i % colors.length], shape: 'dot' });
    }
    Fx._run();
  },

  confetti(n = 130) {
    const colors = ['#ffb020', '#ff4d8d', '#4fd6ff', '#5eea8d', '#c77dff', '#ffd75e'];
    for (let i = 0; i < n; i++) {
      Fx.parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.4, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3.5, g: 0.02, life: 1, decay: 0.004 + Math.random() * 0.004, size: 5 + Math.random() * 6, color: colors[i % colors.length], shape: 'rect', rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.25 });
    }
    Fx._run();
  },

  grayRain(n = 70) {
    for (let i = 0; i < n; i++) {
      Fx.parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.5, vx: 0.3, vy: 4 + Math.random() * 4, g: 0, life: 1, decay: 0.006, size: 2 + Math.random() * 2, color: 'rgba(160,160,185,.7)', shape: 'streak' });
    }
    Fx._run();
  },

  _run() {
    if (Fx.raf) return;
    const step = () => {
      const c = Fx.ctx;
      c.clearRect(0, 0, innerWidth, innerHeight);
      Fx.parts = Fx.parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
      for (const p of Fx.parts) {
        p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life -= p.decay;
        if (p.rot !== undefined) p.rot += p.vr;
        c.globalAlpha = Math.max(0, Math.min(1, p.life));
        c.fillStyle = p.color;
        if (p.shape === 'rect') {
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); c.restore();
        } else if (p.shape === 'streak') {
          c.fillRect(p.x, p.y, 1.5, p.size * 4);
        } else {
          c.beginPath(); c.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2); c.fill();
        }
      }
      c.globalAlpha = 1;
      if (Fx.parts.length) Fx.raf = requestAnimationFrame(step);
      else { Fx.raf = 0; c.clearRect(0, 0, innerWidth, innerHeight); }
    };
    Fx.raf = requestAnimationFrame(step);
  }
};