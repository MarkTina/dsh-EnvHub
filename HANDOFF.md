# HANDOFF.md — dsh-EnvHub 连续性记录

> 新会话冷启动先读本文件。每次项目内容更新后，同步维护「当前现状与限制 / 待处理事项 / 决策记录」中相关部分。

## 项目心智模型

一个 DSH（DeepSeek Harness）Web 插件：读取本机 **进程 / 用户级（HKCU）/ 系统级（HKLM）** 环境变量并在面板展示，同时维护分组 / 标签 / 备注 / 置顶等「关系」。
核心边界：**真实环境变量始终由宿主机持有**，插件只在本地磁盘（`<DSH_PROFILE_DIR>/dsh-envhub/state.json`）保存关系，不复制、不上传变量值。
Host 半侧（`index.js`）提供 `/envhub/api` 路由与信任栅栏；Client 半侧（`client.js`）提供侧栏入口 + 列表/看板面板。

## 设计原则

- **关系与真实值分离**：关系存本地 JSON，变量本身留在宿主机；默认不上传、不外发。
- **安全默认**：值默认打码；名称含敏感词自动标记；写操作只在用户面板进行。
- **Agent 只读**：仅向 Agent 提供 `envhub_catalog` / `envhub_keys` 两个只读工具，**绝不返回值**。
- **写前备份**：改真实变量前自动备份旧值，写后广播 `WM_SETTINGCHANGE`。

## 当前现状与限制

- 版本 `1.3.1`；纯 JavaScript 本地 bundle，无需构建。
- Windows：三来源读取 + 写入；写入系统级（HKLM）需管理员权限。
- 非 Windows：只读解析系统 / shell 配置文件。macOS 额外用**干净环境**执行登录 shell（`zsh -ilc 'env -0'`，4s 超时、失败降级）读取实际生效环境，并解析 `launchctl print gui/<uid>` 的 environment；以登录 shell 环境替代 `process.env` 快照作为「进程」来源，静态配置只给实际生效的键补来源，刷新（`force`）可反映配置增删改。Linux 解析 `/etc/environment`、`/etc/profile(.d)`、`~/.profile`、`~/.bash_profile`、`~/.bashrc`。写操作仍仅支持 Windows。
- Windows 下修改环境变量后当前 DSH 进程的 `process.env` 不即时变化，需重启 DSH 或新开终端（设计边界，见 D-005）；macOS 不再依赖该快照，点刷新即可看到 shell 配置的增删改（DSH 进程内注入变量除外）。
- **读取显示层口径（1.3.2）**：`buildItems` 统一为「权威存储值优先，`process.env` 进程快照只作补充」——注册表 / 配置里存在的键以它为准，快照仅补注册表 / 配置里没有的键。修复「编辑值后列表仍显示启动旧值 / 刷新读不到新值」（Windows 主路径、macOS 降级路径同类）。展开型变量（`Path`/`TEMP`）显示存储原始值而非展开结果（取舍，见 CHANGELOG）。
- `client.js` 已加 IIFE 隔离（1.3.0），顶层不再暴露 `build()`；仍建议后续把巨型单组件拆分为多个受闭包保护的子组件。
- 客户端渲染已做索引/`useMemo`/debounce 优化，但尚未拆分 `EnvManagerPanel` 大组件与 `React.memo` 子组件（待后续）。
- 变量值经本地同源路由传输，由 `connection.requestRejection` 信任栅栏保护，勿在不可信环境暴露该 Web 服务。

## 演进方向

- 待用户补充（当前无成文里程碑）。

## 待处理事项

1. ~~为 `client.js` 增加 IIFE 隔离~~（1.3.0 已完成）。
2. 补全 `DESIGN.md` 的视觉规范与风格定位（本次仅落可确认的交互 / 安全红线）。
3. 变量行已抽出 `VarRowView` + `React.memo`；看板卡片 `renderKCard` 仍内联，可按需再抽。
4. 「体检视图」已实现（空值/超长/重复/疑似明文，只读，不纳入无引用检测）；macOS 读取已在代码与单测层落地（1.3.1），**尚未在 macOS 实机验证**（当前开发机为 Windows）。
5. macOS 验证清单：`~/.zshrc` 新增/修改/删除 export → 面板刷新后列表变化；`launchctl setenv` 与 `unsetenv` → 刷新后出现/消失；zsh 配置执行超时 → 自动降级静态解析且面板显示降级提示。
6. 待用户补充：后续功能优先级与演进方向。

