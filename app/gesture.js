/* A · 滑动手势判定：拖拽阈值 + 速度甩出，指针事件统一手机/桌面 */
'use strict';

function attachSwipe(el, hooks) {
  let dragging = false, sx = 0, sy = 0, dx = 0, lastX = 0, lastT = 0, vx = 0;

  el.addEventListener('pointerdown', e => {
    if (hooks.locked && hooks.locked()) return;
    dragging = true; dx = 0; vx = 0;
    sx = e.clientX; sy = e.clientY; lastX = e.clientX; lastT = performance.now();
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
    el.style.transition = 'none';
    hooks.start && hooks.start();
  });

  el.addEventListener('pointermove', e => {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    vx = 0.7 * vx + 0.3 * ((e.clientX - lastX) / dt);
    lastX = e.clientX; lastT = now;
    dx = e.clientX - sx;
    const dy = (e.clientY - sy) * 0.22;
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 16}deg)`;
    hooks.drag && hooks.drag(dx, Math.max(-1, Math.min(1, dx / 110)));
  });

  const up = () => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove('dragging');
    const fling = Math.abs(vx) > 0.55 && Math.abs(dx) > 24;
    if (Math.abs(dx) > 90 || fling) hooks.commit(dx > 0 ? 'R' : 'L');
    else hooks.cancel && hooks.cancel();
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);

  return {
    flyOut(dir, cb) {
      el.style.transition = 'transform .3s cubic-bezier(.4,0,.8,.4), opacity .3s';
      el.style.transform = `translate(${dir === 'R' ? innerWidth : -innerWidth}px, -40px) rotate(${dir === 'R' ? 24 : -24}deg)`;
      el.style.opacity = '0';
      setTimeout(cb, 290);
    },
    snapBack() {
      el.style.transition = 'transform .28s cubic-bezier(.2,1.6,.4,1)';
      el.style.transform = '';
      hooks.drag && hooks.drag(0, 0);
    },
    reset() {
      el.style.transition = 'none';
      el.style.transform = '';
      el.style.opacity = '';
    }
  };
}