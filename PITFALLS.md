# PITFALLS.md — dsh-EnvHub 错误谨记清单

> **用途**：记录踩过的坑、事故与根因，以及可复用的规避方法。**动手前先扫对应章节**。
> **与 VETO-LIST.md 分工**：本文件记「我 / 环境犯的错」，`VETO-LIST.md` 记「用户否定的方案」。
> **维护**：每次事故或根因定位后追加；按主题分章，只追加不改写。
> 来源：`CHANGELOG.md` 1.0.1 / 1.0.2 / 1.2.4~1.2.6 与 `VETO-LIST.md` D-005 / D-006（均为可确认记录）。

## 一、加载与注册

### 1. 三类注册冲突报错（locale / shortcut / slot duplicate）

- **症状**：浏览器控制台反复出现
  - `locale namespace "dsh-envhub" already has locale "zh"`
  - `Duplicate shortcut command: envhub.open`
  - `keyed slot "main" already has an entry for key "envhub"` / `list slot "sidebar.panellist" already has an entry with id "envhub"`
- **根因**：`cordis-loader` 启动竞态下同一插件条目 `apply` 可能执行两次（实测两个 fiber、甚至两次物化模块），旧代码每次无条件注册 locale / 侧栏座位 / 快捷键，第二次必然与第一次冲突。
- **规避**：客户端入口恢复硬依赖 `inject: ['slots','locale','shortcuts']`；注册幂等（座位先查 `slots.entries()`，locale / 快捷键遇重复静默跳过）；`window` 模块级单例 + 引用计数保证只安装一次（见 D-004）。
- **验证**：完全退出 DSH 重启后，控制台无上述三类报错。

### 2. 路由缺失（404/405）与信任栅栏 403

- **症状**：前端读取 `/envhub/api` 报 `HTTP 404/405`（路由未注册）或 `HTTP 403`（信任栅栏拒绝）。
- **根因**：去掉顶层 `inject` 改 `ctx.inject(...)` 延迟挂载 → 路由在初始化阶段未可靠注册；`connection` 用 `ctx.get` 惰性获取拿到未绑定实例 → `requestRejection` 一律拒绝。
- **规避**：`export const inject = ['webServer','connection']`，在 `apply` 捕获注入实例用于 `requestRejection`（见 D-001 / D-002）。
- **验证**：GET/POST `/envhub/api` 正常返回，无 403/405。

## 二、UI 渲染

### 1. 弹窗打开即白屏

- **症状**：单变量「编辑组织信息」弹窗打开即整页白屏。
- **根因**：弹窗标题误用 `draft.item`（应为 `dialog.item`），导致 `undefined.name` 抛错；修改变量值 / 删除变量弹窗同类误用。
- **规避**：弹窗数据源统一用 `dialog.item`；弹窗渲染增加兜底，异常时显示错误提示而非整页白屏。
- **验证**：打开各类弹窗不白屏，异常有提示。

### 2. 变量列表无法滚动

- **症状**：卡片被 flex 压缩裁切，变量列表无法滚动。
- **根因**：列表容器 flex 收缩 / 滚动设置不当。
- **规避**：修正列表容器的 flex 收缩与滚动设置（详见 1.0.1）。
- **验证**：变量较多时列表可正常滚动，卡片不被裁切。

## 三、环境与平台

### 1. 修改环境变量后当前进程不生效

- **症状**：面板修改后当前 DSH 进程的 `process.env` 不变化。
- **根因**：`process.env` 是进程启动时快照，写注册表不回灌当前进程。
- **规避**：属设计边界而非 bug；提示用户重启 DSH 或新开终端才生效（见 D-005）。
- **验证**：重启 DSH 后新值可见。

### 1b. 面板编辑值后列表仍显示旧值 / 刷新读不到新值（1.3.2 修复）