### UI 走查后续（2026-11-09，P0 已落码 / P1-P2 待做）

- **P0 已落码（未实机验证，仅 npm run check / test / prettier / eslint 通过）**：① 删除/覆盖改为自定义 overlay 确认框（旧值打码可展开、受保护红字、明示可备份恢复），移除变量删改的 window.confirm；② 行内名称点击复制 Key、值悬停复制 Key+值（打码时阻止并提示先显示值），⋯菜单瘦身两项；③ 导出回执改「已导出 N 项 · 文件名」，复制 toast 分 Key/Key+值，批量带值复制前轻量确认；④ 已有数据刷新不清空列表（按钮 spinning）；⑤ `note` 备注在列表行/看板卡片/体检行展示（截断+title）；⑥ 工具栏重排为两行（首行标题+搜索，二级行视图/排序/显示值/刷新/⋯更多/新建），导出/导入/备份收进「⋯更多」溢出菜单。
- **P1 待做**：筛选区可折叠并跨会话记住；体检行「定位/批量选中」出口；看板卡片补值（打码）；变更横幅可点击定位；分组/标签删除也改自定义确认框（现仍 window.confirm）。
- **P2 待做**：对话框焦点陷阱 + aria-pressed/aria-current；`moveGroupTag` 管理行硬编码中文"项"改走 tt()；导入 dry-run 结构化对比；`renderKCard` 抽 React.memo。
- **A/B 档验证缺口**：以上均为 C 档静态检查，需完全退出并重启 DSH 后打开面板逐条点验（详见 CHANGELOG 或本次交付三表）。

## 决策记录

### DR-20261111-01：buildItems 合并改为「权威存储值优先，进程快照只作补充」

- **背景**：Windows 面板编辑一个 `process.env` 里已存在的变量（如 `TEMP`/`ComSpec`）保存后列表仍显示启动旧值，点刷新也一样——因为 `buildItems` 让 `process.env` 启动快照以「进程」来源且值优先级最高，无条件覆盖注册表新值。macOS 登录 shell 降级（shellEnv=null）走同分支，删除的变量会按快照残留加回。这是**读取显示层**优先级错误，与 D-005（运行进程 `process.env` 不变）不同。
- **决策**：`add()` 的 process 分支改为「仅当该键还没有 user/machine（注册表/配置）来源时才用 process 值」；注册表/配置存在的键以它为准。Windows 与 macOS 统一口径。
- **原因**：面板允许原地编辑值，显示的必须是用户改的那个存储值，否则改完看不到；进程快照只应补注册表/配置里没有的键。
- **影响**：编辑值 / 刷新两条链路都能看到最新的注册表/配置值；展开型变量（`Path`/`TEMP`）改显示存储原始值（取舍）。不改当前 DSH 进程 `process.env` 不变的客观事实。
- **日期**：11-11

### DR-20261109-01：macOS 以登录 shell 实际环境替代 process.env 快照

- **背景**：macOS 默认 zsh，用户把 export 写在 `~/.zshrc` 等文件；旧实现只读 `~/.profile`，且 `buildItems` 让 `process.env` 启动快照覆盖文件值，点刷新还命中 10s 缓存，导致增删改全部读不到。
- **决策**：macOS 读取 `~/.zshenv` / `~/.zprofile` / `~/.profile` / `~/.zshrc` / `.bash_profile` / `.bashrc` 与 `/etc/*` 配置；再用干净环境（Node 替换 env、等价 `env -i`，预置 HOME/USER/PATH/TMPDIR/LANG/TERM）跑登录 shell（优先 `os.userInfo().shell`，macOS 上 `/bin/zsh` 先于 `SHELL`；命令带 NUL 哨兵、stdin 关闭；4s 超时、失败降级）取实际生效环境作为「进程」来源，不再合并 `process.env` 快照；另读 `launchctl print gui/<uid>`；`list` 支持 `force`，面板刷新传 `force:true`；降级时面板提示。
- **原因**：干净环境是关键——继承 DSH 进程会带回启动快照里的旧值 / 已删除变量，刷新永远看不到删除。
- **影响**：macOS 刷新可反映 shell 配置增删改；登录 shell 执行失败时退回静态解析 + 快照（删除可能残留）；每次刷新多一次 shell spawn（≤4s）。
- **日期**：11-09

### DR-20261102-01：Host 保留双强依赖 inject

