'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const Deck = require('../engine/deck.js');
const Stats = require('../engine/stats.js');
const Endings = require('../engine/endings.js');
const Game = require('../engine/game.js');

const root = path.join(__dirname, '..');
const content = {
  cards: JSON.parse(fs.readFileSync(path.join(root, 'content/cards.json'), 'utf8')),
  endings: JSON.parse(fs.readFileSync(path.join(root, 'content/endings.json'), 'utf8')),
  meta: JSON.parse(fs.readFileSync(path.join(root, 'content/meta.json'), 'utf8'))
};

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

test('内容校验通过：100 卡 / 12 结局 / 连锁入口齐全', () => {
  assert.deepStrictEqual(Deck.validate(content), []);
  assert.ok(content.cards.length >= 60, '上线底线 60 卡');
  assert.ok(content.endings.length >= 8, '上线底线 8 结局');
});

test('每学期池 ≥ 8 张，抽卡队列长度 = 5', () => {
  const pools = Deck.pools(content);
  for (let s = 1; s <= 8; s++) assert.ok(pools[s].length >= 8, `学期${s}池过小`);
  const q = Deck.buildSemesterQueue(content, pools, 1, mulberry32(1));
  assert.strictEqual(q.length, 5);
  assert.strictEqual(new Set(q).size, 5, '同节不重复');
});

test('属性钳制 0..100，归零判定映射正确', () => {
  const s = Stats.initial();
  Stats.apply(s, { gpa: 200 });
  assert.strictEqual(s.gpa, 100);
  Stats.apply(s, { money: -500 });
  assert.strictEqual(s.money, 0);
  assert.strictEqual(Stats.checkFail(s), 'e_broke');
  assert.strictEqual(Stats.checkFail(Stats.initial()), null);
});

test('毕业结局优先级', () => {
  const f = {};
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 80, hair: 80, money: 80, mind: 80 }, f), 'e_hexagon');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 90, hair: 50, money: 50, mind: 50 }, f), 'e_baoyan');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 50, hair: 50, money: 90, mind: 50 }, f), 'e_rich');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 30, hair: 50, money: 50, mind: 90 }, f), 'e_happy');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 75, hair: 30, money: 50, mind: 50 }, f), 'e_grinder');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 50, hair: 50, money: 50, mind: 50 }, { club: 3 }), 'e_clubstar');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 50, hair: 10, money: 50, mind: 50 }, f), 'e_edge');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 50, hair: 13, money: 50, mind: 50 }, f), 'e_normal');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 50, hair: 50, money: 50, mind: 50 }, f), 'e_normal');
});

test('毕业阈值边界：恰好达标触发，差 1 点回到普通', () => {
  const f = {};
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 70, hair: 70, money: 70, mind: 70 }, f), 'e_hexagon');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 82, hair: 50, money: 50, mind: 50 }, f), 'e_baoyan');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 50, hair: 50, money: 78, mind: 50 }, f), 'e_rich');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 45, hair: 50, money: 50, mind: 78 }, f), 'e_happy');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 70, hair: 35, money: 50, mind: 50 }, f), 'e_grinder');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 50, hair: 12, money: 50, mind: 50 }, f), 'e_edge');
  assert.strictEqual(Endings.evaluateGraduation({ gpa: 50, hair: 13, money: 50, mind: 50 }, f), 'e_normal');
});

test('归零立即出结局，对局终止', () => {
  const mini = {
    cards: [{ id: 'x1', sem: 1, who: 'test', emoji: '💥', text: '测试卡一张足够长了吧', L: { t: '左', fx: { gpa: -60 } }, R: { t: '右', fx: { gpa: 6 } } }],
    endings: content.endings, meta: content.meta
  };
  const g = Game.create(mini, { rng: mulberry32(2) });
  const res = g.resolve('L');
  assert.strictEqual(res.fail, 'e_dropout');
  assert.strictEqual(g.state.over, true);
  assert.strictEqual(g.draw(), null);
  assert.strictEqual(g.resolve('R'), null);
});

