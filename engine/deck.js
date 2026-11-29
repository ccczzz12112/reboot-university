/* A · 抽卡引擎：按学期分池、通用卡混入、连锁卡插入 */
'use strict';

const Deck = {
  shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  pools(content) {
    const pools = {};
    for (let s = 0; s <= content.meta.totalSemesters; s++) pools[s] = [];
    for (const c of content.cards) {
      if (c.chain) continue;
      pools[c.sem || 0].push(c.id);
    }
    return pools;
  },

  buildSemesterQueue(content, pools, sem, rng) {
    const pool = pools[sem].concat(pools[0]);
    return Deck.shuffle(pool, rng).slice(0, content.meta.cardsPerSemester);
  },

  validate(content) {
    const errors = [];
    const ids = new Set();
    const statKeys = Object.keys(content.meta.stats);
    for (const c of content.cards) {
      if (ids.has(c.id)) errors.push(`重复卡 id: ${c.id}`);
      ids.add(c.id);
      if (!c.chain && !(c.sem >= 0 && c.sem <= content.meta.totalSemesters)) errors.push(`${c.id}: sem 越界`);
      for (const side of ['L', 'R']) {
        const ch = c[side];
        if (!ch || !ch.t || !ch.fx) { errors.push(`${c.id}: 缺少 ${side} 选项`); continue; }
        for (const k of Object.keys(ch.fx)) {
          if (!statKeys.includes(k)) errors.push(`${c.id}: 未知属性 ${k}`);
          if (!Number.isInteger(ch.fx[k])) errors.push(`${c.id}: fx 非整数`);
        }
        if (ch.next && !ids.has(ch.next) && !content.cards.some(x => x.id === ch.next)) errors.push(`${c.id}: next 指向不存在的卡 ${ch.next}`);
      }
    }
    for (const c of content.cards) {
      if (c.chain && !content.cards.some(x => (x.L.next === c.id || x.R.next === c.id))) errors.push(`${c.id}: 连锁卡无入口`);
    }
    return errors;
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = Deck;