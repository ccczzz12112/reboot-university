/* A · 四属性结算：增减、钳制、归零判定 */
'use strict';

const Stats = {
  START: 50,
  MIN: 0,
  MAX: 100,
  FAIL_ENDING: { gpa: 'e_dropout', hair: 'e_bald', money: 'e_broke', mind: 'e_broken' },

  initial() {
    return { gpa: Stats.START, hair: Stats.START, money: Stats.START, mind: Stats.START };
  },

  apply(stats, fx) {
    const deltas = {};
    for (const k of Object.keys(fx)) {
      const before = stats[k];
      stats[k] = Math.max(Stats.MIN, Math.min(Stats.MAX, before + fx[k]));
      deltas[k] = stats[k] - before;
    }
    return deltas;
  },

  checkFail(stats) {
    for (const k of ['gpa', 'hair', 'money', 'mind']) {
      if (stats[k] <= Stats.MIN) return Stats.FAIL_ENDING[k];
    }
    return null;
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = Stats;