- **背景**：1.2.3 去掉顶层 inject 导致路由未注册（404/405）；1.2.5 单依赖 `webServer` 导致信任栅栏用未绑定 connection 实例（403）。
- **决策**：`export const inject = ['webServer','connection']`，`apply` 时捕获注入实例用于 `requestRejection`；`tools`/`systemPrompt` 仍走 `ctx.get` 惰性获取。
- **原因**：路由 + 信任栅栏必须用注入实例才能可靠工作；去掉依赖的「稳加载」尝试连续两次回归。
- **影响**：Host 加载方式锁定为 1.2.2 已知可用形态（见 D-001 / D-002）。
- **日期**：11-02（记录自 VETO-LIST.md）

### DR-20261102-02：Client 幂等注册

- **背景**：cordis-loader 启动竞态下同一插件 `apply` 可能执行两次（两个 fiber / 两次物化），旧代码每次无条件注册 locale / 侧栏座位 / 快捷键，第二次必然冲突。
- **决策**：座位先查 `slots.entries()` 是否已有 `envhub`；locale / 快捷键遇重复静默跳过；用挂 `window` 的模块级单例 + 引用计数保证只安装一次。
- **原因**：根因是框架竞态，无法靠「找原因」消除，只能用幂等兜住（见 D-004）。
- **影响**：三类 duplicate 报错消除，卸载统一 dispose。
- **日期**：11-02（记录自 VETO-LIST.md）

### DR-20261102-03：只用官方 plugin_manager 装卸

- **背景**：尝试改 home 层 patch / 手改 profile 绕过安装问题被用户否定。
- **决策**：插件安装/启用只用官方 `plugin_manager`；`dsh.profile.bundles` 是「启用」的唯一权威。
- **原因**：link 投影在 pnpm 重排瞬时窗口可能读不到，手改易引入不一致（见 D-003）。
- **影响**：安装流程稳定可复现。
- **日期**：11-02（记录自 VETO-LIST.md）

### DR-20261102-04：来源筛选改多选 chip（OR 语义）

- **背景**：来源筛选原为单选下拉，语义不贴合整体清查场景。
- **决策**：多选 chip（全部 / 进程 / 用户级 / 系统级，带数量与色点），语义为「命中任一（OR）」，全局作用于列表 / 看板 / 全选 / 批量复制 / 导出。
- **原因**：便于按多来源整体清查（见 D-007）。
- **影响**：筛选组件、列表、看板联动口径统一。
- **日期**：11-02（记录自 VETO-LIST.md）

### DR-20261105-01：批量导入改为单脚本批量写

- **背景**：旧实现对每个变量逐个 `doSetVar`，每条都 force 读注册表 + 起一个 PowerShell 进程 + 单独广播，导入 N 条约 2N 次 spawn。
- **决策**：一次读取快照备份 → 单个 `BATCH_WRITE_SCRIPT` 批量 `SetValue` → 只广播一次 `WM_SETTINGCHANGE`；备份 prune 合并为一次。
- **原因**：与真实性能问题相关；语义不变（仍写前备份、失败逐条报告）。
- **影响**：导入写值显著加速；失败仍按变量逐条返回 code/message。

### DR-20261105-02：敏感名按词元匹配

- **背景**：旧正则 `(KEY|TOKEN|...|AUTH|PWD|...)` 会误伤 `AUTHOR/AUTHORITY`、任意含 PWD 的串。
- **决策**：按分隔符切词元做精确词匹配 + 对足够长的关键词（PASSWORD/SECRET/TOKEN/APIKEY 等）做子串匹配；支持 `DSH_ENVHUB_SENSITIVE_WHITELIST`。
- **影响**：`AGENT_X_API_KEY` 仍敏感；`AUTHOR/MONKEY` 不再误判。

### DR-20261102-05：界面显示名改回中文

- **背景**：曾以 `dsh-EnvHub` 作为界面标题。
- **决策**：界面显示名改回中文「环境变量管理器」；`dsh-EnvHub` 仅作仓库 / 包名。
- **原因**：中文标题更贴合目标用户。
- **影响**：仅界面文案，包名不变。
- **日期**：1.2.0 版本（记录自 CHANGELOG）

<!-- fresh-meta
last-updated: 2026-11-11
trigger-reason: 1.3.2 修复编辑值/刷新显示旧值（buildItems 进程快照覆盖注册表值）
updated-by: lead
next-review: 当核心架构或目标变化时
-->