- **症状**：Windows 面板里编辑一个「`process.env` 里已存在」的变量（如 `TEMP`/`ComSpec`）保存后，列表仍显示启动时的旧值；点刷新也一样。macOS 登录 shell 降级时，从配置文件删除的变量刷新后仍残留。
- **根因**：`buildItems` 把 `process.env` 启动快照当「进程」来源且值优先级最高，Windows 无登录 shell 环境时**无条件覆盖**刚写入注册表的新值；编辑链路（写后 `load()`）与刷新链路（`force` 重读）最后都被快照盖回。**读取显示层**问题，非 D-005 的运行进程边界。
- **规避**：合并口径改为「权威存储值优先，进程快照只作补充」——注册表 / 配置存在的键以它为准，`process.env` 仅补注册表 / 配置里没有的键。展开型变量显示存储原始值（取舍，见 CHANGELOG）。
- **验证**：`npm test` 含「编辑 process.env 已存在变量后显示注册表新值」回归用例；实机：重启 DSH → 编辑 `ComSpec`/`TEMP` 为新值 → 保存后列表即新值，刷新仍新值。（面板点击为 A 档，待重启后补验）


### 2. 崩溃后误点 sanitizeProfile 导致配置还原

- **症状**：插件崩溃后，点崩溃对话框第 3 个按钮，所有插件配置被还原。
- **根因**：该按钮触发 `sanitizeProfile`，会重置 profile。
- **规避**：崩溃恢复正解是 home 层写 `disabled: true` 后点「重启」，不要点第 3 个按钮（见 D-006）。
- **验证**：崩溃恢复后原有插件配置保留。

### 3. macOS 点刷新读不到最新环境变量（1.3.1 修复）

- **症状**：macOS 上在 `~/.zshrc` / `~/.zprofile` 增删改 `export`，或 `launchctl setenv` 后，面板点刷新仍显示旧值 / 已删除变量不消失。
- **根因**：三处叠加：
  1. `readUnixEnv` 只解析 `/etc/environment` 与 `~/.profile`，macOS 默认 zsh 的配置文件完全没读；
  2. `buildItems` 让 `process.env` 启动快照优先，覆盖刚读到的新值，并让已删除变量残留；
  3. `list` 走 10s TTL 缓存，刷新也可能命中旧缓存。
- **规避**：macOS 解析 zsh/bash 配置文件 + `/etc/*`；用**干净环境**执行登录 shell（预置 HOME/USER/PATH/TMPDIR/LANG/TERM，`zsh -ilc`，4s 超时降级）取实际生效环境作为进程来源；命令带 NUL 哨兵隔离 `.zshrc` 输出、立即关闭 stdin 防止 `read` 阻塞；读 `launchctl print gui/<uid>`；刷新传 `force:true` 绕缓存。**不要**用继承 `process.env` 的子 shell 取环境——它会把快照旧值带回来。降级时面板会显示提示。
- **验证**：`~/.zshrc` 加 `export ZZ_TEST=1` → 刷新出现；改成 2 → 刷新变 2；删掉 → 刷新消失（实机验证待补）。

## 四、环境与平台（待补）

- 待用户按实际踩坑补充。

## 五、代码治理（1.3.0）

### 1. 批量替换 `d.i` → `dialog.i` 误伤标识符

- **症状**：`client.js` 中 `ungrouped.items` 变成 `ungroupedialog.items`（`tagBuckets` 内 `untagged` 同理），一旦被调用即 `ReferenceError`。
- **根因**：1.0.2 修复弹窗白屏时把 `d.item`→`dialog.item` 做文本替换，误伤了 `ungrouped.items` / `untagged.items`。
- **规避**：批量替换用带词边界的正则；替换后全局搜索被替换词的常见子串；死代码及时删除（本次已删 `groupBuckets`/`tagBuckets`）。

### 2. 去掉列表 JS 高度计算会回归「列表无法滚动」

- **症状**：移除 `scrollH` 的 `getBoundingClientRect` 计算后，部分宿主布局下列表不再滚动（PITFALLS 二.2 复发）。
- **根因**：`.em-root` 的父容器高度不稳定，纯 flex 不足以约束 `overflow:auto`。
- **规避**：1.3.0 保留高度计算，仅把双 `setTimeout` 改为 `requestAnimationFrame` + resize 合帧；若未来改纯 CSS，需真实运行验证。
