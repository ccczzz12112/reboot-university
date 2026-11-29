/* A · 毕业结局判定（优先级即契约顺序） */
'use strict';

const Endings = {
  evaluateGraduation(stats, flags) {
    const vals = [stats.gpa, stats.hair, stats.money, stats.mind];
    const min = Math.min(...vals);
    if (vals.every(v => v >= 70)) return 'e_hexagon';
    if (stats.gpa >= 82) return 'e_baoyan';
    if (stats.money >= 78) return 'e_rich';
    if (stats.mind >= 78 && stats.gpa <= 45) return 'e_happy';
    if (stats.gpa >= 70 && stats.hair <= 35) return 'e_grinder';
    if ((flags.club || 0) >= 3) return 'e_clubstar';
    if (min <= 12) return 'e_edge';
    return 'e_normal';
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = Endings;