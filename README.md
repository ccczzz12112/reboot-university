# 重开大学 · Reboot University

【LifeHack】Swipe 卡牌生存游戏：左右滑卡片做选择，平衡 **绩点 / 发量 / 钱包 / 心态** 四条命脉，撑过 8 个学期活到毕业。

- 一局 ≤ 5 分钟，打开 10 秒内开始滑卡
- 100 张卡按学期分池 + 连锁事件，12 个结局（含隐藏结局「六边形战士」）
- 结局图鉴 localStorage 持久化，结局卡 Canvas 保存分享
- 手机竖屏优先，纯前端，无账号 / 无后端

## 仓库结构（按分工划分所有权）

```
├── content/        B · 内容：cards.json / endings.json / meta.json（Qoder 出稿，两人筛选打磨）
├── theme/          B · 视觉：卡面、属性条、结算页、图鉴界面、主题风格
├── share/          B · 分享：结局卡 Canvas 版式与文案、图鉴解锁文案
├── engine/         A · 引擎：deck / stats / endings 纯逻辑（无 DOM）
├── app/            A · 壳层：滑动手势判定、动画时序、手机适配、主流程装配
├── tests/          A · 单元测试：引擎逻辑 + 数值平衡
├── docs/
│   ├── DIVISION.md     完整分工、接口契约、验收标准（先读这个）
│   └── schema/         A 提供的 JSON Schema 与填写示例
```

**目录即边界**：A 只改 `engine/ app/ tests/ docs/schema/`，B 只改 `content/ theme/ share/`，互不阻塞、合并零冲突。

## 当前进度

- [x] 仓库分工结构 + 接口契约（docs/DIVISION.md）
- [x] 内容初稿：100 张卡 + 12 结局（content/，待两人筛选打磨）
- [x] JSON Schema 与填写示例（docs/schema/）
- [x] A：引擎 + 手势 + 存档 + 单元测试（第一版可玩，浏览器实测通过）
- [ ] B：主题视觉 + 结局卡 Canvas + 文案打磨
- [ ] 共同：Day1 15:00 互相对玩 1 小时调数值平衡
- [ ] A：Qoder Sites 上线 + 真机回归

## 本地运行

```bash
node server.mjs                      # → http://localhost:8123（内容走 fetch，勿双击 index.html）
node --test tests/engine.test.js     # 9 项单测 + 500 局随机策略平衡模拟
```

操作：拖拽滑卡 / 底部按钮 / 键盘 ←→；顶栏 ↻ 重开、📔 图鉴、🔊 静音。

## 验收标准（上线底线）

1. 评委手机点开链接，无教程 10 秒内开始滑卡，一局 ≤ 5 分钟
2. 任一属性归零必出结局；8 学期通关必结算；图鉴刷新后仍保留
3. 60 张卡 + 8 结局为上线底线，达不到不发帖