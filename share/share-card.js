/* 重开大学 · 结局分享卡
   全局入口：window.renderShareCard(canvas, data) */
(function () {
  'use strict';

  const RARITY = {
    N: ['#9eb1ca', '#6d7f99'],
    R: ['#67b7ff', '#3479e8'],
    SR: ['#d79bff', '#9c46e8'],
    SSR: ['#ffe37a', '#ff914d']
  };

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, rr);
    else {
      c.moveTo(x + rr, y);
      c.arcTo(x + w, y, x + w, y + h, rr);
      c.arcTo(x + w, y + h, x, y + h, rr);
      c.arcTo(x, y + h, x, y, rr);
      c.arcTo(x, y, x + w, y, rr);
      c.closePath();
    }
  }

  function wrap(c, text, x, y, maxW, lineH, maxLines) {
    const chars = Array.from(String(text || ''));
    const lines = [];
    let line = '';
    for (const ch of chars) {
      if (c.measureText(line + ch).width > maxW && line) {
        lines.push(line);
        line = ch;
        if (maxLines && lines.length >= maxLines) break;
      } else line += ch;
    }
    if (line && (!maxLines || lines.length < maxLines)) lines.push(line);
    if (maxLines && lines.length === maxLines) {
      let last = lines[maxLines - 1];
      while (last.length > 1 && c.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last + (chars.join('').length > lines.join('').length ? '…' : '');
    }
    lines.forEach((ln, i) => c.fillText(ln, x, y + i * lineH));
    return y + (lines.length - 1) * lineH;
  }

  function seeded(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function renderShareCard(canvas, data) {
    if (!canvas || !data || !data.ending) return canvas;
    canvas.width = 750;
    canvas.height = 1050;
    const c = canvas.getContext('2d');
    const e = data.ending;
    const stats = data.stats || {};
    const meta = data.meta || { stats: {} };
    const copy = meta.shareCopy || {};
    const palette = RARITY[e.rarity] || RARITY.N;

    c.clearRect(0, 0, 750, 1050);

    // 背景
    let g = c.createLinearGradient(0, 0, 750, 1050);
    g.addColorStop(0, '#0a0d20');
    g.addColorStop(.55, '#21123f');
    g.addColorStop(1, '#100b27');
    c.fillStyle = g;
    c.fillRect(0, 0, 750, 1050);

    const glow = c.createRadialGradient(375, 80, 10, 375, 80, 520);
    glow.addColorStop(0, e.rarity === 'SSR' ? 'rgba(255,211,94,.34)' : 'rgba(255,94,139,.25)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 750, 720);

    const rand = seeded(20261129);
    for (let i = 0; i < 90; i++) {
      const x = rand() * 750, y = rand() * 1050, a = .03 + rand() * .09;
      c.fillStyle = `rgba(255,255,255,${a})`;
      c.beginPath(); c.arc(x, y, 1 + rand() * 1.4, 0, Math.PI * 2); c.fill();
    }

    // 外框
    c.strokeStyle = 'rgba(255,255,255,.12)';
    c.lineWidth = 2;
    roundRect(c, 26, 26, 698, 998, 32); c.stroke();

    // 品牌
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#fff';
    c.font = '800 42px "Microsoft YaHei","PingFang SC",sans-serif';
    c.fillText('重开大学', 58, 88);
    c.fillStyle = 'rgba(255,255,255,.42)';
    c.font = '700 13px "Microsoft YaHei","PingFang SC",sans-serif';
    c.fillText('REBOOT UNIVERSITY  ·  CAMPUS SURVIVAL', 60, 116);

    // 稀有度徽章
    const bg = c.createLinearGradient(540, 54, 688, 108);
    bg.addColorStop(0, palette[0]); bg.addColorStop(1, palette[1]);
    c.fillStyle = bg;
    roundRect(c, 590, 53, 98, 46, 23); c.fill();
    c.fillStyle = e.rarity === 'SSR' ? '#4a2a00' : '#fff';
    c.textAlign = 'center';
    c.font = '900 22px "Microsoft YaHei",sans-serif';
    c.fillText(e.rarity, 639, 84);

    // 主卡
    c.save();
    c.shadowColor = 'rgba(0,0,0,.46)';
    c.shadowBlur = 42;
    c.shadowOffsetY = 20;
    const paper = c.createLinearGradient(50, 150, 700, 900);
    paper.addColorStop(0, '#fffdf6');
    paper.addColorStop(.68, '#fff8e7');
    paper.addColorStop(1, '#f8ecd4');
    c.fillStyle = paper;
    roundRect(c, 48, 154, 654, 748, 32); c.fill();
    c.restore();

    // 顶部色带
    const band = c.createLinearGradient(48, 154, 702, 180);
    band.addColorStop(0, palette[0]); band.addColorStop(1, palette[1]);
    c.save();
    roundRect(c, 48, 154, 654, 748, 32); c.clip();
    c.fillStyle = band; c.fillRect(48, 154, 654, 14);
    c.strokeStyle = 'rgba(80,58,34,.08)'; c.lineWidth = 1;
    for (let y = 223; y < 850; y += 31) {
      c.beginPath(); c.moveTo(82, y); c.lineTo(668, y); c.stroke();
    }
    c.strokeStyle = 'rgba(222,74,95,.13)';
    c.beginPath(); c.moveTo(103, 180); c.lineTo(103, 870); c.stroke();
    c.restore();

    // 结局 emoji 光晕
    c.save();
    c.shadowColor = e.rarity === 'SSR' ? 'rgba(255,195,60,.5)' : 'rgba(255,95,137,.28)';
    c.shadowBlur = 28;
    c.fillStyle = 'rgba(255,255,255,.58)';
    c.beginPath(); c.arc(375, 303, 81, 0, Math.PI * 2); c.fill();
    c.restore();
    c.font = '96px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
    c.textAlign = 'center';
    c.fillText(e.emoji || '🎓', 375, 338);

    // 标题与文案
    c.fillStyle = '#2b2241';
    c.font = '900 52px "ZCOOL KuaiLe","Microsoft YaHei",sans-serif';
    c.fillText(e.name, 375, 438);

    c.fillStyle = '#675b7d';
    c.font = '500 24px "Microsoft YaHei","PingFang SC",sans-serif';
    wrap(c, e.flavor, 375, 486, 520, 38, 3);

    // 属性四宫格
    const keys = Object.keys(meta.stats || stats).filter(k => Object.prototype.hasOwnProperty.call(stats, k));
    const cols = Math.max(1, keys.length || 4);
    const gap = 12, tileW = (560 - gap * (cols - 1)) / cols, tileH = 116;
    const startX = 375 - 280;
    keys.forEach((k, i) => {
      const x = startX + i * (tileW + gap), y = 604;
      const sm = (meta.stats && meta.stats[k]) || {};
      c.fillStyle = 'rgba(48,38,70,.055)';
      roundRect(c, x, y, tileW, tileH, 18); c.fill();
      c.fillStyle = sm.color || '#6b6280';
      roundRect(c, x + 12, y + 12, 28, 5, 3); c.fill();
      c.textAlign = 'center';
      c.fillStyle = '#372e51';
      c.font = '600 20px "Microsoft YaHei",sans-serif';
      c.fillText(`${sm.icon || ''} ${sm.name || k}`, x + tileW / 2, y + 43);
      c.fillStyle = '#201832';
      c.font = '900 34px "Microsoft YaHei",sans-serif';
      c.fillText(String(stats[k]), x + tileW / 2, y + 86);
    });

    // 本局信息
    c.fillStyle = '#847896';
    c.font = '500 21px "Microsoft YaHei",sans-serif';
    c.textAlign = 'center';
    c.fillText(data.metaLine || '', 375, 770);

    c.fillStyle = '#a72855';
    c.font = '800 21px "Microsoft YaHei",sans-serif';
    c.fillText(`${copy.progress || '结局图鉴'}  ${data.unlockedCount || 0}/${data.totalCount || 12}`, 375, 809);

    // 底部
    c.fillStyle = 'rgba(255,255,255,.86)';
    c.font = '800 24px "Microsoft YaHei",sans-serif';
    c.fillText(copy.cta || '这次一定毕业', 375, 949);
    c.fillStyle = 'rgba(255,255,255,.47)';
    c.font = '500 18px "Microsoft YaHei",sans-serif';
    c.fillText(copy.footer || '左右滑卡 · 撑过 8 学期 · 你也来重开一次', 375, 983);
    c.fillStyle = 'rgba(255,255,255,.33)';
    c.font = '500 15px "Microsoft YaHei",sans-serif';
    c.fillText(`${data.date || ''}  ·  REBOOT UNIVERSITY`, 375, 1011);

    return canvas;
  }

  window.renderShareCard = renderShareCard;
})();