test('连锁卡：选择带 next 的选项后下一张必为连锁卡', () => {
  const g = Game.create(content, { rng: mulberry32(7) });
  let found = false;
  for (let i = 0; i < 40 && !g.state.over; i++) {
    const card = g.draw();
    const side = card.L.next ? 'L' : card.R.next ? 'R' : null;
    if (side) {
      const nextId = card[side].next;
      const res = g.resolve(side);
      if (!res.ending) {
        assert.strictEqual(res.next.id, nextId);
        found = true;
        break;
      }
    } else g.resolve(i % 2 ? 'L' : 'R');
  }
  assert.ok(found, '应触发至少一次连锁');
});

test('完整一局：8 学期 × 5 张 = 40 次结算，必出结局', () => {
  for (const seed of [1, 2, 3, 42, 99]) {
    const g = Game.create(content, { rng: mulberry32(seed) });
    let n = 0;
    while (!g.state.over && n < 60) { g.resolve(n % 2 ? 'L' : 'R'); n++; }
    assert.strictEqual(g.state.over, true);
    assert.ok(g.state.ending, '必有结局');
    assert.ok(content.endings.some(e => e.id === g.state.ending));
    if (!g.state.ending.startsWith('e_') || !['e_dropout', 'e_bald', 'e_broke', 'e_broken'].includes(g.state.ending)) {
      assert.strictEqual(n, 40, '通关局恰好 40 次');
    }
  }
});

test('对抗策略：专挑某属性最亏选项，四条归零结局均可达（12 种抽卡种子内）', () => {
  for (const k of ['gpa', 'hair', 'money', 'mind']) {
    let hit = false;
    for (let seed = 1; seed <= 12 && !hit; seed++) {
      const g = Game.create(content, { rng: mulberry32(seed) });
      let n = 0;
      while (!g.state.over && n < 60) {
        const card = g.draw();
        const lv = card.L.fx[k] || 0, rv = card.R.fx[k] || 0;
        g.resolve(lv <= rv ? 'L' : 'R');
        n++;
      }
      if (g.state.ending === Stats.FAIL_ENDING[k]) hit = true;
    }
    assert.ok(hit, `${k} 归零结局应可达`);
  }
});

test('数值平衡：随机策略 5000 局，毕业率约 72%–82%，保研约 2.5%–9%', () => {
  const dist = {};
  let grad = 0;
  const N = 5000;
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(1000 + i);
    const g = Game.create(content, { rng });
    let n = 0;
    while (!g.state.over && n < 60) { g.resolve(rng() < 0.5 ? 'L' : 'R'); n++; }
    dist[g.state.ending] = (dist[g.state.ending] || 0) + 1;
    if (!['e_dropout', 'e_bald', 'e_broke', 'e_broken'].includes(g.state.ending)) grad++;
  }
  console.log('结局分布(随机策略5000局):', dist);
  const gradRate = grad / N, baoyanRate = (dist.e_baoyan || 0) / N;
  assert.ok(gradRate >= 0.72 && gradRate <= 0.82, `毕业率应在 72%–82%，实际 ${(gradRate * 100).toFixed(1)}%`);
  assert.ok(baoyanRate >= 0.025 && baoyanRate <= 0.09, `保研率应在 2.5%–9%，实际 ${(baoyanRate * 100).toFixed(1)}%`);
});

test('隐藏结局六边形战士存在可达路径（种子 56）', () => {
  const moves = 'RLRLLRLLRRLLRRLRLRRLLLLLLRLRRRRLLLRRRLRL';
  const g = Game.create(content, { rng: mulberry32(56) });
  for (const dir of moves) g.resolve(dir);
  assert.strictEqual(g.state.over, true);
  assert.strictEqual(g.state.ending, 'e_hexagon');
  assert.ok(Object.values(g.state.stats).every(v => v >= 70));
});
