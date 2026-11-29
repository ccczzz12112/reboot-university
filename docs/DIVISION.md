# 完整分工与接口契约

> 本项目原按 A（工程）/ B（内容与视觉）两人并行设计，目录即边界。
> Codex 接管后，B 的视觉 / 分享 / 文案与 A 的集成 / 部署均已完成，以下契约描述**当前实现**，作为后续维护依据。

## 模块与现状

| 模块 | 内容 | 落点 | 状态 |
|---|---|---|---|
| 内容 | 100 张卡（含 11 张连锁）、12 结局、学期与属性元数据 | `content/` | ✅ |
| 视觉 | 卡面、属性条、结算页、图鉴、主题变量 | `theme/theme.css` | ✅ |
| 分享 | 750×1050 结局卡 Canvas 版式 | `share/share-card.js` | ✅ |
| 引擎 | 抽卡分池 / 属性结算 / 结局判定 / 存档 / 状态机 | `engine/` | ✅ |
| 壳层 | 滑动手势、动画时序、手机适配、主流程装配 | `app/` | ✅ |
| 测试 | 11 项单测 + 5000 局平衡模拟 | `tests/engine.test.js` | ✅ |
| 部署 | GitHub Pages 自动发布 | `.github/workflows/pages.yml` | ✅ |

## 1. 内容数据（`content/`）

- `cards.json`：100 张卡，Schema 见 `docs/schema/card.schema.json`
- `endings.json`：12 个结局，Schema 见 `docs/schema/ending.schema.json`
- `meta.json`：学期名/提示语、四属性定义、每学期抽卡数、`galleryCopy`、`shareCopy`

字段速查：

- `sem`：1–8 所属学期池；`0` 为通用卡；`chain:true` 为连锁卡（不进随机池，由 `next` 触发）
- `L` / `R`：左/右滑选项。`t` 文案；`fx` 属性增减（整数）；`flag:"club"` 计一次社团履历；`next:"卡id"` 下一张插入连锁卡
- `hidden`：图鉴未解锁时显示 `❓` 而非 `🔒`

### 结局判定（`engine/endings.js`，顺序即优先级）

归零失败（立即，先于一切）：

| 属性 | 结局 id |
|---|---|
| gpa | `e_dropout` |
| hair | `e_bald` |
| money | `e_broke` |
| mind | `e_broken` |

毕业时依次判定：

1. 六边形战士 `e_hexagon`：四项全部 ≥ 70（隐藏 SSR）
2. 保研大佬 `e_baoyan`：`gpa >= 82`
3. 校园股神 `e_rich`：`money >= 78`
4. 快乐废物 `e_happy`：`mind >= 78 && gpa <= 45`
5. 卷王之王 `e_grinder`：`gpa >= 70 && hair <= 35`
6. 社团之星 `e_clubstar`：`flags.club >= 3`
7. 压线毕业生 `e_edge`：`min(all) <= 12`
8. 普通毕业生 `e_normal`：兜底

## 2. 引擎 API

```js
createGame(content, { rng })   // → game 实例；rng 可注入用于测试
game.draw()                    // → 当前卡 {id, who, emoji, text, L, R}
game.resolve('L'|'R')          // → {
                               //     deltas, fail, graduate, semesterChanged,
                               //     ending, next
                               //   }
game.state                     // { stats, semester, cardIndex, flags, over, ending, swipes }
loadGallery() / saveUnlock(id) // engine/storage.js
```

- `stats.apply` 负责钳制 0..100，返回**实际生效**的 deltas
- `resolve` 内先判归零，再推进学期；第 8 学期第 5 张结算后立即判毕业
- 连锁卡通过 `_pending` 队列插入，优先于普通抽卡

## 3. 主题契约（`theme/theme.css`）

`app/` 保证以下 DOM 钩子存在，主题只面向这些类名写样式：

```
.screen-title / .screen-game / .screen-ending / .overlay-gallery
.stat-bar[data-stat=gpa|hair|money|mind] > .stat-track > .stat-fill
.stat-val / .stat-delta.up / .stat-delta.down / .stat-bar.danger
.card-stage.card-stack > .card（.card.dragging / .fly-left / .fly-right / .enter）
.card-who / .card-emoji / .card-text / .preview-icons
.card-foot > .card-foot-emoji / .card-foot-copy
.stamp-left / .stamp-right
.choice-btn.left / .choice-btn.right
.semester-track > .sem-dot(.done/.current) / .sem-count
.ending-card / .rarity-N / .rarity-R / .rarity-SR / .rarity-SSR
.gallery-grid > .gallery-cell(.locked/.unlocked) / .gallery-detail
```

主题变量在 `:root` 定义，JS 只读不写：

`--bg --surface --ink --accent --danger --gpa --hair --money --mind --rarity-n --rarity-r --rarity-sr --rarity-ssr`

卡面高度由 `app/main.js` 的 `fitCard()` 依据 `.card-stage` 实际高度写入 `--card-h`，主题需保证 `.card` 使用该变量（或允许内联 height 生效），以适配 375×667 小屏。

## 4. 分享卡契约（`share/share-card.js`）

```js
window.renderShareCard(canvas, {
  ending,        // endings.json 中的结局对象
  stats,         // { gpa, hair, money, mind }
  meta,          // 整个 meta.json（读取 shareCopy 与属性名/图标/颜色）
  metaLine,      // 结算页那行「卒于…/撑过 8 个学期…」
  unlockedCount, // 已解锁结局数
  totalCount,    // 结局总数
  date           // 展示用日期字符串
})
```

- 固定输出 750×1050，内部自己设置 `canvas.width/height`
- `app/main.js` 的「保存结局卡」按钮负责 `toDataURL` + `<a download>` 导出
- 若 `renderShareCard` 不存在，回退到 `app/main.js` 内置的 `fallbackShareCard`

## 验收标准（已满足）

1. 手机点开链接，无教程 10 秒内开始滑卡，一局 ≤ 5 分钟
2. 任一属性归零必出结局；8 学期通关必结算；图鉴刷新后仍保留
3. 100 张卡 + 12 结局，全部可达；隐藏结局有确定路径
4. 375×667 / 390×844 / 430×932 三档竖屏无横向溢出
5. 明确砍掉：账号、排行榜、多人模式、AI 生成剧情、后端与数据库