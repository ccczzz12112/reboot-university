/* A · 对局状态机：createGame / draw / resolve（接口契约见 docs/DIVISION.md） */
'use strict';

const _req = (typeof module !== 'undefined' && module.exports)
  ? { Deck: require('./deck.js'), Stats: require('./stats.js'), Endings: require('./endings.js') }
  : { Deck, Stats, Endings };

const Game = {
  create(content, opts = {}) {
    const { Deck, Stats, Endings } = _req;
    const rng = opts.rng || Math.random;
    const cardMap = Object.fromEntries(content.cards.map(c => [c.id, c]));
    const pools = Deck.pools(content);
    const perSem = content.meta.cardsPerSemester;
    const totalSem = content.meta.totalSemesters;

    const g = {
      state: {
        stats: Stats.initial(),
        semester: 1,
        cardIndex: 0,
        flags: {},
        over: false,
        ending: null,
        swipes: 0
      },
      _queue: Deck.buildSemesterQueue(content, pools, 1, rng),
      _pending: [],
      _current: null,

      draw() {
        if (g.state.over) return null;
        if (!g._current) g._current = cardMap[g._pending.shift() || g._queue.shift()];
        return g._current;
      },

      resolve(dir) {
        const card = g.draw();
        if (!card || g.state.over) return null;
        const choice = card[dir];
        const deltas = Stats.apply(g.state.stats, choice.fx);
        if (choice.flag) g.state.flags[choice.flag] = (g.state.flags[choice.flag] || 0) + 1;
        if (choice.next) g._pending.push(choice.next);
        g.state.swipes += 1;

        const fail = Stats.checkFail(g.state.stats);
        let graduate = null, semesterChanged = false;
        if (fail) {
          g.state.over = true;
          g.state.ending = fail;
        } else {
          g.state.cardIndex += 1;
          if (g.state.cardIndex >= perSem) {
            if (g.state.semester >= totalSem) {
              graduate = Endings.evaluateGraduation(g.state.stats, g.state.flags);
              g.state.over = true;
              g.state.ending = graduate;
            } else {
              g.state.semester += 1;
              g.state.cardIndex = 0;
              g._queue = Deck.buildSemesterQueue(content, pools, g.state.semester, rng);
              semesterChanged = true;
            }
          }
        }
        g._current = null;
        return {
          deltas, fail, graduate, semesterChanged,
          ending: g.state.ending,
          next: g.state.over ? null : g.draw()
        };
      }
    };
    g.draw();
    return g;
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = Game;