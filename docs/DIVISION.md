# 完整分工与接口契约

> 目录即边界：A 只改 `engine/ app/ tests/ docs/schema/`；B 只改 `content/ theme/ share/`。
> 跨边界需求（如 B 需要新的 DOM 钩子）先在群里对齐，再由 A 在 app/ 中补钩子。

## A · 工程主力（我）

| 模块 | 任务 | 落点 |
|---|---|---|
| 引擎 | deck（按学期分池抽卡/连锁插入）、stats（四属性结算/归零判定）、endings（12 结局判定优先级）全部逻辑 | `engine/deck.js` `engine/stats.js` `engine/endings.js` |
| 测试 | 引擎单元测试 + 数值平衡模拟（随机策略跑 1000 局看结局分布） | `tests/` |
| Schema | cards / endings 的 JSON Schema 与填写示例 | `docs/schema/` ✅ 已提供 |
| UI 工程 | 滑动手势判定（拖拽阈值/速度甩出）、动画时序、手机竖屏适配 | `app/` |
| 存档 | 图鉴 localStorage 读写（解锁记录/次数/日期、静音偏好、重开次数） | `engine/storage.js` |
| 部署 | Qoder Sites 上线、真机回归 | — |

## B · 产品与内容（队友）

| 模块 | 任务 | 落点 |
|---|---|---|
| 内容 | 打磨 `content/cards.json`（100 张初稿已生成）与 `endings.json`（12 个初稿），可扩到 100+；改文案只动 JSON，不碰代码 | `content/` |
| UI 视觉 | 卡面视觉、属性条、结算页、图鉴界面、主题风格（CSS 变量契约见下） | `theme/theme.css`（可拆多文件） |
| 分享 | 结局卡 Canvas 版式与文案 | `share/share-card.js` |
| 存档文案 | 图鉴解锁文案（locked/unlocked 提示语） | `content/meta.json` 的 `galleryCopy` 字段（B 可直接加） |
| 传播 | 论坛帖（含 5 步用法 + Qoder 过程）、演示 GIF | 仓库外 |

## 共同

- Day1 15:00 起互相对玩 1 小时调数值平衡（改 `content/cards.json` 的 fx 数值即可，无需动引擎）
- 交叉验收：A 验 B 的视觉在手机上的表现，B 验 A 的手感与结算正确性

---

## 接口契约（两边并行开发的依据）

### 1. 内容数据（B 产出 → A 消费）

- `content/cards.json`：卡片数组，Schema 见 `docs/schema/card.schema.json`
- `content/endings.json`：结局数组，Schema 见 `docs/schema/ending.schema.json`
- `content/meta.json`：学期名/提示语、四属性定义（名称/图标/颜色）、每节抽卡数
- 字段含义速查：
  - `sem`：1–8 所属学期池；`0` 通用卡（任意学期可抽）；`chain:true` 连锁卡（不进随机池，由 `next` 触发）
  - `L` / `R`：左滑 / 右滑选项。`t` 选项文案；`fx` 属性增减（正负整数，建议 ±2..15）；`flag:"club"` 计一次社团履历；`next:"卡id"` 下一张插入该连锁卡
  - 结局判定优先级（A 实现，B 改文案不影响）：归零失败 4 个 → 毕业时依次判 六边形战士(全≥75) → 保研(gpa≥85) → 股神(money≥85) → 快乐废物(mind≥85且gpa≤40) → 卷王(gpa≥70且hair≤35) → 社团之星(club≥3) → 压线(min≤15) → 普通毕业

### 2. 引擎 API（A 实现，B 无需关心内部）

```js
createGame(content)            // → game 实例
game.draw()                    // → 当前卡 {id, who, emoji, text, L, R}
game.resolve('L'|'R')          // → {deltas:{gpa,hair,money,mind}, fail:endingId|null, semesterChanged, graduate:endingId|null}
game.state                     // {stats, semester, cardIndex, flags}
loadGallery() / saveUnlock(id) // engine/storage.js
```

### 3. 主题契约（B 产出 → A 装配）

A 的 `app/` 保证以下 DOM 钩子存在，B 的 `theme/theme.css` 只面向这些类名写样式：

```
.screen-title / .screen-game / .screen-ending / .overlay-gallery
.stat-bar[data-stat=gpa|hair|money|mind] > .stat-fill / .stat-icon
.card-stack > .card（.card.dragging / .card.fly-left / .card.fly-right）
.card-who / .card-emoji / .card-text / .stamp-left / .stamp-right
.choice-btn.left / .choice-btn.right
.semester-track > .sem-dot(.done/.current)
.ending-card / .rarity-N / .rarity-R / .rarity-SR / .rarity-SSR
.gallery-grid > .gallery-cell(.locked/.unlocked)
```

主题色由 B 在 `:root` 定义 CSS 变量，A 的 JS 只读不写：
`--bg --surface --ink --accent --danger --gpa --hair --money --mind --rarity-n --rarity-r --rarity-sr --rarity-ssr`

### 4. 分享卡契约（B 实现，A 调用）

```js
// share/share-card.js 暴露全局函数：
renderShareCard(canvas, { ending, stats, semester, unlockedCount, totalCount, date })
// A 负责在结算页放 <canvas> 与「保存结局卡」按钮，点击时调用并导出 PNG
```

---

## 验收标准（发帖底线）

1. 评委手机点开链接，无教程 10 秒内开始滑卡，一局 ≤ 5 分钟
2. 任一属性归零必出结局；8 学期通关必结算；图鉴刷新后仍保留
3. 60 张卡 + 8 结局为上线底线，达不到不发帖
4. 明确砍掉：账号、排行榜、多人模式、AI 生成剧情、后端与数据库