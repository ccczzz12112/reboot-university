/* A · 主流程装配：标题/对局/结算/图鉴/分享/过场 */
'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const el = {
    title: $('screenTitle'), game: $('screenGame'), ending: $('screenEnding'),
    legend: $('legend'), start: $('btnStart'), galleryTitle: $('btnGalleryTitle'), galleryTitleBtn: $('galleryTitleBtn'),
    galleryCountTitle: $('galleryCountTitle'), runs: $('runsLabel'),
    restart: $('btnRestart'), semLabel: $('semLabel'), galleryGame: $('btnGalleryGame'), sound: $('btnSound'),
    statRow: $('statRow'), semTrack: $('semTrack'), stage: $('stage'), card: $('card'),
    cardEmoji: $('cardEmoji'), cardWho: $('cardWho'), cardText: $('cardText'),
    preview: $('previewIcons'), stampL: $('stampLeft'), stampR: $('stampRight'),
    cardFootEmoji: $('cardFootEmoji'), cardPage: $('cardPage'),
    btnL: $('btnLeft'), btnR: $('btnRight'), labelL: $('labelLeft'), labelR: $('labelRight'),
    iconsL: $('iconsLeft'), iconsR: $('iconsRight'), hint: $('hint'),
    endingCard: $('endingCard'), rarityTag: $('rarityTag'), endingEmoji: $('endingEmoji'),
    endingName: $('endingName'), endingFlavor: $('endingFlavor'), endingStats: $('endingStats'),
    endingMeta: $('endingMeta'), endingProgress: $('endingProgress'),
    again: $('btnAgain'), save: $('btnSave'), galleryEnd: $('btnGalleryEnd'), shareCanvas: $('shareCanvas'),
    gallery: $('gallery'), galleryModalTitle: $('galleryTitle'), galleryGrid: $('galleryGrid'), galleryCount: $('galleryCount'),
    galleryClose: $('btnGalleryClose'), galleryDetail: $('galleryDetail'),
    confirm: $('confirm'), confirmYes: $('btnConfirmYes'), confirmNo: $('btnConfirmNo'),
    splash: $('splash'), splashSem: $('splashSem'), splashName: $('splashName'), splashTip: $('splashTip'),
    toast: $('toast')
  };

  let content = null, game = null, swipe = null, locked = false, prefs = Store.loadPrefs();
  let toastTimer = 0, splashTimer = 0;

  const statKeys = () => Object.keys(content.meta.stats);
  const endingById = id => content.endings.find(e => e.id === id);
  const gallery = () => Store.loadGallery();
  const unlockedCount = () => Object.keys(gallery()).length;

  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 1800);
  }

  function show(screen) {
    [el.title, el.game, el.ending].forEach(s => s.classList.add('hidden'));
    screen.classList.remove('hidden');
  }

  /* ---------- 标题页 ---------- */
  function renderTitle() {
    el.legend.innerHTML = statKeys().map(k => {
      const m = content.meta.stats[k];
      return `<li><b style="background:${m.color}"></b>${m.icon} ${m.name}</li>`;
    }).join('');
    el.galleryCountTitle.textContent = `${unlockedCount()}/${content.endings.length}`;
    const copy = content.meta.galleryCopy || {};
    if (el.galleryTitleBtn) el.galleryTitleBtn.textContent = copy.title || '结局图鉴';
    el.runs.textContent = prefs.runs ? `已重开 ${prefs.runs} 次 · 这次一定毕业` : '第一次投胎 · 祝你好运';
  }

  /* ---------- 对局 ---------- */
  function buildStatRow() {
    el.statRow.innerHTML = statKeys().map(k => {
      const m = content.meta.stats[k];
      return `<div class="stat-bar" data-stat="${k}"><div class="stat-head"><span class="stat-icon">${m.icon}</span><span class="stat-val">50</span></div><span class="stat-name">${m.name}</span><div class="stat-track"><div class="stat-fill"></div></div></div>`;
    }).join('');
  }

  function renderStats(deltas) {
    for (const k of statKeys()) {
      const bar = el.statRow.querySelector(`[data-stat="${k}"]`);
      const v = game.state.stats[k];
      bar.querySelector('.stat-fill').style.width = v + '%';
      bar.querySelector('.stat-val').textContent = v;
      bar.classList.toggle('danger', v <= 20 && v > 0);
      if (deltas && deltas[k]) {
        bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump');
        const chip = document.createElement('span');
        chip.className = 'stat-delta ' + (deltas[k] > 0 ? 'up' : 'down');
        chip.textContent = (deltas[k] > 0 ? '+' : '') + deltas[k];
        bar.appendChild(chip);
        setTimeout(() => chip.remove(), 900);
      }
    }
  }

  function renderSemTrack() {
    const total = content.meta.totalSemesters;
    el.semTrack.innerHTML = Array.from({ length: total }, (_, i) => {
      const s = i + 1;
      const cls = s < game.state.semester ? 'done' : s === game.state.semester ? 'current' : '';
      return `<div class="sem-dot ${cls}"></div>`;
    }).join('') + `<span class="sem-count">${game.state.cardIndex + 1}/${content.meta.cardsPerSemester}</span>`;
    el.semLabel.textContent = content.meta.semesters[game.state.semester - 1].name;
  }

  function choiceIcons(choice) {
    return Object.keys(choice.fx).map(k => content.meta.stats[k].icon).join('');
  }

  function fitCard() {
    requestAnimationFrame(() => {
      const target = Math.max(320, Math.min(el.stage.clientHeight - 8, 470));
      el.card.style.height = target + 'px';
      el.stage.style.setProperty('--card-h', target + 'px');
    });
  }

  function renderCard(card) {
    swipe.reset();
    el.cardEmoji.textContent = card.emoji;
    el.cardWho.textContent = card.who;
    el.cardText.textContent = card.text;
    el.labelL.textContent = card.L.t;
    el.labelR.textContent = card.R.t;
    el.iconsL.textContent = choiceIcons(card.L);
    el.iconsR.textContent = choiceIcons(card.R);
    el.stampL.textContent = card.L.t;
    el.stampR.textContent = card.R.t;
    el.stampL.style.opacity = 0;
    el.stampR.style.opacity = 0;
    el.preview.classList.remove('show');
    el.cardFootEmoji.textContent = card.emoji;
    el.cardPage.textContent = `第 ${game.state.cardIndex + 1} / ${content.meta.cardsPerSemester} 页`;
    el.card.classList.remove('enter'); void el.card.offsetWidth; el.card.classList.add('enter');
    renderSemTrack();
    fitCard();
  }

  function startRun() {
    prefs.runs += 1; Store.savePrefs(prefs);
    game = Game.create(content);
    locked = false;
    buildStatRow();
    renderStats();
    show(el.game);
    renderCard(game.draw());
    el.hint.classList.toggle('hidden', !!prefs.seenHint);
    if (!prefs.seenHint) { prefs.seenHint = true; Store.savePrefs(prefs); }
  }

  function commit(dir) {
    if (locked || !game || game.state.over) return;
    locked = true;
    Sfx.play('whoosh');
    el.preview.classList.remove('show');
    el.stampL.style.opacity = 0; el.stampR.style.opacity = 0;
    swipe.flyOut(dir, () => {
      const res = game.resolve(dir);
      if (!res) { locked = false; return; }
      renderStats(res.deltas);
      const ups = Object.values(res.deltas).filter(v => v > 0).length;
      const downs = Object.values(res.deltas).filter(v => v < 0).length;
      if (ups) Sfx.play('up');
      if (downs) setTimeout(() => Sfx.play('down'), ups ? 120 : 0);
      const rect = el.stage.getBoundingClientRect();
      const colors = Object.keys(res.deltas).map(k => content.meta.stats[k].color);
      Fx.burst(rect.left + rect.width / 2 + (dir === 'R' ? 90 : -90), rect.top + rect.height / 2, colors.length ? colors : ['#fff'], 14);

      if (res.ending) {
        setTimeout(() => showEnding(res.ending), 480);
        return;
      }
      if (res.semesterChanged) {
        Sfx.play('semester');
        showSplash(game.state.semester, () => { renderCard(res.next); locked = false; });
      } else {
        renderCard(res.next);
        locked = false;
      }
    });
  }

  function showSplash(sem, cb) {
    const meta = content.meta.semesters[sem - 1];
    el.splashSem.textContent = `第 ${sem} 学期`;
    el.splashName.textContent = meta.name;
    el.splashTip.textContent = meta.tip;
    el.splash.classList.remove('hidden');
    clearTimeout(splashTimer);
    splashTimer = setTimeout(() => { el.splash.classList.add('hidden'); cb(); }, 1500);
  }

  /* ---------- 结算 ---------- */
  function showEnding(id) {
    const e = endingById(id);
    const rec = Store.saveUnlock(id);
    const copy = content.meta.galleryCopy || {};
    if (rec.count === 1) setTimeout(() => { Sfx.play('unlock'); toast(`${copy.newUnlock || '新结局解锁'}：${e.name}`); }, 900);
    el.endingCard.className = 'ending-card rarity-' + e.rarity;
    el.rarityTag.textContent = e.rarity;
    el.endingEmoji.textContent = e.emoji;
    el.endingName.textContent = e.name;
    el.endingFlavor.textContent = e.flavor;
    el.endingStats.innerHTML = statKeys().map(k => {
      const m = content.meta.stats[k];
      return `<div>${m.icon} ${m.name}<b style="color:${game.state.stats[k] <= 20 ? '#d43a3a' : 'inherit'}">${game.state.stats[k]}</b></div>`;
    }).join('');
    const semName = content.meta.semesters[game.state.semester - 1].name;
    el.endingMeta.textContent = e.type === 'fail'
      ? `卒于 第 ${game.state.semester} 学期 · ${semName} · 共滑 ${game.state.swipes} 张`
      : `撑过 8 个学期 · 共滑 ${game.state.swipes} 张卡`;
    el.endingProgress.textContent = `${copy.title || '结局图鉴'} · ${copy.unlocked || '已解锁'} ${unlockedCount()}/${content.endings.length}`;
    show(el.ending);
    locked = false;
    if (e.type === 'fail') { Sfx.play('lose'); Fx.grayRain(); }
    else { Sfx.play('win'); Fx.confetti(e.rarity === 'SSR' ? 200 : 120); }
    renderTitle();
  }

  /* ---------- 分享卡（B 的 share/share-card.js 就位后自动接管） ---------- */
  function wrapText(c, text, x, y, maxW, lh) {
    let line = '';
    for (const ch of text) {
      if (c.measureText(line + ch).width > maxW) { c.fillText(line, x, y); line = ch; y += lh; }
      else line += ch;
    }
    c.fillText(line, x, y);
    return y;
  }

  function fallbackShareCard(c, data) {
    const W = 750, H = 1050;
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#14102b'); g.addColorStop(1, '#1e1440');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let y = 20; y < H; y += 26) for (let x = 20; x < W; x += 26) c.fillRect(x, y, 2, 2);
    c.textAlign = 'center';
    c.fillStyle = '#9a8fc0'; c.font = '28px "Microsoft YaHei", sans-serif';
    c.fillText('重开大学 · REBOOT UNIVERSITY', W / 2, 76);
    c.fillStyle = '#fff8ec';
    c.beginPath(); c.roundRect(60, 110, W - 120, 760, 32); c.fill();
    const rc = { N: '#8fa3bf', R: '#4fa3ff', SR: '#c77dff', SSR: '#ffd75e' }[data.ending.rarity];
    c.fillStyle = rc; c.beginPath(); c.roundRect(60, 110, W - 120, 14, [32, 32, 0, 0]); c.fill();
    c.fillStyle = rc; c.beginPath(); c.roundRect(W - 170, 150, 90, 44, 22); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 26px sans-serif'; c.fillText(data.ending.rarity, W - 125, 181);
    c.font = '110px sans-serif'; c.fillText(data.ending.emoji, W / 2, 320);
    c.fillStyle = '#2a2440'; c.font = '58px "ZCOOL KuaiLe","Microsoft YaHei",sans-serif';
    c.fillText(data.ending.name, W / 2, 410);
    c.fillStyle = '#5c5478'; c.font = '26px "Microsoft YaHei",sans-serif';
    wrapText(c, data.ending.flavor, W / 2, 465, W - 200, 40);
    const keys = Object.keys(data.stats);
    keys.forEach((k, i) => {
      const x = 110 + i * 135;
      c.fillStyle = 'rgba(42,36,64,.08)'; c.beginPath(); c.roundRect(x, 560, 120, 130, 16); c.fill();
      c.font = '40px sans-serif'; c.fillStyle = '#2a2440'; c.fillText(data.meta.stats[k].icon, x + 60, 610);
      c.font = '22px sans-serif'; c.fillStyle = '#8a819f'; c.fillText(data.meta.stats[k].name, x + 60, 645);
      c.font = 'bold 34px sans-serif'; c.fillStyle = '#2a2440'; c.fillText(String(data.stats[k]), x + 60, 680);
    });
    c.fillStyle = '#8a819f'; c.font = '24px sans-serif';
    c.fillText(data.metaLine, W / 2, 750);
    c.fillStyle = '#b3265c'; c.font = 'bold 28px sans-serif';
    c.fillText(`结局图鉴 已解锁 ${data.unlockedCount}/${data.totalCount}`, W / 2, 810);
    c.fillStyle = '#cfc4ee'; c.font = '26px sans-serif';
    c.fillText(data.date, W / 2, 940);
    c.fillStyle = '#9a8fc0'; c.font = '24px sans-serif';
    c.fillText('左右滑卡 · 撑过 8 学期 · 你也来重开一次', W / 2, 990);
  }

  function saveShare() {
    const e = endingById(game.state.ending);
    const data = {
      ending: e, stats: { ...game.state.stats }, meta: content.meta,
      semester: game.state.semester,
      metaLine: el.endingMeta.textContent,
      unlockedCount: unlockedCount(), totalCount: content.endings.length,
      date: new Date().toLocaleDateString('zh-CN')
    };
    const canvas = el.shareCanvas;
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (typeof window.renderShareCard === 'function') window.renderShareCard(canvas, data);
    else fallbackShareCard(c, data);
    const a = document.createElement('a');
    a.download = `重开大学结局-${e.name}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    Sfx.play('click');
    toast('结局卡已保存');
  }

  /* ---------- 图鉴 ---------- */
  function renderGallery() {
    const g = gallery();
    el.galleryCount.textContent = `${unlockedCount()}/${content.endings.length}`;
    const copy = content.meta.galleryCopy || {};
    if (el.galleryModalTitle) el.galleryModalTitle.textContent = copy.title || '结局图鉴';
    el.galleryGrid.innerHTML = content.endings.map(e => {
      const un = !!g[e.id];
      const emoji = un ? e.emoji : (e.hidden ? '❓' : '🔒');
      const name = un ? e.name : (e.hidden ? '隐藏结局' : '？？？');
      return `<button class="gallery-cell ${un ? 'unlocked' : 'locked'} rarity-${e.rarity}" data-id="${e.id}">
        <span class="g-emoji">${emoji}</span><span class="g-name">${name}</span><span class="g-rarity">${e.rarity}</span></button>`;
    }).join('');
    el.galleryDetail.classList.add('hidden');
  }

  function showGalleryDetail(id) {
    const e = endingById(id), rec = gallery()[id];
    const copy = content.meta.galleryCopy || {};
    el.galleryDetail.classList.remove('hidden');
    el.galleryDetail.innerHTML = rec
      ? `<h3>${e.emoji} ${e.name} <span style="color:var(--gpa)">${e.rarity}</span></h3>${e.desc}
         <div class="g-date">${copy.firstUnlock || '首次解锁'} ${new Date(rec.firstAt).toLocaleDateString('zh-CN')} · ${copy.achievedTimes || '达成'} ${rec.count} 次</div>`
      : `<h3>🔒 ${e.hidden ? (copy.hidden || '隐藏结局 · 达成后揭晓') : (copy.locked || '未解锁')}</h3>${copy.detailLocked || '达成条件'}：${e.hint}`;
  }

  function openGallery() { renderGallery(); el.gallery.classList.remove('hidden'); Sfx.play('click'); }
  function closeGallery() { el.gallery.classList.add('hidden'); }

  /* ---------- 装配 ---------- */
  function wire() {
    swipe = attachSwipe(el.card, {
      locked: () => locked || !game || game.state.over,
      drag(dx, p) {
        const card = game && game.draw();
        if (!card) return;
        el.stampL.style.opacity = p < 0 ? Math.min(1, -p * 1.4) : 0;
        el.stampR.style.opacity = p > 0 ? Math.min(1, p * 1.4) : 0;
        if (Math.abs(p) > 0.25) {
          const side = p > 0 ? card.R : card.L;
          el.preview.innerHTML = Object.keys(side.fx).map(k => `<span>${content.meta.stats[k].icon}</span>`).join('');
          el.preview.classList.add('show');
        } else el.preview.classList.remove('show');
      },
      commit,
      cancel() { swipe.snapBack(); }
    });

    el.start.addEventListener('click', () => { Sfx.unlock(); Sfx.play('click'); startRun(); });
    el.again.addEventListener('click', () => { Sfx.play('click'); startRun(); });
    el.btnL.addEventListener('click', () => commit('L'));
    el.btnR.addEventListener('click', () => commit('R'));
    el.save.addEventListener('click', saveShare);
    el.restart.addEventListener('click', () => { el.confirm.classList.remove('hidden'); });
    el.confirmNo.addEventListener('click', () => el.confirm.classList.add('hidden'));
    el.confirmYes.addEventListener('click', () => { el.confirm.classList.add('hidden'); Sfx.play('click'); startRun(); });
    [el.galleryTitle, el.galleryGame, el.galleryEnd].forEach(b => b.addEventListener('click', openGallery));
    el.galleryClose.addEventListener('click', closeGallery);
    el.gallery.addEventListener('click', e => { if (e.target === el.gallery) closeGallery(); });
    el.galleryGrid.addEventListener('click', e => {
      const cell = e.target.closest('.gallery-cell');
      if (cell) { showGalleryDetail(cell.dataset.id); Sfx.play('click'); }
    });
    el.sound.addEventListener('click', () => {
      Sfx.unlock();
      prefs.muted = !prefs.muted; Store.savePrefs(prefs);
      Sfx.setMuted(prefs.muted);
      el.sound.textContent = prefs.muted ? '🔇' : '🔊';
      if (!prefs.muted) Sfx.play('click');
    });
    document.addEventListener('keydown', e => {
      if (el.game.classList.contains('hidden')) return;
      if (e.key === 'ArrowLeft') commit('L');
      if (e.key === 'ArrowRight') commit('R');
    });
    document.addEventListener('pointerdown', () => Sfx.unlock(), { once: true });
    window.addEventListener('resize', () => { if (game && !game.state.over) fitCard(); });
    el.sound.textContent = prefs.muted ? '🔇' : '🔊';
    Sfx.setMuted(prefs.muted);
  }

  async function boot() {
    Fx.init($('fx'));
    const [cards, endings, meta] = await Promise.all(
      ['content/cards.json', 'content/endings.json', 'content/meta.json'].map(u => fetch(u).then(r => r.json()))
    );
    content = { cards, endings, meta };
    const errs = Deck.validate(content);
    if (errs.length) console.warn('内容校验:', errs);
    wire();
    renderTitle();
    window.__cqu = { get game() { return game; }, get content() { return content; }, commit, startRun, showEnding, saveShare };
  }

  boot().catch(err => {
    document.body.innerHTML = `<p style="padding:40px;text-align:center;line-height:2">内容加载失败：${err.message}<br>请通过本地服务打开（node server.mjs），不要直接双击 index.html。</p>`;
  });
})();