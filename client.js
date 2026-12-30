/**
 * dsh-envhub — Client half (Web UI).
 *
 * 渲染两处：左侧栏全局图标（sidebar.panellist，id=envhub）与中央面板
 * （main，key=envhub）。真实环境变量由 Host 路由 /envhub/api 提供；
 * 本文件只负责展示、组织关系（分组/标签/备注）、复制与导出/导入的交互。
 *
 * 原则：不 require 任何 Harness Client 包、不写宿主 DOM；只用主题词元
 * --dsw-alias-* 着色，控件自绘以贴近宿主。
 */

(function () {
  'use strict';

  window.__ModuleLoader__.load({
    id: 'dsh-envhub',
    factory(require) {
      'use strict';
      try {
        return build(require);
      } catch (error) {
        try {
          console.error('[envhub] factory failed, plugin disabled:', error && (error.stack || error.message));
        } catch (ignored) {
          /* ignore */
        }
        return { apply: function noop() {} };
      }
    },
  });

  function build(require) {
    var React = require('react');
    var h = React.createElement;
    var useState = React.useState;
    var useEffect = React.useEffect;
    var useMemo = React.useMemo;
    var useRef = React.useRef;
    var useCallback = React.useCallback;
    var useLayoutEffect = React.useLayoutEffect || useEffect;

    var NS = 'dsh-envhub';
    var API = 'envhub/api';

    /* ------------------------------------------------------------------ */
    /* 文案                                                                */
    /* ------------------------------------------------------------------ */
    var ZH = {
      nav: '环境变量管理器',
      'panel.title': '环境变量管理器',
      'panel.subtitle': '共 {count} 个变量 · {groups} 个组 · {tags} 个标签 · {profiles} 个配置单',
      'panel.profileSubtitle': '共 {profiles} 个配置单',
      'toolbar.search': '搜索配置单、标签、变量名…',
      'toolbar.source': '来源',
      'toolbar.allSources': '全部来源',
      'toolbar.showValues': '显示值',
      'toolbar.hideValues': '隐藏值',
      'toolbar.refresh': '刷新',
      'toolbar.new': '新建变量',
      'toolbar.export': '导出',
      'toolbar.import': '导入',
      'toolbar.backups': '备份',
      'toolbar.backupsFull': '备份与恢复',
      'toolbar.more': '更多',
      'view.vars': '变量',
      'view.groups': '分组',
      'view.tags': '标签',
      'view.detail': '详细',
      'view.board': '看板',
      'view.health': '体检',
      'view.profiles': '配置单',
      'profiles.title': '配置单',
      'profiles.empty': '还没有配置单',
      'profiles.emptyDesc': '新建一份配置单，或从已有分组快速生成。',
      'profiles.emptyNoResults': '没有匹配「{q}」的配置单',
      'profiles.emptyNoResultsDesc': '检查拼写，或尝试标签、变量名关键词。',
      'profiles.emptyProfileVars': '此配置单暂无变量',
      'profiles.emptyDetail': '此配置单还没有子组',
      'profiles.emptyDetailDesc': '新建子组或从已有变量中添加引用，不会改动本机变量。',
      'profiles.emptyEditorVars': '尚未添加变量',
      'profiles.emptyAddAllDone': '所有变量均已添加',
      'profiles.emptyAddNone': '暂无可添加的变量',
      'profiles.emptyCardVars': '暂无变量',
      'profiles.emptyMoveSource': '此子组没有可移动的变量',
      'profiles.emptyTargetOpt': '（暂无配置单）',
      'profiles.clearSearch': '清除搜索',
      'profiles.new': '新建配置单',
      'profiles.edit': '编辑配置单',
      'profiles.delete': '删除配置单',
      'profiles.deleteConfirm': '删除配置单「{name}」？只是删除引用清单，本机环境变量本身不会被删除。',
      'profiles.name': '名称',
      'profiles.tags': '标签（逗号分隔，便于检索）',
      'profiles.purpose': '用途说明（给 Agent 看）',
      'profiles.prompt': '绑定提示词（留空自动生成）',
      'profiles.vars': '变量清单',
      'profiles.varName': '变量名',
      'profiles.varPurpose': '用途',
      'profiles.subgroup': '子组',
      'profiles.ungroup': '解散子组',
      'profiles.newSubgroup': '新建子组',
      'profiles.flat': '平铺',
      'profiles.board': '看板',
      'profiles.open': '打开维护',
      'profiles.editInfo': '编辑信息',
      'profiles.editSubgroup': '编辑子组',
      'profiles.viewSubgroup': '查看子组',
      'profiles.modeView': '查看',
      'profiles.modeEdit': '编辑',
      'profiles.showAllVals': '显示全部值',
      'profiles.hideAllVals': '隐藏全部值',
      'profiles.moveSubgroup': '移至其他配置单',
      'profiles.moveTarget': '目标配置单',
      'profiles.moveTargetSg': '目标子组名（留空则未分组）',
      'profiles.moveConfirm': '确认移动',
      'profiles.moveNoTarget': '没有其他配置单可移动，请先新建一个配置单。',
      'profiles.moveHint': '仅移动配置单内的引用清单，不会改动本机环境变量；目标配置单已有同名变量时会保留原有定义。',
      'profiles.moved': '已将子组「{sg}」移至「{target}」（{count} 项）',
      'profiles.moveSkipped': '已移动 {count} 项，跳过 {skipped} 个目标已存在的同名变量',
      'profiles.moreVars': '还有 {count} 项',
      'profiles.colName': '变量名',
      'profiles.colPurpose': '用途',
      'profiles.colReq': '必填',
      'profiles.colNewValue': '新值（可选，写入本机）',
      'profiles.curVal': '当前值',
      'profiles.kanban': '配置单看板',
      'profiles.back': '返回看板',
      'profiles.saveHint': '先点「保存」再复制，复制用的是已保存的清单。',
      'profiles.required': '必填',
      'profiles.optional': '可选',
      'profiles.valueHint': '值（可选，填了会写入本机环境变量；不保存到插件库）',
      'profiles.addVar': '添加变量',
      'profiles.addExisting': '从已有变量添加…',
      'profiles.removeVar': '移除',
      'profiles.save': '保存',
      'profiles.cancel': '取消',
      'profiles.copyAgent': '复制给 Agent',
      'profiles.copyEnv': '复制 .env',
      'profiles.inject': '注入本机',
      'profiles.injected': '已注入本机 {count} 个变量',
      'profiles.missing': '{count} 个未注入',
      'profiles.present': '已注入',
      'profiles.absent': '未注入',
      'profiles.fromGroups': '由分组生成配置单',
      'profiles.groupsGenerated': '已由分组生成 {count} 份配置单',
      'profiles.copiedAgent': '已复制配置单「{name}」给 Agent',
      'profiles.nlPlaceholder': '一句话描述你需要的配置，如：给我一套 Supabase 开发的，需要数据库地址和服务端密钥',
      'profiles.nlDraft': '生成草案',
      'quickadd.title': '快速添加变量',
      'quickadd.hint': '粘贴多行 KEY=value（.env 内容也可以），写入本机用户级环境变量，写前自动备份。',
      'quickadd.placeholder': 'OPENAI_API_KEY=sk-...\nDATABASE_URL=postgres://...',
      'quickadd.target': '加入配置单',
      'quickadd.none': '（不加入）',
      'quickadd.apply': '写入本机',
      'quickadd.done': '已写入 {count} 个变量',
      'quickadd.invalid': '有 {count} 行无法识别，已跳过',
      'quickadd.empty': '没有可写入的行',
      'quickadd.previewEmpty': '粘贴 KEY=value 后在此预览变量名',
      'quickadd.previewInvalid': '没有可识别的 KEY=value 行',
      'health.title': '体检摘要',
      'health.all': '全部',
      'health.empty': '空值',
      'health.long': '超长',
      'health.dup': '重复值',
      'health.sensitive': '疑似明文',
      'health.none': '未发现明显问题',
      'health.thresholdHint': '超长阈值 {n} 字符',
      'health.dupDetail': '重复 {count} 个同值',
      'view.dimGroup': '按分组',
      'view.dimTag': '按标签',
      'sort.label': '排序',
      'sort.name': '名称',
      'sort.source': '来源',
      'sort.group': '分组',
      'change.banner': '本次刷新：新增 {added} · 更新 {updated} · 移除 {removed}',
      'change.added': '新增',
      'change.updated': '更新',
      'board.hint': '看板按当前筛选结果展示；点击卡片翻面查看全部变量，正反面按钮可打开详情或编辑。',
      'board.copyKey': '复制本列 Key',
      'board.copyKV': '复制本列 Key 和 Value',
      'board.select': '选择本列',
      'board.unselect': '取消本列',
      'view.group': '按组',
      'view.tag': '按标签',
      'view.all': '全部',
      'src.process': '进程',
      'src.user': '用户级',
      'src.machine': '系统级',
      'group.ungrouped': '未分组',
      'group.untagged': '无标签',
      'card.count': '{count} 项',
      'card.copyGroup': '复制本组',
      'card.copyTag': '复制本标签',
      'card.addGroup': '新建组',
      'card.renameGroup': '重命名组',
      'card.detail': '详情',
      'card.edit': '编辑',
      'card.flip': '翻面',
      'card.unflip': '翻回正面',
      'card.allVars': '全部变量',
      'card.moreVars': '还有 {count} 个…',
      'card.sensitiveCount': '疑似敏感 {count}',
      'card.emptyCount': '空值 {count}',
      'profiles.holoView': '全息卡片',
      'holo.finish': '镭射样式',
      'holo.pearl': '珍珠白',
      'holo.chrome': '镜面银',
      'holo.prism': '棱镜蓝',
      'holo.rainbow': '彩虹暗',
      'holo.sparkle': '星尘闪',
      'holo.etched': '蚀刻黑',
      'cover.section': '配置单封面 · 主题样式',
      'cover.hint': '保留书页 UI，同时支持切换玻璃质感文件夹；可全局设默认封面，也可点击单个文件夹上的「换封面」使用内置底图或本地图片。',
      'cover.themeBook': '书页',
      'cover.themeGlass': '玻璃文件夹',
      'cover.presetLabel': '默认文件夹底图',
      'cover.presetHint': '自动配色会按配置单名称稳定分配 23 套彩色磨砂底图；也可以固定为任意一套预设（含素霜白）。',
      'cover.auto': '自动配色',
      'cover.autoSub': '每卡不同色',
      'cover.followDefault': '跟随默认',
      'cover.frost': '素霜白',
      'cover.lapis': '青金石蓝',
      'cover.aurora': '极光虹彩',
      'cover.sunset': '落日橙粉',
      'cover.lavender': '暮雾紫',
      'cover.meadow': '薄荷青柠',
      'cover.ocean': '深海湛蓝',
      'cover.rose': '蔷薇石英',
      'cover.amber': '琥珀暖阳',
      'cover.sage': '苔绿灰',
      'cover.ink': '曜石银',
      'cover.prism': '棱镜碎彩',
      'cover.celadon': '天青汝窑',
      'cover.peach': '蜜桃乌龙',
      'cover.jade': '翡翠碧落',
      'cover.porcelain': '青花瓷白',
      'cover.sakura': '樱花落雪',
      'cover.twilight': '蓝调时刻',
      'cover.matcha': '宇治抹茶',
      'cover.citrus': '西柚气泡',
      'cover.cyber': '霓虹电蓝',
      'cover.opal': '贝母欧泊',
      'cover.glacier': '冰川极昼',
      'cover.copper': '赤铜流金',
      'cover.change': '换封面',
      'cover.pickerTitle': '选择文件夹封面 · {name}',
      'cover.pickerHint': '垫在文件夹内部，透过磨砂玻璃口袋呈现柔光层次。',
      'cover.upload': '上传本地图片',
      'cover.uploadHint': '支持 JPG / PNG / WebP，本地缩放压缩后仅保存在当前浏览器。',
      'cover.uploadBadType': '请选择图片文件（PNG / JPG / WebP）。',
      'cover.uploadFail': '图片读取或压缩失败，请换一张再试。',
      'cover.quotaFail': '本地存储空间不足，无法保存该图片；请换用较小图片或清理其他自定义封面。',
      'cover.customActive': '当前使用自定义图片',
      'cover.clearCustom': '恢复默认',
      'cover.done': '完成',
      'cover.savedPill': '已自动保存',
      'cover.savedToast': '封面配置已保存',
      'cover.storageFail': '浏览器本地存储写入失败，已尝试写入配置文件。',
      'cover.resetAll': '应用默认到全部卡片（清除 {count} 张自定义封面）',
      'cover.resetAllDone': '已清除所有自定义封面并应用默认底图',
      'view.config': '配置',
      'config.title': '卡片外观与光效配置',
      'config.subtitle': '配置单封面（书页 / 玻璃文件夹）、子组卡片（镭射）与卡片弹窗（分层波形光）独立配置，更改即时生效并自动保存。',
      'config.subgroupSection': '子组卡片 · 镭射效果',
      'config.subgroupHint': '控制配置单详情页中的子组卡片，可开关镭射效果并切换 6 套质感预设。',
      'config.effectPlain': '普通卡片',
      'config.effectHolo': '镭射卡片',
      'config.dialogWaveSection': '卡片弹窗 · 分层波形光',
      'config.dialogWaveHint': '仅控制点击卡片弹出的详情/编辑弹窗；不影响子组卡片本身的镭射效果。',
      'config.waveOn': '开启',
      'config.waveOff': '关闭',
      'config.holoSection': '镭射样式',
      'config.holoHint': '仅应用于子组看板卡片（6 套质感预设）。',
      'config.waveSection': '波形光色板',
      'config.waveHint': '自动模式按当前主题匹配：深色 Aurora / 浅色 Spark；手动选择即时交叉渐变。',
      'config.paletteAuto': '自动适配',
      'config.waveParams': '波形光参数',
      'config.reset': '重置',
      'config.preview': '实时预览',
      'config.previewCover': '配置单封面',
      'config.previewCard': '子组卡片',
      'config.previewModal': '弹窗效果',
      'config.previewHint': '调节滑块或切换色板时，弹窗预览将从右上角常亮；悬停可查看指针跟随光效。',
      'config.previewDialog': '打开真实弹窗',
      'config.fallbackHint': '当前浏览器不支持 WebGL2 或已禁用，弹窗波形光将自动降级为纯色静态底。',
      /* 动效配置（zh） */
      'motion.openTuner': '动效调参面板',
      'motion.openTunerHint': '浮层实时调节菜单、弹窗、预览、折叠、列表、提示与切换曲线，修改即时生效并可复制令牌。',
      'motion.tunerTitle': '动效调参',
      'motion.replay': '重播',
      'motion.reset': '重置',
      'motion.copy': '复制令牌',
      'motion.copied': '已复制 EM_MOTION 令牌',
      'motion.copyFail': '复制失败，请手动查看控制台',
      'motion.peak': '峰值',
      'motion.noOvershoot': '无回弹',
      'motion.tab.menu': '菜单',
      'motion.tab.panel': '面板',
      'motion.tab.preview': '预览',
      'motion.tab.accordion': '折叠',
      'motion.tab.list': '列表',
      'motion.tab.toast': '提示',
      'motion.tab.tab': '切换',
      'motion.param.squash': '压扁比例',
      'motion.param.offset': '偏移距离',
      'motion.param.bounce': '回弹幅度',
      'motion.param.startScale': '起始缩放',
      'motion.param.dampingRatio': '阻尼比',
      'motion.param.damping': '阻尼 (k=600)',
      'motion.param.duration': '时长',
      'motion.param.stagger': '错峰间隔',
      'motion.param.speed': '速度倍率',
      'config.reducedMotionHint': '检测到系统「减弱动态效果」已开启，波形光将定格在静帧，悬停仍可柔和点亮。',
      'wave.intensity': '强度 Intensity',
      'wave.hueWidth': '色带宽度 Hue width',
      'wave.dotReach': '点阵半径 Dot reach',
      'wave.flow': '流动速度 Flow',
      'wave.textGuard': '文字保护 Text guard',
      'wave.patternRings': '同心波纹',
      'wave.patternLattice': '星格射线',
      'wave.patternWaves': '流波',
      'wave.patternArms': '旋臂',
      'dialog.injectedStat': '{present}/{total} 已注入',
      'dialog.copyKeyHint': '点击复制变量名',
      'dialog.emptySubgroup': '此子组还没有变量',
      'dialog.emptySubgroupHint': '添加变量引用后即可查看状态与复制。',
      'dialog.emptySubgroupReadonlyHint': '回到配置单详情页即可向此子组添加变量。',
      'dialog.errorTitle': '弹窗显示异常',
      'dialog.errorDesc': '页面数据未受影响，可关闭后重试。',
      'dialog.details': '详情',
      'dialog.hideDetails': '收起详情',
      'dialog.editHint': '留空的新值不会改动本机变量；填写的值将在保存时写入用户级环境变量。',
      'row.copyName': '复制名称',
      'row.copyValue': '复制值',
      'row.edit': '编辑',
      'row.reveal': '显示值',
      'row.hide': '隐藏值',
      'row.select': '选择',
      'row.locked': '敏感值',
      'batch.selected': '已选 {count} 项',
      'batch.copyKey': '复制 Key',
      'batch.copyKV': '复制 Key 和 Value',
      'batch.setMeta': '批量设置分组/标签',
      'batch.selectAll': '全选',
      'batch.invert': '反选',
      'batch.clear': '清空选择',
      'shortcut.label': '打开/收起 环境变量管理器',
      'card.copyKey': 'Key',
      'card.copyKV': 'Key+值',
      'bulk.title': '批量设置分组与标签',
      'bulk.group': '设置分组',
      'bulk.keepGroup': '（不改变分组）',
      'bulk.noGroup': '（不分组）',
      'bulk.tags': '添加标签',
      'bulk.newTag': '新建标签…',
      'bulk.apply': '应用到 {count} 项',
      'bulk.cancel': '取消',
      'bulk.tagMode': '标签处理',
      'bulk.tagReplace': '覆盖为所选标签',
      'bulk.tagAppend': '追加到现有标签',
      'bulk.tagsHint': '「覆盖」会把所选变量的标签替换为上面勾选的标签；「追加」只新增、不移除。',
      'format.label': '格式',
      'format.kv': 'KEY=VALUE',
      'format.colon': 'KEY: VALUE',
      'format.export': 'export KEY="VALUE"',
      'format.name': '仅变量名',
      'format.json': 'JSON',
      'format.dotenv': '.env',
      'empty.title': '没有匹配的变量',
      'empty.body': '换个关键词，或清除搜索查看全部变量。',
      'empty.varsNoResults': '没有匹配「{q}」的变量',
      'empty.varsNoResultsDesc': '检查拼写，或清除搜索查看全部变量。',
      'empty.varsFirstTitle': '还没有环境变量',
      'empty.varsFirstDesc': '当前未读取到任何环境变量，可先新建一个用户级变量。',
      'empty.varsFirstReadonlyDesc': '当前平台为只读，未读取到任何环境变量。',
      'empty.loadFailedTitle': '无法读取环境变量',
      'empty.loadFailedDesc': '本机读取请求没有成功，你的配置与变量均未丢失。',
      'empty.offlineTitle': '暂时无法连接本机服务',
      'empty.offlineDesc': '连接恢复后可重新读取，你的配置与变量均未丢失。',
      'empty.noAccessTitle': '无权访问环境变量',
      'empty.noAccessDesc': '当前访问来源未通过 DSH 信任校验。请从本机受信任的 DSH 窗口重新打开。',
      'empty.adminRequired': '需要管理员权限才能写入系统级变量，请以管理员身份运行 DSH，或改写到用户级（HKCU）。',
      'empty.backupsFailedTitle': '无法读取备份列表',
      'empty.backupsFailedDesc': '读取备份目录失败，现有备份文件均未受影响。',
      'empty.backupsEmptyDesc': '修改或删除环境变量前会自动生成备份并显示在这里。',
      'empty.groupsDesc': '分组用于归类变量，也可一键生成配置单。',
      'empty.tagsDesc': '用标签给变量打跨分组标记。',
      'empty.tagsInlineHint': '暂无标签，在下方输入回车创建',
      'empty.groupOptNone': '（暂无分组）',
      'empty.exportNone': '当前筛选下没有可导出的变量',
      'empty.moveNoOtherTitle': '没有其他配置单',
      'empty.tryAgain': '重试',
      'empty.countUnit': '{count} 项',
      'empty.announcedNoResults': '未找到与“{q}”匹配的结果',
      loading: '正在读取环境变量…',
      'error.load': '读取环境变量失败：{msg}',
      unsupported: '当前平台为只读：显示本机环境变量；写操作仅支持 Windows。',
      degraded: '登录 shell 读取失败，已降级为静态解析；从配置删除的变量可能仍显示启动快照残留。',
      'toast.copied': '已复制 {count} 项到剪贴板',
      'toast.copiedKey': '已复制 Key',
      'toast.copiedKeyValue': '已复制 Key+值',
      'toast.copyFailed': '复制失败',
      'toast.showFirst': '先显示值再复制',
      'toast.exported': '已导出 {count} 项 · {file}',
      'toast.saved': '已保存',
      'toast.saveFailed': '保存失败：{msg}',
      'toast.written': '已写入（重启 DSH 生效）',
      'toast.writeFailed': '写入失败：{msg}',
      'toast.deleted': '已删除变量',
      'toast.imported': '导入完成：合并 {entries} 条关系，缺失 {missing}，写入 {written}',
      'toast.injecting': '正在注入 {count} 个变量…',
      'toast.injectDone': '已注入 {done} 个变量',
      'toast.injectPartial': '已注入 {done} 个，失败 {failed} 个',
      'toast.importing': '正在导入配置…',
      'toast.retry': '重试',
      'toast.viewBackup': '查看备份',
      'toast.viewDetails': '查看详情',
      'notif.bell': '通知',
      'notif.empty': '暂无新通知',
      'notif.clearAll': '全部清除',
      'notif.titleSystem': '平台提示',
      'notif.titleDegraded': '读取已降级',
      'notif.titleChange': '环境变量已变更',
      'notif.titleBatchFail': '批量写入部分失败',
      'notif.titleImportMissing': '导入存在缺失变量',
      'notif.now': '刚刚',
      'gt.deleteTitle': '确认删除',
      'err.nameRequired': '请输入名称',
      'err.duplicateName': '已存在同名项：{name}',
      'err.invalidVarName': '变量名格式无效：{name}',
      'err.invalidFile': '文件格式无效，仅支持本插件导出的 JSON',
      'meta.title': '组织信息',
      'meta.group': '所属分组',
      'meta.noGroup': '（不分组）',
      'meta.tags': '标签',
      'meta.note': '备注',
      'meta.pinned': '置顶',
      'meta.save': '保存',
      'meta.cancel': '取消',
      'meta.newTag': '新建标签…',
      'meta.newGroup': '新建组…',
      'group.new': '新建分组',
      'group.edit': '编辑分组',
      'tag.new': '新建标签',
      'tag.edit': '编辑标签',
      'gt.name': '名称',
      'gt.color': '颜色',
      'gt.none': '无色',
      'gt.save': '保存',
      'gt.delete': '删除',
      'gt.deleteGroupConfirm': '删除分组「{name}」？组内变量会变为未分组，变量本身不会被删除。',
      'gt.deleteTagConfirm': '删除标签「{name}」？该标签会从所有变量上移除。',
      'gt.moveUp': '上移',
      'gt.moveDown': '下移',
      'row.more': '更多操作',
      'row.copyKey': '复制 Key',
      'row.copyKV': '复制 Key 和 Value',
      'row.editMeta': '编辑组织',
      'row.editValue': '编辑值·删除',
      'row.delete': '删除变量',
      'vars.empty': '没有匹配的变量',
      'groups.empty': '还没有分组',
      'tags.empty': '还没有标签',
      'filter.source': '来源',
      'filter.group': '分组',
      'filter.tag': '标签',
      'filter.all': '全部',
      'filter.ungrouped': '未分组',
      'filter.untagged': '无标签',
      'filter.manage': '管理',
      'edit.title.new': '新建环境变量',
      'edit.title.edit': '修改变量',
      'edit.name': '变量名',
      'edit.value': '变量值',
      'edit.scope': '写入来源',
      'edit.scope.user': '用户级（HKCU）',
      'edit.scope.machine': '系统级（HKLM，需管理员）',
      'edit.warn': '将直接修改本机真实环境变量，写前会自动备份。',
      'edit.warnProtected': '这是受保护的系统变量，修改可能影响系统或开发环境。',
      'edit.save': '写入系统',
      'edit.delete': '删除变量',
      'edit.deleteConfirm': '确定删除 {name}？写前会备份，可在「备份」中恢复。',
      'edit.overwriteTitle': '确认覆盖变量',
      'edit.deleteTitle': '确认删除变量',
      'edit.oldValue': '旧值',
      'edit.newValue': '新值',
      'edit.beforeAfter': '写入后：旧值 → 新值',
      'edit.reveal': '显示',
      'edit.mask': '隐藏',
      'edit.backupHint': '写前会自动备份，可在「备份与恢复」中还原。',
      'edit.alreadyBacked': '写前已自动备份，可在「备份与恢复」中还原。',
      'edit.confirmWrite': '确认写入',
      'common.confirm': '确定',
      'edit.cancel': '取消',
      'export.title': '导出环境变量',
      'export.scope': '导出范围',
      'export.scope.all': '全部变量',
      'export.scope.selected': '仅已选（{count} 项）',
      'export.includeValues': '包含真实值（含密钥，注意保管）',
      'export.confirm': '导出并下载',
      'export.cancel': '取消',
      'import.title': '导入配置',
      'import.pick': '选择导出的 JSON 文件…',
      'import.preview': '将导入 {variables} 个变量、{groups} 组、{tags} 标签。',
      'import.previewBtn': '预览差异',
      'import.dryTitle': '将发生的变更（+新增 ~更新 -移除）：',
      'import.dryWillWrite': '将写入 {count} 个变量值',
      'import.mergeMode': '合并方式',
      'import.merge': '合并（保留本机现有关系）',
      'import.replace': '替换（以导入文件为准）',
      'import.writeValues': '同时把文件中的值写入本机',
      'import.confirm': '开始导入',
      'import.cancel': '取消',
      'import.result': '导入结果',
      'import.choose': '选择文件',
      'import.draghint': '仅支持本插件导出的 .json 文件',
      'import.statVars': '变量 {count}',
      'import.statGroups': '分组 {count}',
      'import.statTags': '标签 {count}',
      'import.writeWarn': '会把文件中的值写入本机环境变量（写前自动备份）。',
      'export.count': '将导出 {count} 个变量',
      'export.warnValues': '导出文件将包含真实密钥值，请妥善保管，勿分享。',
      'backups.title': '备份与恢复',
      'backups.empty': '暂无备份',
      'backups.restore': '恢复',
      'backups.close': '关闭',
      'common.close': '关闭',
      'common.ok': '确定',
      'common.delete': '删除',
    };
    var EN = {
      nav: 'Environment Variable Manager',
      'panel.title': 'Environment Variable Manager',
      'panel.subtitle': '{count} variables · {groups} groups · {tags} tags · {profiles} profiles',
      'panel.profileSubtitle': '{profiles} profiles',
      'toolbar.search': 'Search profiles, tags, variable names…',
      'toolbar.source': 'Source',
      'toolbar.allSources': 'All sources',
      'toolbar.showValues': 'Show values',
      'toolbar.hideValues': 'Hide values',
      'toolbar.refresh': 'Refresh',
      'toolbar.new': 'New variable',
      'toolbar.export': 'Export',
      'toolbar.import': 'Import',
      'toolbar.backups': 'Backups',
      'toolbar.backupsFull': 'Backup & restore',
      'toolbar.more': 'More',
      'view.vars': 'Variables',
      'view.groups': 'Groups',
      'view.tags': 'Tags',
      'view.detail': 'Detail',
      'view.board': 'Board',
      'view.health': 'Health',
      'view.profiles': 'Profiles',
      'profiles.title': 'Config profiles',
      'profiles.empty': 'No profiles yet',
      'profiles.emptyDesc': 'Create a profile to group variables for agents, or generate from existing groups.',
      'profiles.emptyNoResults': 'No profiles match "{q}"',
      'profiles.emptyNoResultsDesc': 'Check the spelling, or try a tag or variable name.',
      'profiles.emptyProfileVars': 'No variables in this profile',
      'profiles.emptyDetail': 'No subgroups yet',
      'profiles.emptyDetailDesc': 'Create a subgroup or add existing variables to start organizing this profile.',
      'profiles.emptyEditorVars': 'No variables added yet',
      'profiles.emptyAddAllDone': 'All variables already added',
      'profiles.emptyAddNone': 'No variables available',
      'profiles.emptyCardVars': 'No variables yet',
      'profiles.emptyMoveSource': 'No variables in this subgroup to move',
      'profiles.emptyTargetOpt': '(No profiles yet)',
      'profiles.clearSearch': 'Clear search',
      'profiles.new': 'New profile',
      'profiles.edit': 'Edit profile',
      'profiles.delete': 'Delete profile',
      'profiles.deleteConfirm': 'Delete profile "{name}"? Only the reference list is removed; OS variables stay.',
      'profiles.name': 'Name',
      'profiles.tags': 'Tags (comma separated)',
      'profiles.purpose': 'Purpose (for the agent)',
      'profiles.prompt': 'Bound prompt (auto-generated if empty)',
      'profiles.vars': 'Variables',
      'profiles.varName': 'Name',
      'profiles.varPurpose': 'Purpose',
      'profiles.subgroup': 'Subgroup',
      'profiles.ungroup': 'Dissolve subgroup',
      'profiles.newSubgroup': 'New subgroup',
      'profiles.flat': 'Flat',
      'profiles.board': 'Board',
      'profiles.open': 'Open & maintain',
      'profiles.editInfo': 'Edit info',
      'profiles.editSubgroup': 'Edit subgroup',
      'profiles.viewSubgroup': 'View subgroup',
      'profiles.modeView': 'View',
      'profiles.modeEdit': 'Edit',
      'profiles.showAllVals': 'Show all values',
      'profiles.hideAllVals': 'Hide all values',
      'profiles.moveSubgroup': 'Move to profile',
      'profiles.moveTarget': 'Target profile',
      'profiles.moveTargetSg': 'Target subgroup (empty = ungrouped)',
      'profiles.moveConfirm': 'Move',
      'profiles.moveNoTarget': 'No other profiles available. Create one first.',
      'profiles.moveHint':
        'Moves references only; OS environment variables stay untouched. Existing duplicate names in the target are kept.',
      'profiles.moved': 'Moved subgroup "{sg}" to "{target}" ({count} items)',
      'profiles.moveSkipped': 'Moved {count} items ({skipped} duplicates kept in target)',
      'profiles.moreVars': '{count} more',
      'profiles.colName': 'Name',
      'profiles.colPurpose': 'Purpose',
      'profiles.colReq': 'Required',
      'profiles.colNewValue': 'New value (optional, writes OS env)',
      'profiles.curVal': 'Current',
      'profiles.kanban': 'Profile board',
      'profiles.back': 'Back to board',
      'profiles.saveHint': 'Save first, then copy — copying uses the saved profile.',
      'profiles.required': 'Required',
      'profiles.optional': 'Optional',
      'profiles.valueHint': 'Value (optional; writes to this machine OS env, not stored in the plugin db)',
      'profiles.addVar': 'Add variable',
      'profiles.addExisting': 'Add existing variable…',
      'profiles.removeVar': 'Remove',
      'profiles.save': 'Save',
      'profiles.cancel': 'Cancel',
      'profiles.copyAgent': 'Copy for agent',
      'profiles.copyEnv': 'Copy .env',
      'profiles.inject': 'Inject locally',
      'profiles.injected': 'Injected {count} variables locally',
      'profiles.missing': '{count} not injected',
      'profiles.present': 'Injected',
      'profiles.absent': 'Missing',
      'profiles.fromGroups': 'Generate from groups',
      'profiles.groupsGenerated': 'Generated {count} profiles from groups',
      'profiles.copiedAgent': 'Copied profile "{name}" for agent',
      'profiles.nlPlaceholder': 'Describe the config you need in one sentence…',
      'profiles.nlDraft': 'Draft',
      'quickadd.title': 'Quick add variables',
      'quickadd.hint': 'Paste KEY=value lines; written to user-level OS env with backup.',
      'quickadd.placeholder': 'KEY=value',
      'quickadd.target': 'Add to profile',
      'quickadd.none': '(none)',
      'quickadd.apply': 'Write locally',
      'quickadd.done': 'Wrote {count} variables',
      'quickadd.invalid': '{count} lines skipped',
      'quickadd.empty': 'Nothing to write',
      'quickadd.previewEmpty': 'Parsed variable names appear here',
      'quickadd.previewInvalid': 'No valid KEY=value lines found',
      'health.title': 'Health summary',
      'health.all': 'All',
      'health.empty': 'Empty',
      'health.long': 'Too long',
      'health.dup': 'Duplicate',
      'health.sensitive': 'Plaintext?',
      'health.none': 'No obvious issues found',
      'health.thresholdHint': 'Too-long threshold: {n} chars',
      'health.dupDetail': '{count} share this value',
      'view.dimGroup': 'By group',
      'view.dimTag': 'By tag',
      'sort.label': 'Sort',
      'sort.name': 'Name',
      'sort.source': 'Source',
      'sort.group': 'Group',
      'change.banner': 'This refresh: {added} added · {updated} updated · {removed} removed',
      'change.added': 'added',
      'change.updated': 'updated',
      'board.hint':
        'Board shows current filtered results; click a card to flip it and see all variables; buttons on both faces open details or edit.',
      'board.copyKey': 'Copy column Keys',
      'board.copyKV': 'Copy column Keys + Values',
      'board.select': 'Select column',
      'board.unselect': 'Deselect column',
      'view.group': 'By group',
      'view.tag': 'By tag',
      'view.all': 'All',
      'src.process': 'Process',
      'src.user': 'User',
      'src.machine': 'System',
      'group.ungrouped': 'Ungrouped',
      'group.untagged': 'Untagged',
      'card.count': '{count} items',
      'card.copyGroup': 'Copy group',
      'card.copyTag': 'Copy tag',
      'card.addGroup': 'New group',
      'card.renameGroup': 'Rename group',
      'card.detail': 'Details',
      'card.edit': 'Edit',
      'card.flip': 'Flip',
      'card.unflip': 'Flip back',
      'card.allVars': 'All variables',
      'card.moreVars': '{count} more…',
      'card.sensitiveCount': '{count} sensitive',
      'card.emptyCount': '{count} empty',
      'profiles.holoView': 'Holo cards',
      'holo.finish': 'Finish',
      'holo.pearl': 'Pearl',
      'holo.chrome': 'Chrome',
      'holo.prism': 'Prism',
      'holo.rainbow': 'Rainbow',
      'holo.sparkle': 'Sparkle',
      'holo.etched': 'Etched',
      'cover.section': 'Profile covers · Theme',
      'cover.hint':
        'Keep the Book UI or switch to frosted Glass Folders. Pick a default cover or customize each folder with presets or your own photo.',
      'cover.themeBook': 'Book',
      'cover.themeGlass': 'Glass Folder',
      'cover.presetLabel': 'Default folder cover',
      'cover.presetHint': 'Auto assigns a distinct preset per profile; or lock a single preset globally (including Frost white).',
      'cover.auto': 'Auto tint',
      'cover.autoSub': 'Per card',
      'cover.followDefault': 'Use default',
      'cover.frost': 'Frost',
      'cover.lapis': 'Lapis',
      'cover.aurora': 'Aurora',
      'cover.sunset': 'Sunset',
      'cover.lavender': 'Lavender',
      'cover.meadow': 'Meadow',
      'cover.ocean': 'Ocean',
      'cover.rose': 'Rose',
      'cover.amber': 'Amber',
      'cover.sage': 'Sage',
      'cover.ink': 'Ink',
      'cover.prism': 'Prism',
      'cover.celadon': 'Celadon',
      'cover.peach': 'Peach Tea',
      'cover.jade': 'Jade',
      'cover.porcelain': 'Porcelain',
      'cover.sakura': 'Sakura',
      'cover.twilight': 'Twilight',
      'cover.matcha': 'Matcha',
      'cover.citrus': 'Citrus',
      'cover.cyber': 'Cyber Neon',
      'cover.opal': 'Opal',
      'cover.glacier': 'Glacier',
      'cover.copper': 'Copper',
      'cover.change': 'Cover',
      'cover.pickerTitle': 'Folder cover · {name}',
      'cover.pickerHint': 'Sits behind the frosted glass pocket and softly tints the glass.',
      'cover.upload': 'Upload image',
      'cover.uploadHint': 'JPG / PNG / WebP, resized locally and stored only in this browser.',
      'cover.uploadBadType': 'Please choose an image file (PNG / JPG / WebP).',
      'cover.uploadFail': 'Could not read or compress this image. Try another file.',
      'cover.quotaFail': 'Browser storage is full. Try a smaller image or reset other custom covers.',
      'cover.customActive': 'Using custom image',
      'cover.clearCustom': 'Reset to default',
      'cover.done': 'Done',
      'cover.savedPill': 'Auto-saved',
      'cover.savedToast': 'Cover settings saved',
      'cover.storageFail': 'Browser storage failed; attempted saving to config file.',
      'cover.resetAll': 'Apply default to all cards (clear {count} custom covers)',
      'cover.resetAllDone': 'Cleared custom covers and applied default',
      'view.config': 'Config',
      'config.title': 'Card Appearance & Effects',
      'config.subtitle':
        'Configure profile covers (Book / Glass Folder), subgroup cards (Laser Holo), and detail dialogs (Layered Wave) independently.',
      'config.subgroupSection': 'Subgroup cards · Laser Holo',
      'config.subgroupHint': 'Applies only to subgroup board cards inside a profile detail view.',
      'config.effectPlain': 'Plain',
      'config.effectHolo': 'Laser Holo',
      'config.dialogWaveSection': 'Card dialog · Layered Wave',
      'config.dialogWaveHint': 'Applies only to the detail/edit dialog opened from a card; independent from Laser Holo cards.',
      'config.waveOn': 'On',
      'config.waveOff': 'Off',
      'config.holoSection': 'Laser finish',
      'config.holoHint': 'Applied to subgroup board cards (6 presets).',
      'config.waveSection': 'Wave light palette',
      'config.waveHint': 'Auto selects Aurora on dark and Spark on light. Switching blends smoothly.',
      'config.paletteAuto': 'Auto',
      'config.waveParams': 'Wave light parameters',
      'config.reset': 'Reset',
      'config.preview': 'Live preview',
      'config.previewCover': 'Profile cover',
      'config.previewCard': 'Subgroup card',
      'config.previewModal': 'Dialog wave',
      'config.previewHint': 'Adjusting sliders or picking a palette keeps the dialog preview lit from the top-right corner.',
      'config.previewDialog': 'Open live dialog',
      'config.fallbackHint': 'WebGL2 is unavailable; dialog wave falls back cleanly to a plain static surface.',
      /* Motion tuner (en) */
      'motion.openTuner': 'Motion tuner',
      'motion.openTunerHint': 'Live-tune menu, panel, preview, accordion, list, toast and tab entrances and copy the updated tokens.',
      'motion.tunerTitle': 'Motion Tuner',
      'motion.replay': 'Replay',
      'motion.reset': 'Reset',
      'motion.copy': 'Copy tokens',
      'motion.copied': 'Copied EM_MOTION tokens',
      'motion.copyFail': 'Copy failed',
      'motion.peak': 'Peak',
      'motion.noOvershoot': 'No bounce',
      'motion.tab.menu': 'Menu',
      'motion.tab.panel': 'Panel',
      'motion.tab.preview': 'Preview',
      'motion.tab.accordion': 'Accordion',
      'motion.tab.list': 'List',
      'motion.tab.toast': 'Toast',
      'motion.tab.tab': 'Tab',
      'motion.param.squash': 'Squash',
      'motion.param.offset': 'Offset',
      'motion.param.bounce': 'Bounce',
      'motion.param.startScale': 'Start scale',
      'motion.param.dampingRatio': 'Damping ratio',
      'motion.param.damping': 'Damping (k=600)',
      'motion.param.duration': 'Duration',
      'motion.param.stagger': 'Stagger',
      'motion.param.speed': 'Speed',
      'config.reducedMotionHint': 'Reduced motion is active; waves hold still while hover fade remains smooth.',
      'wave.intensity': 'Intensity',
      'wave.hueWidth': 'Hue width',
      'wave.dotReach': 'Dot reach',
      'wave.flow': 'Flow',
      'wave.textGuard': 'Text guard',
      'wave.patternRings': 'Rings',
      'wave.patternLattice': 'Lattice',
      'wave.patternWaves': 'Waves',
      'wave.patternArms': 'Arms',
      'dialog.injectedStat': '{present}/{total} injected',
      'dialog.copyKeyHint': 'Click to copy variable name',
      'dialog.emptySubgroup': 'No variables in this subgroup',
      'dialog.emptySubgroupHint': 'Add variable references to track status and copy them together.',
      'dialog.emptySubgroupReadonlyHint': 'Return to the profile detail view to add variables to this subgroup.',
      'dialog.errorTitle': "Couldn't open this dialog",
      'dialog.errorDesc': 'Your data is safe. Close and try again.',
      'dialog.details': 'Details',
      'dialog.hideDetails': 'Hide details',
      'dialog.editHint': 'Blank values leave local OS vars untouched; filled values write to user-level env on save.',
      'row.copyName': 'Copy name',
      'row.copyValue': 'Copy value',
      'row.edit': 'Edit',
      'row.reveal': 'Show value',
      'row.hide': 'Hide value',
      'row.select': 'Select',
      'row.locked': 'Sensitive',
      'batch.selected': '{count} selected',
      'batch.copyKey': 'Copy Keys',
      'batch.copyKV': 'Copy Keys + Values',
      'batch.setMeta': 'Set group/tags',
      'batch.selectAll': 'Select all',
      'batch.invert': 'Invert',
      'batch.clear': 'Clear',
      'shortcut.label': 'Toggle Environment Variable Manager',
      'card.copyKey': 'Key',
      'card.copyKV': 'Key+Value',
      'bulk.title': 'Bulk set group & tags',
      'bulk.group': 'Group',
      'bulk.keepGroup': '(keep group)',
      'bulk.noGroup': '(no group)',
      'bulk.tags': 'Add tags',
      'bulk.newTag': 'New tag…',
      'bulk.apply': 'Apply to {count}',
      'bulk.cancel': 'Cancel',
      'bulk.tagMode': 'Tag mode',
      'bulk.tagReplace': 'Replace with selected tags',
      'bulk.tagAppend': 'Append to existing tags',
      'bulk.tagsHint': 'Replace swaps the tags to those checked above; Append only adds, never removes.',
      'format.label': 'Format',
      'format.kv': 'KEY=VALUE',
      'format.colon': 'KEY: VALUE',
      'format.export': 'export KEY="VALUE"',
      'format.name': 'Names only',
      'format.json': 'JSON',
      'format.dotenv': '.env',
      'empty.title': 'No matching variables',
      'empty.body': 'Try another keyword, or clear the search to see every variable.',
      'empty.varsNoResults': 'No variables match "{q}"',
      'empty.varsNoResultsDesc': 'Check the spelling, or clear the search to see every variable.',
      'empty.varsFirstTitle': 'No variables yet',
      'empty.varsFirstDesc': 'No environment variables were found. Add a user-level variable to get started.',
      'empty.varsFirstReadonlyDesc': 'This platform is read-only and no environment variables were found.',
      'empty.loadFailedTitle': "Couldn't load environment variables",
      'empty.loadFailedDesc': "The local request didn't complete. Nothing was lost.",
      'empty.offlineTitle': "Couldn't reach the local service",
      'empty.offlineDesc': 'Reconnect and try again. Nothing was lost.',
      'empty.noAccessTitle': "Can't access environment variables",
      'empty.noAccessDesc': "This request was blocked by DSH's trust fence. Open the panel from your local trusted DSH window.",
      'empty.adminRequired':
        'Administrator permission is required to write system-level variables. Run DSH as administrator, or switch scope to User (HKCU).',
      'empty.backupsFailedTitle': "Couldn't load backups",
      'empty.backupsFailedDesc': 'Existing backup files are safe.',
      'empty.backupsEmptyDesc': 'Backups are created automatically before any variable is edited or deleted.',
      'empty.groupsDesc': 'Groups organize variables and can generate profiles in one click.',
      'empty.tagsDesc': 'Tags label variables across groups.',
      'empty.tagsInlineHint': 'No tags yet — type below and press Enter',
      'empty.groupOptNone': '(No groups yet)',
      'empty.exportNone': 'No variables match the current filter to export',
      'empty.moveNoOtherTitle': 'No other profiles yet',
      'empty.tryAgain': 'Try again',
      'empty.countUnit': '{count} items',
      'empty.announcedNoResults': 'No results match "{q}"',
      loading: 'Reading environment variables…',
      'error.load': 'Failed to read environment variables: {msg}',
      unsupported: 'Read-only platform: showing local environment variables; writes require Windows.',
      degraded: 'Login shell read failed; using static fallback. Deleted variables may still appear from the startup snapshot.',
      'toast.copied': 'Copied {count} item(s) to clipboard',
      'toast.copiedKey': 'Key copied',
      'toast.copiedKeyValue': 'Key + value copied',
      'toast.copyFailed': 'Copy failed',
      'toast.showFirst': 'Show values before copying',
      'toast.exported': 'Exported {count} item(s) · {file}',
      'toast.saved': 'Saved',
      'toast.saveFailed': 'Save failed: {msg}',
      'toast.written': 'Written (restart DSH to take effect)',
      'toast.writeFailed': 'Write failed: {msg}',
      'toast.deleted': 'Variable deleted',
      'toast.imported': 'Import done: {entries} relations merged, {missing} missing, {written} written',
      'toast.injecting': 'Injecting {count} variable(s)…',
      'toast.injectDone': 'Injected {done} variable(s)',
      'toast.injectPartial': 'Injected {done}, {failed} failed',
      'toast.importing': 'Importing config…',
      'toast.retry': 'Retry',
      'toast.viewBackup': 'Backups',
      'toast.viewDetails': 'Details',
      'notif.bell': 'Notifications',
      'notif.empty': "You're all caught up",
      'notif.clearAll': 'Clear all',
      'notif.titleSystem': 'Platform notice',
      'notif.titleDegraded': 'Shell read degraded',
      'notif.titleChange': 'Variables changed',
      'notif.titleBatchFail': 'Batch write had failures',
      'notif.titleImportMissing': 'Import had missing vars',
      'notif.now': 'Just now',
      'gt.deleteTitle': 'Confirm delete',
      'err.nameRequired': 'Name is required',
      'err.duplicateName': 'Duplicate name: {name}',
      'err.invalidVarName': 'Invalid variable name: {name}',
      'err.invalidFile': 'Invalid file format; expected an exported EnvHub JSON',
      'meta.title': 'Organization',
      'meta.group': 'Group',
      'meta.noGroup': '(no group)',
      'meta.tags': 'Tags',
      'meta.note': 'Note',
      'meta.pinned': 'Pin to top',
      'meta.save': 'Save',
      'meta.cancel': 'Cancel',
      'meta.newTag': 'New tag…',
      'meta.newGroup': 'New group…',
      'group.new': 'New group',
      'group.edit': 'Edit group',
      'tag.new': 'New tag',
      'tag.edit': 'Edit tag',
      'gt.name': 'Name',
      'gt.color': 'Color',
      'gt.none': 'None',
      'gt.save': 'Save',
      'gt.delete': 'Delete',
      'gt.deleteGroupConfirm': 'Delete group "{name}"? Its variables become ungrouped; the variables themselves are not deleted.',
      'gt.deleteTagConfirm': 'Delete tag "{name}"? It will be removed from all variables.',
      'gt.moveUp': 'Move up',
      'gt.moveDown': 'Move down',
      'row.more': 'More actions',
      'row.copyKey': 'Copy Key',
      'row.copyKV': 'Copy Key and Value',
      'row.editMeta': 'Edit organization',
      'row.editValue': 'Edit value · delete',
      'row.delete': 'Delete variable',
      'vars.empty': 'No matching variables',
      'groups.empty': 'No groups yet',
      'tags.empty': 'No tags yet',
      'filter.source': 'Source',
      'filter.group': 'Group',
      'filter.tag': 'Tag',
      'filter.all': 'All',
      'filter.ungrouped': 'Ungrouped',
      'filter.untagged': 'Untagged',
      'filter.manage': 'Manage',
      'edit.title.new': 'New environment variable',
      'edit.title.edit': 'Edit variable',
      'edit.name': 'Name',
      'edit.value': 'Value',
      'edit.scope': 'Write to',
      'edit.scope.user': 'User (HKCU)',
      'edit.scope.machine': 'System (HKLM, admin required)',
      'edit.warn': 'This directly modifies real environment variables on this machine; a backup is made first.',
      'edit.warnProtected': 'This is a protected system variable; changing it may affect the system or dev environment.',
      'edit.save': 'Write',
      'edit.delete': 'Delete variable',
      'edit.deleteConfirm': 'Delete {name}? A backup is made first and can be restored from "Backups".',
      'edit.overwriteTitle': 'Confirm overwrite',
      'edit.deleteTitle': 'Confirm delete',
      'edit.oldValue': 'Old value',
      'edit.newValue': 'New value',
      'edit.beforeAfter': 'After write: old value → new value',
      'edit.reveal': 'Show',
      'edit.mask': 'Hide',
      'edit.backupHint': 'A backup is made automatically before writing; restore it from "Backups & restore".',
      'edit.alreadyBacked': 'A backup was made before writing; restore it from "Backups & restore".',
      'edit.confirmWrite': 'Confirm write',
      'common.confirm': 'Confirm',
      'edit.cancel': 'Cancel',
      'export.title': 'Export environment variables',
      'export.scope': 'Scope',
      'export.scope.all': 'All variables',
      'export.scope.selected': 'Selected only ({count})',
      'export.includeValues': 'Include real values (contains secrets, keep safe)',
      'export.confirm': 'Export & download',
      'export.cancel': 'Cancel',
      'import.title': 'Import config',
      'import.pick': 'Choose an exported JSON file…',
      'import.preview': 'Will import {variables} variables, {groups} groups, {tags} tags.',
      'import.previewBtn': 'Preview diff',
      'import.dryTitle': 'Pending changes (+added ~updated -removed):',
      'import.dryWillWrite': 'Will write {count} variable values',
      'import.mergeMode': 'Merge mode',
      'import.merge': 'Merge (keep existing relations)',
      'import.replace': 'Replace (imported file wins)',
      'import.writeValues': 'Also write values from file to this machine',
      'import.confirm': 'Start import',
      'import.cancel': 'Cancel',
      'import.result': 'Import result',
      'import.choose': 'Choose file',
      'import.draghint': 'Only .json files exported by this plugin',
      'import.statVars': 'Variables {count}',
      'import.statGroups': 'Groups {count}',
      'import.statTags': 'Tags {count}',
      'import.writeWarn': 'Values in the file will be written to real environment variables (backup made first).',
      'export.count': 'Will export {count} variables',
      'export.warnValues': 'The exported file will contain real secret values. Keep it safe and do not share.',
      'backups.title': 'Backups & restore',
      'backups.empty': 'No backups yet',
      'backups.restore': 'Restore',
      'backups.close': 'Close',
      'common.close': 'Close',
      'common.ok': 'OK',
      'common.delete': 'Delete',
    };

    var activeT = null;
    var panelVisible = false;
    function tt(key, vars) {
      var text;
      if (activeT) {
        try {
          var r = activeT(key, vars);
          if (r && r !== key) text = r;
        } catch (ignored) {
          /* ignore */
        }
      }
      if (text == null) text = ZH[key] != null ? ZH[key] : key;
      if (vars) {
        text = String(text).replace(/\{(\w+)\}/g, function (m, name) {
          return vars[name] != null ? String(vars[name]) : m;
        });
      }
      return text;
    }

    /* ------------------------------------------------------------------ */
    /* API 与工具                                                          */
    /* ------------------------------------------------------------------ */
    function callApi(action, args) {
      var body = Object.assign({ action: action }, args || {});
      return fetch(API, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }).then(function (res) {
        if (!res.ok) {
          var httpErr = new Error('HTTP ' + res.status);
          httpErr.status = res.status;
          throw httpErr;
        }
        return res.json();
      });
    }

    function copyText(text) {
      return Promise.resolve()
        .then(function () {
          if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).then(
              function () {
                return true;
              },
              function () {
                return false;
              },
            );
          }
          return false;
        })
        .then(function (ok) {
          if (ok) return true;
          try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.top = '-1000px';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            var done = document.execCommand('copy');
            document.body.removeChild(ta);
            return done;
          } catch (ignored) {
            return false;
          }
        });
    }

    function formatItems(items, includeValues, format) {
      var lines;
      if (format === 'json') {
        if (includeValues) {
          var obj = {};
          items.forEach(function (it) {
            obj[it.name] = it.value;
          });
          return JSON.stringify(obj, null, 2);
        }
        return JSON.stringify(
          items.map(function (it) {
            return it.name;
          }),
          null,
          2,
        );
      }
      lines = items.map(function (it) {
        if (format === 'ps') {
          if (!includeValues) return '$env:' + it.name;
          return '$env:' + it.name + "='" + String(it.value).replace(/'/g, "''") + "'";
        }
        if (!includeValues) {
          if (format === 'colon') return it.name + ':';
          if (format === 'export') return 'export ' + it.name;
          return it.name;
        }
        if (format === 'colon') return it.name + ': ' + it.value;
        if (format === 'export') return 'export ' + it.name + '="' + String(it.value).replace(/"/g, '\\"') + '"';
        return it.name + '=' + it.value;
      });
      return lines.join('\n');
    }

    function downloadText(filename, text, mime) {
      try {
        var blob = new Blob([text], { type: mime || 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () {
          try {
            URL.revokeObjectURL(url);
          } catch (ignored) {
            /* ignore */
          }
        }, 1500);
        return true;
      } catch (ignored) {
        return false;
      }
    }

    /* ------------------------------------------------------------------ */
    /* 图标（Kubai Icons line，MIT，v0.33.1，24×24 w=2 几何内联）            */
    /* ------------------------------------------------------------------ */
    function svg(paths, size, extra) {
      var props = {
        width: size || 16,
        height: size || 16,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        style: Object.assign({ display: 'block', flex: 'none' }, (extra && extra.style) || {}),
      };
      return h(
        'svg',
        props,
        paths.map(function (d, i) {
          return typeof d === 'string' ? h('path', { key: i, d: d }) : h(d.tag, Object.assign({ key: i }, d.attrs));
        }),
      );
    }

    var ICONS = {
      eye: ['M2 12A10.522 10.522 0 0 1 22 12A10.522 10.522 0 0 1 2 12Z', 'M9.75 12A2.25 2.25 0 1 1 14.25 12A2.25 2.25 0 1 1 9.75 12Z'],
      eyeOff: [
        'M2 12A10.522 10.522 0 0 1 22 12A10.522 10.522 0 0 1 2 12Z',
        'M13.591 13.591A2.25 2.25 0 0 1 10.409 10.409',
        'M4.207 4.207L19.793 19.793',
      ],
      copy: [
        'M3 7.5C3 5.643 3 4.464 3.732 3.732C4.464 3 5.643 3 7.5 3L10.5 3C12.357 3 13.536 3 14.268 3.732C15 4.464 15 5.643 15 7.5L15 10.5C15 12.357 15 13.536 14.268 14.268C13.536 15 12.357 15 10.5 15L7.5 15C5.643 15 4.464 15 3.732 14.268C3 13.536 3 12.357 3 10.5Z',
        'M9 13.5C9 11.643 9 10.464 9.732 9.732C10.464 9 11.643 9 13.5 9L16.5 9C18.357 9 19.536 9 20.268 9.732C21 10.464 21 11.643 21 13.5L21 16.5C21 18.357 21 19.536 20.268 20.268C19.536 21 18.357 21 16.5 21L13.5 21C11.643 21 10.464 21 9.732 20.268C9 19.536 9 18.357 9 16.5Z',
      ],
      lock: [
        'M8 9V6A4 4 0 0 1 16 6V9',
        'M4 14.85C4 12.435 4 10.904 4.952 9.952C5.904 9 7.435 9 9.85 9L14.15 9C16.565 9 18.096 9 19.048 9.952C20 10.904 20 12.435 20 14.85L20 16.15C20 18.565 20 20.096 19.048 21.048C18.096 22 16.565 22 14.15 22L9.85 22C7.435 22 5.904 22 4.952 21.048C4 20.096 4 18.565 4 16.15Z',
        'M12 13.9L12 17.175',
      ],
      plus: ['M12 3L12 21M3 12L21 12'],
      refresh: ['M19.516 9.966A8.25 8.25 0 1 1 16.482 5.992', 'M15.2 2.362L16.482 5.992L12.852 7.274'],
      download: [
        'M3 14.5L3 18C3 18.796 3.316 19.559 3.879 20.121C4.441 20.684 5.204 21 6 21L18 21C18.796 21 19.559 20.684 20.121 20.121C20.684 19.559 21 18.796 21 18L21 14.5',
        'M12 3L12 16.2',
        'M6.5 10.7L12 16.2L17.5 10.7',
      ],
      upload: [
        'M3 14.5L3 18C3 18.796 3.316 19.559 3.879 20.121C4.441 20.684 5.204 21 6 21L18 21C18.796 21 19.559 20.684 20.121 20.121C20.684 19.559 21 18.796 21 18L21 14.5',
        'M12 16.2L12 3',
        'M6.5 8.5L12 3L17.5 8.5',
      ],
      trash: [
        'M5 9L5 19.5C5 20.163 5.263 20.799 5.732 21.268C6.201 21.737 6.837 22 7.5 22L16.5 22C17.163 22 17.799 21.737 18.268 21.268C18.737 20.799 19 20.163 19 19.5L19 9',
        'M10 12L10 18',
        'M14 12L14 18',
        'M9 5L9 3C9 2.735 9.105 2.48 9.293 2.293C9.48 2.105 9.735 2 10 2L14 2C14.265 2 14.52 2.105 14.707 2.293C14.895 2.48 15 2.735 15 3L15 5M4 5L20 5',
      ],
      pencil: [
        'M4.877 21.207C3.504 21.72 2.856 21.962 2.447 21.553C2.038 21.144 2.28 20.496 2.793 19.123L3.742 16.581L17.106 3.217C17.599 2.724 18.199 2.124 18.945 2.124C19.69 2.124 20.29 2.724 20.783 3.217L20.783 3.217C21.276 3.71 21.876 4.31 21.876 5.055C21.876 5.801 21.276 6.401 20.783 6.894L7.419 20.258Z',
        'M15.834 4.489L19.511 8.166',
      ],
      close: ['M4 4L20 20M20 4L4 20'],
      check: ['M2.991 11.784L9.316 18.11L20.991 5.29'],
      chevron: ['M4 8L12 16L20 8'],
      up: ['M20 16L12 8L4 16'],
      down: ['M4 8L12 16L20 8'],
      folder: [
        'M2 6.06C2 4.797 2 3.996 2.498 3.498C2.996 3 3.797 3 5.06 3L7.602 3C8.138 3 8.521 3 8.829 3.148C9.137 3.296 9.376 3.595 9.711 4.013L10.76 5.324C10.983 5.603 11.142 5.803 11.347 5.901C11.553 6 11.808 6 12.165 6L17.05 6C19.093 6 20.389 6 21.195 6.805C22 7.611 22 8.907 22 10.95L22 15.15C22 17.565 22 19.096 21.048 20.048C20.096 21 18.565 21 16.15 21L7.85 21C5.435 21 3.904 21 2.952 20.048C2 19.096 2 17.565 2 15.15Z',
        'M6.75 10L17.25 10',
      ],
      image: [
        'M4 5.5C4 4.672 4.672 4 5.5 4H18.5C19.328 4 20 4.672 20 5.5V18.5C20 19.328 19.328 20 18.5 20H5.5C4.672 20 4 19.328 4 18.5V5.5Z',
        'M4 16L8.8 11.4C9.2 11 9.85 11 10.25 11.4L14 15L16.1 13.1C16.5 12.74 17.12 12.75 17.5 13.12L20 15.6',
        { tag: 'path', attrs: { d: 'M8.5 8.5A1.4 1.4 0 1 1 11.3 8.5A1.4 1.4 0 1 1 8.5 8.5Z', fill: 'currentColor', stroke: 'none' } },
      ],
      move: [
        'M12 12L12 2M8.5 5.5L12 2L15.5 5.5',
        'M12 12L12 22M15.5 18.5L12 22L8.5 18.5',
        'M12 12L2 12M5.5 15.5L2 12L5.5 8.5',
        'M12 12L22 12M18.5 8.5L22 12L18.5 15.5',
      ],
      tag: [
        'M2 6.05C2 4.378 2 3.318 2.659 2.659C3.318 2 4.378 2 6.05 2L11.392 2C11.792 2 12.081 2 12.32 2.099C12.559 2.198 12.763 2.402 13.046 2.685L19.636 9.275C21.08 10.72 21.997 11.636 21.997 12.775C21.997 13.914 21.08 14.83 19.636 16.275L16.275 19.636C14.83 21.08 13.914 21.997 12.775 21.997C11.636 21.997 10.72 21.08 9.275 19.636L2.685 13.046C2.402 12.763 2.198 12.559 2.099 12.32C2 12.081 2 11.792 2 11.392Z',
        { tag: 'path', attrs: { d: 'M5.5 7.1A1.6 1.6 0 1 1 8.7 7.1A1.6 1.6 0 1 1 5.5 7.1Z', fill: 'currentColor', stroke: 'none' } },
      ],
      history: [
        'M4.281 10.615A8.25 8.25 0 1 1 6.416 18.584',
        'M2.93 7.01L4.281 10.615L7.886 9.264',
        'M12 12.75L12 8.5',
        'M12 12.75L15.312 14.662',
      ],
      more: [
        { tag: 'path', attrs: { d: 'M2 12A2 2 0 1 1 6 12A2 2 0 1 1 2 12Z', fill: 'currentColor', stroke: 'none' } },
        { tag: 'path', attrs: { d: 'M10 12A2 2 0 1 1 14 12A2 2 0 1 1 10 12Z', fill: 'currentColor', stroke: 'none' } },
        { tag: 'path', attrs: { d: 'M18 12A2 2 0 1 1 22 12A2 2 0 1 1 18 12Z', fill: 'currentColor', stroke: 'none' } },
      ],
      layers: [
        'M3 17.04L12 20.82L21 17.04',
        'M3 12.44L12 16.22L21 12.44',
        'M6.265 9.211C4.308 8.389 3.423 8.018 3.423 7.22C3.423 6.422 4.308 6.051 6.265 5.229L10.954 3.259C11.386 3.078 11.698 2.947 12 2.947C12.302 2.947 12.614 3.078 13.046 3.259L17.735 5.229C19.692 6.051 20.577 6.422 20.577 7.22C20.577 8.018 19.692 8.389 17.735 9.211L13.046 11.181C12.614 11.362 12.302 11.493 12 11.493C11.698 11.493 11.386 11.362 10.954 11.181Z',
      ],
      sliders: ['M3 6L21 6', 'M3 18L21 18', 'M13.5 6A3 3 0 1 1 19.5 6A3 3 0 1 1 13.5 6Z', 'M4.5 18A3 3 0 1 1 10.5 18A3 3 0 1 1 4.5 18Z'],
      sparkles: [
        'M9.344 7.244C9.986 5.021 10.223 4.2 10.9 4.2C11.577 4.2 11.814 5.021 12.456 7.244L13.282 10.103C13.339 10.3 13.379 10.439 13.47 10.53C13.561 10.621 13.7 10.661 13.897 10.718L16.756 11.544C18.979 12.186 19.8 12.423 19.8 13.1C19.8 13.777 18.979 14.014 16.756 14.656L13.897 15.482C13.7 15.539 13.561 15.579 13.47 15.67C13.379 15.761 13.339 15.9 13.282 16.097L12.456 18.956C11.814 21.179 11.577 22 10.9 22C10.223 22 9.986 21.179 9.344 18.956L8.518 16.097C8.461 15.9 8.421 15.761 8.33 15.67C8.239 15.579 8.1 15.539 7.903 15.482L5.044 14.656C2.821 14.014 2 13.777 2 13.1C2 12.423 2.821 12.186 5.044 11.544L7.903 10.718C8.1 10.661 8.239 10.621 8.33 10.53C8.421 10.439 8.461 10.3 8.518 10.103Z',
        {
          tag: 'path',
          attrs: {
            d: 'M19.098 2.104C19.347 1.307 19.442 1 19.7 1C19.958 1 20.053 1.307 20.302 2.104L20.624 3.139C20.647 3.214 20.663 3.267 20.698 3.302C20.733 3.337 20.786 3.353 20.861 3.376L21.896 3.698C22.693 3.947 23 4.042 23 4.3C23 4.558 22.693 4.653 21.896 4.902L20.861 5.224C20.786 5.247 20.733 5.263 20.698 5.298C20.663 5.333 20.647 5.386 20.624 5.461L20.302 6.496C20.053 7.293 19.958 7.6 19.7 7.6C19.442 7.6 19.347 7.293 19.098 6.496L18.776 5.461C18.753 5.386 18.737 5.333 18.702 5.298C18.667 5.263 18.614 5.247 18.539 5.224L17.504 4.902C16.707 4.653 16.4 4.558 16.4 4.3C16.4 4.042 16.707 3.947 17.504 3.698L18.539 3.376C18.614 3.353 18.667 3.337 18.702 3.302C18.737 3.267 18.753 3.214 18.776 3.139Z',
            fill: 'currentColor',
            stroke: 'none',
          },
        },
      ],
      reset: ['M4.484 9.966A8.25 8.25 0 1 0 7.518 5.992', 'M11.148 7.274L7.518 5.992L8.8 2.362'],
      bell: [
        'M5 10C5 6.134 8.134 3 12 3L12 3C15.866 3 19 6.134 19 10L19 16L5 16Z',
        'M3 16L21 16',
        {
          tag: 'path',
          attrs: {
            d: 'M10 19.6C10 19.529 10 19.293 10.146 19.146C10.293 19 10.528 19 10.6 19L13.4 19C13.472 19 13.707 19 13.854 19.146C14 19.293 14 19.529 14 19.6L14 20C14 21.105 13.105 22 12 22L12 22C10.895 22 10 21.105 10 20Z',
            fill: 'currentColor',
            stroke: 'none',
          },
        },
      ],
      alert: [
        'M8.102 6.253C9.711 3.465 10.556 2 12 2C13.444 2 14.289 3.465 15.898 6.253L19.935 13.251C21.542 16.037 22.387 17.501 21.665 18.75C20.943 20 19.253 20 16.037 20L7.963 20C4.747 20 3.057 20 2.335 18.75C1.613 17.501 2.458 16.037 4.065 13.251Z',
        'M12 8L12 11.3',
        { tag: 'path', attrs: { d: 'M10.4 15.4A1.6 1.6 0 1 1 13.6 15.4A1.6 1.6 0 1 1 10.4 15.4Z', fill: 'currentColor', stroke: 'none' } },
      ],
    };

    function Icon(name, size, extra) {
      var paths = ICONS[name];
      if (!paths) return null;
      return svg(paths, size, extra);
    }

    /* ------------------------------------------------------------------ */
    /* Kubai Icons duotone（MIT，v0.33.1，已安装于 devDependencies）        */
    /* 单文件 bundle 无运行时 import，内联其 16×16 双色路径并按悬停播放微动。 */
    /* ------------------------------------------------------------------ */
    var kubaiUidSeq = 0;
    var KUBAI_DUOTONE = {
      'circle-check':
        '<g data-l="all"><g data-l="0"><path d="M1 8A7 7 0 1 1 15 8A7 7 0 1 1 1 8Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g><g data-l="1"><path d="M5.25 7.75L7.25 9.75L10.75 6.25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g></g>',
      info: '<g data-l="all"><g data-l="0"><path d="M1 8A7 7 0 1 1 15 8A7 7 0 1 1 1 8Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g><g data-l="1"><path d="M8 7.625V11.625" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g><g data-l="2"><path d="M6.875 4.75A1.125 1.125 0 1 1 9.125 4.75A1.125 1.125 0 1 1 6.875 4.75Z" fill="currentColor"/></g></g>',
      layers:
        '<g data-l="all"><g data-l="0"><path d="M7.177 2.223C7.517 2.09 7.763 1.993 8 1.993C8.237 1.993 8.483 2.09 8.823 2.223L10.735 2.975C12.496 3.666 13.265 3.968 13.265 4.65C13.265 5.332 12.496 5.634 10.735 6.325L8.823 7.077C8.483 7.21 8.237 7.307 8 7.307C7.763 7.307 7.517 7.21 7.177 7.077L5.265 6.325C3.504 5.634 2.735 5.332 2.735 4.65C2.735 3.968 3.504 3.666 5.265 2.975Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g><g data-l="1"><path d="M1 7.26C1 6.887 1 6.428 1.328 6.205C1.655 5.981 2.083 6.149 2.43 6.286L7.342 8.215C7.614 8.322 7.811 8.4 8 8.4C8.189 8.4 8.386 8.322 8.658 8.215L13.57 6.286C13.917 6.149 14.345 5.981 14.672 6.205C15 6.428 15 6.887 15 7.26L15 7.26C15 7.434 15 7.694 14.87 7.885C14.739 8.076 14.497 8.172 14.336 8.235L8.658 10.465C8.386 10.572 8.189 10.65 8 10.65C7.811 10.65 7.614 10.572 7.342 10.465L1.664 8.235C1.503 8.172 1.261 8.076 1.13 7.885C1 7.694 1 7.434 1 7.26Z" fill="currentColor"/></g><g data-l="2"><path d="M1 10.584C1 10.211 1 9.752 1.328 9.529C1.655 9.305 2.083 9.473 2.43 9.61L7.342 11.539C7.614 11.646 7.811 11.724 8 11.724C8.189 11.724 8.386 11.646 8.658 11.539L13.57 9.61C13.917 9.473 14.345 9.305 14.672 9.529C15 9.752 15 10.211 15 10.584L15 10.584C15 10.758 15 11.018 14.87 11.209C14.739 11.4 14.497 11.496 14.336 11.559L8.658 13.789C8.386 13.896 8.189 13.974 8 13.974C7.811 13.974 7.614 13.896 7.342 13.789L1.664 11.559C1.503 11.496 1.261 11.4 1.13 11.209C1 11.018 1 10.758 1 10.584Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g></g>',
      folder:
        '<defs><mask id="__K__-g1" maskUnits="userSpaceOnUse" x="-2" y="-2" width="20" height="20"><rect x="-2" y="-2" width="20" height="20" fill="#fff"/><g data-l="1"><path d="M1 4.7C1 3.586 1 2.879 1.439 2.439C1.879 2 2.586 2 3.7 2L5 2C5.415 2 6.121 2 6.561 2.439C7 2.879 7 3.586 7 4L7 4L10.5 4C12.357 4 13.536 4 14.268 4.732C15 5.464 15 6.643 15 8.5L15 9.5C15 11.357 15 12.536 14.268 13.268C13.536 14 12.357 14 10.5 14L5.5 14C3.643 14 2.464 14 1.732 13.268C1 12.536 1 11.357 1 9.5Z" fill="#000" stroke="#000" stroke-width="2" stroke-linejoin="round"/></g></mask></defs><g data-l="all"><g mask="url(#__K__-g1)"><g data-l="0"><path d="M6.5 8.2C6.5 7.085 6.5 6.379 6.939 5.939C7.379 5.5 8.085 5.5 9.2 5.5L10.3 5.5C11.415 5.5 12.121 5.5 12.561 5.939C13 6.379 13 7.085 13 8.2L13 9.3C13 10.415 13 11.121 12.561 11.561C12.121 12 11.415 12 10.3 12L9.2 12C8.085 12 7.379 12 6.939 11.561C6.5 11.121 6.5 10.415 6.5 9.3Z" fill="currentColor"/></g></g><g data-l="1"><path d="M1 4.7C1 3.586 1 2.879 1.439 2.439C1.879 2 2.586 2 3.7 2L5 2C5.415 2 6.121 2 6.561 2.439C7 2.879 7 3.586 7 4L7 4L10.5 4C12.357 4 13.536 4 14.268 4.732C15 5.464 15 6.643 15 8.5L15 9.5C15 11.357 15 12.536 14.268 13.268C13.536 14 12.357 14 10.5 14L5.5 14C3.643 14 2.464 14 1.732 13.268C1 12.536 1 11.357 1 9.5Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g><g data-l="2"><path d="M9 11.375C9 11.03 9.28 10.75 9.625 10.75L12.375 10.75C12.72 10.75 13 11.03 13 11.375L13 11.375C13 11.72 12.72 12 12.375 12L9.625 12C9.28 12 9 11.72 9 11.375Z" fill="currentColor"/></g></g>',
      tag: '<g data-l="all"><g data-l="0"><path d="M1.899 9.71C1.321 9.004 0.938 8.535 0.938 8C0.938 7.465 1.321 6.996 1.899 6.29L4.19 3.49C4.524 3.082 4.764 2.789 5.068 2.644C5.373 2.5 5.751 2.5 6.279 2.5L10.5 2.5C12.357 2.5 13.536 2.5 14.268 3.232C15 3.964 15 5.143 15 7L15 9C15 10.857 15 12.036 14.268 12.768C13.536 13.5 12.357 13.5 10.5 13.5L6.279 13.5C5.751 13.5 5.373 13.5 5.068 13.356C4.764 13.211 4.524 12.918 4.19 12.51Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g><g data-l="1"><path d="M4.25 8A1.25 1.25 0 1 1 6.75 8A1.25 1.25 0 1 1 4.25 8Z" fill="currentColor"/></g></g>',
      bell: '<defs><mask id="__K__-g1" maskUnits="userSpaceOnUse" x="-2" y="-2" width="20" height="20"><rect x="-2" y="-2" width="20" height="20" fill="#fff"/><g data-l="1"><path d="M6.75 3.25A1.25 1.25 0 1 1 9.25 3.25A1.25 1.25 0 1 1 6.75 3.25ZM6.25 12.639C6.25 12.424 6.424 12.25 6.639 12.25L9.361 12.25C9.576 12.25 9.75 12.424 9.75 12.639L9.75 12.639C9.75 13.391 9.141 14 8.389 14L7.611 14C6.859 14 6.25 13.391 6.25 12.639Z" fill="#000" stroke="#000" stroke-width="1.846" stroke-linejoin="round"/></g></mask></defs><g transform="translate(8 8) scale(1.083) translate(-8 -8)"><g data-l="all"><g mask="url(#__K__-g1)"><g data-l="0"><path d="M3 10.5V8a5 5 0 0 1 10 0V10.5ZM2 10.5C2 10.086 2.336 9.75 2.75 9.75L13.25 9.75C13.664 9.75 14 10.086 14 10.5L14 10.5C14 10.914 13.664 11.25 13.25 11.25L2.75 11.25C2.336 11.25 2 10.914 2 10.5Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g></g><g data-l="1"><path d="M6.75 3.25A1.25 1.25 0 1 1 9.25 3.25A1.25 1.25 0 1 1 6.75 3.25ZM6.25 12.639C6.25 12.424 6.424 12.25 6.639 12.25L9.361 12.25C9.576 12.25 9.75 12.424 9.75 12.639L9.75 12.639C9.75 13.391 9.141 14 8.389 14L7.611 14C6.859 14 6.25 13.391 6.25 12.639Z" fill="currentColor"/></g></g></g>',
      history:
        '<g data-l="all"><g data-l="0"><path d="M3.757 3.757A6 6 0 1 1 2.091 9.042" fill="none" stroke="#000" style="stroke:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g><g data-l="1"><path d="M1.089 4.777C1.152 3.644 1.194 2.869 1.8 2.637C2.406 2.406 2.955 2.955 3.757 3.757L3.757 3.757C4.56 4.56 5.109 5.109 4.877 5.714C4.646 6.32 3.871 6.363 2.738 6.425L2.738 6.425C2.172 6.457 1.662 6.485 1.346 6.169C1.03 5.853 1.058 5.343 1.089 4.777Z" fill="currentColor"/></g><g data-l="2"><path d="M8 4.75V8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g><g data-l="3"><path d="M8 8H10.25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g></g>',
      'triangle-alert':
        '<g data-l="all"><g data-l="0"><path d="M4.913 5.145C6.187 3.021 6.868 1.887 8 1.887C9.132 1.887 9.813 3.021 11.087 5.145L13.129 8.548C14.479 10.798 15.182 11.971 14.608 12.985C14.034 14 12.666 14 10.042 14L5.958 14C3.334 14 1.966 14 1.392 12.985C0.818 11.971 1.521 10.798 2.871 8.548Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g><g data-l="1"><path d="M8 6V8.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g><g data-l="2"><path d="M6.875 11.375A1.125 1.125 0 1 1 9.125 11.375A1.125 1.125 0 1 1 6.875 11.375Z" fill="currentColor"/></g></g>',
      'wifi-off':
        '<defs><mask id="__K__-g4" maskUnits="userSpaceOnUse" x="-2" y="-2" width="20" height="20"><rect x="-2" y="-2" width="20" height="20" fill="#fff"/><g data-l="4"><path d="M3.25 3.25L12.75 12.75" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g></mask></defs><g data-l="all"><g mask="url(#__K__-g4)"><g data-l="0"><path d="M1.368 4.625A11.556 11.556 0 0 1 14.632 4.625A0.75 0.75 0 0 1 14.784 5.711L14.626 5.906A0.75 0.75 0 0 1 13.614 6.049A9.806 9.806 0 0 0 2.386 6.049A0.75 0.75 0 0 1 1.374 5.906L1.216 5.711A0.75 0.75 0 0 1 1.368 4.625Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g></g><g mask="url(#__K__-g4)"><g data-l="1"><path d="M3.119 6.759A8.806 8.806 0 0 1 12.881 6.759A0.75 0.75 0 0 1 13.048 7.856L12.89 8.051A0.75 0.75 0 0 1 11.893 8.204A7.056 7.056 0 0 0 4.107 8.204A0.75 0.75 0 0 1 3.11 8.051L2.952 7.856A0.75 0.75 0 0 1 3.119 6.759Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g></g><g mask="url(#__K__-g4)"><g data-l="2"><path d="M4.892 8.891A6.056 6.056 0 0 1 11.108 8.891A0.75 0.75 0 0 1 11.306 10.007L11.147 10.203A0.75 0.75 0 0 1 10.183 10.378A4.306 4.306 0 0 0 5.817 10.378A0.75 0.75 0 0 1 4.853 10.203L4.694 10.007A0.75 0.75 0 0 1 4.892 8.891Z" fill="currentColor"/></g></g><g mask="url(#__K__-g4)"><g data-l="3"><path d="M6.765 11.022A3.306 3.306 0 0 1 9.235 11.022A0.75 0.75 0 0 1 9.538 12.19L8.777 13.129A1 1 0 0 1 7.223 13.129L6.462 12.19A0.75 0.75 0 0 1 6.765 11.022Z" fill="currentColor"/></g></g><g data-l="4"><path d="M3.25 3.25L12.75 12.75" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g></g>',
      lock: '<defs><mask id="__K__-g1" maskUnits="userSpaceOnUse" x="-2" y="-2" width="20" height="20"><rect x="-2" y="-2" width="20" height="20" fill="#fff"/><g data-l="1"><path d="M2 10.1C2 8.614 2 7.672 2.586 7.086C3.172 6.5 4.114 6.5 5.6 6.5L10.4 6.5C11.886 6.5 12.828 6.5 13.414 7.086C14 7.672 14 8.614 14 10.1L14 11.4C14 12.886 14 13.828 13.414 14.414C12.828 15 11.886 15 10.4 15L5.6 15C4.114 15 3.172 15 2.586 14.414C2 13.828 2 12.886 2 11.4Z" fill="#000" stroke="#000" stroke-width="2" stroke-linejoin="round"/></g></mask></defs><g data-l="all"><g mask="url(#__K__-g1)"><g data-l="0"><path d="M4.75 7V5a3.25 3.25 0 0 1 6.5 0V7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g></g><g data-l="1"><path d="M2 10.1C2 8.614 2 7.672 2.586 7.086C3.172 6.5 4.114 6.5 5.6 6.5L10.4 6.5C11.886 6.5 12.828 6.5 13.414 7.086C14 7.672 14 8.614 14 10.1L14 11.4C14 12.886 14 13.828 13.414 14.414C12.828 15 11.886 15 10.4 15L5.6 15C4.114 15 3.172 15 2.586 14.414C2 13.828 2 12.886 2 11.4Z" fill="#000" style="fill:var(--kd-b,color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base)))"/></g><g data-l="2"><path d="M7.25 10C7.25 9.586 7.586 9.25 8 9.25L8 9.25C8.414 9.25 8.75 9.586 8.75 10L8.75 11.5C8.75 11.914 8.414 12.25 8 12.25L8 12.25C7.586 12.25 7.25 11.914 7.25 11.5Z" fill="currentColor"/></g></g>',
    };

    function KubaiDuotone(props) {
      var name = props.name;
      var size = props.size || 48;
      var raw = KUBAI_DUOTONE[name];
      var idRef = useRef(null);
      if (!idRef.current) idRef.current = 'emkbi-' + name + '-' + ++kubaiUidSeq;
      if (!raw) return null;
      var html = raw.replace(/__K__/g, idRef.current);
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        className: 'em-kbi em-kbi-' + name + (props.neutral ? ' is-neutral' : ''),
        'aria-hidden': 'true',
        focusable: 'false',
        dangerouslySetInnerHTML: { __html: html },
      });
    }

    function EmptyWireframe(props) {
      var variant = props.variant || 'profiles';
      var idRef = useRef(null);
      if (!idRef.current) idRef.current = 'emwf-' + variant + '-' + ++kubaiUidSeq;
      var fid = idRef.current + '-sh';
      var defs = h(
        'defs',
        null,
        h(
          'filter',
          { id: fid, x: '-20%', y: '-20%', width: '140%', height: '150%' },
          h('feOffset', { dx: 0, dy: 2, in: 'SourceAlpha', result: 'off' }),
          h('feGaussianBlur', { stdDeviation: 1.5, in: 'off', result: 'blur' }),
          h('feComponentTransfer', { in: 'blur', result: 'alpha' }, h('feFuncA', { type: 'linear', slope: 0.06 })),
          h('feMerge', null, h('feMergeNode', { in: 'alpha' }), h('feMergeNode', { in: 'SourceGraphic' })),
        ),
      );
      if (variant === 'search') {
        return h(
          'svg',
          {
            width: 80,
            height: 60,
            viewBox: '0 0 80 60',
            fill: 'none',
            'aria-hidden': 'true',
            focusable: 'false',
            className: 'em-es-wf',
          },
          defs,
          h(
            'g',
            { filter: 'url(#' + fid + ')' },
            h('rect', {
              x: 14,
              y: 14,
              width: 42,
              height: 32,
              rx: 10,
              fill: 'var(--em-wf-surface)',
              stroke: 'var(--em-wf-line)',
              strokeWidth: 1,
            }),
          ),
          h('rect', { x: 21, y: 23, width: 18, height: 5, rx: 2.5, fill: 'var(--em-wf-title)' }),
          h('rect', { x: 21, y: 32, width: 26, height: 4, rx: 2, fill: 'var(--em-wf-bar)' }),
          h('circle', { cx: 55, cy: 36, r: 7.5, fill: 'var(--em-wf-surface)', stroke: 'var(--em-wf-line)', strokeWidth: 1.5 }),
          h('line', { x1: 60.5, y1: 41.5, x2: 65, y2: 46, stroke: 'var(--em-wf-line)', strokeWidth: 1.5, strokeLinecap: 'round' }),
        );
      }
      if (variant === 'locked') {
        return h(
          'svg',
          {
            width: 120,
            height: 90,
            viewBox: '0 0 120 90',
            fill: 'none',
            'aria-hidden': 'true',
            focusable: 'false',
            className: 'em-es-wf',
          },
          defs,
          h(
            'g',
            { filter: 'url(#' + fid + ')' },
            h('rect', {
              x: 18,
              y: 18,
              width: 84,
              height: 54,
              rx: 11,
              fill: 'var(--em-wf-surface)',
              stroke: 'var(--em-wf-line)',
              strokeWidth: 1,
            }),
          ),
          h('rect', { x: 28, y: 28, width: 32, height: 5, rx: 2.5, fill: 'var(--em-wf-title)' }),
          h('rect', { x: 28, y: 39, width: 64, height: 4, rx: 2, fill: 'var(--em-wf-bar)' }),
          h('rect', { x: 28, y: 49, width: 48, height: 4, rx: 2, fill: 'var(--em-wf-slot)' }),
          h(
            'g',
            { filter: 'url(#' + fid + ')' },
            h('circle', { cx: 92, cy: 60, r: 13, fill: 'var(--em-wf-surface)', stroke: 'var(--em-wf-line)', strokeWidth: 1 }),
          ),
          h('path', {
            d: 'M88.5 59v-2a3.5 3.5 0 0 1 7 0v2',
            fill: 'none',
            stroke: 'var(--em-wf-neutral)',
            strokeWidth: 1.5,
            strokeLinecap: 'round',
          }),
          h('rect', { x: 86.5, y: 59, width: 11, height: 8, rx: 2, fill: 'var(--em-wf-neutral)' }),
          h('circle', { cx: 92, cy: 63, r: 1.1, fill: 'var(--em-wf-surface)' }),
        );
      }
      if (variant === 'vars') {
        return h(
          'svg',
          {
            width: 120,
            height: 90,
            viewBox: '0 0 120 90',
            fill: 'none',
            'aria-hidden': 'true',
            focusable: 'false',
            className: 'em-es-wf',
          },
          defs,
          h(
            'g',
            { filter: 'url(#' + fid + ')' },
            h('rect', {
              x: 16,
              y: 16,
              width: 88,
              height: 58,
              rx: 11,
              fill: 'var(--em-wf-surface)',
              stroke: 'var(--em-wf-line)',
              strokeWidth: 1,
            }),
          ),
          [28, 44, 60].map(function (y, idx) {
            return h(
              'g',
              { key: y },
              h('circle', { cx: 27, cy: y + 2, r: 2.5, fill: idx === 0 ? 'var(--em-wf-title)' : 'var(--em-wf-bar)' }),
              h('rect', {
                x: 35,
                y: y,
                width: idx === 1 ? 30 : 24,
                height: 4,
                rx: 2,
                fill: idx === 0 ? 'var(--em-wf-title)' : 'var(--em-wf-bar)',
              }),
              h('rect', { x: 70, y: y, width: 22, height: 4, rx: 2, fill: 'var(--em-wf-slot)' }),
            );
          }),
          h('circle', { cx: 98, cy: 68, r: 9, fill: 'var(--em-wf-accent)' }),
          h('path', { d: 'M98 64.5v7M94.5 68h7', stroke: '#fff', strokeWidth: 1.6, strokeLinecap: 'round' }),
        );
      }
      if (variant === 'subgroups') {
        return h(
          'svg',
          {
            width: 120,
            height: 90,
            viewBox: '0 0 120 90',
            fill: 'none',
            'aria-hidden': 'true',
            focusable: 'false',
            className: 'em-es-wf',
          },
          defs,
          h(
            'g',
            { filter: 'url(#' + fid + ')' },
            h('rect', {
              x: 14,
              y: 18,
              width: 43,
              height: 52,
              rx: 10,
              fill: 'var(--em-wf-surface)',
              stroke: 'var(--em-wf-line)',
              strokeWidth: 1,
            }),
          ),
          h('rect', { x: 22, y: 27, width: 22, height: 5, rx: 2.5, fill: 'var(--em-wf-title)' }),
          h('rect', { x: 22, y: 38, width: 27, height: 4, rx: 2, fill: 'var(--em-wf-bar)' }),
          h('rect', { x: 22, y: 47, width: 20, height: 4, rx: 2, fill: 'var(--em-wf-slot)' }),
          h('rect', { x: 22, y: 56, width: 25, height: 4, rx: 2, fill: 'var(--em-wf-slot)' }),
          h(
            'g',
            { filter: 'url(#' + fid + ')' },
            h('rect', {
              x: 63,
              y: 18,
              width: 43,
              height: 52,
              rx: 10,
              fill: 'var(--em-wf-surface)',
              stroke: 'var(--em-wf-line)',
              strokeWidth: 1,
            }),
          ),
          h('rect', { x: 71, y: 27, width: 18, height: 5, rx: 2.5, fill: 'var(--em-wf-title)' }),
          h('rect', { x: 71, y: 38, width: 26, height: 4, rx: 2, fill: 'var(--em-wf-bar)' }),
          h('rect', { x: 71, y: 47, width: 22, height: 4, rx: 2, fill: 'var(--em-wf-slot)' }),
          h('circle', { cx: 100, cy: 66, r: 9, fill: 'var(--em-wf-accent)' }),
          h('path', { d: 'M100 62.5v7M96.5 66h7', stroke: '#fff', strokeWidth: 1.6, strokeLinecap: 'round' }),
        );
      }
      // default: profiles
      return h(
        'svg',
        {
          width: 120,
          height: 90,
          viewBox: '0 0 120 90',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          className: 'em-es-wf',
        },
        defs,
        h(
          'g',
          { filter: 'url(#' + fid + ')' },
          h('rect', {
            x: 22,
            y: 16,
            width: 64,
            height: 48,
            rx: 10,
            fill: 'var(--em-wf-surface)',
            stroke: 'var(--em-wf-line)',
            strokeWidth: 1,
            opacity: 0.72,
          }),
        ),
        h(
          'g',
          { filter: 'url(#' + fid + ')' },
          h('rect', {
            x: 30,
            y: 24,
            width: 68,
            height: 50,
            rx: 11,
            fill: 'var(--em-wf-surface)',
            stroke: 'var(--em-wf-line)',
            strokeWidth: 1,
          }),
        ),
        h('rect', { x: 40, y: 34, width: 30, height: 5, rx: 2.5, fill: 'var(--em-wf-title)' }),
        h('rect', { x: 40, y: 45, width: 46, height: 4, rx: 2, fill: 'var(--em-wf-bar)' }),
        h('rect', { x: 40, y: 54, width: 32, height: 4, rx: 2, fill: 'var(--em-wf-slot)' }),
        h('rect', { x: 40, y: 63, width: 20, height: 4, rx: 2, fill: 'var(--em-wf-slot)' }),
        h('circle', { cx: 96, cy: 70, r: 9, fill: 'var(--em-wf-accent)' }),
        h('path', { d: 'M96 66.5v7M92.5 70h7', stroke: '#fff', strokeWidth: 1.6, strokeLinecap: 'round' }),
      );
    }

    function mapApiError(err) {
      var raw = String((err && err.message) || err || '');
      var status = err && err.status;
      var code = (err && err.code) || '';
      var isOffline =
        (typeof navigator !== 'undefined' && navigator.onLine === false) ||
        /failed to fetch|networkerror|load failed|err_connection|econnrefused|econnreset/i.test(raw);
      if (status === 403 || /\bHTTP 403\b|forbidden|trust/i.test(raw)) {
        return {
          kind: 'noaccess',
          code: '403',
          titleKey: 'empty.noAccessTitle',
          descKey: 'empty.noAccessDesc',
          raw: raw,
        };
      }
      if (code === 'access-denied' || /access-denied|UnauthorizedAccess|拒绝访问|提升/.test(raw)) {
        return {
          kind: 'noaccess',
          code: 'access-denied',
          titleKey: 'empty.adminRequired',
          descKey: '',
          raw: raw,
        };
      }
      if (isOffline) {
        return {
          kind: 'offline',
          code: 'offline',
          titleKey: 'empty.offlineTitle',
          descKey: 'empty.offlineDesc',
          raw: raw,
        };
      }
      return {
        kind: 'failed',
        code: code || (status ? String(status) : 'error'),
        titleKey: 'empty.loadFailedTitle',
        descKey: 'empty.loadFailedDesc',
        raw: raw,
      };
    }

    /* 状态切换按钮：busy 时锁定按下瞬间宽度并居中转圈；文案变化时 240ms 缓动宽度并交叉淡入淡出。 */
    function SwapLabelButton(props) {
      var label = props.label || '';
      var busy = props.busy === true;
      var btnRef = useRef(null);
      var measureRef = useRef(null);
      var widthState = useState(null);
      var width = widthState[0];
      var setWidth = widthState[1];
      var lockedRef = useRef(null);
      var prevLabelRef = useRef(label);
      var swapState = useState(0);
      var swapTick = swapState[0];
      var setSwapTick = swapState[1];
      var timerRef = useRef(0);

      useLayoutEffect(
        function () {
          var el = btnRef.current;
          if (!el) return;
          if (busy) {
            if (lockedRef.current == null) {
              lockedRef.current = Math.ceil(el.getBoundingClientRect().width);
            }
            setWidth(lockedRef.current);
            return;
          }
          lockedRef.current = null;
          var m = measureRef.current;
          if (!m) return;
          var targetW = Math.ceil(m.getBoundingClientRect().width) + 2;
          if (prevLabelRef.current !== label) {
            prevLabelRef.current = label;
            if (sbReducedMotion()) {
              setWidth(null);
              return;
            }
            setWidth(Math.ceil(el.getBoundingClientRect().width));
            setSwapTick(function (n) {
              return n + 1;
            });
            requestAnimationFrame(function () {
              setWidth(targetW);
            });
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(function () {
              setWidth(null);
              timerRef.current = 0;
            }, 260);
          }
        },
        [label, busy],
      );

      useEffect(function () {
        return function () {
          if (timerRef.current) clearTimeout(timerRef.current);
        };
      }, []);

      var style = Object.assign({}, props.style || {});
      if (width != null) {
        style.width = width + 'px';
      }

      return h(
        'button',
        {
          ref: btnRef,
          className: 'em-btn em-swap-btn ' + (props.className || ''),
          type: 'button',
          disabled: props.disabled === true || busy,
          style: style,
          onClick: props.onClick,
          'aria-busy': busy ? 'true' : undefined,
        },
        h(
          'span',
          { ref: measureRef, className: 'em-swap-measure', 'aria-hidden': 'true' },
          props.icon ? Icon(props.icon, 13) : null,
          label,
        ),
        busy
          ? h('span', { className: 'em-swap-spin', 'aria-hidden': 'true' }, h('span', { className: 'em-swap-spinner' }))
          : h(
              'span',
              { key: 'lbl:' + swapTick, className: 'em-swap-face' + (swapTick > 0 ? ' swap-in' : '') },
              props.icon ? Icon(props.icon, 13) : null,
              label,
            ),
      );
    }

    function EmptyState(props) {
      var size = props.size || 'page';
      var kind = props.kind || 'first';
      var showDetailsState = useState(false);
      var showDetails = showDetailsState[0];
      var setShowDetails = showDetailsState[1];

      if (size === 'menu') {
        return h('div', { className: 'em-es em-es-menu' + (props.className ? ' ' + props.className : '') }, props.title);
      }

      if (size === 'row') {
        return h(
          'div',
          { className: 'em-es em-es-row' + (props.className ? ' ' + props.className : '') },
          h('span', { className: 'em-es-row-title' }, props.title),
          props.primaryAction
            ? h(
                'button',
                {
                  className: 'em-btn ghost em-es-inline-btn',
                  type: 'button',
                  disabled: props.primaryAction.disabled === true,
                  onClick: function (e) {
                    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
                    props.primaryAction.onClick(e);
                  },
                },
                props.primaryAction.icon ? Icon(props.primaryAction.icon, 13) : null,
                props.primaryAction.label,
              )
            : null,
        );
      }

      if (size === 'card') {
        return h(
          'div',
          { className: 'em-es em-es-card' + (props.className ? ' ' + props.className : '') },
          props.picture
            ? h('span', { className: 'em-es-tile' + (kind === 'done' ? ' is-neutral' : ''), 'aria-hidden': 'true' }, props.picture)
            : null,
          h('span', { className: 'em-es-card-title' }, props.title),
          kind !== 'done' && props.primaryAction
            ? h(
                'button',
                {
                  className: 'em-btn ghost em-es-card-btn',
                  type: 'button',
                  disabled: props.primaryAction.disabled === true,
                  onClick: function (e) {
                    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
                    props.primaryAction.onClick(e);
                  },
                },
                props.primaryAction.icon ? Icon(props.primaryAction.icon, 13) : null,
                props.primaryAction.label,
              )
            : null,
        );
      }

      // size === 'page'
      var isDone = kind === 'done';
      var isNoResults = kind === 'search';
      var isFailed = kind === 'failed' || kind === 'offline' || kind === 'noaccess';
      var primCls = 'em-btn ' + ((props.primaryAction && props.primaryAction.variant) || (isNoResults || isFailed ? '' : 'primary')).trim();
      var secCls =
        'em-btn ' + ((props.secondaryAction && props.secondaryAction.variant) || (isNoResults || isFailed ? 'ghost' : '')).trim();
      var hasButtons = !isDone && (props.primaryAction || props.secondaryAction || props.details);

      return h(
        'div',
        {
          className: 'em-es em-es-page' + (props.compact ? ' is-compact' : '') + (props.className ? ' ' + props.className : ''),
          role: props.role || (isFailed ? 'alert' : undefined),
        },
        props.picture
          ? h(
              'div',
              { className: 'em-es-pic' + (isDone || kind === 'noaccess' ? ' is-neutral' : ''), 'aria-hidden': 'true' },
              props.picture,
            )
          : null,
        props.title ? h('div', { className: 'em-es-title' }, props.title) : null,
        props.description ? h('div', { className: 'em-es-desc' }, props.description) : null,
        hasButtons
          ? h(
              'div',
              { className: 'em-es-actions' },
              props.primaryAction
                ? h(SwapLabelButton, {
                    className: primCls.replace(/^em-btn\s*/, ''),
                    label: props.primaryAction.label,
                    icon: props.primaryAction.icon,
                    busy: props.primaryAction.spinning === true,
                    disabled: props.primaryAction.disabled === true,
                    onClick: props.primaryAction.onClick,
                  })
                : null,
              props.secondaryAction
                ? h(SwapLabelButton, {
                    className: secCls.replace(/^em-btn\s*/, ''),
                    label: props.secondaryAction.label,
                    icon: props.secondaryAction.icon,
                    disabled: props.secondaryAction.disabled === true,
                    onClick: props.secondaryAction.onClick,
                  })
                : props.details
                  ? h(SwapLabelButton, {
                      className: 'ghost',
                      label: showDetails ? tt('dialog.hideDetails') : tt('dialog.details'),
                      onClick: function () {
                        setShowDetails(function (v) {
                          return !v;
                        });
                      },
                    })
                  : null,
            )
          : null,
        props.details
          ? h(
              'div',
              { className: 'em-reveal em-es-details-wrap' + (showDetails ? ' open' : '') },
              h('div', null, h('pre', { className: 'em-es-details' }, String(props.details))),
            )
          : null,
      );
    }

    /* ------------------------------------------------------------------ */
    /* 样式                                                                */
    /* ------------------------------------------------------------------ */
    function Checkbox(props) {
      var p = props || {};
      return h(
        'label',
        { className: 'em-cb', style: p.style || null },
        h('input', {
          type: 'checkbox',
          checked: p.checked === true,
          disabled: p.disabled === true,
          onChange: function (e) {
            if (typeof p.onChange === 'function') p.onChange(e.target.checked);
          },
        }),
        h('span', { className: 'em-cb-box' }, Icon('check', 11)),
        p.label ? h('span', null, p.label) : null,
      );
    }

    function renderCollapsedChips(list, maxVisible, keyPrefix) {
      var arr = list || [];
      var shown = arr.slice(0, maxVisible);
      var rest = arr.slice(maxVisible);
      var els = shown.map(function (item, idx) {
        return h('span', { key: keyPrefix + ':' + idx, className: 'em-tagplain' }, item);
      });
      if (rest.length) {
        els.push(
          h(
            'span',
            {
              key: keyPrefix + ':more',
              className: 'em-tagplain em-num',
              tabIndex: 0,
              title: rest.join(', '),
              'aria-label': '+' + rest.length + ': ' + rest.join(', '),
            },
            '+' + rest.length,
          ),
        );
      }
      return els;
    }

    /* 单行变量视图：从 EnvManagerPanel 抽出的独立组件，用 React.memo 包裹，缩小巨型组件体积。 */
    var VarRowView = React.memo(function VarRowView(props) {
      var it = props.item;
      var valueText = props.showValues ? (it.value === '' ? '∅' : it.value) : '••••••';
      var tagNames = props.tagNames || [];
      var menuMountedState = useState(!!props.menuOpen);
      var menuMounted = menuMountedState[0];
      var setMenuMounted = menuMountedState[1];
      var menuOpenState = useState(false);
      var menuVisible = menuOpenState[0];
      var setMenuVisible = menuOpenState[1];
      var menuTimerRef = useRef(0);
      var menuRafRef = useRef(0);

      useEffect(
        function () {
          if (menuTimerRef.current) {
            clearTimeout(menuTimerRef.current);
            menuTimerRef.current = 0;
          }
          if (menuRafRef.current) {
            cancelAnimationFrame(menuRafRef.current);
            menuRafRef.current = 0;
          }
          if (props.menuOpen) {
            setMenuMounted(true);
            if (sbReducedMotion()) {
              setMenuVisible(true);
            } else {
              menuRafRef.current = requestAnimationFrame(function () {
                menuRafRef.current = requestAnimationFrame(function () {
                  setMenuVisible(true);
                });
              });
            }
          } else {
            setMenuVisible(false);
            if (menuMounted) {
              var delay = sbReducedMotion() ? EM_MOTION.reducedFade : EM_MOTION.accordionClose;
              menuTimerRef.current = setTimeout(function () {
                setMenuMounted(false);
                menuTimerRef.current = 0;
              }, delay);
            }
          }
          return function () {
            if (menuTimerRef.current) clearTimeout(menuTimerRef.current);
            if (menuRafRef.current) cancelAnimationFrame(menuRafRef.current);
          };
        },
        [props.menuOpen],
      );

      var row = h(
        'div',
        { className: 'em-row' },
        h('input', {
          className: 'em-check',
          type: 'checkbox',
          checked: props.selected === true,
          onChange: function () {
            props.onToggle(it.name);
          },
          'aria-label': it.name,
        }),
        h(
          'button',
          {
            className: 'em-name copyable',
            type: 'button',
            title: tt('row.copyKey') + ' · ' + it.name,
            'aria-label': tt('row.copyKey') + ' · ' + it.name,
            onClick: function () {
              props.onCopy(it, false);
            },
          },
          it.name,
        ),
        it.sensitive
          ? h(
              'span',
              { title: tt('row.locked'), style: { color: 'var(--dsw-alias-state-error-primary)', lineHeight: 0, flex: 'none' } },
              Icon('lock', 13),
            )
          : null,
        h(
          'button',
          {
            className: 'em-val em-val-copy',
            type: 'button',
            title: props.showValues ? tt('row.copyKV') + ' · ' + it.value : tt('toast.showFirst'),
            'aria-label': props.showValues ? tt('row.copyKV') + ' · ' + it.name : tt('toast.showFirst'),
            onClick: function () {
              props.onCopy(it, true);
            },
          },
          h('span', null, valueText),
          h('span', { className: 'em-val-copyicon', 'aria-hidden': true }, Icon('copy', 12)),
        ),
        props.note ? h('span', { className: 'em-note', title: props.note }, props.note) : null,
        h(
          'span',
          { className: 'em-badges' },
          props.changedAdded
            ? h(
                'span',
                {
                  className: 'em-tag',
                  style: {
                    color: 'var(--dsw-alias-state-success-primary)',
                    background: 'color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent)',
                  },
                },
                tt('change.added'),
              )
            : null,
          props.changedUpdated
            ? h(
                'span',
                {
                  className: 'em-tag',
                  style: {
                    color: 'var(--dsw-alias-state-warn-primary)',
                    background: 'color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent)',
                  },
                },
                tt('change.updated'),
              )
            : null,
          (it.sources || []).map(function (s) {
            return h('span', { key: s, className: 'em-badge ' + s, title: s }, tt('src.' + s));
          }),
        ),
        tagNames.length ? h('span', { className: 'em-badges' }, renderCollapsedChips(tagNames, 2, 'vtag:' + it.name)) : null,
        h(
          'span',
          { className: 'em-row-actions' + (props.menuOpen ? ' open' : '') },
          h(
            'button',
            {
              className: 'em-icon-btn',
              type: 'button',
              title: props.showValues ? tt('row.hide') : tt('row.reveal'),
              'aria-label': props.showValues ? tt('row.hide') : tt('row.reveal'),
              'aria-pressed': props.showValues ? 'true' : 'false',
              onClick: function () {
                if (typeof props.onRevealToggle === 'function') props.onRevealToggle(it.name);
              },
            },
            Icon(props.showValues ? 'eyeOff' : 'eye', 14),
          ),
          h(
            'button',
            {
              className: 'em-icon-btn em-row-more-btn' + (props.menuOpen ? ' open' : ''),
              type: 'button',
              title: tt('row.more'),
              'aria-label': tt('row.more'),
              'aria-expanded': props.menuOpen ? 'true' : 'false',
              onClick: function () {
                props.onMenuToggle(it.name);
              },
            },
            Icon('more', 14),
          ),
        ),
      );
      if (!menuMounted) return h('div', { key: it.name, className: 'em-var-row-shell', 'data-flip-var': it.name }, row);
      var menu = h(
        'div',
        {
          className: 'em-reveal em-rowmenu-reveal' + (menuVisible ? ' open' : ''),
          'aria-hidden': menuVisible ? 'false' : 'true',
        },
        h(
          'div',
          { className: 'em-rowmenu-inner' },
          h(
            'div',
            { className: 'em-rowmenu' },
            h(
              'button',
              {
                className: 'em-btn em-rowmenu-btn',
                type: 'button',
                tabIndex: menuVisible ? 0 : -1,
                onClick: function () {
                  props.onMeta(it);
                },
              },
              Icon('tag', 13),
              tt('row.editMeta'),
            ),
            h(
              'button',
              {
                className: 'em-btn em-rowmenu-btn',
                type: 'button',
                tabIndex: menuVisible ? 0 : -1,
                onClick: function () {
                  props.onValue(it);
                },
              },
              Icon('pencil', 13),
              tt('row.editValue'),
            ),
          ),
        ),
      );
      return h('div', { key: it.name, className: 'em-var-row-shell', 'data-flip-var': it.name }, row, menu);
    });

    /* 共享滚动区：原生滚动 + 覆盖式细条（隐藏系统条、16px 热区自绘拇指）。
       系统条是否常显由探针实测（overflow:scroll 的 offset/client 差），不按平台猜；
       拇指长度按可视份额计算并封顶 40%、下限 32px，长度变化缓入、位置每帧跟随。
       条本身 aria-hidden 且不可聚焦，可滚动元素保持原生键盘/触控/滚轮滚动。 */
    var sbProbeEl = null;
    var sbProbeClassic = null;
    function sbSystemClassic() {
      if (sbProbeClassic !== null) return sbProbeClassic;
      try {
        if (!sbProbeEl) {
          sbProbeEl = document.createElement('div');
          sbProbeEl.setAttribute('aria-hidden', 'true');
          sbProbeEl.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:100px;height:100px;overflow:scroll;visibility:hidden;';
          document.body.appendChild(sbProbeEl);
        }
        sbProbeClassic = sbProbeEl.offsetWidth - sbProbeEl.clientWidth > 0;
      } catch (ignored) {
        sbProbeClassic = true;
      }
      return sbProbeClassic;
    }
    function sbRemeasure() {
      sbProbeClassic = null;
      return sbSystemClassic();
    }
    var sbReducedMotionMql = null;
    var sbReducedMotionVal = null;
    function sbReducedMotion() {
      if (sbReducedMotionVal !== null) return sbReducedMotionVal;
      try {
        if (window.matchMedia) {
          sbReducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
          sbReducedMotionVal = !!sbReducedMotionMql.matches;
          var onChange = function (ev) {
            sbReducedMotionVal = !!(ev && ev.matches);
          };
          if (sbReducedMotionMql.addEventListener) sbReducedMotionMql.addEventListener('change', onChange);
          else if (sbReducedMotionMql.addListener) sbReducedMotionMql.addListener(onChange);
          return sbReducedMotionVal;
        }
      } catch (ignored) {
        /* ignore */
      }
      sbReducedMotionVal = false;
      return false;
    }
    function ScrollArea(props) {
      var elRef = useRef(null);
      var vBarRef = useRef(null);
      var hBarRef = useRef(null);
      var vTrackRef = useRef(null);
      var hTrackRef = useRef(null);
      var vThumbRef = useRef(null);
      var hThumbRef = useRef(null);
      var rafRef = useRef(0);
      var lastTRef = useRef(0);
      var lastPosRef = useRef({ v: -1, h: -1 });
      var lastChangeRef = useRef(0);
      var lenRef = useRef({ v: 0, h: 0 });
      var geomRef = useRef({ v: null, h: null });
      var hoverRef = useRef({ v: false, h: false });
      var dragRef = useRef(null);
      var pageRef = useRef(null);
      var prevStyleRef = useRef({
        vLen: '',
        vTr: '',
        hLen: '',
        hTr: '',
        vOv: null,
        vDr: null,
        vCl: null,
        vOp: '',
        vBt: '',
        hOv: null,
        hDr: null,
        hCl: null,
        hOp: '',
        hRt: '',
      });

      function geom(axis) {
        var el = elRef.current;
        if (!el) return null;
        return axis === 'v'
          ? { client: el.clientHeight, scroll: el.scrollHeight, pos: el.scrollTop }
          : { client: el.clientWidth, scroll: el.scrollWidth, pos: el.scrollLeft };
      }
      function trackLen(axis) {
        var t = axis === 'v' ? vTrackRef.current : hTrackRef.current;
        if (!t) return 0;
        var r = t.getBoundingClientRect();
        return axis === 'v' ? r.height : r.width;
      }
      function targetLen(g, tl) {
        if (!g || tl <= 0 || g.scroll <= g.client) return 0;
        var len = (tl * g.client) / g.scroll;
        len = Math.min(len, Math.max(32, tl * 0.4));
        return Math.min(Math.max(len, Math.min(32, tl)), tl);
      }
      function applyAxis(axis, g, tl, thumb, dt) {
        if (!g || !thumb) return { overflow: false, animating: false };
        var target = targetLen(g, tl);
        var prev = lenRef.current[axis];
        var len = prev;
        var reduced = sbReducedMotion();
        if (!prev || reduced) len = target;
        else if (Math.abs(target - prev) > 0.01) {
          var stepDt = Math.min(Math.max(dt, 0), 0.1);
          len = prev + (target - prev) * (1 - Math.exp(-14 * stepDt));
          if (Math.abs(target - len) < 0.05) len = target;
        }
        lenRef.current[axis] = len;
        geomRef.current[axis] = { client: g.client, scroll: g.scroll, track: tl, len: len };
        if (target > 0 && tl > 0) {
          var range = g.scroll - g.client;
          var frac = range > 0 ? Math.min(1, Math.max(0, g.pos / range)) : 0;
          var offset = frac * Math.max(0, tl - len);
          var ps = prevStyleRef.current;
          var lenStr = len.toFixed(1) + 'px';
          if (axis === 'v') {
            var trV = 'translateY(' + offset.toFixed(1) + 'px)';
            if (ps.vLen !== lenStr) {
              ps.vLen = lenStr;
              thumb.style.height = lenStr;
            }
            if (ps.vTr !== trV) {
              ps.vTr = trV;
              thumb.style.transform = trV;
            }
          } else {
            var trH = 'translateX(' + offset.toFixed(1) + 'px)';
            if (ps.hLen !== lenStr) {
              ps.hLen = lenStr;
              thumb.style.width = lenStr;
            }
            if (ps.hTr !== trH) {
              ps.hTr = trH;
              thumb.style.transform = trH;
            }
          }
        }
        return { overflow: g.scroll > g.client + 0.5, animating: Math.abs(target - prev) > 0.05 && !reduced };
      }
      function update(dt, now) {
        // 先批量读取两轴几何尺寸，再统一写样式，避免 v 轴写入触发 h 轴强制回流。
        var gv = geom('v');
        var gh = geom('h');
        var tlv = trackLen('v');
        var tlh = trackLen('h');
        var rv = applyAxis('v', gv, tlv, vThumbRef.current, dt);
        var rh = applyAxis('h', gh, tlh, hThumbRef.current, dt);
        var classic = sbSystemClassic();
        var recent = now - lastChangeRef.current < 800;
        var dragging = dragRef.current;
        var ps = prevStyleRef.current;
        function apply(bar, axis, overflow, otherOverflow) {
          if (!bar) return;
          var isDrag = !!(dragging && dragging.axis === axis);
          var isOverlay = !classic;
          if (ps[axis + 'Ov'] !== overflow) {
            ps[axis + 'Ov'] = overflow;
            bar.classList.toggle('has', overflow);
          }
          if (ps[axis + 'Dr'] !== isDrag) {
            ps[axis + 'Dr'] = isDrag;
            bar.classList.toggle('drag', isDrag);
          }
          if (ps[axis + 'Cl'] !== isOverlay) {
            ps[axis + 'Cl'] = isOverlay;
            bar.classList.toggle('overlay', isOverlay);
          }
          var edgeVal = otherOverflow ? '16px' : '0px';
          if (axis === 'v') {
            if (ps.vBt !== edgeVal) {
              ps.vBt = edgeVal;
              bar.style.bottom = edgeVal;
            }
          } else {
            if (ps.hRt !== edgeVal) {
              ps.hRt = edgeVal;
              bar.style.right = edgeVal;
            }
          }
          var show = overflow && (classic || hoverRef.current[axis] || isDrag || recent);
          var opStr = show ? '1' : '0';
          if (ps[axis + 'Op'] !== opStr) {
            ps[axis + 'Op'] = opStr;
            bar.style.opacity = opStr;
          }
        }
        apply(vBarRef.current, 'v', rv.overflow, rh.overflow);
        apply(hBarRef.current, 'h', rh.overflow, rv.overflow);
        return rv.animating || rh.animating;
      }
      function frame(t) {
        rafRef.current = 0;
        var el = elRef.current;
        if (!el) return;
        var now = typeof t === 'number' ? t : window.performance.now();
        var dt = lastTRef.current ? (now - lastTRef.current) / 1000 : 0.016;
        lastTRef.current = now;
        var pg = pageRef.current;
        if (pg) {
          var p = Math.min(1, (now - pg.start) / 260);
          var eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
          if (pg.axis === 'v') el.scrollTop = pg.from + (pg.to - pg.from) * eased;
          else el.scrollLeft = pg.from + (pg.to - pg.from) * eased;
          if (p >= 1) pageRef.current = null;
        }
        if (el.scrollTop !== lastPosRef.current.v || el.scrollLeft !== lastPosRef.current.h) {
          lastPosRef.current = { v: el.scrollTop, h: el.scrollLeft };
          lastChangeRef.current = now;
        }
        var animating = update(dt, now);
        var active = !!(pageRef.current || dragRef.current || animating || now - lastChangeRef.current < 800);
        if (active) wake();
        else lastTRef.current = 0;
      }
      function wake() {
        if (!rafRef.current && typeof requestAnimationFrame !== 'undefined') rafRef.current = requestAnimationFrame(frame);
      }
      function pageBy(axis, dir) {
        var el = elRef.current;
        if (!el) return;
        cancelPage();
        var g = geom(axis);
        if (!g) return;
        var to = Math.min(Math.max(0, g.scroll - g.client), Math.max(0, g.pos + dir * g.client * 0.9));
        if (sbReducedMotion()) {
          if (axis === 'v') el.scrollTop = to;
          else el.scrollLeft = to;
          lastChangeRef.current = window.performance.now();
          wake();
          return;
        }
        pageRef.current = { axis: axis, from: g.pos, to: to, start: window.performance.now() };
        wake();
      }
      function cancelPage() {
        pageRef.current = null;
      }
      function onBarDown(axis) {
        return function (e) {
          var el = elRef.current;
          if (!el || e.button > 0) return;
          cancelPage();
          var thumb = axis === 'v' ? vThumbRef.current : hThumbRef.current;
          var track = axis === 'v' ? vTrackRef.current : hTrackRef.current;
          var gr = geomRef.current[axis];
          if (!thumb || !track || !gr) return;
          var tr = track.getBoundingClientRect();
          var ptr = axis === 'v' ? e.clientY - tr.top : e.clientX - tr.left;
          var range = Math.max(0, gr.scroll - gr.client);
          var travel = Math.max(1, gr.track - gr.len);
          var thumbPos = range > 0 ? ((axis === 'v' ? el.scrollTop : el.scrollLeft) / range) * travel : 0;
          var onThumb = ptr >= thumbPos && ptr <= thumbPos + Math.max(gr.len, 16);
          if (onThumb) {
            dragRef.current = {
              axis: axis,
              startClient: axis === 'v' ? e.clientY : e.clientX,
              startScroll: axis === 'v' ? el.scrollTop : el.scrollLeft,
              ratio: range / travel,
            };
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch (ignored) {
              /* ignore */
            }
            lastChangeRef.current = window.performance.now();
            wake();
          } else {
            pageBy(axis, ptr < thumbPos ? -1 : 1);
          }
          if (e.preventDefault) e.preventDefault();
        };
      }
      function onBarMove(axis) {
        return function (e) {
          var d = dragRef.current;
          var el = elRef.current;
          if (!d || d.axis !== axis || !el) return;
          var delta = (axis === 'v' ? e.clientY : e.clientX) - d.startClient;
          var to = d.startScroll + delta * d.ratio;
          if (axis === 'v') el.scrollTop = to;
          else el.scrollLeft = to;
          lastChangeRef.current = window.performance.now();
          wake();
        };
      }
      function onBarUp(axis) {
        return function () {
          if (dragRef.current && dragRef.current.axis === axis) dragRef.current = null;
          lastChangeRef.current = window.performance.now();
          wake();
          if (vBarRef.current) vBarRef.current.classList.remove('drag');
          if (hBarRef.current) hBarRef.current.classList.remove('drag');
        };
      }
      function hoverHandlers(axis) {
        return {
          onPointerEnter: function () {
            hoverRef.current[axis] = true;
            wake();
          },
          onPointerLeave: function () {
            hoverRef.current[axis] = false;
            wake();
          },
        };
      }
      function bar(axis) {
        var hov = hoverHandlers(axis);
        var isV = axis === 'v';
        return h(
          'div',
          Object.assign(
            {
              className: 'em-sb' + (isV ? '' : ' em-sb-h'),
              'aria-hidden': true,
              ref: isV ? vBarRef : hBarRef,
              onPointerDown: onBarDown(axis),
              onPointerMove: onBarMove(axis),
              onPointerUp: onBarUp(axis),
              onPointerCancel: onBarUp(axis),
            },
            hov,
          ),
          h('div', { className: 'em-sb-track', ref: isV ? vTrackRef : hTrackRef }),
          h('div', { className: 'em-sb-thumb', ref: isV ? vThumbRef : hThumbRef }),
        );
      }
      useEffect(function () {
        sbSystemClassic();
        var el = elRef.current;
        if (!el) return undefined;
        function onScroll() {
          wake();
        }
        function onWheel() {
          cancelPage();
        }
        function onEnv() {
          sbRemeasure();
          wake();
        }
        el.addEventListener('scroll', onScroll, { passive: true });
        el.addEventListener('wheel', onWheel, { passive: true });
        window.addEventListener('resize', onEnv);
        window.addEventListener('focus', onEnv);
        wake();
        return function () {
          el.removeEventListener('scroll', onScroll);
          el.removeEventListener('wheel', onWheel);
          window.removeEventListener('resize', onEnv);
          window.removeEventListener('focus', onEnv);
          if (rafRef.current) cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        };
      }, []);
      useEffect(function () {
        var el = elRef.current;
        if (!el || typeof window.ResizeObserver === 'undefined') {
          wake();
          return undefined;
        }
        var ro = new window.ResizeObserver(function () {
          wake();
        });
        var observed = [];
        function syncChildren() {
          for (var i = 0; i < observed.length; i++) ro.unobserve(observed[i]);
          observed = [];
          for (var j = 0; j < el.children.length; j++) {
            var ch = el.children[j];
            ro.observe(ch);
            observed.push(ch);
          }
        }
        ro.observe(el);
        syncChildren();
        var mo = null;
        if (typeof window.MutationObserver !== 'undefined') {
          mo = new window.MutationObserver(function () {
            syncChildren();
            wake();
          });
          mo.observe(el, { childList: true });
        }
        wake();
        return function () {
          if (mo) mo.disconnect();
          ro.disconnect();
        };
      }, []);
      var scrollProps = {
        className: (props.className || '') + ' em-sa-scroll',
        ref: function (node) {
          elRef.current = node;
          if (props.scrollRef) props.scrollRef.current = node;
        },
      };
      if (props.style) scrollProps.style = props.style;
      return h(
        'div',
        { className: 'em-sa' + (props.fill ? ' fill' : '') + (props.wrapClassName ? ' ' + props.wrapClassName : '') },
        h('div', scrollProps, props.children),
        bar('v'),
        bar('h'),
      );
    }

    var HOLO_FINISH_KEY = 'dsh-envhub:holoFinish';
    var HOLO_FINISHES = [
      { id: 'pearl', labelKey: 'holo.pearl', swatch: 'linear-gradient(135deg,#fdfcff,#f1eef8 50%,#ffd4ea 80%,#bdeaff)' },
      { id: 'chrome', labelKey: 'holo.chrome', swatch: 'linear-gradient(135deg,#f6f7f9,#8d939e 45%,#ffffff 65%,#b4b8c2)' },
      { id: 'prism', labelKey: 'holo.prism', swatch: 'linear-gradient(135deg,#3b62e6,#0d23a8 55%,#5a96ff)' },
      { id: 'rainbow', labelKey: 'holo.rainbow', swatch: 'linear-gradient(120deg,#2b2c35,#ff5f7e 30%,#6bffb5 55%,#5fd2ff 75%,#8b7bff)' },
      { id: 'sparkle', labelKey: 'holo.sparkle', swatch: 'radial-gradient(circle at 30% 30%,#fff 0 8%,#ff8bd2 16%,#28336a 55%,#10142b)' },
      { id: 'etched', labelKey: 'holo.etched', swatch: 'radial-gradient(circle at 50% 50%,#6bffb5 0%,#1d1d21 38%,#121214 100%)' },
    ];
    function loadHoloFinish() {
      try {
        var v = typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(HOLO_FINISH_KEY);
        if (
          v &&
          HOLO_FINISHES.some(function (f) {
            return f.id === v;
          })
        )
          return v;
      } catch (ignored) {
        /* ignore */
      }
      return 'pearl';
    }

    /* ------------------------------------------------------------------ */
    /* 配置单封面主题：书页（book，默认） / 玻璃质感文件夹（glass）           */
    /* 24 套内置磨砂底图预设 + 单卡自定义图片（canvas 压缩后存 localStorage）  */
    /* ------------------------------------------------------------------ */
    var PROFILE_COVER_THEME_KEY = 'dsh-envhub:profileCoverTheme';
    var GLASS_DEFAULT_COVER_KEY = 'dsh-envhub:glassDefaultCover';
    var GLASS_PROFILE_COVERS_KEY = 'dsh-envhub:glassProfileCovers';

    var GLASS_COVERS = [
      {
        id: 'frost',
        labelKey: 'cover.frost',
        bg: 'linear-gradient(155deg,#fafbfd 0%,#edf0f4 46%,#dde2ea 100%)',
        darkBg: 'linear-gradient(155deg,#353b47 0%,#232731 54%,#171a22 100%)',
        glow: 'rgba(15,23,42,0.14)',
      },
      {
        id: 'lapis',
        labelKey: 'cover.lapis',
        bg: 'radial-gradient(64% 58% at 14% 26%,#ff6a55 0%,rgba(255,106,85,0) 64%),radial-gradient(70% 56% at 88% 18%,#ff82b8 0%,rgba(255,130,184,0) 60%),radial-gradient(76% 68% at 72% 84%,#1762ff 0%,rgba(23,98,255,0) 66%),linear-gradient(125deg,#131630 0%,#2d3d9e 42%,#6044c2 68%,#e24f80 100%)',
        darkBg:
          'radial-gradient(64% 58% at 14% 26%,#ff6a55 0%,rgba(255,106,85,0) 64%),radial-gradient(70% 56% at 88% 18%,#ff82b8 0%,rgba(255,130,184,0) 60%),radial-gradient(76% 68% at 72% 84%,#1762ff 0%,rgba(23,98,255,0) 66%),linear-gradient(125deg,#0f1226 0%,#243286 42%,#4e37a8 68%,#c8416e 100%)',
        glow: 'rgba(58,82,218,0.34)',
      },
      {
        id: 'aurora',
        labelKey: 'cover.aurora',
        bg: 'radial-gradient(68% 60% at 16% 18%,#4be8d2 0%,rgba(75,232,210,0) 60%),radial-gradient(72% 62% at 86% 20%,#a855f7 0%,rgba(168,85,247,0) 62%),radial-gradient(74% 64% at 54% 92%,#fb923c 0%,rgba(251,146,60,0) 62%),linear-gradient(138deg,#1e3a8a 0%,#38bdf8 42%,#c084fc 74%,#fde68a 100%)',
        darkBg:
          'radial-gradient(68% 60% at 16% 18%,#2dd4bf 0%,rgba(45,212,191,0) 60%),radial-gradient(72% 62% at 86% 20%,#9333ea 0%,rgba(147,51,234,0) 62%),radial-gradient(74% 64% at 54% 92%,#ea580c 0%,rgba(234,88,12,0) 62%),linear-gradient(138deg,#172554 0%,#0284c7 42%,#7e22ce 74%,#ca8a04 100%)',
        glow: 'rgba(56,189,248,0.34)',
      },
      {
        id: 'sunset',
        labelKey: 'cover.sunset',
        bg: 'radial-gradient(66% 58% at 18% 18%,#ffd166 0%,rgba(255,209,102,0) 58%),radial-gradient(74% 66% at 84% 78%,#7c3aed 0%,rgba(124,58,237,0) 64%),linear-gradient(132deg,#ef4444 0%,#f97316 28%,#ec4899 66%,#4c1d95 100%)',
        darkBg:
          'radial-gradient(66% 58% at 18% 18%,#fbbf24 0%,rgba(251,191,36,0) 58%),radial-gradient(74% 66% at 84% 78%,#7c3aed 0%,rgba(124,58,237,0) 64%),linear-gradient(132deg,#dc2626 0%,#ea580c 28%,#db2777 66%,#3b0764 100%)',
        glow: 'rgba(236,72,153,0.32)',
      },
      {
        id: 'lavender',
        labelKey: 'cover.lavender',
        bg: 'radial-gradient(72% 62% at 22% 84%,#f472b6 0%,rgba(244,114,182,0) 62%),radial-gradient(70% 60% at 84% 16%,#60a5fa 0%,rgba(96,165,250,0) 60%),linear-gradient(132deg,#312e81 0%,#6366f1 44%,#a855f7 78%,#f5d0fe 100%)',
        darkBg:
          'radial-gradient(72% 62% at 22% 84%,#db2777 0%,rgba(219,39,119,0) 62%),radial-gradient(70% 60% at 84% 16%,#3b82f6 0%,rgba(59,130,246,0) 60%),linear-gradient(132deg,#1e1b4b 0%,#4f46e5 44%,#7e22ce 78%,#c084fc 100%)',
        glow: 'rgba(139,92,246,0.34)',
      },
      {
        id: 'meadow',
        labelKey: 'cover.meadow',
        bg: 'radial-gradient(70% 62% at 18% 18%,#bef264 0%,rgba(190,242,100,0) 60%),radial-gradient(72% 64% at 84% 82%,#0ea5e9 0%,rgba(14,165,233,0) 60%),linear-gradient(136deg,#064e3b 0%,#059669 44%,#10b981 68%,#22d3ee 100%)',
        darkBg:
          'radial-gradient(70% 62% at 18% 18%,#84cc16 0%,rgba(132,204,22,0) 60%),radial-gradient(72% 64% at 84% 82%,#0284c7 0%,rgba(2,132,199,0) 60%),linear-gradient(136deg,#022c22 0%,#047857 44%,#059669 68%,#0891b2 100%)',
        glow: 'rgba(16,185,129,0.32)',
      },
      {
        id: 'ocean',
        labelKey: 'cover.ocean',
        bg: 'radial-gradient(68% 60% at 82% 16%,#38d6ff 0%,rgba(56,214,255,0) 62%),radial-gradient(76% 66% at 16% 86%,#1e3a8a 0%,rgba(30,58,138,0) 66%),linear-gradient(142deg,#091936 0%,#0f3b8c 44%,#0b6bd4 74%,#5ee2ff 100%)',
        darkBg:
          'radial-gradient(68% 60% at 82% 16%,#38d6ff 0%,rgba(56,214,255,0) 62%),radial-gradient(76% 66% at 16% 86%,#1e3a8a 0%,rgba(30,58,138,0) 66%),linear-gradient(142deg,#071329 0%,#0c2f70 44%,#0956ad 74%,#38bdf8 100%)',
        glow: 'rgba(14,116,225,0.36)',
      },
      {
        id: 'rose',
        labelKey: 'cover.rose',
        bg: 'radial-gradient(68% 60% at 20% 16%,#fde047 0%,rgba(253,224,71,0) 56%),radial-gradient(72% 62% at 82% 84%,#9333ea 0%,rgba(147,51,234,0) 62%),linear-gradient(134deg,#be123c 0%,#e11d48 34%,#ec4899 68%,#c084fc 100%)',
        darkBg:
          'radial-gradient(68% 60% at 20% 16%,#eab308 0%,rgba(234,179,8,0) 56%),radial-gradient(72% 62% at 82% 84%,#7e22ce 0%,rgba(126,34,206,0) 62%),linear-gradient(134deg,#881337 0%,#be123c 34%,#db2777 68%,#9333ea 100%)',
        glow: 'rgba(225,29,72,0.32)',
      },
      {
        id: 'amber',
        labelKey: 'cover.amber',
        bg: 'radial-gradient(70% 60% at 18% 14%,#fef08a 0%,rgba(254,240,138,0) 58%),radial-gradient(72% 62% at 86% 84%,#be123c 0%,rgba(190,18,60,0) 62%),linear-gradient(136deg,#78350f 0%,#d97706 38%,#f59e0b 66%,#ea580c 100%)',
        darkBg:
          'radial-gradient(70% 60% at 18% 14%,#facc15 0%,rgba(250,204,21,0) 58%),radial-gradient(72% 62% at 86% 84%,#9f1239 0%,rgba(159,18,57,0) 62%),linear-gradient(136deg,#451a03 0%,#b45309 38%,#d97706 66%,#c2410c 100%)',
        glow: 'rgba(217,119,6,0.34)',
      },
      {
        id: 'sage',
        labelKey: 'cover.sage',
        bg: 'radial-gradient(70% 62% at 18% 20%,#ecfccb 0%,rgba(236,252,203,0) 58%),radial-gradient(74% 64% at 82% 82%,#0f766e 0%,rgba(15,118,110,0) 62%),linear-gradient(142deg,#293e36 0%,#527466 48%,#8fa998 84%,#d1dfd6 100%)',
        darkBg:
          'radial-gradient(70% 62% at 18% 20%,#a3b899 0%,rgba(163,184,153,0) 58%),radial-gradient(74% 64% at 82% 82%,#115e59 0%,rgba(17,94,89,0) 62%),linear-gradient(142deg,#1a2822 0%,#354e45 48%,#587368 84%,#7c968a 100%)',
        glow: 'rgba(82,116,102,0.30)',
      },
      {
        id: 'ink',
        labelKey: 'cover.ink',
        bg: 'radial-gradient(66% 58% at 82% 16%,#94a3b8 0%,rgba(148,163,184,0) 56%),radial-gradient(72% 62% at 18% 84%,#0284c7 0%,rgba(2,132,199,0) 64%),linear-gradient(144deg,#0b0d13 0%,#1f2532 48%,#334155 82%,#64748b 100%)',
        darkBg:
          'radial-gradient(66% 58% at 82% 16%,#64748b 0%,rgba(100,116,139,0) 56%),radial-gradient(72% 62% at 18% 84%,#0369a1 0%,rgba(3,105,161,0) 64%),linear-gradient(144deg,#05070b 0%,#131822 48%,#252f3f 82%,#475569 100%)',
        glow: 'rgba(51,65,85,0.30)',
      },
      {
        id: 'prism',
        labelKey: 'cover.prism',
        bg: 'radial-gradient(62% 56% at 12% 18%,#06b6d4 0%,rgba(6,182,212,0) 58%),radial-gradient(62% 56% at 88% 18%,#ec4899 0%,rgba(236,72,153,0) 58%),radial-gradient(66% 58% at 52% 92%,#facc15 0%,rgba(250,204,21,0) 60%),linear-gradient(125deg,#1e1b4b 0%,#4f46e5 28%,#0ea5e9 54%,#10b981 76%,#db2777 100%)',
        darkBg:
          'radial-gradient(62% 56% at 12% 18%,#0891b2 0%,rgba(8,145,178,0) 58%),radial-gradient(62% 56% at 88% 18%,#db2777 0%,rgba(219,39,119,0) 58%),radial-gradient(66% 58% at 52% 92%,#eab308 0%,rgba(234,179,8,0) 60%),linear-gradient(125deg,#0f0d2b 0%,#3730a3 28%,#0284c7 54%,#059669 76%,#be185d 100%)',
        glow: 'rgba(79,70,229,0.36)',
      },
      {
        id: 'celadon',
        labelKey: 'cover.celadon',
        bg: 'radial-gradient(68% 60% at 18% 16%,#ecfeff 0%,rgba(236,254,255,0) 60%),radial-gradient(74% 64% at 84% 84%,#0e7490 0%,rgba(14,116,144,0) 62%),linear-gradient(140deg,#3b5b63 0%,#67949b 42%,#a7c7c5 76%,#e6ece6 100%)',
        darkBg:
          'radial-gradient(68% 60% at 18% 16%,#67e8f9 0%,rgba(103,232,249,0) 56%),radial-gradient(74% 64% at 84% 84%,#155e75 0%,rgba(21,94,117,0) 64%),linear-gradient(140deg,#162b30 0%,#284e57 44%,#4b7578 78%,#7c9b99 100%)',
        glow: 'rgba(103,148,155,0.30)',
      },
      {
        id: 'peach',
        labelKey: 'cover.peach',
        bg: 'radial-gradient(68% 60% at 16% 18%,#ffedd5 0%,rgba(255,237,213,0) 58%),radial-gradient(72% 62% at 86% 80%,#e11d48 0%,rgba(225,29,72,0) 62%),linear-gradient(134deg,#c2410c 0%,#fb923c 36%,#fda4af 72%,#fce7f3 100%)',
        darkBg:
          'radial-gradient(68% 60% at 16% 18%,#fdba74 0%,rgba(253,186,116,0) 56%),radial-gradient(72% 62% at 86% 80%,#9f1239 0%,rgba(159,18,57,0) 64%),linear-gradient(134deg,#7c2d12 0%,#c2410c 36%,#e11d48 74%,#881337 100%)',
        glow: 'rgba(251,146,60,0.32)',
      },
      {
        id: 'jade',
        labelKey: 'cover.jade',
        bg: 'radial-gradient(66% 58% at 22% 16%,#99f6e4 0%,rgba(153,246,228,0) 58%),radial-gradient(74% 66% at 82% 84%,#14532d 0%,rgba(20,83,45,0) 64%),linear-gradient(136deg,#064e3b 0%,#047857 38%,#14b8a6 72%,#d9f99d 100%)',
        darkBg:
          'radial-gradient(66% 58% at 22% 16%,#2dd4bf 0%,rgba(45,212,191,0) 56%),radial-gradient(74% 66% at 82% 84%,#052e16 0%,rgba(5,46,22,0) 64%),linear-gradient(136deg,#022c22 0%,#065f46 42%,#0d9488 76%,#4d7c0f 100%)',
        glow: 'rgba(20,184,166,0.34)',
      },
      {
        id: 'porcelain',
        labelKey: 'cover.porcelain',
        bg: 'radial-gradient(66% 58% at 82% 18%,#1d4ed8 0%,rgba(29,78,216,0) 58%),radial-gradient(72% 62% at 16% 84%,#60a5fa 0%,rgba(96,165,250,0) 60%),linear-gradient(142deg,#f8fafc 0%,#dbeafe 42%,#3b82f6 78%,#1e3a8a 100%)',
        darkBg:
          'radial-gradient(66% 58% at 82% 18%,#3b82f6 0%,rgba(59,130,246,0) 56%),radial-gradient(72% 62% at 16% 84%,#1d4ed8 0%,rgba(29,78,216,0) 62%),linear-gradient(142deg,#1e293b 0%,#1e3a8a 46%,#2563eb 80%,#93c5fd 100%)',
        glow: 'rgba(59,130,246,0.32)',
      },
      {
        id: 'sakura',
        labelKey: 'cover.sakura',
        bg: 'radial-gradient(68% 60% at 16% 18%,#fef3c7 0%,rgba(254,243,199,0) 56%),radial-gradient(72% 64% at 86% 24%,#93c5fd 0%,rgba(147,197,253,0) 58%),radial-gradient(74% 64% at 52% 88%,#f472b6 0%,rgba(244,114,182,0) 62%),linear-gradient(136deg,#fdf2f8 0%,#fbcfe8 40%,#f9a8d4 72%,#c4b5fd 100%)',
        darkBg:
          'radial-gradient(68% 60% at 16% 18%,#f472b6 0%,rgba(244,114,182,0) 56%),radial-gradient(72% 64% at 86% 24%,#3b82f6 0%,rgba(59,130,246,0) 58%),linear-gradient(136deg,#500724 0%,#9d174d 42%,#be185d 72%,#5b21b6 100%)',
        glow: 'rgba(244,114,182,0.32)',
      },
      {
        id: 'twilight',
        labelKey: 'cover.twilight',
        bg: 'radial-gradient(66% 58% at 16% 86%,#fdba74 0%,rgba(253,186,116,0) 58%),radial-gradient(70% 60% at 82% 20%,#6366f1 0%,rgba(99,102,241,0) 60%),linear-gradient(144deg,#0f172a 0%,#1e1b4b 38%,#6d28d9 66%,#f97316 100%)',
        darkBg:
          'radial-gradient(66% 58% at 16% 86%,#ea580c 0%,rgba(234,88,12,0) 58%),radial-gradient(70% 60% at 82% 20%,#4f46e5 0%,rgba(79,70,229,0) 60%),linear-gradient(144deg,#020617 0%,#17153b 40%,#5b21b6 70%,#c2410c 100%)',
        glow: 'rgba(99,102,241,0.34)',
      },
      {
        id: 'matcha',
        labelKey: 'cover.matcha',
        bg: 'radial-gradient(68% 60% at 18% 18%,#fef9c3 0%,rgba(254,249,195,0) 58%),radial-gradient(74% 64% at 86% 84%,#3f6212 0%,rgba(63,98,18,0) 62%),linear-gradient(138deg,#365314 0%,#65a30d 42%,#a3e635 74%,#ecfccb 100%)',
        darkBg:
          'radial-gradient(68% 60% at 18% 18%,#bef264 0%,rgba(190,242,100,0) 54%),radial-gradient(74% 64% at 86% 84%,#1a2e05 0%,rgba(26,46,5,0) 64%),linear-gradient(138deg,#1a2e05 0%,#3f6212 44%,#4d7c0f 76%,#84cc16 100%)',
        glow: 'rgba(101,163,13,0.32)',
      },
      {
        id: 'citrus',
        labelKey: 'cover.citrus',
        bg: 'radial-gradient(68% 60% at 18% 16%,#fef08a 0%,rgba(254,240,138,0) 58%),radial-gradient(74% 64% at 86% 84%,#e11d48 0%,rgba(225,29,72,0) 62%),linear-gradient(132deg,#ea580c 0%,#fb7185 38%,#f43f5e 66%,#facc15 100%)',
        darkBg:
          'radial-gradient(68% 60% at 18% 16%,#facc15 0%,rgba(250,204,21,0) 56%),radial-gradient(74% 64% at 86% 84%,#be123c 0%,rgba(190,18,60,0) 64%),linear-gradient(132deg,#c2410c 0%,#e11d48 40%,#be123c 70%,#ca8a04 100%)',
        glow: 'rgba(244,63,94,0.34)',
      },
      {
        id: 'cyber',
        labelKey: 'cover.cyber',
        bg: 'radial-gradient(64% 56% at 14% 20%,#22d3ee 0%,rgba(34,211,238,0) 58%),radial-gradient(66% 58% at 86% 82%,#f43f5e 0%,rgba(244,63,94,0) 60%),linear-gradient(130deg,#090d24 0%,#1d4ed8 38%,#9333ea 68%,#ff2e93 100%)',
        darkBg:
          'radial-gradient(64% 56% at 14% 20%,#06b6d4 0%,rgba(6,182,212,0) 58%),radial-gradient(66% 58% at 86% 82%,#e11d48 0%,rgba(225,29,72,0) 60%),linear-gradient(130deg,#050814 0%,#1e40af 40%,#7e22ce 70%,#db2777 100%)',
        glow: 'rgba(34,211,238,0.36)',
      },
      {
        id: 'opal',
        labelKey: 'cover.opal',
        bg: 'radial-gradient(64% 56% at 16% 18%,#a5f3fc 0%,rgba(165,243,252,0) 58%),radial-gradient(66% 58% at 84% 22%,#e9d5ff 0%,rgba(233,213,255,0) 58%),radial-gradient(70% 60% at 54% 88%,#fde68a 0%,rgba(253,230,138,0) 58%),linear-gradient(132deg,#f1f5f9 0%,#bae6fd 32%,#f5d0fe 64%,#fecdd3 100%)',
        darkBg:
          'radial-gradient(64% 56% at 16% 18%,#38bdf8 0%,rgba(56,189,248,0) 54%),radial-gradient(66% 58% at 84% 22%,#a855f7 0%,rgba(168,85,247,0) 56%),radial-gradient(70% 60% at 54% 88%,#fbbf24 0%,rgba(251,191,36,0) 56%),linear-gradient(132deg,#1e293b 0%,#0369a1 34%,#7e22ce 66%,#9f1239 100%)',
        glow: 'rgba(165,243,252,0.34)',
      },
      {
        id: 'glacier',
        labelKey: 'cover.glacier',
        bg: 'radial-gradient(68% 60% at 20% 14%,#ffffff 0%,rgba(255,255,255,0) 56%),radial-gradient(72% 62% at 84% 84%,#0284c7 0%,rgba(2,132,199,0) 60%),linear-gradient(142deg,#e0f2fe 0%,#bae6fd 34%,#38bdf8 68%,#0c4a6e 100%)',
        darkBg:
          'radial-gradient(68% 60% at 20% 14%,#7dd3fc 0%,rgba(125,211,252,0) 54%),radial-gradient(72% 62% at 84% 84%,#0369a1 0%,rgba(3,105,161,0) 62%),linear-gradient(142deg,#082f49 0%,#0c4a6e 40%,#0284c7 76%,#38bdf8 100%)',
        glow: 'rgba(56,189,248,0.34)',
      },
      {
        id: 'copper',
        labelKey: 'cover.copper',
        bg: 'radial-gradient(68% 60% at 18% 16%,#fde68a 0%,rgba(253,230,138,0) 56%),radial-gradient(74% 64% at 86% 84%,#451a03 0%,rgba(69,26,3,0) 64%),linear-gradient(136deg,#431407 0%,#9a3412 36%,#d97706 68%,#f5d0a9 100%)',
        darkBg:
          'radial-gradient(68% 60% at 18% 16%,#fbbf24 0%,rgba(251,191,36,0) 54%),radial-gradient(74% 64% at 86% 84%,#1c0a02 0%,rgba(28,10,2,0) 66%),linear-gradient(136deg,#270c04 0%,#7c2d12 38%,#b45309 72%,#d97706 100%)',
        glow: 'rgba(180,83,9,0.34)',
      },
    ];

    function getGlassCoverById(id) {
      for (var i = 0; i < GLASS_COVERS.length; i++) {
        if (GLASS_COVERS[i].id === id) return GLASS_COVERS[i];
      }
      return GLASS_COVERS[1];
    }

    function loadProfileCoverTheme() {
      try {
        var v = typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(PROFILE_COVER_THEME_KEY);
        if (v === 'book' || v === 'glass') return v;
      } catch (ignored) {
        /* ignore */
      }
      return 'book';
    }

    function loadGlassDefaultCover() {
      try {
        var v = typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(GLASS_DEFAULT_COVER_KEY);
        if (v === 'auto') return 'auto';
        if (
          v &&
          GLASS_COVERS.some(function (c) {
            return c.id === v;
          })
        ) {
          return v;
        }
      } catch (ignored) {
        /* ignore */
      }
      return 'auto';
    }

    function loadGlassProfileCovers() {
      try {
        var raw = typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(GLASS_PROFILE_COVERS_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch (ignored) {
        /* ignore */
      }
      return {};
    }

    function hashString(str) {
      var s = String(str || '');
      var h = 2166136261 >>> 0;
      for (var i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      h ^= h >>> 16;
      h = Math.imul(h, 2246822507) >>> 0;
      h ^= h >>> 13;
      h = Math.imul(h, 3266489909) >>> 0;
      h ^= h >>> 16;
      return h >>> 0;
    }

    function resolveGlassCover(profileId, profileName, defaultCover, coverMap, isLight) {
      var entry = coverMap && profileId != null ? coverMap[String(profileId)] : null;
      if (entry && entry.type === 'image' && entry.dataUrl) {
        return {
          type: 'image',
          dataUrl: entry.dataUrl,
          style: {
            backgroundImage: 'url("' + String(entry.dataUrl).replace(/"/g, '%22') + '")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          },
          glow: 'rgba(120,140,190,0.28)',
          presetId: null,
        };
      }
      var presetId = entry && entry.type === 'preset' ? entry.id : defaultCover;
      if (!presetId || presetId === 'auto') {
        var pool = GLASS_COVERS.slice(1);
        presetId = pool[hashString(String(profileId || '') + ':' + String(profileName || '')) % pool.length].id;
      }
      var preset = getGlassCoverById(presetId);
      return {
        type: 'preset',
        presetId: preset.id,
        style: {
          background: !isLight && preset.darkBg ? preset.darkBg : preset.bg,
        },
        glow: preset.glow,
      };
    }

    function compressCoverImage(file, onDone, onError) {
      if (!file || typeof file.type !== 'string' || file.type.indexOf('image/') !== 0) {
        onError('type');
        return;
      }
      try {
        var reader = new FileReader();
        reader.onerror = function () {
          onError('read');
        };
        reader.onload = function () {
          var src = typeof reader.result === 'string' ? reader.result : '';
          if (!src) {
            onError('read');
            return;
          }
          try {
            var ImgCtor = typeof window !== 'undefined' ? window.Image : null;
            if (!ImgCtor || typeof document === 'undefined') {
              onDone(src);
              return;
            }
            var img = new ImgCtor();
            img.onerror = function () {
              onError('read');
            };
            img.onload = function () {
              try {
                var maxW = 680;
                var maxH = 640;
                var nw = img.naturalWidth || img.width || 680;
                var nh = img.naturalHeight || img.height || 544;
                var scale = Math.min(1, maxW / nw, maxH / nh);
                var cw = Math.max(1, Math.round(nw * scale));
                var ch = Math.max(1, Math.round(nh * scale));
                var cvs = document.createElement('canvas');
                cvs.width = cw;
                cvs.height = ch;
                var ctx = cvs.getContext && cvs.getContext('2d');
                if (!ctx) {
                  onDone(src);
                  return;
                }
                ctx.drawImage(img, 0, 0, cw, ch);
                var out = '';
                try {
                  out = cvs.toDataURL('image/webp', 0.82);
                  if (!out || out.indexOf('data:image/webp') !== 0) out = '';
                } catch (ignored) {
                  out = '';
                }
                if (!out) out = cvs.toDataURL('image/jpeg', 0.82);
                onDone(out || src);
              } catch (ignored) {
                onDone(src);
              }
            };
            img.src = src;
          } catch (ignored) {
            onDone(src);
          }
        };
        reader.readAsDataURL(file);
      } catch (ignored) {
        onError('read');
      }
    }

    var GF_SHELL_PATH =
      'M 0,24 Q 0,0 24,0 L 106,0 C 138,0 148,16 180,16 L 296,16 Q 320,16 320,40 L 320,276 Q 320,300 296,300 L 24,300 Q 0,300 0,276 Z';
    var GF_POCKET_PATH =
      'M 0,162 Q 0,142 20,142 L 102,142 C 138,142 148,168 184,168 L 300,168 Q 320,168 320,188 L 320,276 Q 320,300 296,300 L 24,300 Q 0,300 0,276 Z';
    var GF_MOUTH_PATH = 'M 0,162 Q 0,142 20,142 L 102,142 C 138,142 148,168 184,168 L 300,168 Q 320,168 320,188';
    var GF_BOT_ARC_PATH = 'M 14,296.5 Q 24,299.2 38,299.2 L 282,299.2 Q 296,299.2 306,296.5';
    var GF_SHELL_MASK_URL =
      'url("data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 300" preserveAspectRatio="none"><path d="' +
          GF_SHELL_PATH +
          '" fill="#000"/></svg>',
      ) +
      '")';
    var GF_POCKET_MASK_URL =
      'url("data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 300" preserveAspectRatio="none"><path d="' +
          GF_POCKET_PATH +
          '" fill="#000"/></svg>',
      ) +
      '")';

    var _lgLensMapCache = null;
    function getLiquidGlassLensMap() {
      if (_lgLensMapCache !== null) return _lgLensMapCache;
      _lgLensMapCache = '';
      if (typeof document === 'undefined' || typeof window === 'undefined' || !window.Path2D) return '';
      try {
        var W = 320;
        var H = 300;
        var RIM = 42;
        var maskCvs = document.createElement('canvas');
        maskCvs.width = W;
        maskCvs.height = H;
        var mctx = maskCvs.getContext && maskCvs.getContext('2d');
        if (!mctx) return '';
        mctx.fillStyle = '#fff';
        mctx.fill(new window.Path2D(GF_POCKET_PATH));
        var maskData = mctx.getImageData(0, 0, W, H).data;
        var inside = new window.Uint8Array(W * H);
        var i;
        for (i = 0; i < W * H; i++) inside[i] = maskData[i * 4 + 3] > 128 ? 1 : 0;
        var INF = 1e6;
        var dist = new window.Float32Array(W * H);
        var x;
        var y;
        var idx;
        for (y = 0; y < H; y++) {
          for (x = 0; x < W; x++) {
            idx = y * W + x;
            if (!inside[idx]) {
              dist[idx] = 0;
            } else if (
              x === 0 ||
              x === W - 1 ||
              y === 0 ||
              y === H - 1 ||
              !inside[idx - 1] ||
              !inside[idx + 1] ||
              !inside[idx - W] ||
              !inside[idx + W]
            ) {
              dist[idx] = 0.5;
            } else {
              dist[idx] = INF;
            }
          }
        }
        var d;
        for (y = 1; y < H - 1; y++) {
          for (x = 1; x < W - 1; x++) {
            idx = y * W + x;
            if (!inside[idx]) continue;
            d = dist[idx];
            if (dist[idx - 1] + 1 < d) d = dist[idx - 1] + 1;
            if (dist[idx - W] + 1 < d) d = dist[idx - W] + 1;
            if (dist[idx - W - 1] + 1.4142 < d) d = dist[idx - W - 1] + 1.4142;
            if (dist[idx - W + 1] + 1.4142 < d) d = dist[idx - W + 1] + 1.4142;
            dist[idx] = d;
          }
        }
        for (y = H - 2; y >= 1; y--) {
          for (x = W - 2; x >= 1; x--) {
            idx = y * W + x;
            if (!inside[idx]) continue;
            d = dist[idx];
            if (dist[idx + 1] + 1 < d) d = dist[idx + 1] + 1;
            if (dist[idx + W] + 1 < d) d = dist[idx + W] + 1;
            if (dist[idx + W - 1] + 1.4142 < d) d = dist[idx + W - 1] + 1.4142;
            if (dist[idx + W + 1] + 1.4142 < d) d = dist[idx + W + 1] + 1.4142;
            dist[idx] = d;
          }
        }
        var mapCvs = document.createElement('canvas');
        mapCvs.width = W;
        mapCvs.height = H;
        var ctx = mapCvs.getContext && mapCvs.getContext('2d');
        if (!ctx) return '';
        var img = ctx.createImageData(W, H);
        var out = img.data;
        var maxOffset = 1.1 * RIM;
        for (y = 0; y < H; y++) {
          for (x = 0; x < W; x++) {
            idx = y * W + x;
            var p = idx * 4;
            if (!inside[idx] || dist[idx] >= RIM) {
              out[p] = 128;
              out[p + 1] = 128;
              out[p + 2] = 0;
              out[p + 3] = 255;
              continue;
            }
            d = dist[idx];
            var xl = x - 2 > 0 ? x - 2 : 0;
            var xr = x + 2 < W - 1 ? x + 2 : W - 1;
            var yt = y - 2 > 0 ? y - 2 : 0;
            var yb = y + 2 < H - 1 ? y + 2 : H - 1;
            var gx = dist[y * W + xr] - dist[y * W + xl];
            var gy = dist[yb * W + x] - dist[yt * W + x];
            var gl = Math.hypot(gx, gy) || 1;
            var nx = gx / gl;
            var ny = gy / gl;
            var mag = maxOffset * Math.pow(1 - d / RIM, 2.6);
            out[p] = Math.max(0, Math.min(255, Math.round(128 + ((nx * mag) / maxOffset) * 127)));
            out[p + 1] = Math.max(0, Math.min(255, Math.round(128 + ((ny * mag) / maxOffset) * 127)));
            out[p + 2] = 0;
            out[p + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
        _lgLensMapCache = mapCvs.toDataURL('image/png');
      } catch (ignored) {
        _lgLensMapCache = '';
      }
      return _lgLensMapCache;
    }

    function GlassFolderSvgDefs(props) {
      var feImgRef = useRef(null);
      var appliedRef = useRef(false);
      var active = !props || props.active !== false;
      useEffect(
        function () {
          if (!active || appliedRef.current) return;
          var el = feImgRef.current;
          if (!el) return;
          var mapUrl = getLiquidGlassLensMap();
          if (!mapUrl) return;
          appliedRef.current = true;
          try {
            el.setAttribute('href', mapUrl);
            el.setAttributeNS('http://www.w3.org/1999/xlink', 'href', mapUrl);
          } catch (ignored) {
            /* ignore */
          }
        },
        [active],
      );
      return h(
        'svg',
        {
          className: 'em-gf-defs',
          width: 0,
          height: 0,
          'aria-hidden': true,
          focusable: 'false',
        },
        h(
          'defs',
          null,
          h(
            'filter',
            {
              id: 'em-gf-lg-lens',
              x: '0%',
              y: '0%',
              width: '100%',
              height: '100%',
              colorInterpolationFilters: 'sRGB',
            },
            h('feImage', {
              ref: feImgRef,
              result: 'map',
              preserveAspectRatio: 'none',
            }),
            h('feDisplacementMap', {
              in: 'SourceGraphic',
              in2: 'map',
              scale: '40',
              xChannelSelector: 'R',
              yChannelSelector: 'G',
              result: 'dispR',
            }),
            h('feColorMatrix', {
              in: 'dispR',
              type: 'matrix',
              values: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0',
              result: 'rCh',
            }),
            h('feDisplacementMap', {
              in: 'SourceGraphic',
              in2: 'map',
              scale: '36',
              xChannelSelector: 'R',
              yChannelSelector: 'G',
              result: 'dispG',
            }),
            h('feColorMatrix', {
              in: 'dispG',
              type: 'matrix',
              values: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0',
              result: 'gCh',
            }),
            h('feDisplacementMap', {
              in: 'SourceGraphic',
              in2: 'map',
              scale: '32',
              xChannelSelector: 'R',
              yChannelSelector: 'G',
              result: 'dispB',
            }),
            h('feColorMatrix', {
              in: 'dispB',
              type: 'matrix',
              values: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0',
              result: 'bCh',
            }),
            h('feBlend', { in: 'rCh', in2: 'gCh', mode: 'screen', result: 'rg' }),
            h('feBlend', { in: 'rg', in2: 'bCh', mode: 'screen' }),
          ),
          h(
            'linearGradient',
            { id: 'em-gf-spec-l', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
            h('stop', { offset: '0%', stopColor: '#ffffff', stopOpacity: '0.72' }),
            h('stop', { offset: '30%', stopColor: '#ffffff', stopOpacity: '0.22' }),
            h('stop', { offset: '65%', stopColor: '#ffffff', stopOpacity: '0.06' }),
            h('stop', { offset: '100%', stopColor: '#ffffff', stopOpacity: '0.32' }),
          ),
          h(
            'linearGradient',
            { id: 'em-gf-spec-d', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
            h('stop', { offset: '0%', stopColor: '#ffffff', stopOpacity: '0.28' }),
            h('stop', { offset: '30%', stopColor: '#ffffff', stopOpacity: '0.10' }),
            h('stop', { offset: '65%', stopColor: '#ffffff', stopOpacity: '0.03' }),
            h('stop', { offset: '100%', stopColor: '#ffffff', stopOpacity: '0.14' }),
          ),
          h(
            'linearGradient',
            { id: 'em-gf-mouth-l', x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
            h('stop', { offset: '0%', stopColor: '#ffffff', stopOpacity: '0.58' }),
            h('stop', { offset: '36%', stopColor: '#ffffff', stopOpacity: '0.46' }),
            h('stop', { offset: '56%', stopColor: '#e8edf5', stopOpacity: '0.34' }),
            h('stop', { offset: '100%', stopColor: '#ffffff', stopOpacity: '0.50' }),
          ),
          h(
            'linearGradient',
            { id: 'em-gf-mouth-d', x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
            h('stop', { offset: '0%', stopColor: '#ffffff', stopOpacity: '0.26' }),
            h('stop', { offset: '36%', stopColor: '#ffffff', stopOpacity: '0.18' }),
            h('stop', { offset: '56%', stopColor: '#cfd6e3', stopOpacity: '0.10' }),
            h('stop', { offset: '100%', stopColor: '#ffffff', stopOpacity: '0.22' }),
          ),
          h(
            'linearGradient',
            { id: 'em-gf-caustic-l', x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
            h('stop', { offset: '0%', stopColor: '#ffffff', stopOpacity: '0' }),
            h('stop', { offset: '16%', stopColor: '#ffffff', stopOpacity: '0.42' }),
            h('stop', { offset: '50%', stopColor: '#ffffff', stopOpacity: '0.20' }),
            h('stop', { offset: '84%', stopColor: '#ffffff', stopOpacity: '0.42' }),
            h('stop', { offset: '100%', stopColor: '#ffffff', stopOpacity: '0' }),
          ),
          h(
            'linearGradient',
            { id: 'em-gf-caustic-d', x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
            h('stop', { offset: '0%', stopColor: '#ffffff', stopOpacity: '0' }),
            h('stop', { offset: '16%', stopColor: '#ffffff', stopOpacity: '0.20' }),
            h('stop', { offset: '50%', stopColor: '#ffffff', stopOpacity: '0.08' }),
            h('stop', { offset: '84%', stopColor: '#ffffff', stopOpacity: '0.20' }),
            h('stop', { offset: '100%', stopColor: '#ffffff', stopOpacity: '0' }),
          ),
          h(
            'linearGradient',
            { id: 'em-gf-ao-l', gradientUnits: 'userSpaceOnUse', x1: '0', y1: '140', x2: '0', y2: '248' },
            h('stop', { offset: '0%', stopColor: '#0f172a', stopOpacity: '0.26' }),
            h('stop', { offset: '28%', stopColor: '#0f172a', stopOpacity: '0.16' }),
            h('stop', { offset: '68%', stopColor: '#0f172a', stopOpacity: '0.06' }),
            h('stop', { offset: '100%', stopColor: '#0f172a', stopOpacity: '0' }),
          ),
          h(
            'linearGradient',
            { id: 'em-gf-ao-d', gradientUnits: 'userSpaceOnUse', x1: '0', y1: '140', x2: '0', y2: '248' },
            h('stop', { offset: '0%', stopColor: '#000000', stopOpacity: '0.68' }),
            h('stop', { offset: '28%', stopColor: '#000000', stopOpacity: '0.40' }),
            h('stop', { offset: '68%', stopColor: '#000000', stopOpacity: '0.14' }),
            h('stop', { offset: '100%', stopColor: '#000000', stopOpacity: '0' }),
          ),
        ),
      );
    }

    var GlassFolderCard = React.memo(function GlassFolderCard(props) {
      var p = props.profile;
      var cover = props.cover;
      var isLight = props.isLight;
      var totalVars = props.totalVars || 0;
      var presentCount = props.presentCount || 0;
      var previewVars = props.previewVars || [];
      var subLabels = props.subLabels || [];
      var cardIdx = props.cardIdx || 0;
      var justLoaded = !!props.justLoaded;
      var previewOnly = !!props.previewOnly;
      var missing = Math.max(0, totalVars - presentCount);
      var pct = totalVars ? Math.round((presentCount / totalVars) * 100) : 0;
      var firstSub = subLabels.length ? subLabels[0] : '';

      var paperHeadNode = h(
        'div',
        { className: 'em-gf-paper-head' },
        h('span', { className: 'em-gf-paper-title' }, p.purpose ? p.purpose.split(/\n/)[0] : p.name),
        firstSub ? h('span', { className: 'em-gf-paper-chip' }, firstSub) : null,
      );
      var paperLinesNode = previewVars.length
        ? h(
            'div',
            { className: 'em-gf-paper-lines' },
            previewVars.slice(0, 7).map(function (pv, i) {
              return h(
                'div',
                { key: pv.name + ':' + i, className: 'em-gf-paper-var' },
                h('span', { className: 'em-gf-vdot' + (pv.present ? ' ok' : ' miss') }),
                h('span', { className: 'em-gf-vname' }, pv.name),
              );
            }),
            previewVars.length < 7
              ? [68, 54, 76, 62].slice(0, Math.max(0, 7 - previewVars.length)).map(function (w, idx) {
                  return h('span', { key: 'pad:' + idx, className: 'em-gf-skel-line', style: { width: w + '%', opacity: 0.52 } });
                })
              : null,
          )
        : h(
            'div',
            { className: 'em-gf-paper-empty' },
            h('span', { className: 'em-gf-skel-line', style: { width: '78%' } }),
            h('span', { className: 'em-gf-skel-line', style: { width: '58%' } }),
            h('span', { className: 'em-gf-skel-line', style: { width: '72%' } }),
            h('span', { className: 'em-gf-skel-line', style: { width: '50%', opacity: 0.72 } }),
            h('span', { className: 'em-gf-skel-line', style: { width: '68%', opacity: 0.56 } }),
            h('span', { className: 'em-gf-skel-line', style: { width: '54%', opacity: 0.42 } }),
          );

      var isFrost = cover && cover.presetId === 'frost';
      var orbitRef = useRef({
        active: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        startRx: 0,
        startRy: 0,
        rx: 0,
        ry: 0,
        moved: false,
        orbited: false,
        suppressClick: false,
        cleanup: null,
      });
      var ptrRafRef = useRef(0);
      var ptrPendingRef = useRef(null);
      useEffect(function () {
        return function () {
          if (ptrRafRef.current) {
            cancelAnimationFrame(ptrRafRef.current);
            ptrRafRef.current = 0;
          }
          var st = orbitRef.current;
          if (st && st.cleanup) {
            st.cleanup();
            st.cleanup = null;
          }
        };
      }, []);
      function onContextMenu(e) {
        if (!e) return;
        if (e.target && e.target.closest && (e.target.closest('.em-gf-cover-btn') || e.target.closest('.em-gf-actions'))) return;
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
      }
      function onPtrDown(e) {
        if (!e || e.button !== 2) return;
        if (e.target && e.target.closest && (e.target.closest('.em-gf-cover-btn') || e.target.closest('.em-gf-actions'))) return;
        var el = e.currentTarget;
        if (!el) return;
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        var st = orbitRef.current;
        if (ptrRafRef.current) {
          cancelAnimationFrame(ptrRafRef.current);
          ptrRafRef.current = 0;
        }
        ptrPendingRef.current = null;
        if (st.cleanup) {
          st.cleanup();
          st.cleanup = null;
        }
        st.active = true;
        st.pointerId = e.pointerId;
        st.startX = e.clientX;
        st.startY = e.clientY;
        st.startRx = st.rx;
        st.startRy = st.ry;
        st.moved = false;
        el.classList.add('is-orbiting');
        try {
          if (el.setPointerCapture && e.pointerId != null) el.setPointerCapture(e.pointerId);
        } catch (ignored) {
          /* ignore */
        }
        function onWinMove(ev) {
          if (!st.active || (st.pointerId != null && ev.pointerId != null && ev.pointerId !== st.pointerId)) return;
          var dx = ev.clientX - st.startX;
          var dy = ev.clientY - st.startY;
          if (!st.moved && Math.hypot(dx, dy) > 4) st.moved = true;
          var ry = Math.max(-72, Math.min(72, st.startRy + dx * 0.45));
          var rx = Math.max(-52, Math.min(52, st.startRx - dy * 0.4));
          st.rx = rx;
          st.ry = ry;
          el.style.setProperty('--gf-rx', rx.toFixed(1) + 'deg');
          el.style.setProperty('--gf-ry', ry.toFixed(1) + 'deg');
          el.style.setProperty('--gf-gx', Math.round(Math.max(4, Math.min(96, 50 - ry * 0.7))) + '%');
          el.style.setProperty('--gf-gy', Math.round(Math.max(4, Math.min(96, 46 + rx * 0.7))) + '%');
        }
        function onWinEnd(ev) {
          if (st.pointerId != null && ev && ev.pointerId != null && ev.pointerId !== st.pointerId) return;
          var wasMoved = st.moved;
          var pid = st.pointerId;
          st.active = false;
          st.pointerId = null;
          el.classList.remove('is-orbiting');
          try {
            if (el.releasePointerCapture && pid != null) el.releasePointerCapture(pid);
          } catch (ignored) {
            /* ignore */
          }
          if (st.cleanup) {
            st.cleanup();
            st.cleanup = null;
          }
          if (wasMoved) {
            st.orbited = true;
            st.suppressClick = true;
            el.classList.add('is-orbited');
            setTimeout(function () {
              st.suppressClick = false;
            }, 60);
          } else if (st.orbited) {
            st.orbited = false;
            st.rx = 0;
            st.ry = 0;
            el.classList.remove('is-orbited');
            el.style.setProperty('--gf-rx', '0deg');
            el.style.setProperty('--gf-ry', '0deg');
            el.style.setProperty('--gf-px', '0');
            el.style.setProperty('--gf-py', '0');
            el.style.setProperty('--gf-gx', '34%');
            el.style.setProperty('--gf-gy', '26%');
          }
        }
        window.addEventListener('pointermove', onWinMove);
        window.addEventListener('pointerup', onWinEnd);
        window.addEventListener('pointercancel', onWinEnd);
        st.cleanup = function () {
          window.removeEventListener('pointermove', onWinMove);
          window.removeEventListener('pointerup', onWinEnd);
          window.removeEventListener('pointercancel', onWinEnd);
        };
      }
      function onPtrMove(e) {
        if (!e || sbReducedMotion()) return;
        var st = orbitRef.current;
        if (st.active || st.orbited) return;
        var el = e.currentTarget;
        if (!el || typeof el.getBoundingClientRect !== 'function') return;
        ptrPendingRef.current = { el: el, x: e.clientX, y: e.clientY };
        if (ptrRafRef.current) return;
        ptrRafRef.current = requestAnimationFrame(function () {
          ptrRafRef.current = 0;
          var pend = ptrPendingRef.current;
          ptrPendingRef.current = null;
          if (!pend || !pend.el || !pend.el.isConnected) return;
          var curSt = orbitRef.current;
          if (curSt.active || curSt.orbited) return;
          var r = pend.el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var nx = Math.max(0, Math.min(1, (pend.x - r.left) / r.width));
          var ny = Math.max(0, Math.min(1, (pend.y - r.top) / r.height));
          pend.el.style.setProperty('--gf-px', ((nx - 0.5) * 2).toFixed(3));
          pend.el.style.setProperty('--gf-py', ((ny - 0.5) * 2).toFixed(3));
          pend.el.style.setProperty('--gf-gx', Math.round(nx * 100) + '%');
          pend.el.style.setProperty('--gf-gy', Math.round(ny * 100) + '%');
        });
      }
      function onPtrLeave(e) {
        if (ptrRafRef.current) {
          cancelAnimationFrame(ptrRafRef.current);
          ptrRafRef.current = 0;
        }
        ptrPendingRef.current = null;
        var st = orbitRef.current;
        if (st.active || st.orbited) return;
        var el = e && e.currentTarget;
        if (!el) return;
        el.style.setProperty('--gf-px', '0');
        el.style.setProperty('--gf-py', '0');
        el.style.setProperty('--gf-gx', '34%');
        el.style.setProperty('--gf-gy', '26%');
      }

      return h(
        'div',
        {
          'data-flip-profile': previewOnly ? undefined : p.id,
          className: 'em-gfolder' + (isFrost ? ' is-frost' : '') + (justLoaded ? ' em-enter-card' : ''),
          style: {
            '--em-ci': cardIdx,
            '--gf-glow': cover && cover.glow ? cover.glow : 'rgba(120,140,190,0.24)',
          },
          onContextMenu: onContextMenu,
          onPointerDown: onPtrDown,
          onPointerMove: onPtrMove,
          onPointerLeave: onPtrLeave,
          onClick: function (e) {
            if (orbitRef.current.suppressClick || orbitRef.current.active) {
              orbitRef.current.suppressClick = false;
              return;
            }
            if (props.onOpen) props.onOpen(e && e.currentTarget);
          },
        },
        h(
          'div',
          { className: 'em-gf-rig' },
          h('div', { className: 'em-gf-desk-shadow', 'aria-hidden': true }),
          h('div', { className: 'em-gf-contact-shadow', 'aria-hidden': true }),
          h(
            'div',
            { className: 'em-gf-u-spine', 'aria-hidden': true },
            h('div', { className: 'em-gf-u-spine-art', style: cover && cover.style ? cover.style : undefined }),
            h('div', { className: 'em-gf-u-spine-shade' }),
            h('div', { className: 'em-gf-u-spine-crease' }),
          ),
          [2, 1].map(function (bi) {
            return h(
              'div',
              {
                key: 'ub:' + bi,
                className: 'em-gf-spine-fill b' + bi,
                style: { WebkitMaskImage: GF_POCKET_MASK_URL, maskImage: GF_POCKET_MASK_URL },
                'aria-hidden': true,
              },
              h('div', { className: 'em-gf-zslice-art', style: cover && cover.style ? cover.style : undefined }),
              h('div', { className: 'em-gf-zslice-shade' }),
            );
          }),
          [4, 3, 2, 1].map(function (si) {
            return h(
              'div',
              {
                key: 'bw:' + si,
                className: 'em-gf-zslice em-gf-back-slice s' + si,
                style: { WebkitMaskImage: GF_SHELL_MASK_URL, maskImage: GF_SHELL_MASK_URL },
                'aria-hidden': true,
              },
              h('div', { className: 'em-gf-zslice-art', style: cover && cover.style ? cover.style : undefined }),
              h('div', { className: 'em-gf-zslice-shade' }),
            );
          }),
          h(
            'div',
            {
              className: 'em-gf-shell',
              style: { WebkitMaskImage: GF_SHELL_MASK_URL, maskImage: GF_SHELL_MASK_URL },
              'aria-hidden': true,
            },
            h('div', { className: 'em-gf-art', style: cover && cover.style ? cover.style : undefined }),
            h('div', { className: 'em-gf-back-vignette' }),
            h(
              'svg',
              {
                className: 'em-gf-shell-rim',
                viewBox: '0 0 320 300',
                preserveAspectRatio: 'none',
                'aria-hidden': true,
                focusable: 'false',
              },
              h('path', {
                d: GF_SHELL_PATH,
                fill: 'none',
                stroke: isLight ? 'rgba(15,23,42,0.10)' : 'rgba(0,0,0,0.52)',
                strokeWidth: '0.9',
                vectorEffect: 'non-scaling-stroke',
              }),
            ),
          ),
          h(
            'div',
            { className: 'em-gf-paper-stack', 'aria-hidden': true },
            h('div', { className: 'em-gf-paper-back' }),
            h(
              'div',
              { className: 'em-gf-paper' },
              paperHeadNode,
              paperLinesNode,
              h(
                'svg',
                {
                  className: 'em-gf-mouth-ao',
                  viewBox: '16 22 288 254',
                  preserveAspectRatio: 'none',
                  'aria-hidden': true,
                  focusable: 'false',
                },
                h('path', {
                  d: GF_POCKET_PATH,
                  fill: isLight ? 'url(#em-gf-ao-l)' : 'url(#em-gf-ao-d)',
                }),
              ),
            ),
          ),
          h(
            'div',
            {
              className: 'em-gf-pocket-wrap em-gfolder-hit',
              role: 'button',
              tabIndex: 0,
              'aria-label': p.name + ' · ' + tt('profiles.open'),
              title: previewOnly ? p.name : tt('profiles.open'),
              onKeyDown: function (e) {
                if (e && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  var node = e.currentTarget && e.currentTarget.closest ? e.currentTarget.closest('.em-gfolder') : null;
                  if (props.onOpen) props.onOpen(node);
                }
              },
            },
            [4, 3, 2, 1].map(function (si) {
              return h(
                'div',
                {
                  key: 'fw:' + si,
                  className: 'em-gf-zslice em-gf-front-slice s' + si,
                  style: { WebkitMaskImage: GF_POCKET_MASK_URL, maskImage: GF_POCKET_MASK_URL },
                  'aria-hidden': true,
                },
                h('div', { className: 'em-gf-zslice-art', style: cover && cover.style ? cover.style : undefined }),
                h('div', { className: 'em-gf-zslice-shade' }),
                si === 4 ? h('div', { className: 'em-gf-slab-wall-gloss' }) : null,
              );
            }),
            h(
              'div',
              {
                className: 'em-gf-mouth-bevel',
                style: { WebkitMaskImage: GF_POCKET_MASK_URL, maskImage: GF_POCKET_MASK_URL },
                'aria-hidden': true,
              },
              h('div', { className: 'em-gf-mouth-bevel-art', style: cover && cover.style ? cover.style : undefined }),
              h('div', { className: 'em-gf-mouth-bevel-wash' }),
            ),
            h(
              'div',
              {
                className: 'em-gf-glass-clip',
                style: { WebkitMaskImage: GF_POCKET_MASK_URL, maskImage: GF_POCKET_MASK_URL },
                'aria-hidden': true,
              },
              h(
                'div',
                { className: 'em-gf-refract-scene' },
                h('div', { className: 'em-gf-refract-art', style: cover && cover.style ? cover.style : undefined }),
                h('div', { className: 'em-gf-refract-paper' }, paperHeadNode, paperLinesNode),
              ),
              h('div', { className: 'em-gf-lg-tint' }),
              h('div', { className: 'em-gf-lg-inner' }),
              h('div', { className: 'em-gf-spine-crease' }),
              h(
                'svg',
                {
                  className: 'em-gf-rim-svg',
                  viewBox: '0 0 320 300',
                  preserveAspectRatio: 'none',
                  'aria-hidden': true,
                  focusable: 'false',
                },
                h('path', {
                  d: GF_POCKET_PATH,
                  fill: 'none',
                  stroke: isLight ? 'url(#em-gf-spec-l)' : 'url(#em-gf-spec-d)',
                  strokeWidth: '1.1',
                  vectorEffect: 'non-scaling-stroke',
                }),
                h('path', {
                  d: GF_POCKET_PATH,
                  fill: 'none',
                  stroke: isLight ? 'rgba(15,23,42,0.10)' : 'rgba(0,0,0,0.52)',
                  strokeWidth: '0.7',
                  vectorEffect: 'non-scaling-stroke',
                }),
                h('path', {
                  d: GF_MOUTH_PATH,
                  fill: 'none',
                  stroke: isLight ? 'url(#em-gf-mouth-l)' : 'url(#em-gf-mouth-d)',
                  strokeWidth: '1.4',
                  vectorEffect: 'non-scaling-stroke',
                }),
                h('path', {
                  d: GF_MOUTH_PATH,
                  fill: 'none',
                  stroke: isLight ? 'rgba(15,23,42,0.14)' : 'rgba(0,0,0,0.52)',
                  strokeWidth: '0.7',
                  transform: 'translate(0,-3.2)',
                  vectorEffect: 'non-scaling-stroke',
                }),
                h('path', {
                  d: GF_BOT_ARC_PATH,
                  fill: 'none',
                  stroke: isLight ? 'url(#em-gf-caustic-l)' : 'url(#em-gf-caustic-d)',
                  strokeWidth: '1.5',
                  transform: 'translate(0,-1.2)',
                  vectorEffect: 'non-scaling-stroke',
                }),
              ),
            ),
            h(
              'div',
              { className: 'em-gf-front' },
              h(
                'div',
                { className: 'em-gf-front-meta' },
                h('div', { className: 'em-gf-title', title: p.name }, p.name),
                h(
                  'div',
                  { className: 'em-gf-sub' },
                  h('span', null, tt('card.count', { count: totalVars })),
                  missing
                    ? h('span', { className: 'em-gf-missing' }, ' · ' + tt('profiles.missing', { count: missing }))
                    : totalVars
                      ? h('span', { className: 'em-gf-ok' }, ' · ' + pct + '%')
                      : null,
                ),
              ),
              !previewOnly
                ? h(
                    'div',
                    {
                      className: 'em-gf-actions',
                      onClick: function (e) {
                        e.stopPropagation();
                      },
                    },
                    h(
                      'button',
                      {
                        className: 'em-gf-act primary',
                        type: 'button',
                        title: tt('profiles.copyAgent'),
                        'aria-label': tt('profiles.copyAgent'),
                        onClick: function (e) {
                          e.stopPropagation();
                          if (props.onCopyAgent) props.onCopyAgent();
                        },
                      },
                      Icon('copy', 12),
                    ),
                    h(
                      'button',
                      {
                        className: 'em-gf-act',
                        type: 'button',
                        title: tt('profiles.copyEnv'),
                        'aria-label': tt('profiles.copyEnv'),
                        onClick: function (e) {
                          e.stopPropagation();
                          if (props.onCopyEnv) props.onCopyEnv();
                        },
                      },
                      Icon('download', 12),
                    ),
                    h(
                      'button',
                      {
                        className: 'em-gf-act',
                        type: 'button',
                        title: tt('profiles.inject'),
                        'aria-label': tt('profiles.inject'),
                        onClick: function (e) {
                          e.stopPropagation();
                          if (props.onInject) props.onInject();
                        },
                      },
                      Icon('layers', 12),
                    ),
                  )
                : null,
            ),
          ),
        ),
        !previewOnly
          ? h(
              'button',
              {
                className: 'em-gf-cover-btn',
                type: 'button',
                title: tt('cover.change'),
                'aria-label': tt('cover.change'),
                onClick: function (e) {
                  if (e && e.preventDefault) e.preventDefault();
                  if (e && e.stopPropagation) e.stopPropagation();
                  if (props.onPickCover) props.onPickCover();
                },
              },
              Icon('image', 12),
            )
          : null,
      );
    });
    var _sparkleMaskCache = null;
    function getSparkleMask() {
      if (_sparkleMaskCache) return _sparkleMaskCache;
      var seed = 4219;
      function rnd() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      var size = 240;
      var count = 950;
      try {
        if (typeof document !== 'undefined') {
          var cvs = document.createElement('canvas');
          cvs.width = size;
          cvs.height = size;
          var ctx = cvs.getContext && cvs.getContext('2d');
          if (ctx) {
            for (var ci = 0; ci < count; ci++) {
              var ccx = rnd() * size;
              var ccy = rnd() * size;
              var cr = 0.45 + Math.pow(rnd(), 2.4) * 1.4;
              var ca = 0.35 + rnd() * 0.65;
              ctx.beginPath();
              ctx.arc(ccx, ccy, cr, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255,255,255,' + ca.toFixed(3) + ')';
              ctx.fill();
            }
            _sparkleMaskCache = 'url(' + cvs.toDataURL('image/png') + ')';
            return _sparkleMaskCache;
          }
        }
      } catch (ignored) {
        /* fallback to SVG below */
      }
      var dots = '';
      for (var i = 0; i < 320; i++) {
        var cx = (rnd() * size).toFixed(1);
        var cy = (rnd() * size).toFixed(1);
        var r = (0.45 + Math.pow(rnd(), 2.4) * 1.4).toFixed(2);
        var a = (0.35 + rnd() * 0.65).toFixed(2);
        dots += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff" fill-opacity="' + a + '"/>';
      }
      _sparkleMaskCache =
        'url("data:image/svg+xml;utf8,' +
        encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '">' + dots + '</svg>') +
        '")';
      return _sparkleMaskCache;
    }

    /* 全息分组卡：按光影物理规范重构。
       - 光源变量（--lx/--ly/--em-on）仅写入当前朝前的独立 surface 层，绝不挂在卡片父节点引发全树重排。
       - 反光（glare）为 200% 尺寸层并用 GPU transform 位移；火漆印章（seal）以 transform rotate 驱动。
       - 表面（base/foil/foil2/glare/rim）扁平包裹，避免 preserve-3d 阻断 mix-blend-mode 混合。
       - 背面自动镜像光源（lx → 100% - lx），切换预设平滑 cross-fade（420ms）。
       - 艺术视窗内置低透明度视差景深环（d·sin(angle)），不遮挡也不改变业务文案与操作。 */
    function HoloGroupCard(props) {
      var col = props.col || { name: '', items: [] };
      var items = col.items || [];
      var fin = props.finish || 'pearl';
      var cardRef = useRef(null);
      var shadowRef = useRef(null);
      var wrapRef = useRef(null);
      var glowRef = useRef(null);
      var frontSurfRef = useRef(null);
      var backSurfRef = useRef(null);
      var frontGlareRef = useRef(null);
      var backGlareRef = useRef(null);
      var sealRef = useRef(null);
      var winGlowRef = useRef(null);
      var dialRef = useRef(null);
      var midRingRef = useRef(null);
      var dashRingRef = useRef(null);
      var edgeRefs = useRef([]);
      var flipState = useState(false);
      var flipped = flipState[0];
      var setFlipped = flipState[1];
      var phys = useRef(null);
      if (!phys.current)
        phys.current = {
          rx: 0,
          ry: 0,
          vx: 0,
          vy: 0,
          lx: 34,
          ly: 22,
          vlx: 0,
          vly: 0,
          on: 0,
          turn: 0,
          vturn: 0,
          fx: null,
          fy: null,
          hover: false,
          flipTarget: 0,
          last: 0,
          visible: true,
          raf: 0,
          prev: {
            cardT: '',
            shT: '',
            glowO: -1,
            edgeO: -1,
            flx: -1,
            fly: -1,
            fon: -1,
            blx: -1,
            bly: -1,
            bon: -1,
            seal: -999,
            wlx: -1,
            wly: -1,
            dialT: '',
            midT: '',
            dashT: '',
          },
        };
      var wakeRef = useRef(null);
      var reduced = useRef(sbReducedMotion());
      function toggleFlip() {
        var p = phys.current;
        var next = p.flipTarget === 0 ? 180 : 0;
        p.flipTarget = next;
        if (reduced.current) p.turn = next;
        setFlipped(next === 180);
        if (wakeRef.current) wakeRef.current();
      }
      useEffect(function () {
        var p = phys.current;
        var reducedMotion = reduced.current;
        var disposed = false;
        function isDocHidden() {
          return typeof document !== 'undefined' && document.hidden === true;
        }
        function schedule() {
          if (disposed || p.raf || !p.visible || isDocHidden()) return;
          p.raf = requestAnimationFrame(tick);
        }
        wakeRef.current = schedule;
        function applySurf(surf, glare, lx, ly, on, prevKey, pr) {
          if (!surf) return;
          var changedLight = Math.abs(lx - pr[prevKey + 'lx']) > 0.04 || Math.abs(ly - pr[prevKey + 'ly']) > 0.04;
          if (changedLight) {
            pr[prevKey + 'lx'] = lx;
            pr[prevKey + 'ly'] = ly;
            var lxStr = lx.toFixed(2) + '%';
            var lyStr = ly.toFixed(2) + '%';
            surf.style.setProperty('--lx', lxStr);
            surf.style.setProperty('--ly', lyStr);
            if (glare) {
              glare.style.transform = 'translate3d(' + ((lx - 50) * 0.5).toFixed(2) + '%,' + ((ly - 50) * 0.5).toFixed(2) + '%,0)';
            }
          }
          if (Math.abs(on - pr[prevKey + 'on']) > 0.003) {
            pr[prevKey + 'on'] = on;
            surf.style.setProperty('--em-on', on.toFixed(3));
          }
        }
        function tick(ts) {
          p.raf = 0;
          if (disposed || !p.visible || isDocHidden() || !cardRef.current) {
            p.last = 0;
            return;
          }
          var dt = p.last ? Math.min(0.05, (ts - p.last) / 1000) : 0.016;
          p.last = ts;
          var t = ts / 1000;
          if (reducedMotion) {
            p.rx = 0;
            p.ry = 0;
            p.turn = p.flipTarget;
            if (p.hover && p.fx != null) {
              p.lx = p.fx * 100;
              p.ly = p.fy * 100;
            }
          } else if (p.hover && p.fx != null) {
            var tx = -(p.fy * 2 - 1) * 12;
            var ty = (p.fx * 2 - 1) * 12;
            p.vx += (140 * (tx - p.rx) - 15 * p.vx) * dt;
            p.rx += p.vx * dt;
            p.vy += (140 * (ty - p.ry) - 15 * p.vy) * dt;
            p.ry += p.vy * dt;
            var tlx = p.fx * 100;
            var tly = p.fy * 100;
            p.vlx += (160 * (tlx - p.lx) - 25.3 * p.vlx) * dt;
            p.lx += p.vlx * dt;
            p.vly += (160 * (tly - p.ly) - 25.3 * p.vly) * dt;
            p.ly += p.vly * dt;
          } else {
            p.rx = 2.2 * Math.sin(0.9 * t + 0.6) + 0.8 * Math.sin(2.3 * t);
            p.ry = 3.2 * Math.sin(0.7 * t) + 0.9 * Math.sin(1.9 * t + 1.2);
            p.vx = 0;
            p.vy = 0;
            p.vlx = 0;
            p.vly = 0;
            p.lx = Math.max(0, Math.min(100, 34 + p.ry * 3));
            p.ly = Math.max(0, Math.min(100, 22 - p.rx * 3));
          }
          if (!reducedMotion) {
            p.on += ((p.hover ? 1 : 0) - p.on) * (1 - Math.exp(-7 * dt));
            var vacc = 70 * (p.flipTarget - p.turn) - 11 * p.vturn;
            p.vturn += vacc * dt;
            p.turn += p.vturn * dt;
            if (Math.abs(p.flipTarget - p.turn) < 0.01 && Math.abs(p.vturn) < 0.01) {
              p.turn = p.flipTarget;
              p.vturn = 0;
            }
          } else {
            p.on = p.hover ? 1 : 0;
          }
          var pr = p.prev;
          var rad = (p.turn * Math.PI) / 180;
          var edgeAmt = Math.abs(Math.sin(rad));
          var cardT =
            'translateZ(' +
            (edgeAmt * 40).toFixed(2) +
            'px) rotateX(' +
            p.rx.toFixed(2) +
            'deg) rotateY(' +
            (p.turn + p.ry).toFixed(2) +
            'deg)';
          if (cardT !== pr.cardT) {
            pr.cardT = cardT;
            cardRef.current.style.transform = cardT;
          }
          var edgeO = edgeAmt > 0.015 ? Math.min(1, edgeAmt * 4) : 0;
          if (Math.abs(edgeO - pr.edgeO) > 0.01) {
            pr.edgeO = edgeO;
            var edgeStr = edgeO.toFixed(2);
            for (var ei = 0; ei < edgeRefs.current.length; ei++) {
              if (edgeRefs.current[ei]) edgeRefs.current[ei].style.opacity = edgeStr;
            }
          }
          /* 仅更新当前朝前的一面，背面镜像光源 lx → 100% - lx */
          var normTurn = ((p.turn % 360) + 360) % 360;
          var frontVisible = normTurn <= 98 || normTurn >= 262;
          var backVisible = normTurn >= 82 && normTurn <= 278;
          if (frontVisible) {
            applySurf(frontSurfRef.current, frontGlareRef.current, p.lx, p.ly, p.on, 'f', pr);
            if (
              winGlowRef.current &&
              Math.abs(p.lx - (pr.wlx === undefined ? -1 : pr.wlx)) + Math.abs(p.ly - (pr.wly === undefined ? -1 : pr.wly)) > 0.08
            ) {
              pr.wlx = p.lx;
              pr.wly = p.ly;
              winGlowRef.current.style.setProperty('--lx', p.lx.toFixed(2) + '%');
              winGlowRef.current.style.setProperty('--ly', p.ly.toFixed(2) + '%');
            }
            if (sealRef.current) {
              var sealDeg = ((Math.atan2(p.ly - 50, p.lx - 50) * 180) / Math.PI) * 1.5 + (p.ry + p.turn) * 6;
              if (Math.abs(sealDeg - pr.seal) > 0.25) {
                pr.seal = sealDeg;
                sealRef.current.style.transform = 'translateZ(14px) rotate(' + sealDeg.toFixed(1) + 'deg)';
              }
            }
            if (!reducedMotion) {
              pr.winRx = p.rx;
              pr.winRy = p.ry;
              var sinY = Math.sin(((p.ry + p.turn) * Math.PI) / 180);
              var sinX = Math.sin((p.rx * Math.PI) / 180);
              if (dialRef.current) {
                var dialT =
                  'translate3d(' +
                  (-36 * sinY).toFixed(2) +
                  'px,' +
                  (36 * sinX).toFixed(2) +
                  'px,0) rotate(' +
                  ((t * 9) % 360).toFixed(1) +
                  'deg)';
                if (dialT !== pr.dialT) {
                  pr.dialT = dialT;
                  dialRef.current.style.transform = dialT;
                }
              }
              if (midRingRef.current) {
                var midT = 'translate3d(' + (-24 * sinY).toFixed(2) + 'px,' + (24 * sinX).toFixed(2) + 'px,0)';
                if (midT !== pr.midT) {
                  pr.midT = midT;
                  midRingRef.current.style.transform = midT;
                }
              }
              if (dashRingRef.current) {
                var dashT =
                  'translate3d(' +
                  (-14 * sinY).toFixed(2) +
                  'px,' +
                  (14 * sinX).toFixed(2) +
                  'px,0) rotate(' +
                  ((-t * 18) % 360).toFixed(1) +
                  'deg)';
                if (dashT !== pr.dashT) {
                  pr.dashT = dashT;
                  dashRingRef.current.style.transform = dashT;
                }
              }
            }
          }
          if (backVisible) {
            applySurf(backSurfRef.current, backGlareRef.current, 100 - p.lx, p.ly, p.on, 'b', pr);
          }
          if (glowRef.current) {
            var glowO = (0.04 + 0.12 * p.on) / 0.3;
            if (Math.abs(glowO - pr.glowO) > 0.005) {
              pr.glowO = glowO;
              glowRef.current.style.opacity = glowO.toFixed(3);
            }
          }
          if (shadowRef.current) {
            var shT =
              'translateX(calc(-50% + ' +
              (-p.ry * 1.8).toFixed(2) +
              'px)) translateY(' +
              (p.rx * 1.2 + edgeAmt * 14).toFixed(2) +
              'px) scaleX(' +
              (1 - edgeAmt * 0.45).toFixed(3) +
              ')';
            if (shT !== pr.shT) {
              pr.shT = shT;
              shadowRef.current.style.transform = shT;
            }
          }
          if (!reducedMotion) schedule();
          else p.last = 0;
        }
        schedule();
        var io = null;
        if (typeof IntersectionObserver !== 'undefined' && wrapRef.current) {
          io = new IntersectionObserver(
            function (es) {
              p.visible = es[0].isIntersecting;
              p.last = 0;
              if (p.visible) schedule();
              else if (p.raf) {
                cancelAnimationFrame(p.raf);
                p.raf = 0;
              }
            },
            { threshold: 0.01 },
          );
          io.observe(wrapRef.current);
        }
        function onVis() {
          if (isDocHidden()) {
            if (p.raf) {
              cancelAnimationFrame(p.raf);
              p.raf = 0;
            }
            p.last = 0;
          } else if (p.visible) {
            schedule();
          }
        }
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
        return function () {
          disposed = true;
          wakeRef.current = null;
          if (p.raf) {
            cancelAnimationFrame(p.raf);
            p.raf = 0;
          }
          if (io) io.disconnect();
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
        };
      }, []);
      function updatePointer(e) {
        var p = phys.current;
        var r = e.currentTarget.getBoundingClientRect();
        if (!r.width || !r.height) return;
        p.fx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        p.fy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        p.hover = true;
        if (wakeRef.current) wakeRef.current();
      }
      function leavePointer() {
        phys.current.hover = false;
        phys.current.fx = null;
        phys.current.fy = null;
        if (wakeRef.current) wakeRef.current();
      }
      function act(fn) {
        return function (e) {
          e.stopPropagation();
          if (fn) fn();
        };
      }
      var srcCount = {};
      var sensitiveN = 0;
      var emptyN = 0;
      items.forEach(function (it) {
        (it.sources || []).forEach(function (s) {
          srcCount[s] = (srcCount[s] || 0) + 1;
        });
        if (it.sensitive) sensitiveN += 1;
        if (!it.value) emptyN += 1;
      });
      function valueText(it) {
        var rev = typeof props.isRevealed === 'function' ? props.isRevealed(it.name) : props.showValues;
        return rev ? (it.value === '' ? '∅' : it.value) : '••••••';
      }
      function faceBtns(backFace) {
        return h(
          'div',
          { className: 'em-holo-btns em-holo-d2' },
          h(
            'button',
            {
              className: 'em-holo-btn primary',
              type: 'button',
              onClick: act(function () {
                props.onEdit(col);
              }),
            },
            tt('card.edit'),
          ),
          h(
            'button',
            {
              className: 'em-holo-btn',
              type: 'button',
              style: { flex: '0 0 auto', padding: '10px 14px' },
              onClick: act(function () {
                props.onDetail(col);
              }),
            },
            tt('card.detail'),
          ),
          h(
            'button',
            {
              className: 'em-holo-iconbtn',
              type: 'button',
              style: { padding: '0 10px', flex: '0 0 auto' },
              'aria-pressed': backFace ? undefined : flipped,
              'aria-label': backFace ? tt('card.unflip') : tt('card.flip'),
              title: backFace ? tt('card.unflip') : tt('card.flip'),
              onClick: act(toggleFlip),
            },
            Icon('refresh', 14),
          ),
        );
      }
      function iconRow() {
        var allShown = !!props.allShown;
        return h(
          'span',
          { style: { display: 'flex', gap: 6, marginInlineStart: 'auto', flex: 'none' } },
          h(
            'button',
            {
              className: 'em-holo-iconbtn',
              type: 'button',
              title: allShown ? tt('profiles.hideAllVals') : tt('profiles.showAllVals'),
              'aria-label': allShown ? tt('profiles.hideAllVals') : tt('profiles.showAllVals'),
              'aria-pressed': allShown ? 'true' : 'false',
              onClick: act(function () {
                if (typeof props.onToggleRevealAll === 'function') props.onToggleRevealAll();
              }),
            },
            Icon(allShown ? 'eyeOff' : 'eye', 14),
          ),
          h(
            'button',
            {
              className: 'em-holo-iconbtn',
              type: 'button',
              title: tt('profiles.copyAgent'),
              'aria-label': tt('profiles.copyAgent'),
              onClick: act(function () {
                if (typeof props.onCopy === 'function') props.onCopy(col, false);
              }),
            },
            Icon('copy', 14),
          ),
          props.onMove
            ? h(
                'button',
                {
                  className: 'em-holo-iconbtn',
                  type: 'button',
                  title: tt('profiles.moveSubgroup'),
                  'aria-label': tt('profiles.moveSubgroup'),
                  onClick: act(function () {
                    props.onMove(col);
                  }),
                },
                Icon('move', 14),
              )
            : null,
        );
      }
      var isLight = fin === 'pearl' || fin === 'chrome';
      var badgeStyle = isLight
        ? { background: 'rgba(23,21,46,.07)', color: 'inherit' }
        : { background: 'rgba(255,255,255,.16)', color: '#fff' };
      var winParallax = h(
        'div',
        { className: 'em-holo-art', 'aria-hidden': true },
        h('div', { ref: dialRef, className: 'em-holo-dial' }),
        h('div', { ref: midRingRef, className: 'em-holo-midring' }),
        h('div', { ref: dashRingRef, className: 'em-holo-dashring' }),
      );
      var frontPrint = h(
        'div',
        { className: 'em-holo-print' },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 8, transform: 'translateZ(8px)' } },
          col.color ? h('span', { className: 'em-dot', style: { background: col.color } }) : null,
          sensitiveN ? h('span', { className: 'em-tag', style: badgeStyle }, tt('card.sensitiveCount', { count: sensitiveN })) : null,
          iconRow(),
        ),
        h(
          'div',
          { className: 'em-holo-window em-holo-d1', style: { marginTop: 18 } },
          fin === 'prism' ? h('div', { ref: winGlowRef, className: 'em-holo-win-glow', 'aria-hidden': true }) : null,
          winParallax,
          h(
            'div',
            { className: 'em-holo-win-fg' },
            h(
              'div',
              {
                title: col.name,
                className: 'em-holo-title',
              },
              col.name,
            ),
            h(
              'div',
              { style: { marginTop: 8, fontSize: 13.5, opacity: 0.85, fontVariantNumeric: 'tabular-nums' } },
              tt('card.count', { count: items.length }),
            ),
          ),
        ),
        h('div', { ref: sealRef, className: 'em-holo-seal', 'aria-hidden': true }),
        h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16, transform: 'translateZ(8px)' } },
          Object.keys(srcCount).map(function (s) {
            return h('span', { key: s, className: 'em-tagplain', style: badgeStyle, title: s }, tt('src.' + s) + ' ' + srcCount[s]);
          }),
          emptyN ? h('span', { className: 'em-tagplain', style: badgeStyle }, tt('card.emptyCount', { count: emptyN })) : null,
        ),
        h(
          'div',
          {
            style: {
              marginTop: 16,
              fontFamily: 'ui-monospace,Menlo,Consolas,monospace',
              fontSize: 12.5,
              lineHeight: 1.8,
              opacity: 0.86,
              transform: 'translateZ(6px)',
              wordBreak: 'break-all',
            },
          },
          items.slice(0, 4).map(function (it) {
            return h('div', { key: it.name, title: it.name }, it.name);
          }),
          items.length > 4 ? h('div', null, tt('card.moreVars', { count: items.length - 4 })) : null,
          !items.length
            ? h(EmptyState, {
                size: 'card',
                kind: 'first',
                picture: h(KubaiDuotone, { name: 'layers', size: 22 }),
                title: tt('profiles.emptyCardVars'),
                primaryAction:
                  typeof props.onEdit === 'function'
                    ? {
                        label: tt('card.edit'),
                        onClick: function () {
                          props.onEdit();
                        },
                      }
                    : null,
              })
            : null,
        ),
        faceBtns(false),
      );
      var backPrint = h(
        'div',
        { className: 'em-holo-print' },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 8, transform: 'translateZ(8px)' } },
          h('span', { style: { fontSize: 12, letterSpacing: '.08em', opacity: 0.85 } }, tt('card.allVars')),
          h(
            'span',
            {
              title: col.name,
              style: { fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
            },
            col.name,
          ),
          h('span', { style: { opacity: 0.8, fontSize: 13, fontVariantNumeric: 'tabular-nums' } }, items.length),
          iconRow(),
        ),
        h(
          'div',
          { className: 'em-holo-rowlist' },
          items.length
            ? items.map(function (it) {
                return h(
                  'button',
                  {
                    key: it.name,
                    type: 'button',
                    className: 'em-holo-kv',
                    title: tt('row.copyKV'),
                    onClick: act(function () {
                      if (typeof props.onOpenItem === 'function') props.onOpenItem(it);
                    }),
                  },
                  h('b', null, it.name),
                  h('span', null, ' = ' + valueText(it)),
                );
              })
            : h(EmptyState, {
                size: 'card',
                kind: 'first',
                picture: h(KubaiDuotone, { name: 'layers', size: 22 }),
                title: tt('profiles.emptyCardVars'),
                primaryAction:
                  typeof props.onEdit === 'function'
                    ? {
                        label: tt('card.edit'),
                        onClick: function () {
                          props.onEdit();
                        },
                      }
                    : null,
              }),
        ),
        faceBtns(true),
      );
      function face(cls, print, surfRef, glareRef) {
        return h(
          'div',
          { className: 'em-holo-face ' + cls },
          h(
            'div',
            { ref: surfRef, className: 'em-holo-surface' },
            h('div', { className: 'em-holo-base', 'aria-hidden': true }),
            h('div', { className: 'em-holo-foil', 'aria-hidden': true }),
            fin === 'sparkle' ? h('div', { className: 'em-holo-foil2', 'aria-hidden': true }) : null,
            h('div', { className: 'em-holo-glare-wrap', 'aria-hidden': true }, h('div', { ref: glareRef, className: 'em-holo-glare' })),
            h('div', { className: 'em-holo-rim', 'aria-hidden': true }),
          ),
          print,
        );
      }
      var edges = [];
      for (var ei = 0; ei < 10; ei++) {
        (function (idx) {
          edges.push(
            h('div', {
              key: idx,
              ref: function (el) {
                edgeRefs.current[idx] = el;
              },
              className: 'em-holo-edge',
              style: { transform: 'translateZ(' + (-4.5 + idx) + 'px)' },
            }),
          );
        })(ei);
      }
      return h(
        'div',
        {
          ref: wrapRef,
          className: 'em-holo-wrap',
          'data-finish': fin,
          role: 'group',
          tabIndex: 0,
          'aria-label': col.name + ' · ' + items.length,
          style: fin === 'sparkle' ? { '--sparkle-mask': getSparkleMask() } : undefined,
          onPointerMove: updatePointer,
          onPointerDown: updatePointer,
          onPointerUp: function (e) {
            if (e && e.pointerType !== 'mouse') leavePointer();
          },
          onPointerCancel: leavePointer,
          onPointerLeave: leavePointer,
          onKeyDown: function (e) {
            if (e && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              toggleFlip();
            }
          },
          onClick: function (e) {
            if (!(e.target && e.target.closest && e.target.closest('button'))) toggleFlip();
          },
        },
        h('div', { ref: glowRef, className: 'em-holo-glow', 'aria-hidden': true }),
        h('div', { ref: shadowRef, className: 'em-holo-shadow', 'aria-hidden': true }),
        h(
          'div',
          { ref: cardRef, className: 'em-holo-card' },
          edges,
          face('em-holo-front', frontPrint, frontSurfRef, frontGlareRef),
          face('em-holo-back', backPrint, backSurfRef, backGlareRef),
        ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* 分层波形光（WebGL2 片元着色器 + 配置持久化 + 卡片/弹窗载体）       */
    /* ------------------------------------------------------------------ */
    var SUBGROUP_STYLE_KEY = 'dsh-envhub:subgroupCardStyle';
    var DIALOG_WAVE_KEY = 'dsh-envhub:dialogWaveEnabled';
    var LEGACY_CARD_EFFECT_KEY = 'dsh-envhub:cardEffect';
    var WAVE_PALETTE_KEY = 'dsh-envhub:wavePalette';
    var WAVE_PARAMS_KEY = 'dsh-envhub:waveParams';
    var WAVE_PERIOD_SEC = 33.6;
    var WAVE_DEFAULTS = {
      intensity: 75,
      hueWidth: 60,
      dotReach: 150,
      flow: 100,
      textGuard: 55,
    };
    var WAVE_SLIDERS = [
      { key: 'intensity', labelKey: 'wave.intensity', min: 0, max: 100, step: 1, unit: '%' },
      { key: 'hueWidth', labelKey: 'wave.hueWidth', min: 20, max: 120, step: 1, unit: 'px' },
      { key: 'dotReach', labelKey: 'wave.dotReach', min: 40, max: 260, step: 1, unit: 'px' },
      { key: 'flow', labelKey: 'wave.flow', min: 0, max: 200, step: 1, unit: '%' },
      { key: 'textGuard', labelKey: 'wave.textGuard', min: 0, max: 100, step: 1, unit: '%' },
    ];
    // pattern: 0=Rings, 1=Lattice, 2=Waves, 3=Arms
    var WAVE_PALETTES = [
      {
        id: 'lagoon',
        name: 'Lagoon',
        stain: '#082f55',
        hueA: '#28c8ff',
        hueB: '#ff785a',
        bright: '#ffdcb4',
        pattern: 1,
        patKey: 'wave.patternLattice',
        tone: 'dark',
      },
      {
        id: 'aurora',
        name: 'Aurora',
        stain: '#16236e',
        hueA: '#508cff',
        hueB: '#ff6eb4',
        bright: '#ffbe8c',
        pattern: 0,
        patKey: 'wave.patternRings',
        tone: 'dark',
      },
      {
        id: 'halo',
        name: 'Halo',
        stain: '#47160a',
        hueA: '#ff963c',
        hueB: '#ff4f8f',
        bright: '#ffe178',
        pattern: 3,
        patKey: 'wave.patternArms',
        tone: 'dark',
      },
      {
        id: 'spark',
        name: 'Spark',
        stain: '#26106e',
        hueA: '#8c64ff',
        hueB: '#ffc86e',
        bright: '#ffebaa',
        pattern: 1,
        patKey: 'wave.patternLattice',
        tone: 'light',
      },
      {
        id: 'frost',
        name: 'Frost',
        stain: '#063c3a',
        hueA: '#50dcaf',
        hueB: '#4a8cff',
        bright: '#b4f096',
        pattern: 2,
        patKey: 'wave.patternWaves',
        tone: 'light',
      },
      {
        id: 'citrus',
        name: 'Citrus',
        stain: '#2b0f5c',
        hueA: '#aa5aff',
        hueB: '#beff5a',
        bright: '#f0ffbe',
        pattern: 3,
        patKey: 'wave.patternArms',
        tone: 'light',
      },
    ];

    function waveHexToVec3(hex) {
      var s = String(hex || '').replace('#', '');
      if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
      var n = parseInt(s, 16);
      if (isNaN(n)) return [0.5, 0.5, 0.5];
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }

    function waveFindPalette(id, isLight) {
      var resolved = id && id !== 'auto' ? id : isLight ? 'spark' : 'aurora';
      for (var i = 0; i < WAVE_PALETTES.length; i++) {
        if (WAVE_PALETTES[i].id === resolved) return WAVE_PALETTES[i];
      }
      return isLight ? WAVE_PALETTES[3] : WAVE_PALETTES[1];
    }

    function loadSubgroupCardStyle() {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          var v = window.localStorage.getItem(SUBGROUP_STYLE_KEY);
          if (v === 'holo' || v === 'plain') return v;
          var legacy = window.localStorage.getItem(LEGACY_CARD_EFFECT_KEY);
          if (legacy === 'plain') return 'plain';
        }
      } catch (ignored) {
        /* ignore */
      }
      return 'holo';
    }

    function loadDialogWaveEnabled() {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          var v = window.localStorage.getItem(DIALOG_WAVE_KEY);
          if (v === '0' || v === 'false') return false;
          if (v === '1' || v === 'true') return true;
        }
      } catch (ignored) {
        /* ignore */
      }
      return true;
    }

    function loadWavePalette() {
      try {
        var v = typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(WAVE_PALETTE_KEY);
        if (v === 'auto') return 'auto';
        if (
          v &&
          WAVE_PALETTES.some(function (p) {
            return p.id === v;
          })
        ) {
          return v;
        }
      } catch (ignored) {
        /* ignore */
      }
      return 'auto';
    }

    function loadWaveParams() {
      var base = Object.assign({}, WAVE_DEFAULTS);
      try {
        var raw = typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(WAVE_PARAMS_KEY);
        if (!raw) return base;
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return base;
        WAVE_SLIDERS.forEach(function (s) {
          var v = Number(parsed[s.key]);
          if (isFinite(v)) base[s.key] = Math.max(s.min, Math.min(s.max, Math.round(v)));
        });
      } catch (ignored) {
        /* ignore */
      }
      return base;
    }

    function waveParamsDirty(params) {
      if (!params) return false;
      return WAVE_SLIDERS.some(function (s) {
        return Number(params[s.key]) !== WAVE_DEFAULTS[s.key];
      });
    }

    function emParseRgbLum(str) {
      if (!str) return null;
      var s = String(str).trim();
      var m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
      var r;
      var g;
      var b;
      if (m) {
        r = Number(m[1]);
        g = Number(m[2]);
        b = Number(m[3]);
      } else if (s[0] === '#') {
        var hx = s.slice(1);
        if (hx.length === 3) hx = hx[0] + hx[0] + hx[1] + hx[1] + hx[2] + hx[2];
        if (hx.length < 6) return null;
        var num = parseInt(hx.slice(0, 6), 16);
        if (isNaN(num)) return null;
        r = (num >> 16) & 255;
        g = (num >> 8) & 255;
        b = num & 255;
      } else {
        return null;
      }
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    function emDetectLightMode(el) {
      try {
        if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return false;
        var target = el || document.querySelector('.em-root') || document.body || document.documentElement;
        if (!target) return false;
        var cs = window.getComputedStyle(target);
        var bg = cs.backgroundColor;
        var lum = emParseRgbLum(bg);
        if (lum != null && bg.indexOf('rgba(0, 0, 0, 0)') === -1 && bg !== 'transparent') return lum > 128;
        var tok = cs.getPropertyValue('--dsw-alias-bg-base');
        lum = emParseRgbLum(tok);
        if (lum != null) return lum > 128;
        var rootEl = document.documentElement;
        if (rootEl) {
          var attr = (rootEl.getAttribute('data-theme') || rootEl.className || '').toLowerCase();
          if (attr.indexOf('light') !== -1) return true;
          if (attr.indexOf('dark') !== -1) return false;
        }
        return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
      } catch (ignored) {
        return false;
      }
    }

    function useWaveIsLight() {
      var st = useState(function () {
        return emDetectLightMode(null);
      });
      var isLight = st[0];
      var setIsLight = st[1];
      useEffect(function () {
        function sync() {
          var next = emDetectLightMode(null);
          setIsLight(function (prev) {
            return prev === next ? prev : next;
          });
        }
        sync();
        var mo = null;
        try {
          if (typeof window !== 'undefined' && window.MutationObserver && document.documentElement) {
            mo = new window.MutationObserver(sync);
            mo.observe(document.documentElement, {
              attributes: true,
              attributeFilter: ['class', 'style', 'data-theme', 'data-color-scheme'],
            });
            if (document.body) {
              mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-color-scheme'] });
            }
          }
        } catch (ignored) {
          /* ignore */
        }
        var mq = null;
        try {
          if (typeof window !== 'undefined' && window.matchMedia) {
            mq = window.matchMedia('(prefers-color-scheme: light)');
            if (mq.addEventListener) mq.addEventListener('change', sync);
          }
        } catch (ignored) {
          /* ignore */
        }
        return function () {
          if (mo) mo.disconnect();
          if (mq && mq.removeEventListener) mq.removeEventListener('change', sync);
        };
      }, []);
      return isLight;
    }

    function waveCardPerimeterPoint(x, y, w, h, r, t) {
      var rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
      var sw = Math.max(0, w - 2 * rr);
      var sh = Math.max(0, h - 2 * rr);
      var arc = 0.5 * Math.PI * rr;
      var perim = Math.max(1, 2 * sw + 2 * sh + 4 * arc);
      var d = (((t % 1) + 1) % 1) * perim;
      if (d < sw) return [x + rr + d, y];
      d -= sw;
      if (d < arc) {
        var a1 = -Math.PI * 0.5 + (d / Math.max(arc, 1e-4)) * (Math.PI * 0.5);
        return [x + w - rr + Math.cos(a1) * rr, y + rr + Math.sin(a1) * rr];
      }
      d -= arc;
      if (d < sh) return [x + w, y + rr + d];
      d -= sh;
      if (d < arc) {
        var a2 = (d / Math.max(arc, 1e-4)) * (Math.PI * 0.5);
        return [x + w - rr + Math.cos(a2) * rr, y + h - rr + Math.sin(a2) * rr];
      }
      d -= arc;
      if (d < sw) return [x + w - rr - d, y + h];
      d -= sw;
      if (d < arc) {
        var a3 = Math.PI * 0.5 + (d / Math.max(arc, 1e-4)) * (Math.PI * 0.5);
        return [x + rr + Math.cos(a3) * rr, y + h - rr + Math.sin(a3) * rr];
      }
      d -= arc;
      if (d < sh) return [x, y + h - rr - d];
      d -= sh;
      var a4 = Math.PI + (d / Math.max(arc, 1e-4)) * (Math.PI * 0.5);
      return [x + rr + Math.cos(a4) * rr, y + rr + Math.sin(a4) * rr];
    }

    var WAVE_VERT_SRC =
      '#version 300 es\n' +
      'void main() {\n' +
      '  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);\n' +
      '  gl_Position = vec4(p, 0.0, 1.0);\n' +
      '}\n';

    var WAVE_FRAG_SRC =
      '#version 300 es\n' +
      'precision highp float;\n' +
      'precision highp int;\n' +
      'const float PI = 3.14159265359;\n' +
      'const float TAU = 6.28318530718;\n' +
      'const int MAX_CARDS = 4;\n' +
      'const int MAX_KEEP = 12;\n' +
      'uniform vec2 uSize;\n' +
      'uniform float uDpr;\n' +
      'uniform float uLoop;\n' +
      'uniform float uTheme;\n' +
      'uniform float uIntensity;\n' +
      'uniform float uHueWidth;\n' +
      'uniform float uDotReach;\n' +
      'uniform float uTextGuard;\n' +
      'uniform vec3 uStainA;\n' +
      'uniform vec3 uHueAA;\n' +
      'uniform vec3 uHueBA;\n' +
      'uniform vec3 uBrightA;\n' +
      'uniform float uPatA;\n' +
      'uniform vec3 uStainB;\n' +
      'uniform vec3 uHueAB;\n' +
      'uniform vec3 uHueBB;\n' +
      'uniform vec3 uBrightB;\n' +
      'uniform float uPatB;\n' +
      'uniform float uPalMix;\n' +
      'uniform int uCardCount;\n' +
      'uniform vec4 uCardRect[MAX_CARDS];\n' +
      'uniform float uCardRadius[MAX_CARDS];\n' +
      'uniform float uCardHover[MAX_CARDS];\n' +
      'uniform vec2 uCardPtr[MAX_CARDS];\n' +
      'uniform vec4 uCardComet[MAX_CARDS];\n' +
      'uniform vec2 uCardOffset[MAX_CARDS];\n' +
      'uniform int uKeepCount;\n' +
      'uniform vec4 uKeepRect[MAX_KEEP];\n' +
      'uniform int uKeepOwner[MAX_KEEP];\n' +
      'out vec4 fragColor;\n' +
      '\n' +
      'float turn(float n) { return TAU * n * uLoop; }\n' +
      'float breath(float n, float phase) { return 0.5 + 0.5 * sin(turn(n) + phase); }\n' +
      '\n' +
      'float sdBox(vec2 p, vec2 b) {\n' +
      '  vec2 q = abs(p) - b;\n' +
      '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);\n' +
      '}\n' +
      'float sdRoundedRect(vec2 p, vec4 rect, float r) {\n' +
      '  vec2 hs = rect.zw * 0.5;\n' +
      '  float rr = min(r, min(hs.x, hs.y));\n' +
      '  vec2 c = rect.xy + hs;\n' +
      '  vec2 q = abs(p - c) - (hs - vec2(rr));\n' +
      '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;\n' +
      '}\n' +
      'float smoothEdgeDepth(vec2 p, vec4 rect) {\n' +
      '  float K = 18.0;\n' +
      '  float eL = max(p.x - rect.x, 0.0);\n' +
      '  float eR = max((rect.x + rect.z) - p.x, 0.0);\n' +
      '  float eT = max(p.y - rect.y, 0.0);\n' +
      '  float eB = max((rect.y + rect.w) - p.y, 0.0);\n' +
      '  float s = exp(-eL / K) + exp(-eR / K) + exp(-eT / K) + exp(-eB / K);\n' +
      '  return max(-K * log(max(s, 1e-6)), 0.0);\n' +
      '}\n' +
      'float bayer2(vec2 a) {\n' +
      '  a = mod(floor(a), 2.0);\n' +
      '  return fract(a.x * 0.5 + a.y * a.y * 0.75);\n' +
      '}\n' +
      'float bayer8(vec2 a) {\n' +
      '  vec2 c = floor(a);\n' +
      '  return (bayer2(c * 0.25) * 0.25 + bayer2(c * 0.5)) * 0.25 + bayer2(c);\n' +
      '}\n' +
      'float dotFormula(float pat, float d, float a, vec2 q) {\n' +
      '  if (pat < 0.5) {\n' +
      '    return 0.5 + 0.5 * sin(0.16 * d - turn(16.0));\n' +
      '  } else if (pat < 1.5) {\n' +
      '    return 0.5 + 0.5 * sin(0.13 * d - turn(12.0)) * cos(8.0 * a + turn(4.0));\n' +
      '  } else if (pat < 2.5) {\n' +
      '    return clamp(0.5 + (sin(0.035 * q.x + turn(5.0)) + sin(0.05 * q.y - turn(7.0)) + sin(0.022 * (q.x + q.y) + turn(4.0))) / 4.0, 0.0, 1.0);\n' +
      '  }\n' +
      '  return 0.5 + 0.5 * sin(0.1 * d + 3.0 * a - turn(11.0));\n' +
      '}\n' +
      '\n' +
      'vec3 evalLight(vec2 p, vec2 q, vec4 rect, float depth, float hueW, vec4 cometPts, vec3 hueA, vec3 hueB, out float oStain, out float oHue, out float oBright, out float oComets, out vec3 oHueCol) {\n' +
      '  float fStain = 22.0 * sin(0.009 * q.x + turn(3.0)) * cos(0.007 * q.y - turn(2.0) + 0.6);\n' +
      '  oStain = exp(-max(depth - 10.0 - fStain, 0.0) / (1.6 * hueW)) * (0.8 + 0.2 * breath(4.0, 0.0));\n' +
      '  float fHue = 18.0 * sin(0.017 * q.x - turn(7.0) + 1.3) + 12.0 * sin(0.021 * q.y + turn(9.0));\n' +
      '  oHue = exp(-max(depth - 4.0 - fHue, 0.0) / hueW) * (0.6 + 0.4 * sin(0.008 * q.x + 0.005 * q.y + turn(5.0))) * (0.85 + 0.15 * breath(6.0, 1.0));\n' +
      '  float side = smoothstep(-0.22, 0.22, sin(0.006 * q.x - 0.004 * q.y + turn(3.0)) + 0.4 * sin(0.011 * q.y + turn(4.0)));\n' +
      '  oHueCol = mix(hueA, hueB, side);\n' +
      '  float fBright = 9.0 * sin(0.03 * q.x + turn(13.0)) + 7.0 * sin(0.034 * q.y - turn(11.0));\n' +
      '  float w1 = 0.5 + 0.5 * sin(0.012 * q.x - 0.006 * q.y - turn(8.0) + 0.7);\n' +
      '  float w2 = 0.5 + 0.5 * sin(0.014 * q.y + 0.004 * q.x + turn(6.0) + 2.0);\n' +
      '  float field = 0.75 * w1 * w1 + 0.5 * w2 * w2;\n' +
      '  oBright = exp(-max(depth - 2.0 - fBright, 0.0) / (0.4 * hueW)) * field * (0.7 + 0.3 * breath(10.0, 2.0));\n' +
      '  vec2 d1 = p - cometPts.xy;\n' +
      '  vec2 d2 = p - cometPts.zw;\n' +
      '  float cSpot = exp(-dot(d1, d1) / 14400.0) + exp(-dot(d2, d2) / 14400.0);\n' +
      '  oComets = cSpot * exp(-depth / (0.8 * hueW));\n' +
      '  return mix(oHueCol, vec3(1.0), 0.3);\n' +
      '}\n' +
      '\n' +
      'float evalGuardMask(vec2 p, int idx) {\n' +
      '  float minD = 9999.0;\n' +
      '  for (int i = 0; i < MAX_KEEP; i++) {\n' +
      '    if (i >= uKeepCount) break;\n' +
      '    if (uKeepOwner[i] != idx) continue;\n' +
      '    vec4 kr = uKeepRect[i];\n' +
      '    vec2 kc = kr.xy + kr.zw * 0.5;\n' +
      '    float kd = sdBox(p - kc, kr.zw * 0.5);\n' +
      '    minD = min(minD, kd);\n' +
      '  }\n' +
      '  if (minD > 9000.0) return 0.0;\n' +
      '  return 1.0 - smoothstep(-8.0, 64.0, minD);\n' +
      '}\n' +
      '\n' +
      'void main() {\n' +
      '  vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);\n' +
      '  vec3 stainCol = mix(uStainA, uStainB, uPalMix);\n' +
      '  vec3 hueA = mix(uHueAA, uHueAB, uPalMix);\n' +
      '  vec3 hueB = mix(uHueBA, uHueBB, uPalMix);\n' +
      '  vec3 brightCol = mix(uBrightA, uBrightB, uPalMix);\n' +
      '  vec3 dotMid = mix(hueA, hueB, 0.5);\n' +
      '  vec3 dotColDark = mix(dotMid, vec3(1.0), 0.5);\n' +
      '  float inten = clamp(uIntensity, 0.0, 1.0);\n' +
      '  float hueW = max(uHueWidth, 12.0);\n' +
      '  float reach = max(uDotReach, 20.0);\n' +
      '\n' +
      '  // 1) Inside any active card\n' +
      '  vec4 outCol = vec4(0.0);\n' +
      '  float shadowAlpha = 0.0;\n' +
      '  float maxDotA = 0.0;\n' +
      '  float dotCell = 12.0;\n' +
      '  vec2 dotIdx = floor(p / dotCell);\n' +
      '  vec2 dotCenter = (dotIdx + 0.5) * dotCell;\n' +
      '\n' +
      '  for (int ci = 0; ci < MAX_CARDS; ci++) {\n' +
      '    if (ci >= uCardCount) break;\n' +
      '    vec4 rect = uCardRect[ci];\n' +
      '    float rad = uCardRadius[ci];\n' +
      '    float hover = uCardHover[ci];\n' +
      '    vec2 ptr = uCardPtr[ci];\n' +
      '    vec4 cometsPt = uCardComet[ci];\n' +
      '    vec2 qOff = uCardOffset[ci];\n' +
      '    vec2 q = p + qOff;\n' +
      '    float sd = sdRoundedRect(p, rect, rad);\n' +
      '\n' +
      '    // Close grey shadow on light theme (1.8% darker, 3px down, 10px falloff)\n' +
      '    if (uTheme > 0.001) {\n' +
      '      float sdSh = sdRoundedRect(p - vec2(0.0, 3.0), rect, rad);\n' +
      '      float sh = (1.0 - smoothstep(0.0, 10.0, max(sdSh, 0.0))) * 0.045 * uTheme;\n' +
      '      shadowAlpha = max(shadowAlpha, sh * step(0.0, sd));\n' +
      '    }\n' +
      '\n' +
      '    // Outer dots field\n' +
      '    if (sd > -0.5 && hover > 0.002 && inten > 0.001) {\n' +
      '      float dc = sdRoundedRect(dotCenter, rect, rad);\n' +
      '      if (dc >= 5.0 && dc <= reach) {\n' +
      '        vec2 hs = rect.zw * 0.5;\n' +
      '        vec2 rel = dotCenter - (rect.xy + hs);\n' +
      '        float ang = atan(rel.y, rel.x);\n' +
      '        vec2 dq = dotCenter + qOff;\n' +
      '        float vA = dotFormula(uPatA, dc, ang, dq);\n' +
      '        float vB = dotFormula(uPatB, dc, ang, dq);\n' +
      '        float v = mix(vA, vB, uPalMix);\n' +
      '        float fade = pow(max(1.0 - dc / reach, 0.0), 1.6) * hover;\n' +
      '        float val = v * fade + 0.05 * fade;\n' +
      '        float radPx = 0.35 + 1.05 * val;\n' +
      '        float distDot = length(p - dotCenter);\n' +
      '        float dotMask = smoothstep(radPx + 0.6, radPx - 0.6, distDot);\n' +
      '        float strength = clamp((0.2 + 0.9 * val) * inten * fade, 0.0, 1.0);\n' +
      '        maxDotA = max(maxDotA, dotMask * strength);\n' +
      '      }\n' +
      '    }\n' +
      '\n' +
      '    // Card surface\n' +
      '    float cardMask = smoothstep(0.6, -0.6, sd);\n' +
      '    if (cardMask > 0.001) {\n' +
      '      vec2 hs = rect.zw * 0.5;\n' +
      '      vec2 center = rect.xy + hs;\n' +
      '      float uvY = clamp((p.y - rect.y) / max(rect.w, 1.0), 0.0, 1.0);\n' +
      '      float depth = smoothEdgeDepth(p, rect);\n' +
      '      float inward = max(-sd, 0.0);\n' +
      '      float gMask = evalGuardMask(p, ci);\n' +
      '      float guard = 1.0 - uTextGuard * gMask;\n' +
      '      float guardPx = 1.0 - 0.6 * uTextGuard * gMask;\n' +
      '      float guardStain = 1.0 - 0.4 * uTextGuard * gMask;\n' +
      '      float low = 0.8 + 0.4 * smoothstep(-0.4, 1.0, (p.y - center.y) / max(hs.y, 1.0));\n' +
      '      float dPtr = length(p - ptr);\n' +
      '      float maxHalf = max(hs.x, hs.y);\n' +
      '      float facing = exp(-pow(dPtr / max(0.9 * maxHalf, 1.0), 2.0));\n' +
      '      float sAmt, hAmt, bAmt, cAmt;\n' +
      '      vec3 hCol;\n' +
      '      vec3 cCol = evalLight(p, q, rect, depth, hueW, cometsPt, hueA, hueB, sAmt, hAmt, bAmt, cAmt, hCol);\n' +
      '      float hv = hover * inten;\n' +
      '      float sheen = exp(-depth / 7.0) * (0.45 + 0.55 * pow(0.5 + 0.5 * sin(0.02 * q.x + 0.013 * q.y - turn(12.0)), 2.0) + 1.2 * cAmt) * (0.8 + 0.2 * breath(14.0, 0.4));\n' +
      '      float rim = exp(-pow((inward - 0.6) / 0.5, 2.0));\n' +
      '      float whiteEdge = (sheen * (0.35 + 0.5 * facing) + rim * (0.25 + 0.6 * facing + 0.5 * cAmt)) * hv * guard;\n' +
      '      float nearPtr = exp(-(dPtr * dPtr) / (240.0 * 240.0));\n' +
      '\n' +
      '      // --- DARK THEME (仅在需要暗色贡献时计算，避免纯亮色下浪费 50% ALU) ---\n' +
      '      vec3 colDark = vec3(0.0);\n' +
      '      if (uTheme < 0.999) {\n' +
      '        vec3 baseDark = mix(vec3(0.098, 0.094, 0.137), vec3(0.075, 0.071, 0.110), uvY);\n' +
      '        colDark = mix(baseDark, stainCol, clamp(0.85 * sAmt * guardStain * hv, 0.0, 1.0));\n' +
      '        vec3 lightDark = (hCol * hAmt * 0.55 + brightCol * bAmt * 0.55 + cCol * cAmt * 0.5) * low * guard * hv;\n' +
      '        colDark += vec3(1.0) - exp(-lightDark * 1.15);\n' +
      '        colDark += vec3(whiteEdge);\n' +
      '        if (hv > 0.002) {\n' +
      '          float pSize = 5.0;\n' +
      '          vec2 pCell = floor(p / pSize);\n' +
      '          vec2 pCtr = (pCell + 0.5) * pSize;\n' +
      '          float psD = smoothEdgeDepth(pCtr, rect);\n' +
      '          float psS, psH, psB, psC; vec3 psHC;\n' +
      '          evalLight(pCtr, pCtr + qOff, rect, psD, hueW, cometsPt, hueA, hueB, psS, psH, psB, psC, psHC);\n' +
      '          float lvl = clamp(0.55 * psH + 0.9 * psB + 0.8 * psC - 0.12, 0.0, 1.0);\n' +
      '          if (lvl > bayer8(pCell) + 0.02) {\n' +
      '            vec2 loc = abs((p - pCtr) / pSize);\n' +
      '            float sq = smoothstep(0.38, 0.28, max(loc.x, loc.y));\n' +
      '            vec3 pxCol = mix(psHC, vec3(1.0), 0.45);\n' +
      '            colDark = mix(colDark, pxCol, clamp(0.22 * sq * guardPx * hv, 0.0, 1.0));\n' +
      '          }\n' +
      '        }\n' +
      '        float hl = smoothstep(1.35, 0.25, inward);\n' +
      '        colDark += vec3(hl * (0.12 + 0.30 * nearPtr));\n' +
      '      }\n' +
      '\n' +
      '      // --- LIGHT THEME (仅在需要亮色贡献时计算，避免纯暗色下浪费 50% ALU) ---\n' +
      '      vec3 colLight = vec3(0.0);\n' +
      '      if (uTheme > 0.001) {\n' +
      '        vec3 paper = mix(vec3(1.0), vec3(0.973, 0.973, 0.984), uvY);\n' +
      '        colLight = mix(paper, dotMid, clamp(0.22 * sAmt * guardStain * hv, 0.0, 1.0));\n' +
      '        vec3 lightL = (hCol * hAmt * 0.55 + brightCol * bAmt * 0.55 + cCol * cAmt * 0.5) * low * guard * hv;\n' +
      '        float peak = max(lightL.r, max(lightL.g, lightL.b));\n' +
      '        if (peak > 0.0005) {\n' +
      '          vec3 tint = lightL / peak;\n' +
      '          float tAmt = (1.0 - exp(-peak * 1.8)) * 0.86;\n' +
      '          colLight = mix(colLight, tint, clamp(tAmt, 0.0, 1.0));\n' +
      '        }\n' +
      '        if (hv > 0.002) {\n' +
      '          float pSizeL = 3.5;\n' +
      '          vec2 pCellL = floor(p / pSizeL);\n' +
      '          vec2 pCtrL = (pCellL + 0.5) * pSizeL;\n' +
      '          float psDL = smoothEdgeDepth(pCtrL, rect);\n' +
      '          float psSL, psHL, psBL, psCL; vec3 psHCL;\n' +
      '          evalLight(pCtrL, pCtrL + qOff, rect, psDL, hueW, cometsPt, hueA, hueB, psSL, psHL, psBL, psCL, psHCL);\n' +
      '          float lvlL = clamp(0.35 * psHL + 1.1 * psBL + 0.8 * psCL - 0.34, 0.0, 1.0);\n' +
      '          if (lvlL > bayer8(pCellL) + 0.02) {\n' +
      '            vec2 locL = abs((p - pCtrL) / pSizeL);\n' +
      '            float sqL = smoothstep(0.38, 0.28, max(locL.x, locL.y));\n' +
      '            colLight = mix(colLight, psHCL * 0.85, clamp(0.16 * sqL * guardPx * hv, 0.0, 1.0));\n' +
      '          }\n' +
      '        }\n' +
      '        colLight += vec3(whiteEdge * 0.45);\n' +
      '        float hlLight = smoothstep(1.2, 0.2, inward) * (0.04 + 0.14 * nearPtr);\n' +
      '        colLight = mix(colLight, vec3(0.08, 0.08, 0.14), hlLight * (1.0 - min(hover, 1.0)));\n' +
      '      }\n' +
      '\n' +
      '      vec3 finalCard = clamp(mix(colDark, colLight, uTheme), 0.0, 1.0);\n' +
      '      outCol = vec4(finalCard * cardMask + outCol.rgb * (1.0 - cardMask), cardMask + outCol.a * (1.0 - cardMask));\n' +
      '    }\n' +
      '  }\n' +
      '\n' +
      '  if (outCol.a < 0.999) {\n' +
      '    vec3 dotRgb = mix(dotColDark, vec3(1.0), uTheme);\n' +
      '    vec4 under = vec4(0.0, 0.0, 0.0, shadowAlpha);\n' +
      '    vec4 dotLayer = vec4(dotRgb * maxDotA, maxDotA);\n' +
      '    vec4 bg = dotLayer + under * (1.0 - dotLayer.a);\n' +
      '    outCol = outCol + bg * (1.0 - outCol.a);\n' +
      '  }\n' +
      '  fragColor = outCol;\n' +
      '}\n';

    function createWaveGL(canvas) {
      if (!canvas || typeof canvas.getContext !== 'function') return null;
      var gl = null;
      try {
        gl = canvas.getContext('webgl2', {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
          preserveDrawingBuffer: false,
        });
      } catch (ignored) {
        return null;
      }
      if (!gl) return null;

      function compile(type, src) {
        var sh = gl.createShader(type);
        if (!sh) return null;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          try {
            console.error('[envhub] wave shader compile failed:', gl.getShaderInfoLog(sh));
          } catch (ignored) {
            /* ignore */
          }
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      }

      var vs = compile(gl.VERTEX_SHADER, WAVE_VERT_SRC);
      var fs = compile(gl.FRAGMENT_SHADER, WAVE_FRAG_SRC);
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        return null;
      }
      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        try {
          console.error('[envhub] wave shader link failed:', gl.getProgramInfoLog(prog));
        } catch (ignored) {
          /* ignore */
        }
        gl.deleteProgram(prog);
        return null;
      }
      var vao = gl.createVertexArray();

      var loc = {
        size: gl.getUniformLocation(prog, 'uSize'),
        dpr: gl.getUniformLocation(prog, 'uDpr'),
        loop: gl.getUniformLocation(prog, 'uLoop'),
        theme: gl.getUniformLocation(prog, 'uTheme'),
        intensity: gl.getUniformLocation(prog, 'uIntensity'),
        hueWidth: gl.getUniformLocation(prog, 'uHueWidth'),
        dotReach: gl.getUniformLocation(prog, 'uDotReach'),
        textGuard: gl.getUniformLocation(prog, 'uTextGuard'),
        stainA: gl.getUniformLocation(prog, 'uStainA'),
        hueAA: gl.getUniformLocation(prog, 'uHueAA'),
        hueBA: gl.getUniformLocation(prog, 'uHueBA'),
        brightA: gl.getUniformLocation(prog, 'uBrightA'),
        patA: gl.getUniformLocation(prog, 'uPatA'),
        stainB: gl.getUniformLocation(prog, 'uStainB'),
        hueAB: gl.getUniformLocation(prog, 'uHueAB'),
        hueBB: gl.getUniformLocation(prog, 'uHueBB'),
        brightB: gl.getUniformLocation(prog, 'uBrightB'),
        patB: gl.getUniformLocation(prog, 'uPatB'),
        palMix: gl.getUniformLocation(prog, 'uPalMix'),
        cardCount: gl.getUniformLocation(prog, 'uCardCount'),
        keepCount: gl.getUniformLocation(prog, 'uKeepCount'),
        cardRect: [],
        cardRadius: [],
        cardHover: [],
        cardPtr: [],
        cardComet: [],
        cardOffset: [],
        keepRect: [],
        keepOwner: [],
      };
      for (var ci = 0; ci < 4; ci++) {
        loc.cardRect.push(gl.getUniformLocation(prog, 'uCardRect[' + ci + ']'));
        loc.cardRadius.push(gl.getUniformLocation(prog, 'uCardRadius[' + ci + ']'));
        loc.cardHover.push(gl.getUniformLocation(prog, 'uCardHover[' + ci + ']'));
        loc.cardPtr.push(gl.getUniformLocation(prog, 'uCardPtr[' + ci + ']'));
        loc.cardComet.push(gl.getUniformLocation(prog, 'uCardComet[' + ci + ']'));
        loc.cardOffset.push(gl.getUniformLocation(prog, 'uCardOffset[' + ci + ']'));
      }
      for (var ki = 0; ki < 12; ki++) {
        loc.keepRect.push(gl.getUniformLocation(prog, 'uKeepRect[' + ki + ']'));
        loc.keepOwner.push(gl.getUniformLocation(prog, 'uKeepOwner[' + ki + ']'));
      }

      var maxDim = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096;
      var hexCache = {};
      function cachedHexVec3(hex) {
        var v = hexCache[hex];
        if (!v) {
          v = waveHexToVec3(hex);
          hexCache[hex] = v;
        }
        return v;
      }
      var disposed = false;
      return {
        render: function (state) {
          if (disposed) return;
          var cw = Math.max(1, state.w || 1);
          var ch = Math.max(1, state.h || 1);
          var dpr = Math.min(2, Math.max(1, state.dpr || 1));
          var pw = Math.max(1, Math.round(cw * dpr));
          var ph = Math.max(1, Math.round(ch * dpr));
          if (pw > maxDim || ph > maxDim) {
            var scale = Math.min(maxDim / pw, maxDim / ph);
            dpr = Math.max(0.5, dpr * scale);
            pw = Math.max(1, Math.round(cw * dpr));
            ph = Math.max(1, Math.round(ch * dpr));
          }
          if (canvas.width !== pw || canvas.height !== ph) {
            canvas.width = pw;
            canvas.height = ph;
          }
          gl.viewport(0, 0, pw, ph);
          gl.disable(gl.BLEND);
          gl.disable(gl.DEPTH_TEST);
          gl.disable(gl.CULL_FACE);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          if (!state.cards || !state.cards.length) return;

          gl.useProgram(prog);
          gl.bindVertexArray(vao);
          gl.uniform2f(loc.size, cw, ch);
          gl.uniform1f(loc.dpr, dpr);
          gl.uniform1f(loc.loop, state.loop);
          gl.uniform1f(loc.theme, state.themeMix);
          gl.uniform1f(loc.intensity, state.params.intensity / 100);
          gl.uniform1f(loc.hueWidth, state.params.hueWidth);
          gl.uniform1f(loc.dotReach, state.params.dotReach);
          gl.uniform1f(loc.textGuard, state.params.textGuard / 100);

          var pA = state.palA;
          var pB = state.palB;
          var sA = cachedHexVec3(pA.stain);
          var hAA = cachedHexVec3(pA.hueA);
          var hBA = cachedHexVec3(pA.hueB);
          var bA = cachedHexVec3(pA.bright);
          var sB = cachedHexVec3(pB.stain);
          var hAB = cachedHexVec3(pB.hueA);
          var hBB = cachedHexVec3(pB.hueB);
          var bB = cachedHexVec3(pB.bright);
          gl.uniform3f(loc.stainA, sA[0], sA[1], sA[2]);
          gl.uniform3f(loc.hueAA, hAA[0], hAA[1], hAA[2]);
          gl.uniform3f(loc.hueBA, hBA[0], hBA[1], hBA[2]);
          gl.uniform3f(loc.brightA, bA[0], bA[1], bA[2]);
          gl.uniform1f(loc.patA, pA.pattern);
          gl.uniform3f(loc.stainB, sB[0], sB[1], sB[2]);
          gl.uniform3f(loc.hueAB, hAB[0], hAB[1], hAB[2]);
          gl.uniform3f(loc.hueBB, hBB[0], hBB[1], hBB[2]);
          gl.uniform3f(loc.brightB, bB[0], bB[1], bB[2]);
          gl.uniform1f(loc.patB, pB.pattern);
          gl.uniform1f(loc.palMix, state.palMix);

          var cCount = Math.min(4, state.cards.length);
          gl.uniform1i(loc.cardCount, cCount);
          var kIdx = 0;
          for (var i = 0; i < cCount; i++) {
            var c = state.cards[i];
            gl.uniform4f(loc.cardRect[i], c.x, c.y, c.w, c.h);
            gl.uniform1f(loc.cardRadius[i], c.radius);
            gl.uniform1f(loc.cardHover[i], c.hover);
            gl.uniform2f(loc.cardPtr[i], c.px, c.py);
            var ct1 = waveCardPerimeterPoint(c.x, c.y, c.w, c.h, c.radius, state.loop * 6);
            var ct2 = waveCardPerimeterPoint(c.x, c.y, c.w, c.h, c.radius, state.loop * 6 + 0.5);
            gl.uniform4f(loc.cardComet[i], ct1[0], ct1[1], ct2[0], ct2[1]);
            gl.uniform2f(loc.cardOffset[i], c.ox || 0, c.oy || 0);
            var keeps = c.keeps || [];
            for (var j = 0; j < keeps.length && kIdx < 12; j++) {
              var kr = keeps[j];
              gl.uniform4f(loc.keepRect[kIdx], kr.x, kr.y, kr.w, kr.h);
              gl.uniform1i(loc.keepOwner[kIdx], i);
              kIdx++;
            }
          }
          gl.uniform1i(loc.keepCount, kIdx);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose: function () {
          if (disposed) return;
          disposed = true;
          try {
            gl.deleteVertexArray(vao);
            gl.deleteProgram(prog);
          } catch (ignored) {
            /* ignore */
          }
        },
      };
    }

    function createWaveLoopController(opts) {
      var canvas = opts.canvas;
      var engine = createWaveGL(canvas);
      if (!engine) return null;

      var rafId = 0;
      var lastTs = 0;
      var loopPos = sbReducedMotion() ? 0.12 : 0;
      var isLight = !!opts.isLight;
      var themeMix = isLight ? 1 : 0;
      var palA = waveFindPalette(opts.paletteId, isLight);
      var palB = palA;
      var palMix = 1;
      var palMorphStart = 0;
      var palMorphDur = 280;
      var params = opts.params || WAVE_DEFAULTS;
      var entries = {};
      var disposed = false;
      var hadContent = false;

      function nowMs() {
        return typeof window !== 'undefined' && window.performance && window.performance.now ? window.performance.now() : Date.now();
      }
      function isDocHidden() {
        return typeof document !== 'undefined' && document.hidden === true;
      }

      function measureAndDraw(ts) {
        rafId = 0;
        if (disposed || isDocHidden()) {
          lastTs = 0;
          return;
        }
        var dt = lastTs ? Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)) : 0.016;
        lastTs = ts;
        var reduced = sbReducedMotion();

        if (!reduced) {
          var flow = Math.max(0, Number(params.flow) || 0) / 100;
          loopPos = (loopPos + (dt * flow) / WAVE_PERIOD_SEC) % 1;
        }

        // Theme crossfade ~180ms
        var targetTheme = isLight ? 1 : 0;
        var themeMoving = Math.abs(themeMix - targetTheme) > 0.002;
        if (themeMoving) {
          themeMix += (targetTheme - themeMix) * (1 - Math.exp(-dt / 0.06));
          if (Math.abs(themeMix - targetTheme) <= 0.002) themeMix = targetTheme;
        }

        // Palette morph 280ms ease-out
        var palMoving = palMix < 0.999;
        if (palMoving) {
          var elapsed = nowMs() - palMorphStart;
          var t = Math.min(1, Math.max(0, elapsed / palMorphDur));
          palMix = 1 - Math.pow(1 - t, 3);
          if (t >= 1) {
            palA = palB;
            palMix = 1;
            palMoving = false;
          }
        }

        var cRect = canvas.getBoundingClientRect();
        var cw = Math.max(1, cRect.width);
        var ch = Math.max(1, cRect.height);
        var ox = cRect.left + (typeof window !== 'undefined' ? window.scrollX || 0 : 0);
        var oy = cRect.top + (typeof window !== 'undefined' ? window.scrollY || 0 : 0);
        var activeCards = [];
        var pendingLitWrites = [];
        var anyMoving = themeMoving || palMoving;
        var anyLit = false;

        // 读阶段先批量测量所有矩形，再统一写入 data-wave-lit，避免 N 卡读写交错回流。
        var ids = Object.keys(entries);
        for (var ei = 0; ei < ids.length; ei++) {
          var ent = entries[ids[ei]];
          if (!ent || !ent.el || !ent.el.isConnected) continue;
          var target = ent.forceLit ? 1 : ent.hovered ? 1 : 0;
          var tau = target > ent.hover ? 0.16 : 0.32;
          if (Math.abs(ent.hover - target) > 0.001) {
            ent.hover += (target - ent.hover) * (1 - Math.exp(-dt / tau));
            if (Math.abs(ent.hover - target) <= 0.001) ent.hover = target;
            else anyMoving = true;
          }
          if (ent.hover > 0.001) anyLit = true;
          var drawAlways = !!ent.alwaysDraw;
          var shouldDraw = drawAlways || ent.hover > 0.001;
          if (ent.el.dataset) {
            var wantLit = shouldDraw ? '1' : '0';
            if (ent.el.dataset.waveLit !== wantLit) pendingLitWrites.push([ent.el, wantLit]);
          }
          if (!shouldDraw || activeCards.length >= 4) continue;
          var r = ent.el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;
          var x = r.left - cRect.left;
          var y = r.top - cRect.top;
          var px;
          var py;
          if (ent.forceLit) {
            px = x + r.width - 28;
            py = y + 28;
          } else if (ent.ptrValid) {
            px = ent.clientX - cRect.left;
            py = ent.clientY - cRect.top;
          } else {
            px = x + r.width * 0.82;
            py = y + r.height * 0.18;
          }
          var kNodes = ent.keepEls;
          if (!kNodes) {
            kNodes = ent.el.querySelectorAll('[data-keep]');
            ent.keepEls = kNodes;
          } else {
            for (var kc = 0; kc < kNodes.length; kc++) {
              if (!kNodes[kc] || !kNodes[kc].isConnected) {
                kNodes = ent.el.querySelectorAll('[data-keep]');
                ent.keepEls = kNodes;
                break;
              }
            }
          }
          var keeps = [];
          for (var ki = 0; ki < kNodes.length && keeps.length < 4; ki++) {
            var kr = kNodes[ki].getBoundingClientRect();
            if (kr.width > 0 && kr.height > 0) {
              keeps.push({ x: kr.left - cRect.left, y: kr.top - cRect.top, w: kr.width, h: kr.height });
            }
          }
          activeCards.push({
            x: x,
            y: y,
            w: r.width,
            h: r.height,
            radius: ent.radius != null ? ent.radius : 23,
            hover: ent.hover,
            px: px,
            py: py,
            ox: ox,
            oy: oy,
            keeps: keeps,
          });
        }
        for (var wi = 0; wi < pendingLitWrites.length; wi++) {
          pendingLitWrites[wi][0].dataset.waveLit = pendingLitWrites[wi][1];
        }

        if (activeCards.length > 0 || hadContent) {
          hadContent = activeCards.length > 0;
          engine.render({
            w: cw,
            h: ch,
            dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
            loop: loopPos,
            themeMix: themeMix,
            params: params,
            palA: palA,
            palB: palB,
            palMix: palMix,
            cards: activeCards,
          });
        }

        var keepAnimating = anyMoving || (anyLit && !reduced);
        if (keepAnimating && !disposed) {
          rafId = requestAnimationFrame(measureAndDraw);
        } else {
          lastTs = 0;
        }
      }

      function wake() {
        if (disposed || rafId || isDocHidden()) return;
        rafId = requestAnimationFrame(measureAndDraw);
      }

      function onDocVis() {
        if (isDocHidden()) {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          lastTs = 0;
        } else {
          wake();
        }
      }
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onDocVis);

      return {
        register: function (id, spec) {
          var prev = entries[id];
          entries[id] = {
            el: spec.el,
            keepEls: spec.el && typeof spec.el.querySelectorAll === 'function' ? spec.el.querySelectorAll('[data-keep]') : null,
            radius: spec.radius,
            alwaysDraw: !!spec.alwaysDraw,
            forceLit: !!spec.forceLit,
            hovered: prev ? prev.hovered : !!spec.hovered,
            hover: prev ? prev.hover : spec.forceLit ? 1 : 0,
            ptrValid: prev ? prev.ptrValid : false,
            clientX: prev ? prev.clientX : 0,
            clientY: prev ? prev.clientY : 0,
          };
          if (spec.el && spec.el.dataset) spec.el.dataset.waveReady = '1';
          wake();
        },
        unregister: function (id) {
          var prev = entries[id];
          if (prev && prev.el && prev.el.dataset) {
            delete prev.el.dataset.waveLit;
            delete prev.el.dataset.waveReady;
          }
          delete entries[id];
          wake();
        },
        setHover: function (id, hovered, clientX, clientY) {
          var ent = entries[id];
          if (!ent) return;
          ent.hovered = !!hovered;
          if (typeof clientX === 'number' && typeof clientY === 'number') {
            ent.clientX = clientX;
            ent.clientY = clientY;
            ent.ptrValid = true;
          }
          wake();
        },
        setForceLit: function (id, force) {
          var ent = entries[id];
          if (!ent) return;
          ent.forceLit = !!force;
          wake();
        },
        updateConfig: function (next) {
          var nextLight = !!next.isLight;
          isLight = nextLight;
          params = next.params || WAVE_DEFAULTS;
          var nextPal = waveFindPalette(next.paletteId, nextLight);
          if (nextPal.id !== palB.id) {
            palA = palB;
            palB = nextPal;
            palMix = 0;
            palMorphStart = nowMs();
            palMorphDur = next.morphDur || 280;
          }
          wake();
        },
        wake: wake,
        dispose: function () {
          disposed = true;
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onDocVis);
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          Object.keys(entries).forEach(function (id) {
            var ent = entries[id];
            if (ent && ent.el && ent.el.dataset) {
              delete ent.el.dataset.waveLit;
              delete ent.el.dataset.waveReady;
            }
          });
          entries = {};
          engine.dispose();
        },
      };
    }

    function createWaveRegistry() {
      var target = null;
      var queue = {};
      return {
        attach: function (ctrl) {
          target = ctrl;
          if (!ctrl) return;
          Object.keys(queue).forEach(function (id) {
            var item = queue[id];
            if (item && item.spec) ctrl.register(id, item.spec);
            if (item && item.hasForce) ctrl.setForceLit(id, item.force);
            if (item && item.hasHover) ctrl.setHover(id, item.hovered, item.cx, item.cy);
          });
        },
        detach: function () {
          target = null;
        },
        register: function (id, spec) {
          queue[id] = Object.assign(queue[id] || {}, { spec: spec });
          if (target) target.register(id, spec);
        },
        unregister: function (id) {
          delete queue[id];
          if (target) target.unregister(id);
        },
        setHover: function (id, hovered, cx, cy) {
          var q = queue[id];
          if (q) {
            q.hasHover = true;
            q.hovered = hovered;
            q.cx = cx;
            q.cy = cy;
          }
          if (target) target.setHover(id, hovered, cx, cy);
        },
        setForceLit: function (id, force) {
          var q = queue[id];
          if (q) {
            q.hasForce = true;
            q.force = force;
          }
          if (target) target.setForceLit(id, force);
        },
        wake: function () {
          if (target) target.wake();
        },
        updateConfig: function (next) {
          if (target) target.updateConfig(next);
        },
        dispose: function () {
          if (target) {
            target.dispose();
            target = null;
          }
          queue = {};
        },
      };
    }

    function RangeSlider(props) {
      var min = props.min;
      var max = props.max;
      var step = props.step || 1;
      var value = props.value;
      var unit = props.unit || '';
      var span = Math.max(0.0001, max - min);
      var pct = Math.max(0, Math.min(100, ((value - min) / span) * 100));
      var hasDefault = typeof props.defaultValue === 'number' && isFinite(props.defaultValue);
      var defPct = hasDefault ? Math.max(0, Math.min(100, ((props.defaultValue - min) / span) * 100)) : null;
      var valText = typeof props.formatValue === 'function' ? props.formatValue(value) : value + unit;
      var sliderEl = h('input', {
        type: 'range',
        className: 'em-slider',
        min: min,
        max: max,
        step: step,
        value: value,
        'aria-label': props.label,
        style: { '--em-pct': pct.toFixed(1) + '%' },
        onPointerDown: props.onInteractStart,
        onPointerUp: props.onInteractEnd,
        onPointerCancel: props.onInteractEnd,
        onKeyUp: props.onInteractEnd,
        onBlur: props.onInteractEnd,
        onChange: function (e) {
          var n = Number(e.target.value);
          if (isFinite(n)) props.onChange(n);
        },
      });
      return h(
        'div',
        { className: 'em-slider-row' + (props.compact ? ' is-compact' : '') },
        h('span', { className: 'em-slider-label' }, props.label),
        hasDefault
          ? h(
              'span',
              { className: 'em-slider-trackwrap' },
              h('span', { className: 'em-slider-default-mark', style: { left: defPct.toFixed(1) + '%' }, 'aria-hidden': 'true' }),
              sliderEl,
            )
          : sliderEl,
        h('span', { className: 'em-slider-val em-num' + (props.boxed ? ' is-boxed' : '') }, valText),
      );
    }

    function WaveGroupCard(props) {
      var col = props.col || { name: '', items: [] };
      var items = col.items || [];
      var cardId = props.cardId || 'wc';
      var ctrlRef = props.ctrlRef;
      var elRef = useRef(null);
      var presentCount = 0;
      items.forEach(function (it) {
        if (!it.missing) presentCount++;
      });
      var total = items.length;
      var pct = Math.round((presentCount / (total || 1)) * 100);
      var preview = items.slice(0, 6);
      var hiddenCount = Math.max(0, total - preview.length);
      var isLight = !!props.isLight;

      useEffect(
        function () {
          var ctrl = ctrlRef && ctrlRef.current;
          var el = elRef.current;
          if (!ctrl || !el) return undefined;
          ctrl.register(cardId, { el: el, radius: 28, alwaysDraw: false, forceLit: !!props.forceLit, hovered: !!props.defaultLit });
          return function () {
            if (ctrlRef.current) ctrlRef.current.unregister(cardId);
          };
        },
        [cardId, ctrlRef],
      );

      useEffect(
        function () {
          var ctrl = ctrlRef && ctrlRef.current;
          if (ctrl) ctrl.setForceLit(cardId, !!props.forceLit);
        },
        [props.forceLit, cardId, ctrlRef],
      );

      return h(
        'div',
        {
          ref: elRef,
          className: 'em-wave-card' + (isLight ? ' is-light' : ''),
          role: 'button',
          tabIndex: 0,
          'aria-label': (col.name || tt('group.ungrouped')) + ' · ' + total,
          onPointerEnter: function (e) {
            if (ctrlRef && ctrlRef.current) ctrlRef.current.setHover(cardId, true, e.clientX, e.clientY);
          },
          onPointerMove: function (e) {
            if (ctrlRef && ctrlRef.current) ctrlRef.current.setHover(cardId, true, e.clientX, e.clientY);
          },
          onPointerLeave: function () {
            if (ctrlRef && ctrlRef.current) ctrlRef.current.setHover(cardId, false);
          },
          onClick: function () {
            if (props.onOpen) props.onOpen();
          },
          onKeyDown: function (e) {
            if (e && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              if (props.onOpen) props.onOpen();
            }
          },
        },
        h(
          'div',
          { className: 'em-wave-sheet' },
          h(
            'div',
            { className: 'em-wave-head', 'data-keep': '1' },
            h('span', { className: 'em-wave-title', title: col.name || tt('group.ungrouped') }, col.name || tt('group.ungrouped')),
            h(
              'span',
              { className: 'em-pcard-status' },
              h(
                'div',
                { className: 'em-track', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
                h('div', { className: 'em-track-fill', style: { width: pct + '%' } }),
              ),
              h('span', { className: 'em-hint em-count' }, presentCount + '/' + total),
            ),
          ),
          h(
            'div',
            { className: 'em-wave-list', 'data-keep': '1' },
            preview.length
              ? preview.map(function (it, idx) {
                  var rev = props.isRevealed ? props.isRevealed(it.name || '__wc_' + idx) : false;
                  var valDisp;
                  if (it.missing) {
                    valDisp = tt('profiles.absent');
                  } else if (rev) {
                    valDisp = it.value === '' || it.value == null ? '∅' : String(it.value);
                  } else {
                    valDisp = it.value === '' || it.value == null ? '∅' : '••••••••';
                  }
                  return h(
                    'div',
                    { key: it.name || idx, className: 'em-wave-row' },
                    h('span', { className: 'em-dot ' + (it.missing ? 'miss' : 'ok') }),
                    h('span', { className: 'em-sg-name', title: it.name }, it.name || '—'),
                    h(
                      'button',
                      {
                        className: 'em-val-btn em-sg-val',
                        type: 'button',
                        disabled: !!it.missing,
                        onClick: function (e) {
                          e.stopPropagation();
                          if (!it.missing && props.onCopyItem) props.onCopyItem(it);
                        },
                      },
                      valDisp,
                    ),
                  );
                })
              : h(EmptyState, {
                  size: 'card',
                  kind: 'first',
                  picture: h(KubaiDuotone, { name: 'layers', size: 22 }),
                  title: tt('profiles.emptyCardVars'),
                  primaryAction:
                    typeof props.onEdit === 'function'
                      ? {
                          label: tt('card.edit'),
                          onClick: function () {
                            props.onEdit();
                          },
                        }
                      : null,
                }),
          ),
          h(
            'div',
            { className: 'em-wave-meta' },
            h(
              'span',
              { className: 'em-hint em-num' },
              hiddenCount ? tt('profiles.moreVars', { count: hiddenCount }) : tt('card.count', { count: total }),
            ),
            h(
              'span',
              { className: 'em-hint em-num', style: { visibility: total - presentCount > 0 ? 'visible' : 'hidden' } },
              total - presentCount > 0 ? tt('profiles.missing', { count: total - presentCount }) : tt('profiles.missing', { count: 0 }),
            ),
          ),
          h(
            'div',
            { className: 'em-wave-foot' },
            props.onCopy
              ? h(
                  'button',
                  {
                    className: 'em-wave-btn primary',
                    type: 'button',
                    onClick: function (e) {
                      e.stopPropagation();
                      props.onCopy();
                    },
                  },
                  Icon('copy', 13),
                  tt('profiles.copyAgent'),
                )
              : null,
            props.onToggleRevealAll
              ? h(
                  'button',
                  {
                    className: 'em-wave-btn icon' + (props.allShown ? ' active' : ''),
                    type: 'button',
                    title: props.allShown ? tt('profiles.hideAllVals') : tt('profiles.showAllVals'),
                    'aria-label': props.allShown ? tt('profiles.hideAllVals') : tt('profiles.showAllVals'),
                    onClick: function (e) {
                      e.stopPropagation();
                      props.onToggleRevealAll();
                    },
                  },
                  Icon(props.allShown ? 'eyeOff' : 'eye', 13),
                )
              : null,
            props.onEdit
              ? h(
                  'button',
                  {
                    className: 'em-wave-btn icon',
                    type: 'button',
                    title: tt('profiles.editSubgroup'),
                    'aria-label': tt('profiles.editSubgroup'),
                    onClick: function (e) {
                      e.stopPropagation();
                      props.onEdit();
                    },
                  },
                  Icon('pencil', 13),
                )
              : null,
          ),
        ),
      );
    }

    function WaveBoardStage(props) {
      var canvasRef = useRef(null);
      var ctrlRef = useRef(null);
      if (!ctrlRef.current) ctrlRef.current = createWaveRegistry();
      var wrapRef = useRef(null);
      var isLight = !!props.isLight;

      useEffect(function () {
        var canvas = canvasRef.current;
        if (!canvas) return undefined;
        var ctrl = createWaveLoopController({
          canvas: canvas,
          isLight: isLight,
          paletteId: props.paletteId,
          params: props.params,
        });
        if (ctrlRef.current) ctrlRef.current.attach(ctrl);
        if (props.onReady) props.onReady(!!ctrl);
        function onResize() {
          if (ctrlRef.current) ctrlRef.current.wake();
        }
        window.addEventListener('resize', onResize);
        return function () {
          window.removeEventListener('resize', onResize);
          if (ctrlRef.current) ctrlRef.current.detach();
          if (ctrl) ctrl.dispose();
        };
      }, []);

      useEffect(
        function () {
          if (ctrlRef.current) {
            ctrlRef.current.updateConfig({
              isLight: isLight,
              paletteId: props.paletteId,
              params: props.params,
              morphDur: 280,
            });
          }
        },
        [isLight, props.paletteId, props.params],
      );

      var pad = Math.min(200, Math.max(48, (props.params && props.params.dotReach) || 150));
      return h(
        'div',
        { ref: wrapRef, className: 'em-wave-stage' + (props.className ? ' ' + props.className : '') },
        h('canvas', {
          ref: canvasRef,
          className: 'em-wave-canvas',
          'aria-hidden': true,
          style: { inset: '-' + pad + 'px', width: 'calc(100% + ' + pad * 2 + 'px)', height: 'calc(100% + ' + pad * 2 + 'px)' },
        }),
        typeof props.children === 'function' ? props.children(ctrlRef) : props.children,
      );
    }

    function WaveDialogStage(props) {
      var canvasRef = useRef(null);
      var ctrlRef = useRef(null);
      var isLight = !!props.isLight;
      var active = !!props.active;

      useEffect(
        function () {
          if (!active) return undefined;
          var canvas = canvasRef.current;
          if (!canvas) return undefined;
          var ctrl = createWaveLoopController({
            canvas: canvas,
            isLight: isLight,
            paletteId: props.paletteId,
            params: props.params,
          });
          ctrlRef.current = ctrl;
          if (props.outCtrlRef) props.outCtrlRef.current = ctrl;
          var el = props.dialogElRef && props.dialogElRef.current;
          if (ctrl && el) {
            ctrl.register('dialog', { el: el, radius: 26, alwaysDraw: true, forceLit: false, hovered: true });
          }
          function onResize() {
            if (ctrlRef.current) ctrlRef.current.wake();
          }
          window.addEventListener('resize', onResize);
          return function () {
            window.removeEventListener('resize', onResize);
            if (props.outCtrlRef && props.outCtrlRef.current === ctrl) props.outCtrlRef.current = null;
            if (ctrlRef.current) {
              ctrlRef.current.dispose();
              ctrlRef.current = null;
            }
          };
        },
        [active],
      );

      useEffect(
        function () {
          if (ctrlRef.current) {
            ctrlRef.current.updateConfig({
              isLight: isLight,
              paletteId: props.paletteId,
              params: props.params,
              morphDur: 280,
            });
          }
        },
        [isLight, props.paletteId, props.params],
      );

      useEffect(
        function () {
          if (!active || !ctrlRef.current) return;
          var el = props.dialogElRef && props.dialogElRef.current;
          if (!el) return;
          ctrlRef.current.register('dialog', { el: el, radius: 26, alwaysDraw: true, forceLit: false, hovered: true });
        },
        [active, props.dialogKey],
      );

      if (!active) return null;
      return h('canvas', { ref: canvasRef, className: 'em-wave-dlg-canvas', 'aria-hidden': true });
    }

    /* ------------------------------------------------------------------ */
    /* 界面连续性工具（WAAPI / FLIP / 滑动指示器 / 共享层过渡）           */
    /* ------------------------------------------------------------------ */
    /* Top-layer Popover 辅助（不支持 Popover API 时静默降级为 fixed） */
    function emSupportsPopover() {
      try {
        return typeof window !== 'undefined' && typeof window.HTMLElement !== 'undefined' && 'showPopover' in window.HTMLElement.prototype;
      } catch (ignored) {
        return false;
      }
    }
    function emShowPopover(el) {
      if (!el || !emSupportsPopover()) return;
      try {
        if (!el.matches || !el.matches(':popover-open')) el.showPopover();
      } catch (ignored) {
        /* ignore */
      }
    }
    function emHidePopover(el) {
      if (!el || !emSupportsPopover()) return;
      try {
        if (!el.matches || el.matches(':popover-open')) el.hidePopover();
      } catch (ignored) {
        /* ignore */
      }
    }

    var MOTION_CONFIG_KEY = 'dsh-envhub:motionConfig';
    var MOTION_TUNER_OPEN_KEY = 'dsh-envhub:motionTunerOpen';
    var EM_DEFAULT_PANEL_LINEAR =
      'linear(0, 0.0617, 0.2047, 0.3798, 0.5541, 0.708, 0.8325, 0.9253, 0.9888, 1.0278, 1.0478, 1.0542, 1.0518, 1.0446, 1.0352, 1.0256, 1.0171, 1.01, 1.0047, 1.0011, 1)';
    var EM_MOTION_DEFAULTS = {
      menu: { squash: 0.86, offset: 6, y1: 1.45, speed: 1 },
      panel: { startScale: 0.94, dampingRatio: 0.68, speed: 1 },
      preview: { startScale: 0.78, damping: 26, speed: 1 },
      accordion: { duration: 280, offset: 6, stagger: 40, speed: 1 },
      list: { duration: 240, offset: 8, stagger: 30, speed: 1 },
      toast: { duration: 460, offset: 12, stagger: 30, speed: 1 },
      tab: { duration: 240, offset: 8, stagger: 20, speed: 1 },
    };

    function emCloneMotionDefaults() {
      var out = {};
      Object.keys(EM_MOTION_DEFAULTS).forEach(function (k) {
        out[k] = Object.assign({}, EM_MOTION_DEFAULTS[k]);
      });
      return out;
    }

    function emClampNum(val, min, max, fallback) {
      var n = Number(val);
      if (!isFinite(n)) return fallback;
      return Math.max(min, Math.min(max, n));
    }

    function emLoadMotionConfig() {
      var base = emCloneMotionDefaults();
      try {
        var raw = typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(MOTION_CONFIG_KEY);
        if (!raw) return base;
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return base;
        if (parsed.menu) {
          base.menu.squash = emClampNum(parsed.menu.squash, 0.5, 1, base.menu.squash);
          base.menu.offset = emClampNum(parsed.menu.offset, 0, 24, base.menu.offset);
          base.menu.y1 = emClampNum(parsed.menu.y1, 1, 2.2, base.menu.y1);
          base.menu.speed = emClampNum(parsed.menu.speed, 0.5, 2, base.menu.speed);
        }
        if (parsed.panel) {
          base.panel.startScale = emClampNum(parsed.panel.startScale, 0.6, 1, base.panel.startScale);
          base.panel.dampingRatio = emClampNum(parsed.panel.dampingRatio, 0.35, 1, base.panel.dampingRatio);
          base.panel.speed = emClampNum(parsed.panel.speed, 0.5, 2, base.panel.speed);
        }
        if (parsed.preview) {
          base.preview.startScale = emClampNum(parsed.preview.startScale, 0.5, 1, base.preview.startScale);
          base.preview.damping = emClampNum(parsed.preview.damping, 16, 50, base.preview.damping);
          base.preview.speed = emClampNum(parsed.preview.speed, 0.5, 2, base.preview.speed);
        }
        if (parsed.accordion) {
          base.accordion.duration = emClampNum(parsed.accordion.duration, 120, 600, base.accordion.duration);
          base.accordion.offset = emClampNum(parsed.accordion.offset, 0, 24, base.accordion.offset);
          base.accordion.stagger = emClampNum(parsed.accordion.stagger, 0, 120, base.accordion.stagger);
          base.accordion.speed = emClampNum(parsed.accordion.speed, 0.5, 2, base.accordion.speed);
        }
        if (parsed.list) {
          base.list.duration = emClampNum(parsed.list.duration, 120, 600, base.list.duration);
          base.list.offset = emClampNum(parsed.list.offset, 0, 24, base.list.offset);
          base.list.stagger = emClampNum(parsed.list.stagger, 0, 80, base.list.stagger);
          base.list.speed = emClampNum(parsed.list.speed, 0.5, 2, base.list.speed);
        }
        if (parsed.toast) {
          base.toast.duration = emClampNum(parsed.toast.duration, 200, 800, base.toast.duration);
          base.toast.offset = emClampNum(parsed.toast.offset, 0, 36, base.toast.offset);
          base.toast.stagger = emClampNum(parsed.toast.stagger, 0, 80, base.toast.stagger);
          base.toast.speed = emClampNum(parsed.toast.speed, 0.5, 2, base.toast.speed);
        }
        if (parsed.tab) {
          base.tab.duration = emClampNum(parsed.tab.duration, 120, 600, base.tab.duration);
          base.tab.offset = emClampNum(parsed.tab.offset, 0, 24, base.tab.offset);
          base.tab.stagger = emClampNum(parsed.tab.stagger, 0, 60, base.tab.stagger);
          base.tab.speed = emClampNum(parsed.tab.speed, 0.5, 2, base.tab.speed);
        }
      } catch (ignored) {
        /* ignore */
      }
      return base;
    }

    function emLoadTunerOpen() {
      try {
        return typeof window !== 'undefined' && window.localStorage && window.localStorage.getItem(MOTION_TUNER_OPEN_KEY) === '1';
      } catch (ignored) {
        return false;
      }
    }

    var emSupportsLinearCache = null;
    function emSupportsLinear() {
      if (emSupportsLinearCache !== null) return emSupportsLinearCache;
      try {
        emSupportsLinearCache = !!(
          typeof window !== 'undefined' &&
          window.CSS &&
          typeof window.CSS.supports === 'function' &&
          window.CSS.supports('animation-timing-function', 'linear(0, 1)')
        );
      } catch (ignored) {
        emSupportsLinearCache = false;
      }
      return emSupportsLinearCache;
    }

    function emSampleBezier(x1, y1, x2, y2, durationMs, steps) {
      var n = steps || 64;
      var pts = [];
      var maxY = 1;
      var peakX = 0;
      for (var i = 0; i <= n; i++) {
        var t = i / n;
        var u = 1 - t;
        var x = 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t;
        var y = 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
        pts.push({ x: x, y: y });
        if (y > maxY) {
          maxY = y;
          peakX = x;
        }
      }
      return {
        points: pts,
        durationMs: Math.round(durationMs || 360),
        overshootPct: Math.max(0, (maxY - 1) * 100),
        peakX: peakX,
        peakY: maxY,
        peakMs: maxY > 1.002 ? Math.round(peakX * (durationMs || 360)) : 0,
      };
    }

    function emSampleSpring(opts) {
      var o = opts || {};
      var mass = 1;
      var k;
      var c;
      var durationMs;
      var zeta;
      var omegaN;
      if (o.mode === 'zeta') {
        zeta = emClampNum(o.dampingRatio, 0.35, 1, 0.68);
        durationMs = o.durationMs || 180;
        var tSec = durationMs / 1000;
        omegaN = (7.75 / tSec) * (0.68 / Math.max(0.5, zeta));
        k = omegaN * omegaN * mass;
        c = 2 * zeta * omegaN * mass;
      } else {
        k = o.stiffness || 600;
        c = o.damping || 26;
        omegaN = Math.sqrt(k / mass);
        zeta = c / (2 * Math.sqrt(k * mass));
        var settleSec = zeta < 1 ? Math.min(1.25, Math.max(0.24, 7.0 / (zeta * omegaN))) : Math.min(1.0, Math.max(0.22, 6.8 / omegaN));
        durationMs = o.durationMs || Math.round(settleSec * 1000);
      }
      var steps = o.steps || 22;
      var valAt = function (t) {
        if (zeta < 0.9999) {
          var wd = omegaN * Math.sqrt(1 - zeta * zeta);
          return 1 - Math.exp(-zeta * omegaN * t) * (Math.cos(wd * t) + ((zeta * omegaN) / wd) * Math.sin(wd * t));
        }
        return 1 - Math.exp(-omegaN * t) * (1 + omegaN * t);
      };
      var vals = [];
      var pts = [];
      var maxY = 1;
      var peakX = 0;
      for (var i = 0; i <= steps; i++) {
        var frac = i / steps;
        var v = i === steps ? 1 : valAt(frac * (durationMs / 1000));
        vals.push(Number(v.toFixed(4)));
        pts.push({ x: frac, y: v });
        if (v > maxY) {
          maxY = v;
          peakX = frac;
        }
      }
      var useDefaultPanelLinear = o.mode === 'zeta' && Math.abs(zeta - 0.68) < 0.001 && durationMs === 180;
      return {
        points: pts,
        durationMs: Math.round(durationMs),
        overshootPct: Math.max(0, (maxY - 1) * 100),
        peakX: peakX,
        peakY: maxY,
        peakMs: maxY > 1.002 ? Math.round(peakX * durationMs) : 0,
        linear: useDefaultPanelLinear ? EM_DEFAULT_PANEL_LINEAR : 'linear(' + vals.join(', ') + ')',
      };
    }

    function emStaggerDelay(index, stepMs, cap) {
      var maxIdx = typeof cap === 'number' ? cap : 8;
      var i = Math.max(0, Math.min(index || 0, maxIdx));
      return Math.round(i * (typeof stepMs === 'number' ? stepMs : 30));
    }

    var emPlaybackSpeed = 1; // 1 or 0.25 (controlled by tuning panel)
    function emScaleDur(ms, kindSpeed) {
      var s = Math.max(0.1, (kindSpeed || 1) * (emPlaybackSpeed || 1));
      return Math.max(16, Math.round(ms / s));
    }

    var EM_MOTION = {
      ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
      easeBounce: 'cubic-bezier(0.2, 1.45, 0.35, 1)',
      easeRecede: 'cubic-bezier(0.2, 0.9, 0.1, 1)',
      easeExit: 'cubic-bezier(0.4, 0, 1, 1)',
      easeBook: 'cubic-bezier(0.32, 0, 0.14, 1)',
      easeMove: 'cubic-bezier(0.22, 1, 0.36, 1)',
      seg: 240,
      segKey: 160,
      menuOpen: 360,
      menuOpacity: 170,
      menuClose: 145,
      stagger: 30,
      staggerCap: 8,
      dialogOpen: 180,
      dialogOpacity: 80,
      dialogClose: 150,
      dialogFallbackCurve: 'cubic-bezier(0.18, 1.32, 0.32, 1)',
      dialogFallbackDur: 150,
      previewOpen: 540,
      previewOpacity: 110,
      previewClose: 155,
      recedeDur: 360,
      accordionOpen: 280,
      accordionClose: 200,
      accordionDelay: 40,
      detailOpen: 480,
      detailClose: 440,
      holoFlip: 330,
      searchFlip: 240,
      noticeClose: 150,
      toastIn: 460,
      toastOut: 150,
      tabOut: 120,
      tabIn: 240,
      tabOpacity: 160,
      reducedFade: 150,
      config: emLoadMotionConfig(),
    };

    function emBuildMotionCssVars(cfg, playback) {
      var c = cfg || EM_MOTION.config || EM_MOTION_DEFAULTS;
      var pb = playback || emPlaybackSpeed || 1;
      var sd = function (ms, spd) {
        return Math.max(16, Math.round(ms / Math.max(0.1, (spd || 1) * pb)));
      };
      var menuCurve = 'cubic-bezier(0.2, ' + Number(c.menu.y1).toFixed(2) + ', 0.35, 1)';
      var menuDur = sd(360, c.menu.speed);
      var menuOpDur = sd(170, c.menu.speed);
      var menuCloseDur = sd(145, c.menu.speed);
      var accOpen = sd(c.accordion.duration, c.accordion.speed);
      var accClose = sd(Math.round(c.accordion.duration * (200 / 280)), c.accordion.speed);
      var accDelay = sd(c.accordion.stagger, c.accordion.speed);
      var listDur = sd(c.list.duration, c.list.speed);
      var listStagger = sd(c.list.stagger, c.list.speed);
      var toastSpring = emSampleSpring({ stiffness: 600, damping: 30, durationMs: c.toast.duration, steps: 22 });
      var toastDur = sd(toastSpring.durationMs, c.toast.speed);
      var toastOut = sd(150, c.toast.speed);
      var tabIn = sd(c.tab.duration, c.tab.speed);
      var tabOp = sd(Math.round(c.tab.duration * (160 / 240)), c.tab.speed);
      var tabStagger = sd(c.tab.stagger, c.tab.speed);
      return {
        '--em-ease': EM_MOTION.ease,
        '--em-ease-exit': EM_MOTION.easeExit,
        '--em-ease-recede': EM_MOTION.easeRecede,
        '--em-menu-curve': menuCurve,
        '--em-menu-dur': menuDur + 'ms',
        '--em-menu-op-dur': menuOpDur + 'ms',
        '--em-menu-close-dur': menuCloseDur + 'ms',
        '--em-menu-squash': String(c.menu.squash),
        '--em-menu-offset': c.menu.offset + 'px',
        '--em-menu-stagger': sd(24, c.menu.speed) + 'ms',
        '--em-menu-lead': sd(25, c.menu.speed) + 'ms',
        '--em-acc-open': accOpen + 'ms',
        '--em-acc-close': accClose + 'ms',
        '--em-acc-delay': accDelay + 'ms',
        '--em-acc-offset': c.accordion.offset + 'px',
        '--em-list-dur': listDur + 'ms',
        '--em-list-op-dur': sd(Math.round(c.list.duration * 0.5), c.list.speed) + 'ms',
        '--em-list-offset': c.list.offset + 'px',
        '--em-list-stagger': listStagger + 'ms',
        '--em-toast-dur': toastDur + 'ms',
        '--em-toast-op-dur': Math.max(80, Math.round(toastDur * 0.35)) + 'ms',
        '--em-toast-out': toastOut + 'ms',
        '--em-toast-offset': c.toast.offset + 'px',
        '--em-toast-ease': emSupportsLinear() ? toastSpring.linear : menuCurve,
        '--em-tab-dur': tabIn + 'ms',
        '--em-tab-op-dur': tabOp + 'ms',
        '--em-tab-offset': c.tab.offset + 'px',
        '--em-tab-stagger': tabStagger + 'ms',
        '--em-recede-dur': sd(360, 1) + 'ms',
      };
    }

    function emApplyMotionVarsToNode(el, vars) {
      if (!el || !el.style || typeof el.style.setProperty !== 'function') return;
      Object.keys(vars).forEach(function (k) {
        el.style.setProperty(k, vars[k]);
      });
    }

    function emSyncMotionGlobals(cfg, playback) {
      EM_MOTION.config = cfg;
      emPlaybackSpeed = playback || 1;
      EM_MOTION.easeBounce = 'cubic-bezier(0.2, ' + Number(cfg.menu.y1).toFixed(2) + ', 0.35, 1)';
      EM_MOTION.menuOpen = emScaleDur(360, cfg.menu.speed);
      EM_MOTION.menuOpacity = emScaleDur(170, cfg.menu.speed);
      EM_MOTION.menuClose = emScaleDur(145, cfg.menu.speed);
      EM_MOTION.dialogOpen = emScaleDur(180, cfg.panel.speed);
      EM_MOTION.dialogOpacity = emScaleDur(80, cfg.panel.speed);
      EM_MOTION.dialogClose = emScaleDur(150, cfg.panel.speed);
      EM_MOTION.dialogFallbackDur = emScaleDur(150, cfg.panel.speed);
      var prevSp = emSampleSpring({ stiffness: 600, damping: cfg.preview.damping, steps: 24 });
      EM_MOTION.previewOpen = emScaleDur(prevSp.durationMs, cfg.preview.speed);
      EM_MOTION.previewOpacity = emScaleDur(110, cfg.preview.speed);
      EM_MOTION.previewClose = emScaleDur(155, cfg.preview.speed);
      EM_MOTION.recedeDur = emScaleDur(360, 1);
      EM_MOTION.accordionOpen = emScaleDur(cfg.accordion.duration, cfg.accordion.speed);
      EM_MOTION.accordionClose = emScaleDur(Math.round(cfg.accordion.duration * (200 / 280)), cfg.accordion.speed);
      EM_MOTION.accordionDelay = emScaleDur(cfg.accordion.stagger, cfg.accordion.speed);
      EM_MOTION.searchFlip = emScaleDur(cfg.list.duration, cfg.list.speed);
      EM_MOTION.stagger = emScaleDur(cfg.list.stagger, cfg.list.speed);
      EM_MOTION.toastIn = emScaleDur(cfg.toast.duration, cfg.toast.speed);
      EM_MOTION.toastOut = emScaleDur(150, cfg.toast.speed);
      EM_MOTION.noticeClose = emScaleDur(150, cfg.toast.speed);
      EM_MOTION.tabIn = emScaleDur(cfg.tab.duration, cfg.tab.speed);
      EM_MOTION.tabOut = emScaleDur(Math.round(cfg.tab.duration * 0.5), cfg.tab.speed);
      EM_MOTION.tabOpacity = emScaleDur(Math.round(cfg.tab.duration * (160 / 240)), cfg.tab.speed);
      EM_MOTION.seg = emScaleDur(cfg.tab.duration, cfg.tab.speed);
      EM_MOTION.segKey = emScaleDur(160, cfg.tab.speed);
      if (typeof document !== 'undefined' && document.documentElement) {
        emApplyMotionVarsToNode(document.documentElement, emBuildMotionCssVars(cfg, emPlaybackSpeed));
      }
    }
    emSyncMotionGlobals(EM_MOTION.config, 1);

    function emFormatMotionTokens(cfg) {
      var c = cfg || EM_MOTION.config;
      var panelSp = emSampleSpring({ mode: 'zeta', dampingRatio: c.panel.dampingRatio, durationMs: 180, steps: 20 });
      var prevSp = emSampleSpring({ stiffness: 600, damping: c.preview.damping, steps: 24 });
      var toastSp = emSampleSpring({ stiffness: 600, damping: 30, durationMs: c.toast.duration, steps: 22 });
      return JSON.stringify(
        {
          ease: EM_MOTION.ease,
          easeBounce: 'cubic-bezier(0.2, ' + Number(c.menu.y1).toFixed(2) + ', 0.35, 1)',
          easeRecede: EM_MOTION.easeRecede,
          easeExit: EM_MOTION.easeExit,
          menu: c.menu,
          panel: Object.assign({}, c.panel, { linear: panelSp.linear, overshootPct: Number(panelSp.overshootPct.toFixed(1)) }),
          preview: Object.assign({}, c.preview, {
            stiffness: 600,
            durationMs: prevSp.durationMs,
            linear: prevSp.linear,
          }),
          accordion: c.accordion,
          list: c.list,
          toast: Object.assign({}, c.toast, { stiffness: 600, damping: 30, linear: toastSp.linear }),
          tab: c.tab,
        },
        null,
        2,
      );
    }

    function emReadCurrentVisual(el) {
      if (!el || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return null;
      try {
        var cs = window.getComputedStyle(el);
        return {
          transform: cs.transform && cs.transform !== 'none' ? cs.transform : 'translate3d(0,0,0) scale(1)',
          opacity: cs.opacity != null && cs.opacity !== '' ? Number(cs.opacity) : 1,
        };
      } catch (ignored) {
        return null;
      }
    }

    function emClampOrigin(px, py, rect) {
      if (!rect || rect.width <= 0 || rect.height <= 0) return 'center center';
      var x = Math.max(0, Math.min(rect.width, px - rect.left));
      var y = Math.max(0, Math.min(rect.height, py - rect.top));
      return x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
    }

    function emSnapRect(el) {
      if (!el || typeof el.getBoundingClientRect !== 'function') return null;
      var r = el.getBoundingClientRect();
      if (!r || (r.width <= 0 && r.height <= 0)) return null;
      var radius = '12px';
      var bg = '';
      var border = '';
      try {
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
          var cs = window.getComputedStyle(el);
          if (cs) {
            radius = cs.borderRadius || radius;
            bg = cs.backgroundColor || '';
            border = cs.border || '';
          }
        }
      } catch (ignored) {
        /* ignore */
      }
      return { left: r.left, top: r.top, width: r.width, height: r.height, radius: radius, bg: bg, border: border };
    }

    function emInViewport(rect) {
      if (!rect || typeof window === 'undefined') return false;
      var vw = window.innerWidth || 0;
      var vh = window.innerHeight || 0;
      return rect.left + rect.width > 0 && rect.top + rect.height > 0 && rect.left < vw && rect.top < vh;
    }

    function emCancelAnims(el) {
      if (!el || typeof el.getAnimations !== 'function') return;
      try {
        el.getAnimations().forEach(function (a) {
          try {
            a.cancel();
          } catch (ignored) {
            /* ignore */
          }
        });
      } catch (ignored) {
        /* ignore */
      }
    }

    function emRunWaapi(el, frames, opts, willChangeProps) {
      if (!el || typeof el.animate !== 'function') return null;
      try {
        var tok = (el.__emWcTok || 0) + 1;
        el.__emWcTok = tok;
        if (willChangeProps && el.style) {
          el.style.willChange = willChangeProps;
        }
        var anim = el.animate(frames, opts);
        if (willChangeProps && anim && el.style) {
          var clearWc = function () {
            if (el.__emWcTok === tok && el.style) {
              el.style.willChange = '';
            }
          };
          if (typeof anim.finished === 'object' && anim.finished && typeof anim.finished.then === 'function') {
            anim.finished.then(clearWc, clearWc);
          } else {
            setTimeout(clearWc, (opts && opts.duration ? opts.duration : 300) + (opts && opts.delay ? opts.delay : 0) + 40);
          }
        }
        return anim;
      } catch (ignored) {
        return null;
      }
    }

    function emCaptureMap(container, attrName, maxItems) {
      var map = {};
      if (!container || typeof container.querySelectorAll !== 'function') return map;
      var nodes = container.querySelectorAll('[' + attrName + ']');
      var limit = typeof maxItems === 'number' ? Math.min(nodes.length, maxItems) : nodes.length;
      for (var i = 0; i < limit; i++) {
        var el = nodes[i];
        var key = el.getAttribute(attrName);
        if (!key) continue;
        var r = el.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) continue;
        map[key] = { left: r.left, top: r.top, width: r.width, height: r.height };
      }
      return map;
    }

    function emFlipMap(container, attrName, prevMap, opts) {
      if (!container || !prevMap || typeof container.querySelectorAll !== 'function') return;
      var o = opts || {};
      var reduced = sbReducedMotion();
      var duration = reduced ? EM_MOTION.reducedFade : o.duration || EM_MOTION.searchFlip;
      var easing = o.easing || EM_MOTION.ease;
      var scaleSize = o.scaleSize === true;
      var maxItems = typeof o.maxItems === 'number' ? o.maxItems : 44;
      var gridRowAware = o.gridRowAware === true;
      var nodes = container.querySelectorAll('[' + attrName + ']');
      var count = Math.min(nodes.length, maxItems);
      var enterOff = (EM_MOTION.config && EM_MOTION.config.list && EM_MOTION.config.list.offset) || 8;
      var staggerStep = EM_MOTION.stagger || 30;
      var enterIdx = 0;
      for (var i = 0; i < count; i++) {
        var el = nodes[i];
        var key = el.getAttribute(attrName);
        if (!key) continue;
        var prev = prevMap[key];
        var next = el.getBoundingClientRect();
        if (next.width <= 0 && next.height <= 0) continue;
        if (!prev) {
          if (o.fadeEnter) {
            emCancelAnims(el);
            var eDelay = reduced ? 0 : emStaggerDelay(enterIdx++, staggerStep, EM_MOTION.staggerCap);
            emRunWaapi(
              el,
              reduced
                ? [{ opacity: 0 }, { opacity: 1 }]
                : [
                    { opacity: 0, transform: 'translate3d(0, ' + enterOff + 'px, 0) scale(0.98)' },
                    { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
                  ],
              {
                duration: reduced ? EM_MOTION.reducedFade : duration,
                delay: eDelay,
                easing: EM_MOTION.ease,
                fill: eDelay > 0 ? 'backwards' : 'none',
              },
              reduced ? null : 'transform, opacity',
            );
          }
          continue;
        }
        var dx = prev.left - next.left;
        var dy = prev.top - next.top;
        var sx = scaleSize && next.width > 0 ? prev.width / next.width : 1;
        var sy = scaleSize && next.height > 0 ? prev.height / next.height : 1;
        var moved = Math.abs(dx) > 0.75 || Math.abs(dy) > 0.75;
        var resized = scaleSize && (Math.abs(sx - 1) > 0.02 || Math.abs(sy - 1) > 0.02);
        if (!moved && !resized) continue;
        emCancelAnims(el);
        if (reduced) {
          emRunWaapi(el, [{ opacity: 0.45 }, { opacity: 1 }], { duration: EM_MOTION.reducedFade, easing: 'ease-out' });
          continue;
        }
        if (gridRowAware && Math.abs(dy) > Math.max(next.height * 0.45, 36) && Math.abs(dx) > 80) {
          var enterOffset = Math.min(24, Math.max(enterOff, next.width * 0.06));
          emRunWaapi(
            el,
            [
              { opacity: 0, transform: 'translate3d(-' + enterOffset.toFixed(1) + 'px, 0, 0) scale(0.98)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            { duration: duration, easing: EM_MOTION.ease },
            'transform, opacity',
          );
          continue;
        }
        var fromT = scaleSize
          ? 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')'
          : 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
        var toT = scaleSize ? 'translate3d(0,0,0) scale(1,1)' : 'translate3d(0,0,0)';
        emRunWaapi(
          el,
          [
            { transform: fromT, transformOrigin: '0 0' },
            { transform: toT, transformOrigin: '0 0' },
          ],
          { duration: duration, easing: easing },
          'transform',
        );
      }
    }

    /* 测量书籍或玻璃文件夹卡片的平面静止几何（不受悬停 3D 变换影响）。 */
    function emMeasureBookRest(bookEl) {
      if (!bookEl || typeof bookEl.getBoundingClientRect !== 'function') return null;
      var br = bookEl.getBoundingClientRect();
      if (br.width <= 0 && br.height <= 0) return null;
      if (bookEl.classList && bookEl.classList.contains('em-gfolder')) {
        var gfRect = { left: br.left, top: br.top, width: br.width, height: br.height, radius: '22px' };
        var gfTitleEl = bookEl.querySelector('.em-gf-title');
        var gfTitleRect = null;
        var gfTitleFs = 17;
        var gfTitleFw = '700';
        if (gfTitleEl) {
          try {
            if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
              var gcs = window.getComputedStyle(gfTitleEl);
              if (gcs) {
                gfTitleFs = parseFloat(gcs.fontSize) || 17;
                gfTitleFw = gcs.fontWeight || '700';
              }
            }
          } catch (ignored) {
            /* ignore */
          }
          gfTitleRect = emSnapRect(gfTitleEl);
        }
        var gfArtEl = bookEl.querySelector('.em-gf-art');
        var gfCoverStyle = null;
        if (gfArtEl && gfArtEl.style) {
          gfCoverStyle = {};
          if (gfArtEl.style.background) gfCoverStyle.background = gfArtEl.style.background;
          if (gfArtEl.style.backgroundColor) gfCoverStyle.backgroundColor = gfArtEl.style.backgroundColor;
          if (gfArtEl.style.backgroundImage) gfCoverStyle.backgroundImage = gfArtEl.style.backgroundImage;
          if (gfArtEl.style.backgroundSize) gfCoverStyle.backgroundSize = gfArtEl.style.backgroundSize;
          if (gfArtEl.style.backgroundPosition) gfCoverStyle.backgroundPosition = gfArtEl.style.backgroundPosition;
        }
        var gfRootEl = bookEl.closest ? bookEl.closest('.em-root') : null;
        var gfIsDark = !!(gfRootEl && gfRootEl.classList && gfRootEl.classList.contains('is-dark'));
        var gfIsFrost = bookEl.classList.contains('is-frost');
        var gfGlow = '';
        try {
          if (bookEl.style && typeof bookEl.style.getPropertyValue === 'function') {
            gfGlow = bookEl.style.getPropertyValue('--gf-glow') || '';
          }
        } catch (ignored) {
          /* ignore */
        }
        return {
          variant: 'glass',
          coverRect: gfRect,
          titleRect: gfTitleRect,
          titleFs: gfTitleFs,
          titleFw: gfTitleFw,
          coverStyle: gfCoverStyle,
          isDark: gfIsDark,
          isFrost: gfIsFrost,
          glow: gfGlow,
        };
      }
      var thick = 8;
      try {
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
          var cs = window.getComputedStyle(bookEl);
          if (cs) thick = parseFloat(cs.getPropertyValue('--em-thick')) || 8;
        }
      } catch (ignored) {
        /* ignore */
      }
      var coverRect = {
        left: br.left,
        top: br.top,
        width: Math.max(0, br.width - thick),
        height: Math.max(0, br.height - 2),
        radius: '3px 9px 9px 3px',
      };
      var titleEl = bookEl.querySelector('.em-book-title');
      var titleRect = null;
      var titleFs = 23;
      var titleFw = '700';
      if (titleEl) {
        try {
          if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
            var tcs = window.getComputedStyle(titleEl);
            if (tcs) {
              titleFs = parseFloat(tcs.fontSize) || 23;
              titleFw = tcs.fontWeight || '700';
            }
          }
        } catch (ignored) {
          /* ignore */
        }
        var cov = bookEl.querySelector('.em-book-cover');
        if (cov && cov.contains(titleEl)) {
          titleRect = {
            left: coverRect.left + titleEl.offsetLeft,
            top: coverRect.top + titleEl.offsetTop,
            width: titleEl.offsetWidth,
            height: titleEl.offsetHeight,
          };
        } else {
          titleRect = emSnapRect(titleEl);
        }
      }
      return { coverRect: coverRect, titleRect: titleRect, titleFs: titleFs, titleFw: titleFw };
    }

    var activeDetailGhost = null;
    function emClearDetailGhost() {
      if (!activeDetailGhost) return;
      var cur = activeDetailGhost;
      activeDetailGhost = null;
      try {
        cur.anims.forEach(function (a) {
          if (a && typeof a.cancel === 'function') a.cancel();
        });
      } catch (ignored) {
        /* ignore */
      }
      try {
        if (cur.titleEl && cur.titleEl.parentNode) cur.titleEl.parentNode.removeChild(cur.titleEl);
      } catch (ignored) {
        /* ignore */
      }
      try {
        if (cur.el && cur.el.parentNode) cur.el.parentNode.removeChild(cur.el);
      } catch (ignored) {
        /* ignore */
      }
      try {
        if (typeof cur.cleanup === 'function') cur.cleanup();
      } catch (ignored) {
        /* ignore */
      }
    }

    function emMakeSvgEl(tag, attrs) {
      var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      if (attrs) {
        Object.keys(attrs).forEach(function (k) {
          if (attrs[k] != null) el.setAttribute(k, String(attrs[k]));
        });
      }
      return el;
    }

    /* 书籍 / 玻璃文件夹 ⇄ 详情顶卡的连续共享元素过渡：
       - 外壳用独立 fixed 层直接插值 left/top/width/height，边框锐利、圆角不畸变，也不触发页面 reflow。
       - 书页模式：书脊阴影在前半段自然淡出（返回时后半段浮现）。
       - 玻璃文件夹模式：以真实文件夹剪影（背板封面 + 露头内页 + 磨砂前袋与高光口沿）与详情顶卡双向交叉变形，避免出现书页骨架图。 */
    function emRunDetailGhost(opts) {
      emClearDetailGhost();
      if (!opts || !opts.fromRect || !opts.toRect || typeof document === 'undefined') {
        if (opts && typeof opts.cleanup === 'function') opts.cleanup();
        return;
      }
      if (sbReducedMotion()) {
        if (opts && typeof opts.cleanup === 'function') opts.cleanup();
        return;
      }
      var fromR = opts.fromRect;
      var toR = opts.toRect;
      var duration = opts.duration || EM_MOTION.detailOpen;
      var easing = opts.easing || EM_MOTION.easeBook;
      var isBack = opts.dir === 'back';
      var isGlass = opts.variant === 'glass';
      var isDark = !!opts.isDark;
      var isFrost = !!opts.isFrost;

      var shell = document.createElement('div');
      shell.className =
        'em-shared-ghost' +
        (isGlass ? ' is-glass' : '') +
        (isGlass && isDark ? ' is-dark' : '') +
        (isGlass && isFrost ? ' is-frost' : '') +
        (isBack ? ' is-back' : ' is-forward');
      shell.setAttribute('aria-hidden', 'true');
      shell.style.left = fromR.left + 'px';
      shell.style.top = fromR.top + 'px';
      shell.style.width = fromR.width + 'px';
      shell.style.height = fromR.height + 'px';

      var anims = [];
      var shellAnim = null;

      if (isGlass) {
        if (opts.glow) shell.style.setProperty('--gf-glow', opts.glow);

        var heroLayer = document.createElement('div');
        heroLayer.className = 'em-sg-hero';
        heroLayer.style.borderRadius = isBack ? fromR.radius || '12px' : fromR.radius || '22px';
        shell.appendChild(heroLayer);

        var gfBack = document.createElement('div');
        gfBack.className = 'em-sg-gf-back';
        gfBack.style.webkitMaskImage = GF_SHELL_MASK_URL;
        gfBack.style.maskImage = GF_SHELL_MASK_URL;
        var gfArt = document.createElement('div');
        gfArt.className = 'em-sg-gf-art';
        var cs = opts.coverStyle;
        if (cs) {
          if (cs.background) gfArt.style.background = cs.background;
          if (cs.backgroundColor) gfArt.style.backgroundColor = cs.backgroundColor;
          if (cs.backgroundImage) gfArt.style.backgroundImage = cs.backgroundImage;
          if (cs.backgroundSize) gfArt.style.backgroundSize = cs.backgroundSize;
          if (cs.backgroundPosition) gfArt.style.backgroundPosition = cs.backgroundPosition;
        }
        var gfVignette = document.createElement('div');
        gfVignette.className = 'em-sg-gf-vignette';
        var gfBackSvg = emMakeSvgEl('svg', {
          class: 'em-sg-gf-rim',
          viewBox: '0 0 320 300',
          preserveAspectRatio: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
        });
        gfBackSvg.appendChild(
          emMakeSvgEl('path', {
            d: GF_SHELL_PATH,
            fill: 'none',
            stroke: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.10)',
            'stroke-width': '1',
            'vector-effect': 'non-scaling-stroke',
          }),
        );
        gfBack.appendChild(gfArt);
        gfBack.appendChild(gfVignette);
        gfBack.appendChild(gfBackSvg);
        shell.appendChild(gfBack);

        var gfPaper = document.createElement('div');
        gfPaper.className = 'em-sg-gf-paper';
        ['is-title', 'w1', 'w2', 'w3'].forEach(function (cls) {
          var line = document.createElement('div');
          line.className = 'em-sg-gf-paper-line ' + cls;
          gfPaper.appendChild(line);
        });
        shell.appendChild(gfPaper);

        var gfPocket = document.createElement('div');
        gfPocket.className = 'em-sg-gf-pocket';
        gfPocket.style.webkitMaskImage = GF_POCKET_MASK_URL;
        gfPocket.style.maskImage = GF_POCKET_MASK_URL;
        var gfPocketTint = document.createElement('div');
        gfPocketTint.className = 'em-sg-gf-pocket-tint';
        var gfPocketInner = document.createElement('div');
        gfPocketInner.className = 'em-sg-gf-pocket-inner';
        var gfPocketSvg = emMakeSvgEl('svg', {
          class: 'em-sg-gf-rim',
          viewBox: '0 0 320 300',
          preserveAspectRatio: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
        });
        gfPocketSvg.appendChild(
          emMakeSvgEl('path', {
            d: GF_POCKET_PATH,
            fill: 'none',
            stroke: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.88)',
            'stroke-width': '1.2',
            'vector-effect': 'non-scaling-stroke',
          }),
        );
        gfPocketSvg.appendChild(
          emMakeSvgEl('path', {
            d: GF_POCKET_PATH,
            fill: 'none',
            stroke: isDark ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.10)',
            'stroke-width': '0.8',
            'vector-effect': 'non-scaling-stroke',
          }),
        );
        gfPocketSvg.appendChild(
          emMakeSvgEl('path', {
            d: GF_MOUTH_PATH,
            fill: 'none',
            stroke: isDark ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.96)',
            'stroke-width': '1.6',
            'vector-effect': 'non-scaling-stroke',
          }),
        );
        gfPocketSvg.appendChild(
          emMakeSvgEl('path', {
            d: GF_BOT_ARC_PATH,
            fill: 'none',
            stroke: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.82)',
            'stroke-width': '1.4',
            transform: 'translate(0,-1.2)',
            'vector-effect': 'non-scaling-stroke',
          }),
        );
        gfPocket.appendChild(gfPocketTint);
        gfPocket.appendChild(gfPocketInner);
        gfPocket.appendChild(gfPocketSvg);
        shell.appendChild(gfPocket);

        document.body.appendChild(shell);

        shellAnim = emRunWaapi(
          shell,
          [
            {
              left: fromR.left.toFixed(1) + 'px',
              top: fromR.top.toFixed(1) + 'px',
              width: fromR.width.toFixed(1) + 'px',
              height: fromR.height.toFixed(1) + 'px',
              opacity: 1,
            },
            {
              left: toR.left.toFixed(1) + 'px',
              top: toR.top.toFixed(1) + 'px',
              width: toR.width.toFixed(1) + 'px',
              height: toR.height.toFixed(1) + 'px',
              opacity: 1,
              offset: isBack ? 0.80 : 0.84,
            },
            {
              left: toR.left.toFixed(1) + 'px',
              top: toR.top.toFixed(1) + 'px',
              width: toR.width.toFixed(1) + 'px',
              height: toR.height.toFixed(1) + 'px',
              opacity: 0,
            },
          ],
          { duration: duration, easing: easing, fill: 'forwards' },
        );
        if (shellAnim) anims.push(shellAnim);

        var heroAnim = emRunWaapi(
          heroLayer,
          isBack
            ? [
                { opacity: 1, borderRadius: fromR.radius || '12px', offset: 0 },
                { opacity: 0.86, borderRadius: '16px', offset: 0.24 },
                { opacity: 0, borderRadius: toR.radius || '22px', offset: 0.66 },
                { opacity: 0, borderRadius: toR.radius || '22px', offset: 1 },
              ]
            : [
                { opacity: 0, borderRadius: fromR.radius || '22px', offset: 0 },
                { opacity: 0.16, borderRadius: '18px', offset: 0.22 },
                { opacity: 1, borderRadius: toR.radius || '12px', offset: 0.62 },
                { opacity: 1, borderRadius: toR.radius || '12px', offset: 1 },
              ],
          { duration: duration, easing: easing, fill: 'forwards' },
        );
        if (heroAnim) anims.push(heroAnim);

        var backAnim = emRunWaapi(
          gfBack,
          isBack
            ? [
                { opacity: 0, transform: 'scale(0.985)', offset: 0 },
                { opacity: 0.08, transform: 'scale(0.99)', offset: 0.20 },
                { opacity: 0.88, transform: 'scale(1)', offset: 0.60 },
                { opacity: 1, transform: 'scale(1)', offset: 0.80 },
                { opacity: 1, transform: 'scale(1)', offset: 1 },
              ]
            : [
                { opacity: 1, transform: 'scale(1)', offset: 0 },
                { opacity: 0.84, transform: 'scale(1)', offset: 0.20 },
                { opacity: 0, transform: 'scale(0.99)', offset: 0.58 },
                { opacity: 0, transform: 'scale(0.99)', offset: 1 },
              ],
          { duration: duration, easing: easing, fill: 'forwards' },
        );
        if (backAnim) anims.push(backAnim);

        var paperAnim = emRunWaapi(
          gfPaper,
          isBack
            ? [
                { opacity: 0, transform: 'translate3d(0,-10px,0) scale(0.98)', offset: 0 },
                { opacity: 0, transform: 'translate3d(0,-10px,0) scale(0.98)', offset: 0.22 },
                { opacity: 0.86, transform: 'translate3d(0,-2px,0) scale(1)', offset: 0.60 },
                { opacity: 0.96, transform: 'translate3d(0,0,0) scale(1)', offset: 0.80 },
                { opacity: 0.96, transform: 'translate3d(0,0,0) scale(1)', offset: 1 },
              ]
            : [
                { opacity: 0.96, transform: 'translate3d(0,0,0) scale(1)', offset: 0 },
                { opacity: 0.82, transform: 'translate3d(0,-6px,0) scale(1.01)', offset: 0.24 },
                { opacity: 0, transform: 'translate3d(0,-14px,0) scale(1.02)', offset: 0.58 },
                { opacity: 0, transform: 'translate3d(0,-14px,0) scale(1.02)', offset: 1 },
              ],
          { duration: duration, easing: easing, fill: 'forwards' },
        );
        if (paperAnim) anims.push(paperAnim);

        var pocketAnim = emRunWaapi(
          gfPocket,
          isBack
            ? [
                { opacity: 0, transform: 'translate3d(0,12px,0)', offset: 0 },
                { opacity: 0, transform: 'translate3d(0,12px,0)', offset: 0.24 },
                { opacity: 0.84, transform: 'translate3d(0,2px,0)', offset: 0.62 },
                { opacity: 1, transform: 'translate3d(0,0,0)', offset: 0.80 },
                { opacity: 1, transform: 'translate3d(0,0,0)', offset: 1 },
              ]
            : [
                { opacity: 1, transform: 'translate3d(0,0,0)', offset: 0 },
                { opacity: 0.64, transform: 'translate3d(0,7px,0)', offset: 0.22 },
                { opacity: 0, transform: 'translate3d(0,16px,0)', offset: 0.52 },
                { opacity: 0, transform: 'translate3d(0,16px,0)', offset: 1 },
              ],
          { duration: duration, easing: easing, fill: 'forwards' },
        );
        if (pocketAnim) anims.push(pocketAnim);

        if (opts.landingEl) {
          opts.landingEl.style.opacity = '0';
          var landingAnim = emRunWaapi(
            opts.landingEl,
            [
              { opacity: 0, offset: 0 },
              { opacity: 0, offset: 0.72 },
              { opacity: 1, offset: 0.94 },
              { opacity: 1, offset: 1 },
            ],
            { duration: duration, easing: 'ease-out', fill: 'forwards' },
          );
          if (landingAnim) anims.push(landingAnim);
        }
      } else {
        shell.style.borderRadius = fromR.radius || (isBack ? '12px' : '3px 9px 9px 3px');

        var spine = document.createElement('div');
        spine.className = 'em-shared-ghost-spine';
        spine.setAttribute('aria-hidden', 'true');
        shell.appendChild(spine);
        document.body.appendChild(shell);

        var shellShadowFrom = isBack
          ? '0 8px 24px rgba(0,0,0,.10), inset 0 1px 0 rgba(255,255,255,.08)'
          : '1px 2px 6px rgba(0,0,0,.10), 8px 10px 26px rgba(0,0,0,.14), inset 0 1px 0 rgba(255,255,255,.16)';
        var shellShadowTo = isBack
          ? '1px 2px 6px rgba(0,0,0,.10), inset 0 1px 0 rgba(255,255,255,.16)'
          : '0 8px 24px rgba(0,0,0,.08), inset 0 1px 0 rgba(255,255,255,.08)';

        shellAnim = emRunWaapi(
          shell,
          [
            {
              left: fromR.left.toFixed(1) + 'px',
              top: fromR.top.toFixed(1) + 'px',
              width: fromR.width.toFixed(1) + 'px',
              height: fromR.height.toFixed(1) + 'px',
              borderRadius: fromR.radius || (isBack ? '12px' : '3px 9px 9px 3px'),
              boxShadow: shellShadowFrom,
              opacity: 1,
            },
            {
              left: toR.left.toFixed(1) + 'px',
              top: toR.top.toFixed(1) + 'px',
              width: toR.width.toFixed(1) + 'px',
              height: toR.height.toFixed(1) + 'px',
              borderRadius: toR.radius || (isBack ? '3px 9px 9px 3px' : '12px'),
              boxShadow: shellShadowTo,
              opacity: 1,
              offset: 0.86,
            },
            {
              left: toR.left.toFixed(1) + 'px',
              top: toR.top.toFixed(1) + 'px',
              width: toR.width.toFixed(1) + 'px',
              height: toR.height.toFixed(1) + 'px',
              borderRadius: toR.radius || (isBack ? '3px 9px 9px 3px' : '12px'),
              boxShadow: shellShadowTo,
              opacity: 0,
            },
          ],
          { duration: duration, easing: easing, fill: 'forwards' },
        );
        if (shellAnim) anims.push(shellAnim);

        var spineAnim = emRunWaapi(
          spine,
          isBack
            ? [
                { opacity: 0, offset: 0 },
                { opacity: 0.15, offset: 0.35 },
                { opacity: 1, offset: 0.86 },
                { opacity: 0, offset: 1 },
              ]
            : [
                { opacity: 1, offset: 0 },
                { opacity: 0.35, offset: 0.45 },
                { opacity: 0, offset: 0.78 },
                { opacity: 0, offset: 1 },
              ],
          { duration: duration, easing: 'ease-out', fill: 'forwards' },
        );
        if (spineAnim) anims.push(spineAnim);
      }

      var titleEl = null;
      if (opts.titleText && opts.fromTitleRect && opts.toTitleRect) {
        titleEl = document.createElement('div');
        titleEl.className = 'em-shared-ghost-title';
        titleEl.setAttribute('aria-hidden', 'true');
        titleEl.textContent = opts.titleText;
        var ft = opts.fromTitleRect;
        var ttRect = opts.toTitleRect;
        var fromFs = opts.fromTitleFontSize || 23;
        var toFs = opts.toTitleFontSize || 13.5;
        var scaleRatio = toFs > 0 ? fromFs / toFs : 1;
        titleEl.style.left = ttRect.left + 'px';
        titleEl.style.top = ttRect.top + 'px';
        titleEl.style.fontSize = toFs + 'px';
        titleEl.style.fontWeight = opts.toTitleFontWeight || '600';
        titleEl.style.lineHeight = '1.28';
        titleEl.style.transformOrigin = '0 0';
        document.body.appendChild(titleEl);
        var tdx = ft.left - ttRect.left;
        var tdy = ft.top - ttRect.top;
        var titleAnim = emRunWaapi(
          titleEl,
          [
            {
              transform: 'translate3d(' + tdx.toFixed(1) + 'px,' + tdy.toFixed(1) + 'px,0) scale(' + scaleRatio.toFixed(3) + ')',
              opacity: 1,
            },
            {
              transform: 'translate3d(0,0,0) scale(1)',
              opacity: 1,
              offset: 0.88,
            },
            {
              transform: 'translate3d(0,0,0) scale(1)',
              opacity: 0,
            },
          ],
          { duration: duration, easing: easing, fill: 'forwards' },
        );
        if (titleAnim) anims.push(titleAnim);
      }

      if (opts.realTitleEl) {
        opts.realTitleEl.style.opacity = '0';
        var revealAnim = emRunWaapi(
          opts.realTitleEl,
          [
            { opacity: 0, offset: 0 },
            { opacity: 0, offset: 0.84 },
            { opacity: 1, offset: 1 },
          ],
          { duration: duration, easing: 'ease-out', fill: 'forwards' },
        );
        if (revealAnim) anims.push(revealAnim);
      }

      var finished = false;
      var finish = function () {
        if (finished) return;
        finished = true;
        if (titleEl && titleEl.parentNode) {
          try {
            titleEl.parentNode.removeChild(titleEl);
          } catch (ignored) {
            /* ignore */
          }
        }
        if (shell && shell.parentNode) {
          try {
            shell.parentNode.removeChild(shell);
          } catch (ignored) {
            /* ignore */
          }
        }
        if (typeof opts.cleanup === 'function') {
          try {
            opts.cleanup();
          } catch (ignored) {
            /* ignore */
          }
        }
        if (activeDetailGhost && activeDetailGhost.el === shell) activeDetailGhost = null;
      };

      activeDetailGhost = {
        anims: anims,
        el: shell,
        titleEl: titleEl,
        cleanup: opts.cleanup,
      };
      if (shellAnim && typeof shellAnim.finished === 'object' && shellAnim.finished.then) {
        shellAnim.finished.then(finish, finish);
      } else {
        setTimeout(finish, duration + 60);
      }
    }

    /* 分段控件：底层滑动胶囊指示器（前缘先出、后缘跟上、轻微拉伸压扁）。 */
    function SegmentedControl(props) {
      var items = props.items || [];
      var activeKey = props.activeKey;
      var onChange = props.onChange;
      var groupRef = useRef(null);
      var thumbRef = useRef(null);
      var btnRefs = useRef({});
      var prevRectRef = useRef(null);
      var lastWasKeyRef = useRef(false);

      useLayoutEffect(
        function () {
          var thumb = thumbRef.current;
          var btn = btnRefs.current[activeKey];
          if (!thumb || !btn) return;
          var next = {
            left: btn.offsetLeft,
            top: btn.offsetTop,
            width: btn.offsetWidth,
            height: btn.offsetHeight,
          };
          var prev = prevRectRef.current;
          prevRectRef.current = next;

          thumb.style.transform = 'translate3d(' + next.left + 'px,' + next.top + 'px,0)';
          thumb.style.width = next.width + 'px';
          thumb.style.height = next.height + 'px';
          thumb.style.opacity = '1';

          if (!prev || (prev.left === next.left && prev.width === next.width && prev.top === next.top)) return;
          if (sbReducedMotion()) return;
          var dur = lastWasKeyRef.current ? EM_MOTION.segKey : EM_MOTION.seg;
          lastWasKeyRef.current = false;
          var sameRow = Math.abs(prev.top - next.top) < 6;
          emCancelAnims(thumb);
          if (!sameRow) {
            emRunWaapi(
              thumb,
              [
                { transform: 'translate3d(' + prev.left + 'px,' + prev.top + 'px,0)', width: prev.width + 'px', opacity: 0.65 },
                { transform: 'translate3d(' + next.left + 'px,' + next.top + 'px,0)', width: next.width + 'px', opacity: 1 },
              ],
              { duration: dur, easing: EM_MOTION.ease },
            );
            return;
          }
          var goingRight = next.left >= prev.left;
          var minL = Math.min(prev.left, next.left);
          var maxR = Math.max(prev.left + prev.width, next.left + next.width);
          var stretchW = Math.max(
            next.width,
            Math.min(maxR - minL, Math.max(prev.width, next.width) + Math.abs(next.left - prev.left) * 0.42),
          );
          var stretchL = goingRight ? prev.left + (next.left - prev.left) * 0.22 : next.left + (prev.left - next.left) * 0.14;
          emRunWaapi(
            thumb,
            [
              {
                transform: 'translate3d(' + prev.left + 'px,' + prev.top + 'px,0) scaleY(1)',
                width: prev.width + 'px',
              },
              {
                transform: 'translate3d(' + stretchL.toFixed(1) + 'px,' + next.top + 'px,0) scaleY(0.86)',
                width: stretchW.toFixed(1) + 'px',
                offset: 0.36,
              },
              {
                transform: 'translate3d(' + next.left + 'px,' + next.top + 'px,0) scaleY(1)',
                width: next.width + 'px',
              },
            ],
            { duration: dur, easing: EM_MOTION.ease },
            'transform, width',
          );
        },
        [activeKey, items.length],
      );

      useEffect(
        function () {
          function onResize() {
            var thumb = thumbRef.current;
            var btn = btnRefs.current[activeKey];
            if (!thumb || !btn) return;
            emCancelAnims(thumb);
            var next = { left: btn.offsetLeft, top: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight };
            prevRectRef.current = next;
            thumb.style.transform = 'translate3d(' + next.left + 'px,' + next.top + 'px,0)';
            thumb.style.width = next.width + 'px';
            thumb.style.height = next.height + 'px';
          }
          window.addEventListener('resize', onResize);
          return function () {
            window.removeEventListener('resize', onResize);
          };
        },
        [activeKey],
      );

      return h(
        'div',
        { ref: groupRef, className: 'em-seg', role: 'group', 'aria-label': props.ariaLabel },
        h('span', { ref: thumbRef, className: 'em-seg-thumb', 'aria-hidden': true }),
        items.map(function (it) {
          var on = it.key === activeKey;
          return h(
            'button',
            {
              key: it.key,
              ref: function (el) {
                if (el) btnRefs.current[it.key] = el;
              },
              type: 'button',
              className: 'em-seg-btn' + (on ? ' on' : ''),
              'aria-pressed': on ? 'true' : 'false',
              onClick: function (e) {
                lastWasKeyRef.current = !!(e && e.detail === 0);
                onChange(it.key, e);
              },
            },
            it.label,
          );
        }),
      );
    }

    var CSS =
      '' +
      '.em-root{display:flex;flex-direction:column;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;}' +
      '.em-stage{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0;background:var(--dsw-alias-bg-base);transform-origin:center center;transition:transform var(--em-recede-dur,360ms) var(--em-ease-recede,cubic-bezier(0.2,0.9,0.1,1)),filter var(--em-recede-dur,360ms) var(--em-ease-recede,cubic-bezier(0.2,0.9,0.1,1));}' +
      '.em-stage.is-receded{transform:scale(0.95);filter:blur(4px);}' +
      '.em-toolbar{display:flex;flex-direction:column;gap:10px;padding:12px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);flex:none;}' +
      '.em-title{font-size:15px;font-weight:600;margin:0;white-space:nowrap;}' +
      '.em-sub{color:var(--dsw-alias-label-secondary);font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}' +
      '.em-baseline{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0;}' +
      '.em-num{font-variant-numeric:tabular-nums;}' +
      '.em-count{font-variant-numeric:tabular-nums;min-width:5.5ch;text-align:end;display:inline-block;}' +
      '.em-search{flex:1 1 200px;min-width:160px;max-width:340px;display:flex;align-items:center;gap:6px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:5px 8px;}' +
      '.em-search input{flex:1;border:0;outline:0;background:transparent;color:inherit;font-size:13px;min-width:0;}' +
      '.em-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:8px;padding:5px 10px;font-size:12px;line-height:1.25;cursor:pointer;white-space:nowrap;transition:background .15s ease-out,border-color .15s ease-out,opacity .15s ease-out;}' +
      '.em-btn:hover{background:var(--dsw-alias-bg-layer-2);}' +
      '.em-btn:focus-visible,.em-icon-btn:focus-visible,.em-seg-btn:focus-visible,.em-pcard:focus-visible,.em-tagplain[tabindex]:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}' +
      '.em-btn:disabled{opacity:.42;cursor:not-allowed;}' +
      '@keyframes em-spin{to{transform:rotate(360deg)}}' +
      '@keyframes em-pulse{0%,100%{opacity:.55}50%{opacity:.9}}' +
      '.em-spin{animation:em-spin .9s linear infinite;}' +
      '.em-btn.primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:#fff;}' +
      '.em-btn.primary:hover{opacity:.92;background:var(--dsw-alias-brand-primary);}' +
      '.em-btn.danger{color:var(--dsw-alias-state-error-primary);border-color:transparent;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);}' +
      '.em-btn.danger:hover{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 18%,transparent);}' +
      '.em-btn.danger-solid{background:var(--dsw-alias-state-error-primary);border-color:transparent;color:#fff;}' +
      '.em-btn.danger-solid:hover{opacity:.92;background:var(--dsw-alias-state-error-primary);}' +
      '.em-btn.ghost{border-color:transparent;background:transparent;}' +
      '.em-btn.ghost:hover{background:var(--dsw-alias-bg-layer-2);}' +
      '.em-btn.icon{padding:5px;min-width:28px;min-height:28px;line-height:0;}' +
      '.em-btn.icon.active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-brand-primary);border-color:transparent;}' +
      '.em-tabs{display:flex;gap:4px;align-items:center;padding:8px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-tab{display:inline-grid;text-align:center;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:7px;padding:4px 10px;font-size:12px;cursor:pointer;}' +
      '.em-tab::after{content:attr(data-label);font-weight:700;height:0;visibility:hidden;overflow:hidden;pointer-events:none;}' +
      '.em-tab.active{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}' +
      '.em-scroll{flex:1 1 0%;min-height:200px;height:calc(100vh - 128px);overflow:auto;overscroll-behavior:contain;overflow-anchor:auto;padding:16px 24px 64px;}' +
      '.em-cq{container-type:inline-size;}' +
      '.em-profiles-wrap{display:flex;flex-direction:column;gap:24px;padding:6px 4px 24px;}' +
      '.em-nlbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
      '.em-card{border:0;border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden;}' +
      '.em-section{border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:16px;display:flex;flex-direction:column;gap:14px;}' +
      '.em-section-bare{display:flex;flex-direction:column;gap:14px;}' +
      '.em-pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(268px,1fr));gap:16px;align-items:stretch;}' +
      '.em-pcard{position:relative;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;display:flex;flex-direction:column;cursor:pointer;background:var(--dsw-alias-bg-base);padding:14px;gap:10px;transition:border-color .15s ease-out,background .15s ease-out;}' +
      '.em-pcard:hover{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1);}' +
      '@supports (grid-template-rows: subgrid){.em-pcard{display:grid;grid-row:span 4;grid-template-rows:subgrid;row-gap:10px;}}' +
      '.em-pcard-top{display:flex;align-items:baseline;gap:8px;min-width:0;}' +
      '.em-pcard-name{font-weight:600;font-size:13.5px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.em-pcard-status{display:inline-flex;align-items:center;gap:6px;flex:none;}' +
      '.em-pcard-body{display:flex;flex-direction:column;gap:8px;min-width:0;}' +
      '.em-pcard-purpose{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.9em;}' +
      '.em-pcard-meta{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-height:22px;flex-wrap:wrap;}' +
      '.em-pcard-foot{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-top:auto;padding-top:4px;}' +
      '.em-pcard-foot .em-btn.primary{margin-inline-end:auto;}' +
      '.em-pcard-more{position:relative;display:inline-flex;flex:none;}' +
      '.em-pcard-pop{position:absolute;bottom:calc(100% + 6px);inset-inline-end:0;z-index:40;min-width:152px;display:flex;flex-direction:column;padding:4px;border-radius:10px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);box-shadow:0 10px 26px rgba(0,0,0,.22);}' +
      '.em-pcard-popitem{display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;text-align:start;padding:7px 9px;border-radius:6px;cursor:pointer;white-space:nowrap;}' +
      '.em-pcard-popitem:hover,.em-pcard-popitem:focus-visible{background:var(--dsw-alias-bg-layer-2);outline:none;}' +
      '.em-skel{border-radius:6px;background:var(--dsw-alias-bg-layer-2);animation:em-pulse 1.4s ease-in-out infinite;}' +
      '.em-pane{display:flex;flex-direction:column;gap:28px;}' +
      '.em-detail-head{position:sticky;top:-16px;z-index:20;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 0;background:var(--dsw-alias-bg-base);border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-detail-sep{width:1px;height:18px;background:var(--dsw-alias-border-l2);flex:none;}' +
      '.em-detail-id{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;flex-wrap:wrap;}' +
      '.em-detail-title{font-size:15px;font-weight:600;line-height:1.3;color:var(--dsw-alias-label-primary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.em-detail-stat{display:inline-flex;align-items:center;gap:7px;padding:4px 10px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);font-size:12px;line-height:1.2;color:var(--dsw-alias-label-secondary);white-space:nowrap;flex:none;}' +
      '.em-detail-stat-label{color:var(--dsw-alias-label-secondary);}' +
      '.em-detail-stat-num{font-weight:600;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;}' +
      '.em-detail-stat-track{width:56px;height:6px;background:var(--dsw-alias-border-l2);}' +
      '.em-detail-stat-track .em-track-fill{background:var(--dsw-alias-state-success-primary);}' +
      '.em-detail-stat.has-missing .em-detail-stat-track .em-track-fill{background:#171625;}' +
      '.em-root.is-dark .em-detail-stat.has-missing .em-detail-stat-track .em-track-fill{background:var(--dsw-alias-label-primary);}' +
      '.em-detail-stat-miss{font-size:11.5px;font-weight:500;color:var(--dsw-alias-state-warn-primary);padding-inline-start:7px;border-inline-start:1px solid var(--dsw-alias-border-l1);font-variant-numeric:tabular-nums;}' +
      '.em-back-chev{display:inline-block;font-size:15px;line-height:1;margin-inline-end:1px;transform:translateY(-0.5px);}' +
      '[dir="rtl"] .em-back-chev{transform:translateY(-0.5px) scaleX(-1);}' +
      '.em-detail-summary{display:flex;flex-direction:column;gap:10px;padding:12px 14px;margin-inline:-14px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);}' +
      '.em-detail-purpose{font-size:12.5px;color:var(--dsw-alias-label-secondary);line-height:1.5;min-width:0;overflow-wrap:anywhere;}' +
      '.em-props{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 16px;padding:12px 14px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);}' +
      '.em-props.cols-2{grid-template-columns:repeat(2,minmax(0,1fr));}' +
      '.em-props.flush{margin-inline:-14px;}' +
      '.em-prop{display:flex;flex-direction:column;gap:4px;min-width:0;}' +
      '.em-prop.full{grid-column:1 / -1;}' +
      '.em-prop-head{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;}' +
      '.em-prop-label{font-size:11.5px;color:var(--dsw-alias-label-secondary);}' +
      '.em-prop-val{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);min-width:0;overflow-wrap:anywhere;}' +
      '.em-prop-val.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;font-weight:400;white-space:pre-wrap;word-break:break-all;}' +
      '.em-prop-val.num{font-variant-numeric:tabular-nums;font-weight:600;}' +
      '.em-readonly-val{padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.45;white-space:pre-wrap;word-break:break-all;min-height:34px;box-sizing:border-box;}' +
      '.em-props .em-readonly-val{padding:0;background:transparent;min-height:0;}' +
      '.em-props.cols-2 .em-prop-head{min-height:26px;}' +
      '.em-sg-list{display:flex;flex-direction:column;gap:5px;min-width:0;}' +
      '.em-sg-row{display:grid;grid-template-columns:8px minmax(0,1fr) minmax(0,auto);gap:8px;align-items:center;min-width:0;font-size:12px;}' +
      '.em-sg-name{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}' +
      '.em-sg-val{max-width:120px;font-size:11.5px;text-align:end;}' +
      '.em-sgview-row{display:grid;grid-template-columns:8px minmax(140px,1.1fr) auto minmax(100px,1.1fr) minmax(140px,1.5fr) 28px 28px;gap:10px;align-items:center;padding:9px 0;border-block-start:1px solid var(--dsw-alias-border-l1);}' +
      '.em-sgview-row:first-of-type{border-block-start:0;}' +
      '.em-sgview-head{display:grid;grid-template-columns:8px minmax(140px,1.1fr) auto minmax(100px,1.1fr) minmax(140px,1.5fr) 28px 28px;gap:10px;font-size:11.5px;color:var(--dsw-alias-label-secondary);padding:0 0 6px;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-btn.back{font-weight:600;padding:6px 13px;border-color:transparent;background:#171625;color:#ffffff;box-shadow:0 1px 2px rgba(23,22,37,.16);}' +
      '.em-btn.back:hover{background:#2a2840;border-color:transparent;}' +
      '.em-btn.back:active{background:#0f0e18;}' +
      '.em-root.is-dark .em-btn.back{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);box-shadow:none;}' +
      '.em-root.is-dark .em-btn.back:hover{opacity:.9;background:var(--dsw-alias-label-primary);}' +
      '.em-var-colhead{display:grid;grid-template-columns:minmax(120px,1.1fr) minmax(120px,1.3fr) 86px minmax(120px,1.2fr) 28px 28px;gap:8px;font-size:11.5px;color:var(--dsw-alias-label-secondary);padding:0 0 6px;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-detail-foot{position:sticky;bottom:-32px;z-index:20;display:flex;align-items:center;gap:8px;padding:12px 0;background:var(--dsw-alias-bg-base);border-block-start:1px solid var(--dsw-alias-border-l1);}' +
      '.em-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}' +
      '.em-summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:12px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);}' +
      '.em-summary-cell{display:flex;flex-direction:column;gap:2px;min-width:0;}' +
      '.em-summary-label{font-size:11.5px;color:var(--dsw-alias-label-secondary);}' +
      '.em-summary-val{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);}' +
      '.em-div{height:1px;background:var(--dsw-alias-border-l1);}' +
      '.em-track{height:6px;width:48px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden;flex:none;}' +
      '.em-track-fill{height:100%;background:var(--dsw-alias-brand-primary);transition:width .24s ease-out;}' +
      '.em-tagplain{font-size:11px;padding:2px 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:nowrap;line-height:1.3;}' +
      '.em-subhead{font-weight:600;font-size:12px;color:var(--dsw-alias-label-secondary);}' +
      '.em-h-title{font-size:14px;font-weight:600;margin:0;}' +
      '.em-subprof{border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;background:var(--dsw-alias-bg-layer-1);}' +
      '.em-subprof-head{display:flex;align-items:baseline;gap:8px;border-block-end:1px solid var(--dsw-alias-border-l1);padding-bottom:8px;flex-wrap:wrap;}' +
      '.em-var-wrap{display:flex;flex-direction:column;gap:4px;padding:8px 0;border-block-start:1px solid var(--dsw-alias-border-l1);}' +
      '.em-var-wrap:first-of-type{border-block-start:0;}' +
      '.em-var-grid{display:grid;grid-template-columns:minmax(120px,1.1fr) minmax(120px,1.3fr) 86px minmax(120px,1.2fr) 28px 28px;gap:8px;align-items:center;}' +
      '.em-var-grid-edit{display:grid;grid-template-columns:minmax(105px,1fr) minmax(76px,.75fr) minmax(105px,1.1fr) 82px minmax(100px,1fr) 28px 28px;gap:6px;align-items:center;}' +
      '.em-var-cur{height:18px;line-height:18px;font-size:11.5px;color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:6px;min-width:0;}' +
      '.em-val-btn{border:0;background:transparent;padding:0;margin:0;color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;min-width:0;max-width:100%;}' +
      '.em-val-btn:hover{color:var(--dsw-alias-label-primary);}' +
      '.em-val-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:4px;}' +
      '.em-flat-row{display:grid;grid-template-columns:10px minmax(120px,1fr) minmax(110px,1.2fr) auto minmax(90px,1.2fr) 26px 26px;gap:8px;align-items:center;padding:6px 4px;border-block-start:1px solid var(--dsw-alias-border-l1);}' +
      '.em-flat-row:first-of-type{border-block-start:0;}' +
      '.em-vars-list{border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden;}' +
      '.em-card-head{display:flex;align-items:baseline;gap:8px;padding:8px 0;border-block-end:1px solid var(--dsw-alias-border-l1);flex-wrap:wrap;row-gap:6px;}' +
      '.em-card-name{font-weight:600;font-size:13.5px;display:inline-flex;align-items:center;gap:6px;}' +
      '.em-card-count{color:var(--dsw-alias-label-secondary);font-size:12px;font-variant-numeric:tabular-nums;}' +
      '.em-dot{width:8px;height:8px;border-radius:50%;flex:none;display:inline-block;align-self:center;}' +
      '.em-dot.ok{background:var(--dsw-alias-state-success-primary);}' +
      '.em-dot.miss{background:var(--dsw-alias-border-l2);}' +
      '.em-row{display:flex;align-items:center;gap:8px;padding:7px 12px;border-block-start:1px solid var(--dsw-alias-border-l1);}' +
      '.em-row:first-child{border-block-start:0;}' +
      '.em-row:hover{background:var(--dsw-alias-bg-layer-2);}' +
      '.em-check{flex:none;width:15px;height:15px;accent-color:var(--dsw-alias-brand-primary);cursor:pointer;}' +
      '.em-name{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:280px;border:0;background:transparent;padding:0;margin:0;color:inherit;text-align:start;}' +
      '.em-val{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:80px;border:0;background:transparent;padding:0;margin:0;text-align:start;display:inline-flex;align-items:center;}' +
      '.em-val > span:first-child{overflow:hidden;text-overflow:ellipsis;min-width:0;}' +
      '.em-name.copyable:focus-visible,.em-val.em-val-copy:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:4px;}' +
      '.em-manage-acts{display:inline-flex;gap:4px;align-items:center;opacity:.6;transition:opacity .15s ease-out;}' +
      '.em-list-line:hover .em-manage-acts,.em-list-line:focus-within .em-manage-acts{opacity:1;}' +
      '.em-badges{display:flex;gap:4px;flex:none;}' +
      '.em-badge{font-size:10.5px;padding:1px 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);}' +
      '.em-badge.process{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);}' +
      '.em-badge.user{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);}' +
      '.em-badge.machine{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);}' +
      '.em-tag{font-size:10.5px;padding:2px 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:nowrap;}' +
      '.em-row-actions{display:flex;gap:2px;flex:none;opacity:.55;transition:opacity .15s ease-out;}' +
      '.em-row:hover .em-row-actions,.em-row-actions.open{opacity:1;}' +
      '.em-row-more-btn svg{transition:transform var(--em-acc-open,280ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1));}' +
      '.em-row-more-btn.open svg{transform:rotate(90deg);}' +
      '.em-row-more-btn.open{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);}' +
      '.em-head-actions{display:flex;gap:6px;align-items:center;margin-inline-start:auto;flex-wrap:wrap;}' +
      '.em-rowmenu-reveal{transition:grid-template-rows var(--em-acc-close,200ms) var(--em-ease-exit,cubic-bezier(0.4,0,1,1)),opacity calc(var(--em-acc-close,200ms) * 0.65) ease-in;}' +
      '.em-rowmenu-reveal.open{transition:grid-template-rows var(--em-acc-open,280ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1)),opacity var(--em-acc-open,280ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1));}' +
      '.em-rowmenu-inner{overflow:hidden;min-height:0;}' +
      '.em-rowmenu{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:var(--dsw-alias-bg-layer-1);border-block-start:1px solid var(--dsw-alias-border-l1);}' +
      '.em-rowmenu-btn{opacity:0;transform:translate3d(0,calc(-1 * var(--em-acc-offset,6px)),0);transition:opacity 110ms ease-in,transform var(--em-acc-close,200ms) ease-in,background .15s ease-out,border-color .15s ease-out;}' +
      '.em-rowmenu-reveal.open .em-rowmenu-btn{opacity:1;transform:translate3d(0,0,0);transition:opacity calc(var(--em-acc-open,280ms) * 0.55) ease-out var(--em-acc-delay,40ms),transform var(--em-acc-open,280ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1)) var(--em-acc-delay,40ms),background .15s ease-out,border-color .15s ease-out;}' +
      '.em-rowmenu-reveal.open .em-rowmenu-btn:nth-child(2){transition-delay:calc(var(--em-acc-delay,40ms) + 26ms),calc(var(--em-acc-delay,40ms) + 26ms),0ms,0ms;}' +
      '.em-swatches{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}' +
      '.em-swatch{width:22px;height:22px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);cursor:pointer;padding:0;}' +
      '.em-swatch.on{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}' +
      '.em-swatch.none{background:linear-gradient(135deg,transparent 45%,var(--dsw-alias-state-error-primary) 45%,var(--dsw-alias-state-error-primary) 55%,transparent 55%);}' +
      '.em-filters{display:flex;flex-direction:column;gap:6px;padding:8px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-frow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
      '.em-flabel{display:inline-flex;align-items:center;gap:4px;font-size:12px;color:var(--dsw-alias-label-secondary);flex:none;min-width:46px;}' +
      '.em-fchips{display:flex;flex-wrap:wrap;gap:6px;flex:1;min-width:120px;}' +
      '.em-fchip{display:inline-flex;align-items:center;gap:5px;font-size:12px;padding:3px 9px;border-radius:999px;border:0;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);cursor:pointer;}' +
      '.em-fchip:hover{background:var(--dsw-alias-bg-layer-2);}' +
      '.em-fchip.on{background:var(--dsw-alias-brand-primary);color:#fff;}' +
      '.em-fcount{font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}' +
      '.em-fchip.on .em-fcount{color:#fff;opacity:.85;}' +
      '.em-fname{max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.em-cb{display:inline-flex;align-items:center;gap:8px;cursor:pointer;user-select:none;font-size:13px;line-height:1.2;}' +
      '.em-cb input{position:absolute;opacity:0;width:0;height:0;}' +
      '.em-cb-box{width:16px;height:16px;border-radius:4px;border:1.5px solid var(--dsw-alias-border-l2);display:inline-flex;align-items:center;justify-content:center;color:transparent;background:var(--dsw-alias-bg-base);flex:none;transition:background .12s,border-color .12s;}' +
      '.em-cb input:checked + .em-cb-box{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:#fff;}' +
      '.em-cb input:focus-visible + .em-cb-box{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}' +
      '.em-upload{display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 16px;border:1.5px dashed var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-base);text-align:center;}' +
      '.em-upload-icon{color:var(--dsw-alias-label-secondary);opacity:.8;}' +
      '.em-upload-title{font-size:13px;font-weight:600;}' +
      '.em-file{display:inline-flex;}' +
      '.em-file input{position:absolute;opacity:0;width:0;height:0;}' +
      '.em-warnbox{display:flex;gap:8px;align-items:flex-start;font-size:12px;color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);border-radius:8px;padding:9px 11px;line-height:1.45;}' +
      '.em-warnbox.error{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);}' +
      '.em-slot-warn{min-height:38px;display:flex;align-items:flex-start;gap:8px;font-size:12px;color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);border-radius:8px;padding:8px 11px;line-height:1.45;box-sizing:border-box;transform:translate3d(0,0,0);transition:opacity 160ms var(--em-ease,cubic-bezier(0.22,1,0.36,1)),transform 160ms var(--em-ease,cubic-bezier(0.22,1,0.36,1));}' +
      '.em-slot-warn.error{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);}' +
      '.em-slot-warn.empty{opacity:0;transform:translate3d(0,4px,0);visibility:hidden;pointer-events:none;}' +
      '.em-slot-msg{min-height:20px;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary);display:flex;align-items:center;}' +
      '.em-slot-msg.empty{visibility:hidden;}' +
      '.em-field-err-slot{min-height:16px;font-size:11.5px;line-height:1.35;margin-top:2px;color:var(--dsw-alias-state-error-primary);transform:translate3d(0,0,0);transition:opacity 160ms var(--em-ease,cubic-bezier(0.22,1,0.36,1)),transform 160ms var(--em-ease,cubic-bezier(0.22,1,0.36,1));}' +
      '.em-field-err-slot.empty{opacity:0;transform:translate3d(0,3px,0);visibility:hidden;}' +
      '.em-swap-btn{position:relative;overflow:hidden;transition:width 240ms ease-out,background .15s ease-out,border-color .15s ease-out,opacity .15s ease-out;}' +
      '.em-swap-measure{position:absolute;visibility:hidden;pointer-events:none;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;padding:0 10px;}' +
      '.em-swap-face{display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;}' +
      '.em-swap-face.swap-in{animation:em-swap-in 220ms ease-out both;}' +
      '.em-swap-spin{display:inline-flex;align-items:center;justify-content:center;}' +
      '.em-swap-spinner{width:12px;height:12px;border-radius:50%;border:1.8px solid color-mix(in srgb,currentColor 28%,transparent);border-top-color:currentColor;animation:em-spin .85s linear infinite;}' +
      '@keyframes em-swap-in{from{opacity:0}to{opacity:1}}' +
      '.em-reveal{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows var(--em-acc-close,200ms) var(--em-ease-exit,cubic-bezier(0.4,0,1,1)),opacity calc(var(--em-acc-close,200ms) * 0.65) ease-in;}' +
      '.em-reveal.open{grid-template-rows:1fr;opacity:1;transition:grid-template-rows var(--em-acc-open,280ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1)),opacity var(--em-acc-open,280ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1));}' +
      '.em-reveal > div{overflow:hidden;min-height:0;opacity:0;transform:translate3d(0,calc(-1 * var(--em-acc-offset,6px)),0);transition:opacity 110ms ease-in,transform var(--em-acc-close,200ms) ease-in;}' +
      '.em-reveal.open > div{opacity:1;transform:translate3d(0,0,0);transition:opacity calc(var(--em-acc-open,280ms) * 0.55) ease-out var(--em-acc-delay,40ms),transform var(--em-acc-open,280ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1)) var(--em-acc-delay,40ms);}' +
      '.em-rowmenu-reveal > .em-rowmenu-inner{opacity:1;transform:none;transition:none;}' +
      '.em-statline{display:flex;flex-wrap:wrap;gap:8px;font-size:12px;align-items:baseline;}' +
      '.em-stat{padding:2px 10px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}' +
      '.em-stat b{color:var(--dsw-alias-label-primary);font-weight:600;}' +
      '.em-viewbar{display:flex;align-items:center;gap:8px;padding:8px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-seg{position:relative;display:inline-flex;background:var(--dsw-alias-bg-layer-1);border-radius:8px;padding:2px;gap:2px;}' +
      '.em-seg-thumb{position:absolute;left:0;top:0;border-radius:6px;background:var(--dsw-alias-bg-base);box-shadow:0 1px 2px rgba(0,0,0,.08);pointer-events:none;opacity:0;transform-origin:center center;}' +
      '.em-seg-btn{position:relative;z-index:1;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;padding:4px 12px;border-radius:6px;cursor:pointer;white-space:nowrap;transition:color .16s ease-out;}' +
      '.em-seg-btn.on{color:var(--dsw-alias-label-primary);}' +
      '.em-holo-presets-wrap{transition:grid-template-rows .26s cubic-bezier(.32,.72,0,1),opacity .2s ease-out;}' +
      '.em-holo-presets-inner{overflow:hidden;min-height:0;}' +
      '.em-holo-board{display:flex;flex-wrap:wrap;gap:40px 28px;align-items:flex-start;padding:20px 12px 68px;}' +
      '.em-holo-presets{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:2px 0 4px;}' +
      '.em-holo-swbtn{display:inline-grid;grid-auto-flow:column;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;white-space:nowrap;transition:border-color .15s ease-out,background .15s ease-out,color .15s ease-out;}' +
      '.em-holo-swbtn-label{display:inline-grid;text-align:center;}' +
      '.em-holo-swbtn-label::after{content:attr(data-label);font-weight:600;height:0;visibility:hidden;overflow:hidden;pointer-events:none;}' +
      '.em-holo-swbtn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}' +
      '.em-holo-swbtn.on{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-weight:600;}' +
      '.em-holo-swdot{width:12px;height:12px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14);}' +
      '.em-holo-wrap{position:relative;flex:0 0 316px;width:316px;perspective:1600px;touch-action:none;outline:none;}' +
      '.em-holo-wrap:focus-visible .em-holo-face{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:4px;}' +
      '.em-holo-glow{position:absolute;inset-inline-start:50%;top:48%;width:540px;height:540px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side,hsl(var(--glow-h,300) 85% 64%/.3),transparent);opacity:.133;pointer-events:none;transition:background .42s ease;}' +
      '.em-holo-shadow{position:absolute;inset-inline-start:50%;bottom:-22px;width:84%;height:50px;border-radius:50%;background:rgba(0,0,0,.42);filter:blur(22px);pointer-events:none;transform:translateX(-50%);will-change:transform;transition:background .42s ease;}' +
      '.em-holo-card{position:relative;width:100%;height:410px;transform-style:preserve-3d;will-change:transform;cursor:pointer;}' +
      '.em-holo-edge{position:absolute;inset:0;border-radius:23px;background:var(--holo-edge,rgb(230 226 242));opacity:0;pointer-events:none;transition:background .42s ease;}' +
      '.em-holo-face{position:absolute;inset:0;border-radius:23px;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform-style:preserve-3d;color:var(--holo-ink,rgb(23 21 46));box-shadow:var(--holo-face-sh,inset 0 0 0 1px rgb(60 50 120/.12));transition:color .42s ease,box-shadow .42s ease;}' +
      '.em-holo-front{transform:translateZ(5px);touch-action:none;}' +
      '.em-holo-back{transform:rotateY(180deg) translateZ(5px);touch-action:none;}' +
      '.em-holo-surface{position:absolute;inset:0;border-radius:23px;overflow:hidden;isolation:isolate;pointer-events:none;--lx:34%;--ly:22%;--em-on:0;}' +
      '.em-holo-base{position:absolute;inset:0;background:var(--holo-base);transition:background .42s ease;}' +
      '.em-holo-foil{position:absolute;inset:0;pointer-events:none;will-change:opacity,background-position;}' +
      '.em-holo-foil2{position:absolute;inset:0;pointer-events:none;will-change:opacity,background-position;}' +
      '.em-holo-glare-wrap{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:23px;}' +
      '.em-holo-glare{position:absolute;left:-50%;top:-50%;width:200%;height:200%;pointer-events:none;will-change:transform,opacity;background:radial-gradient(closest-side at 50% 50%,rgb(255 255 255/.6),rgb(255 255 255/.14) 28%,rgb(0 0 0/.3) 95%);mix-blend-mode:overlay;opacity:calc(.35 + var(--em-on)*.65);}' +
      '.em-holo-rim{position:absolute;inset:0;border-radius:23px;padding:1.5px;background:radial-gradient(at var(--lx) var(--ly),var(--rim-light,rgb(255 255 255/.5)),var(--rim-base,rgb(255 255 255/.05)) 42%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;opacity:calc(.6 + var(--em-on)*.4);pointer-events:none;}' +
      '.em-holo-print{position:absolute;inset:0;border-radius:23px;transform-style:preserve-3d;display:flex;flex-direction:column;padding:20px 22px;box-sizing:border-box;z-index:2;}' +
      '.em-holo-title{font-size:22px;font-weight:700;line-height:1.3;word-break:break-word;text-shadow:var(--holo-tsh,none);}' +
      '.em-holo-window{position:relative;overflow:hidden;border-radius:16px;padding:16px 54px 16px 17px;background:var(--holo-win-bg,var(--holo-win));box-shadow:var(--holo-win-sh,inset 0 0 0 1px rgb(60 50 120/.1));transition:background .42s ease,box-shadow .42s ease;}' +
      '.em-holo-win-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(46% 50% at var(--lx,34%) var(--ly,22%),rgb(255 175 235/.55),rgb(255 175 235/.4) 18%,rgb(255 175 235/.22) 38%,rgb(255 175 235/.09) 60%,rgb(255 175 235/.02) 82%,transparent),radial-gradient(54% 56% at calc(100% - var(--lx,34%)) 74%,rgb(125 225 255/.45),rgb(125 225 255/.32) 18%,rgb(125 225 255/.17) 38%,rgb(125 225 255/.07) 60%,rgb(125 225 255/.015) 82%,transparent),radial-gradient(70% 55% at 30% 100%,rgb(150 255 210/.3),transparent 75%),linear-gradient(170deg,rgb(59 98 230),rgb(42 63 191) 55%,rgb(58 47 168));}' +
      '.em-holo-art{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:inherit;}' +
      '.em-holo-dial,.em-holo-midring,.em-holo-dashring{position:absolute;left:50%;top:50%;border-radius:50%;transform-origin:50% 50%;will-change:transform;}' +
      '.em-holo-dial{width:170px;height:170px;margin:-85px 0 0 -85px;border:1px solid var(--holo-art-line,rgba(255,255,255,.14));background:repeating-conic-gradient(from 0deg,var(--holo-art-line,rgba(255,255,255,.14)) 0 1deg,transparent 1deg 15deg);-webkit-mask:radial-gradient(circle,transparent 56%,#000 57%,#000 66%,transparent 67%);mask:radial-gradient(circle,transparent 56%,#000 57%,#000 66%,transparent 67%);opacity:.55;}' +
      '.em-holo-midring{width:118px;height:118px;margin:-59px 0 0 -59px;border:1px solid var(--holo-art-line,rgba(255,255,255,.14));opacity:.5;}' +
      '.em-holo-dashring{width:84px;height:84px;margin:-42px 0 0 -42px;border:1px dashed var(--holo-art-line,rgba(255,255,255,.16));opacity:.55;}' +
      '.em-holo-win-fg{position:relative;z-index:2;}' +
      '.em-holo-d1{transform:translateZ(10px);}' +
      '.em-holo-d2{transform:translateZ(18px);}' +
      '.em-holo-seal{position:absolute;inset-inline-end:30px;top:82px;width:44px;height:44px;border-radius:50%;background:conic-gradient(from 0deg,rgb(255 154 200),rgb(255 224 138),rgb(164 255 207),rgb(143 220 255),rgb(183 155 255),rgb(255 154 200),rgb(255 224 138),rgb(164 255 207),rgb(143 220 255),rgb(183 155 255),rgb(255 154 200));box-shadow:inset 0 0 0 1px rgb(255 255 255/.6);pointer-events:none;transform:translateZ(14px);will-change:transform;}' +
      '.em-holo-seal::after{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle,rgb(255 255 255/.35) 0 1px,transparent 1px 3.5px);}' +
      '.em-holo-btns{display:flex;gap:10px;margin-top:auto;}' +
      '.em-holo-btn{flex:1;border:1px solid var(--hbtn-bd,rgb(255 255 255/.35));background:var(--hbtn-bg,rgb(255 255 255/.12));color:var(--hbtn-fg,#fff);border-radius:11px;padding:10px;font-size:13.5px;cursor:pointer;white-space:nowrap;transition:background .15s ease-out;}' +
      '.em-holo-btn:hover{background:var(--hbtn-hv,rgb(255 255 255/.24));}' +
      '.em-holo-btn.primary{background:var(--hbtn-p-bg,rgb(255 255 255/.9));color:var(--hbtn-p-fg,rgb(13 35 168));border-color:transparent;font-weight:600;}' +
      '.em-holo-iconbtn{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--hbtn-bd,rgb(255 255 255/.3));background:var(--hbtn-bg,rgb(255 255 255/.1));color:var(--hbtn-fg,#fff);border-radius:8px;padding:6px 8px;cursor:pointer;line-height:0;}' +
      '.em-holo-iconbtn:disabled{opacity:.42;cursor:not-allowed;}' +
      '.em-holo-rowlist{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin-top:14px;margin-bottom:16px;padding-inline-end:4px;scrollbar-width:none;}' +
      '.em-holo-rowlist::-webkit-scrollbar{display:none;width:0;height:0;}' +
      '.em-holo-kv{display:block;width:100%;text-align:start;border:1px solid var(--hkv-bd,rgb(255 255 255/.14));background:var(--hkv-bg,rgb(0 0 0/.18));border-radius:11px;padding:9px 12px;color:inherit;cursor:pointer;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.55;word-break:break-all;box-sizing:border-box;}' +
      '.em-holo-kv:hover{background:var(--hkv-hv,rgb(255 255 255/.12));}' +
      '.em-holo-kv b{color:var(--hkv-b,#fff);}' +
      '.em-holo-kv span{color:var(--hkv-s,rgb(244 244 246/.85));}' +
      '.em-holo-wrap[data-finish="pearl"]{--glow-h:300;--holo-edge:rgb(230 226 242);--holo-ink:rgb(23 21 46);--holo-base:linear-gradient(160deg,rgb(253 252 255),rgb(241 238 248));--holo-face-sh:inset 0 0 0 1px rgb(60 50 120/.10),0 10px 28px rgba(48,38,96,.10);--holo-win:rgba(255,255,255,.55);--holo-win-sh:inset 0 0 0 1px rgba(100,85,160,.12);--holo-art-line:rgba(60,50,120,.16);--rim-base:rgb(60 50 120/.06);--rim-light:rgb(255 255 255/.95);--hbtn-bd:rgba(60,50,120,.16);--hbtn-bg:rgba(255,255,255,.68);--hbtn-hv:rgba(255,255,255,.95);--hbtn-fg:rgb(23 21 46);--hbtn-p-bg:rgb(23 21 46);--hbtn-p-fg:#fff;--hkv-bd:rgba(60,50,120,.12);--hkv-bg:rgba(255,255,255,.55);--hkv-hv:rgba(255,255,255,.9);--hkv-b:rgb(23 21 46);--hkv-s:rgba(46,42,78,.82);}' +
      '.em-holo-wrap[data-finish="pearl"] .em-holo-shadow{background:rgba(48,38,96,.24);}' +
      '.em-holo-wrap[data-finish="pearl"] .em-holo-foil{background-image:linear-gradient(115deg,rgb(255 196 225) 0%,rgb(201 184 255) 12%,rgb(180 233 255) 24%,rgb(194 255 216) 36%,rgb(255 243 184) 48%,rgb(255 196 225) 60%,rgb(201 184 255) 72%,rgb(180 233 255) 84%,rgb(194 255 216) 100%);background-size:260% 260%;background-position:var(--lx) var(--ly);mix-blend-mode:multiply;opacity:calc(.7 + var(--em-on)*.3);-webkit-mask-image:radial-gradient(70% 60% at 50% 45%,rgb(0 0 0/.35) 30%,rgb(0 0 0) 100%);mask-image:radial-gradient(70% 60% at 50% 45%,rgb(0 0 0/.35) 30%,rgb(0 0 0) 100%);}' +
      '.em-holo-wrap[data-finish="pearl"] .em-holo-glare{background:radial-gradient(closest-side at 50% 50%,rgb(255 255 255/.9),transparent 55%);mix-blend-mode:soft-light;opacity:calc(.5 + var(--em-on)*.5);}' +
      '.em-holo-wrap[data-finish="chrome"]{--glow-h:200;--holo-edge:rgb(180 184 194);--holo-ink:rgb(27 29 36);--holo-base:linear-gradient(125deg,rgb(228 230 234) 0%,rgb(141 147 158) 16%,rgb(246 247 249) 30%,rgb(124 130 141) 46%,rgb(217 220 225) 60%,rgb(148 154 165) 76%,rgb(241 242 244) 100%);--holo-face-sh:inset 0 0 0 1px rgb(255 255 255/.45),0 10px 28px rgba(0,0,0,.18);--holo-win:rgba(255,255,255,.32);--holo-win-sh:inset 0 0 0 1px rgba(255,255,255,.55);--holo-art-line:rgba(27,29,36,.16);--holo-tsh:0 -1px 0 rgb(60 64 76/.55),0 1px 0 rgb(255 255 255/.95);--rim-base:rgb(255 255 255/.18);--rim-light:rgb(255 255 255/.95);--hbtn-bd:rgba(27 29 36/.22);--hbtn-bg:rgba(255,255,255,.45);--hbtn-hv:rgba(255,255,255,.78);--hbtn-fg:rgb(27 29 36);--hbtn-p-bg:rgb(27 29 36);--hbtn-p-fg:#fff;--hkv-bd:rgba(27 29 36/.15);--hkv-bg:rgba(255,255,255,.42);--hkv-hv:rgba(255,255,255,.76);--hkv-b:rgb(27 29 36);--hkv-s:rgba(36 40 50,.84);}' +
      '.em-holo-wrap[data-finish="chrome"] .em-holo-shadow{background:rgba(0,0,0,.32);}' +
      '.em-holo-wrap[data-finish="chrome"] .em-holo-base{background-size:220% 220%;background-position:calc(100% - var(--lx)) calc(100% - var(--ly));}' +
      '.em-holo-wrap[data-finish="chrome"] .em-holo-foil{background-image:linear-gradient(115deg,rgb(255 143 199),rgb(255 226 143) 14%,rgb(149 255 208) 28%,rgb(143 214 255) 42%,rgb(192 155 255) 56%,rgb(255 143 199) 70%,rgb(255 226 143) 84%,rgb(149 255 208) 100%);background-size:240% 240%;background-position:var(--lx) var(--ly);mix-blend-mode:overlay;opacity:calc(.3 + var(--em-on)*.35);}' +
      '.em-holo-wrap[data-finish="chrome"] .em-holo-glare{background:radial-gradient(closest-side at 50% 50%,rgb(255 255 255/.85),rgb(255 255 255/.1) 30%,rgb(0 0 0/.18) 95%);mix-blend-mode:soft-light;opacity:calc(.35 + var(--em-on)*.65);}' +
      '.em-holo-wrap[data-finish="prism"]{--glow-h:228;--holo-edge:rgb(26 42 138);--holo-ink:rgb(244 244 246);--holo-base:radial-gradient(60% 40% at 50% 0%,rgb(90 150 255/.55),transparent),linear-gradient(170deg,rgb(13 35 168),rgb(8 18 102) 55%,rgb(22 15 92));--holo-face-sh:inset 0 0 0 1px rgb(170 200 255/.18);--holo-win:rgb(140 170 255/.1);--holo-win-sh:inset 0 0 0 1px rgb(170 200 255/.28);--holo-art-line:rgba(210,230,255,.26);--holo-tsh:0 1px 8px rgba(0,0,0,.35);--rim-base:rgb(255 255 255/.05);--rim-light:rgb(170 220 255/.9);}' +
      '.em-holo-wrap[data-finish="prism"] .em-holo-shadow{background:rgba(0,0,0,.55);}' +
      '.em-holo-wrap[data-finish="prism"] .em-holo-foil{border-radius:23px;padding:2px;background:radial-gradient(at var(--lx) var(--ly),rgb(170 220 255/.9),transparent 60%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;opacity:calc(.15 + var(--em-on)*.45);}' +
      '.em-holo-wrap[data-finish="prism"] .em-holo-glare{opacity:calc(.25 + var(--em-on)*.45);}' +
      '.em-holo-wrap[data-finish="rainbow"]{--glow-h:285;--holo-edge:rgb(42 44 53);--holo-ink:rgb(245 245 247);--holo-base:radial-gradient(130% 80% at 25% 0%,rgb(59 62 76),rgb(27 28 35) 62%);--holo-face-sh:inset 0 0 0 1px rgb(255 255 255/.12);--holo-win:rgba(255,255,255,.07);--holo-win-sh:inset 0 0 0 1px rgb(255 255 255/.14);--holo-art-line:rgba(255,255,255,.18);--holo-tsh:0 1px 6px rgba(0,0,0,.45);--rim-base:rgb(255 255 255/.05);--rim-light:rgb(255 255 255/.5);--hbtn-p-fg:rgb(27 28 35);}' +
      '.em-holo-wrap[data-finish="rainbow"] .em-holo-shadow{background:rgba(0,0,0,.6);}' +
      '.em-holo-wrap[data-finish="rainbow"] .em-holo-foil{background-image:repeating-linear-gradient(125deg,transparent 0 2px,rgb(0 0 0/.3) 2px 3px),repeating-linear-gradient(115deg,rgb(255 95 126) 0%,rgb(255 184 107) 2.6%,rgb(244 255 107) 5.2%,rgb(107 255 181) 7.8%,rgb(95 210 255) 10.4%,rgb(139 123 255) 13%,rgb(255 107 214) 15.6%,rgb(255 95 126) 18%);background-size:100% 100%,200% 200%;background-position:0 0,var(--lx) var(--ly);mix-blend-mode:color-dodge;filter:brightness(.72) saturate(1.25);opacity:calc(.3 + var(--em-on)*.6);-webkit-mask-image:radial-gradient(farthest-corner at var(--lx) var(--ly),rgb(0 0 0) 5%,rgb(0 0 0/.16) 72%);mask-image:radial-gradient(farthest-corner at var(--lx) var(--ly),rgb(0 0 0) 5%,rgb(0 0 0/.16) 72%);}' +
      '.em-holo-wrap[data-finish="sparkle"]{--glow-h:235;--holo-edge:rgb(26 32 72);--holo-ink:rgb(238 240 255);--holo-base:radial-gradient(120% 80% at 75% 5%,rgb(40 51 106),rgb(16 20 43) 65%);--holo-face-sh:inset 0 0 0 1px rgb(170 190 255/.15);--holo-win:rgba(255,255,255,.06);--holo-win-sh:inset 0 0 0 1px rgb(170 190 255/.18);--holo-art-line:rgba(200,220,255,.22);--holo-tsh:0 1px 6px rgba(0,0,0,.45);--rim-base:rgb(255 255 255/.05);--rim-light:rgb(255 255 255/.5);--hbtn-p-fg:rgb(16 20 43);}' +
      '.em-holo-wrap[data-finish="sparkle"] .em-holo-shadow{background:rgba(0,0,0,.6);}' +
      '.em-holo-wrap[data-finish="sparkle"] .em-holo-foil{background-image:repeating-linear-gradient(60deg,rgb(255 139 210) 0 3%,transparent 5% 8%,rgb(139 243 255) 10% 13%,transparent 15% 18%,rgb(255 243 139) 20% 23%,transparent 25% 28%);background-size:260% 260%;background-position:calc(var(--lx)*1.6) var(--ly);mix-blend-mode:screen;opacity:calc(.5 + var(--em-on)*.5);-webkit-mask-image:var(--sparkle-mask),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.3) 45%,rgb(0 0 0/.12));mask-image:var(--sparkle-mask),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.3) 45%,rgb(0 0 0/.12));-webkit-mask-size:240px 240px,100% 100%;mask-size:240px 240px,100% 100%;-webkit-mask-repeat:repeat,no-repeat;mask-repeat:repeat,no-repeat;-webkit-mask-composite:source-in;mask-composite:intersect;}' +
      '.em-holo-wrap[data-finish="sparkle"] .em-holo-foil2{background-image:repeating-linear-gradient(-35deg,rgb(169 139 255) 0 3%,transparent 5% 9%,rgb(139 255 196) 11% 14%,transparent 16% 20%,rgb(255 255 255) 22% 24%,transparent 26% 30%);background-size:260% 260%;background-position:calc(100% - var(--lx)) calc(var(--ly)*1.4);mix-blend-mode:screen;opacity:calc(.45 + var(--em-on)*.5);-webkit-mask-image:var(--sparkle-mask),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.3) 45%,rgb(0 0 0/.12));mask-image:var(--sparkle-mask),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.3) 45%,rgb(0 0 0/.12));-webkit-mask-size:240px 240px,100% 100%;mask-size:240px 240px,100% 100%;-webkit-mask-repeat:repeat,no-repeat;mask-repeat:repeat,no-repeat;-webkit-mask-position:117px 71px,0 0;mask-position:117px 71px,0 0;-webkit-mask-composite:source-in;mask-composite:intersect;}' +
      '.em-holo-wrap[data-finish="etched"]{--glow-h:190;--holo-edge:rgb(27 27 30);--holo-ink:rgb(237 237 238);--holo-base:repeating-radial-gradient(circle at 50% 34%,rgb(255 255 255/.05) 0 1.2px,transparent 1.6px 7px),rgb(18 18 20);--holo-face-sh:inset 0 0 0 1px rgb(255 255 255/.08);--holo-win:radial-gradient(70% 60% at 50% 35%,rgb(29 29 33),rgb(15 15 17));--holo-win-sh:inset 0 0 0 1px rgb(255 255 255/.09);--holo-art-line:rgba(255,255,255,.10);--rim-base:rgb(255 255 255/.05);--rim-light:rgb(255 255 255/.5);--hbtn-p-fg:rgb(18 18 20);}' +
      '.em-holo-wrap[data-finish="etched"] .em-holo-shadow{background:rgba(0,0,0,.6);}' +
      '.em-holo-wrap[data-finish="etched"] .em-holo-foil{background-image:linear-gradient(115deg,rgb(255 95 126),rgb(255 184 107) 10%,rgb(244 255 107) 20%,rgb(107 255 181) 30%,rgb(95 210 255) 40%,rgb(139 123 255) 50%,rgb(255 95 126) 60%,rgb(255 184 107) 70%,rgb(244 255 107) 80%,rgb(107 255 181) 90%,rgb(95 210 255) 100%);background-size:300% 300%;background-position:var(--lx) var(--ly);opacity:calc(.25 + var(--em-on)*.75);-webkit-mask-image:repeating-radial-gradient(circle at 50% 34%,#000 0 1.2px,transparent 1.6px 7px),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.5) 18%,transparent 42%);mask-image:repeating-radial-gradient(circle at 50% 34%,#000 0 1.2px,transparent 1.6px 7px),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.5) 18%,transparent 42%);-webkit-mask-composite:source-in;mask-composite:intersect;}' +
      '.em-holo-wrap[data-finish="etched"] .em-holo-glare{opacity:calc(.2 + var(--em-on)*.4);}' +
      '@media (prefers-reduced-motion:reduce){.em-holo-foil,.em-holo-foil2,.em-holo-glare{opacity:.3;}}' +
      '.em-board{display:flex;gap:12px;align-items:flex-start;padding-bottom:8px;}' +
      '.em-book{position:relative;width:min(100%,300px);aspect-ratio:5/7;justify-self:center;perspective:2600px;perspective-origin:74% 50%;transform-style:preserve-3d;cursor:pointer;--em-thick:8px;--em-paper:color-mix(in srgb,var(--dsw-alias-bg-base) 95%,#d8ceba);--em-board-line:color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent);--em-board-edge:color-mix(in srgb,var(--dsw-alias-bg-base) 86%,#9b9284);}' +
      '.em-book:hover,.em-book:has(:focus-visible),.em-book:active{z-index:4;}' +
      '.em-book-shadow{position:absolute;border-radius:3px 10px 10px 3px;background:#0e1116;pointer-events:none;transform-origin:0% 50%;transition:opacity 420ms cubic-bezier(0.4,0,0.2,1),transform 420ms cubic-bezier(0.4,0,0.2,1);}' +
      '.em-book-sh-rest{inset:4px 2px 0 2px;filter:blur(7px);opacity:.11;transform:translate(1px,3px);}' +
      '.em-book-sh-amb{inset:6px 2px 0 2px;filter:blur(14px);opacity:.065;transform:translate(2px,6px);}' +
      '.em-book-sh-open{inset:4px 28% 0 4px;filter:blur(12px);opacity:0;transform:translate(6px,8px) scaleX(0.98);}' +
      '.em-book:hover .em-book-shadow,.em-book:has(:focus-visible) .em-book-shadow,.em-book:active .em-book-shadow{transition-duration:520ms;transition-timing-function:cubic-bezier(0.22,1,0.36,1);}' +
      '.em-book:hover .em-book-sh-rest,.em-book:has(:focus-visible) .em-book-sh-rest,.em-book:active .em-book-sh-rest{opacity:.14;transform:translate(2px,4px);}' +
      '.em-book:hover .em-book-sh-open,.em-book:has(:focus-visible) .em-book-sh-open,.em-book:active .em-book-sh-open{opacity:.13;transform:translate(8px,11px) scaleX(1.01);}' +
      '.em-book-back{position:absolute;inset:0;border-radius:3px 10px 10px 3px;background:linear-gradient(90deg,rgba(0,0,0,.09) 0%,transparent 8%),var(--dsw-alias-bg-layer-2);box-shadow:inset 0 0 0 1px var(--em-board-line),0 1px 0 rgba(0,0,0,.07);transform:translateZ(0px);pointer-events:none;}' +
      '.em-book-edge-r{position:absolute;top:3px;bottom:3px;right:2px;width:calc(var(--em-thick,8px) + 2px);border-radius:0 7px 7px 0;pointer-events:none;transform:translateZ(0.2px);background:linear-gradient(90deg,rgba(0,0,0,.18) 0%,rgba(0,0,0,.05) 30%,transparent 60%,rgba(0,0,0,.12) 100%),linear-gradient(180deg,rgba(0,0,0,.13) 0%,transparent 10%,transparent 88%,rgba(0,0,0,.16) 100%),repeating-linear-gradient(90deg,transparent 0 1px,rgba(0,0,0,.065) 1px 2px),var(--em-paper);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset 0 -1px 0 rgba(0,0,0,.12),inset -1px 0 0 rgba(0,0,0,.12);}' +
      '.em-book-edge-b{position:absolute;left:4px;right:4px;bottom:0;height:3px;border-radius:0 0 8px 2px;pointer-events:none;transform:translateZ(0.2px);background:linear-gradient(180deg,rgba(0,0,0,.16) 0%,rgba(0,0,0,.05) 60%,rgba(0,0,0,.11) 100%),var(--em-paper);}' +
      '.em-book-layer{transform-origin:0% 50%;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:translateZ(var(--em-z,0px)) rotateY(0deg);transition:transform 420ms cubic-bezier(0.4,0,0.2,1),box-shadow 420ms cubic-bezier(0.4,0,0.2,1);transition-delay:var(--em-d-rest,0ms),0ms;will-change:transform;}' +
      '.em-book:hover .em-book-layer,.em-book:has(:focus-visible) .em-book-layer,.em-book:active .em-book-layer{transform:translateZ(var(--em-z,0px)) rotateY(var(--em-angle,0deg));transition-duration:520ms;transition-timing-function:cubic-bezier(0.22,1,0.36,1);transition-delay:var(--em-d-open,0ms),0ms;}' +
      '.em-book-page{position:absolute;top:3px;bottom:3px;left:2px;right:calc(var(--em-thick,8px) + 1px);border-radius:1px 7px 7px 1px;background:linear-gradient(90deg,rgba(0,0,0,.11) 0%,rgba(0,0,0,.03) 22px,transparent 48px,transparent calc(100% - 14px),rgba(0,0,0,.04) 100%),var(--em-paper);border-right:1px solid rgba(0,0,0,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset 0 -1px 0 rgba(0,0,0,.08),2px 0 6px rgba(0,0,0,.08);overflow:hidden;pointer-events:none;}' +
      '.em-book-base-page{transform:translateZ(0.4px);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset 0 -1px 0 rgba(0,0,0,.09);}' +
      '.em-book-pcontent{height:100%;padding:14px 6px 16px 24px;display:flex;flex-direction:column;position:relative;}' +
      '.em-book-phead-row{display:flex;align-items:center;justify-content:flex-end;gap:6px;padding-bottom:7px;margin-bottom:12px;border-bottom:1px solid color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent);}' +
      '.em-book-phead{height:5px;flex:1 1 auto;max-width:58%;margin-right:auto;border-radius:2px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);}' +
      '.em-book-pfolio{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:8.5px;letter-spacing:.02em;color:color-mix(in srgb,var(--dsw-alias-label-secondary) 80%,transparent);font-variant-numeric:tabular-nums;line-height:1;flex:none;}' +
      '.em-book-plines{display:flex;flex-direction:column;gap:10px;padding-right:1px;}' +
      '.em-book-pline{height:3px;border-radius:2px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 11%,transparent);margin-left:auto;}' +
      '.em-book-pline.dim{background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);}' +
      '.em-book-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.28) 0%,rgba(0,0,0,.11) 52%,rgba(0,0,0,.03) 84%,transparent 100%);opacity:0;transition:opacity 420ms cubic-bezier(0.4,0,0.2,1);transition-delay:var(--em-d-rest,0ms);}' +
      '.em-book:hover .em-book-shade,.em-book:has(:focus-visible) .em-book-shade,.em-book:active .em-book-shade{opacity:var(--em-shade-open,0);transition-duration:520ms;transition-timing-function:cubic-bezier(0.22,1,0.36,1);transition-delay:var(--em-d-open,0ms);}' +
      '.em-book-cover{position:absolute;top:0;bottom:2px;left:0;right:var(--em-thick,8px);display:flex;flex-direction:column;cursor:pointer;border:1px solid var(--em-board-line);border-radius:3px 9px 9px 3px;background-color:var(--dsw-alias-bg-base);background-image:linear-gradient(90deg,rgba(0,0,0,.09) 0px,rgba(0,0,0,.03) 5px,rgba(255,255,255,.10) 9px,rgba(0,0,0,.04) 12px,rgba(0,0,0,.15) 13px,rgba(255,255,255,.16) 14.5px,transparent 16px,transparent 78%,rgba(0,0,0,.02) 100%),linear-gradient(145deg,rgba(255,255,255,.07) 0%,transparent 46%,rgba(0,0,0,.035) 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),inset -1px 0 0 rgba(0,0,0,.05),1px 2px 6px rgba(0,0,0,.09);padding:15px 14px 13px 24px;gap:10px;overflow:hidden;}' +
      ".em-book-cover::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(108deg,transparent 0%,rgba(255,255,255,.11) 38%,transparent 68%);opacity:0;transition:opacity 480ms ease;}" +
      '.em-book:hover .em-book-cover,.em-book:has(:focus-visible) .em-book-cover,.em-book:active .em-book-cover{box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset -1px 0 0 rgba(0,0,0,.04),2px 0 0 var(--em-board-edge),3px 0 0 rgba(0,0,0,.09),12px 9px 22px rgba(0,0,0,.14);}' +
      '.em-book:hover .em-book-cover::after,.em-book:has(:focus-visible) .em-book-cover::after,.em-book:active .em-book-cover::after{opacity:.75;}' +
      '.em-book-cover:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}' +
      '.em-book-cover .em-pcard-foot{margin-top:0;}' +
      '.em-book-eyebrow{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;letter-spacing:.16em;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}' +
      '.em-book-title{font-size:23px;line-height:1.28;font-weight:700;color:var(--dsw-alias-label-primary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}' +
      '.em-book-rule{width:28px;height:2px;border-radius:2px;background:var(--dsw-alias-brand-primary);opacity:.55;flex:none;}' +
      '.em-book-purpose{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}' +
      '.em-book-tags{display:flex;flex-wrap:wrap;gap:6px;}' +
      '.em-book-lower{margin-top:auto;display:flex;flex-direction:column;gap:12px;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent);}' +
      '.em-book-contents{display:flex;flex-wrap:wrap;gap:6px;}' +
      '.em-book-status{display:flex;flex-direction:column;gap:6px;}' +
      '.em-book-status-line{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}' +
      '.em-book-missing{color:var(--dsw-alias-state-warn-primary);}' +
      '.em-book-track{width:auto;}' +
      '@media (prefers-reduced-motion:reduce){.em-book:hover .em-book-layer,.em-book:has(:focus-visible) .em-book-layer,.em-book:active .em-book-layer{transform:translateZ(var(--em-z,0px)) rotateY(0deg) translateY(-2px);}.em-book:hover .em-book-shade,.em-book:has(:focus-visible) .em-book-shade,.em-book:active .em-book-shade,.em-book:hover .em-book-cover::after,.em-book:has(:focus-visible) .em-book-cover::after,.em-book:active .em-book-cover::after{opacity:0;}}' +
      /* --- 液态玻璃夹心文件夹（vibedesign.tips/010-liquid-glass 6 层 + SDF 折射 + 着色底壁厚度与顶口切面） --- */
      '.em-gf-defs{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;}' +
      '.em-pgrid.is-glass{grid-template-columns:repeat(auto-fill,minmax(286px,1fr));gap:38px 24px;}' +
      '.em-gfolder{position:relative;width:min(100%,340px);aspect-ratio:16/15;justify-self:center;perspective:1050px;perspective-origin:50% 42%;cursor:pointer;user-select:none;--gf-px:0;--gf-py:0;--gf-gx:22%;--gf-gy:46%;--gf-paper-bg:#ffffff;--gf-paper-back-bg:#f2f4f8;--gf-paper-border:rgba(0,0,0,.08);--gf-paper-ink:#12151d;--gf-paper-sub:rgba(18,21,29,.56);--gf-paper-line:rgba(18,21,29,.12);--gf-lg-filter:blur(2.4px) saturate(185%) brightness(1.06);--gf-ink:rgba(0,0,0,.86);--gf-sub:rgba(60,60,67,.72);--gf-blend:multiply;--gf-wall-filter:brightness(0.64) saturate(1.52) contrast(1.16) blur(1px);--gf-wall-shade:linear-gradient(180deg,rgba(0,0,0,.08) 0%,rgba(0,0,0,.26) 52%,rgba(0,0,0,.44) 100%);--gf-frost-wall:linear-gradient(180deg,#d0d7e2 0%,#aeb8c7 56%,#939fb0 100%);--gf-act-bg:rgba(255,255,255,.84);--gf-act-border:rgba(0,0,0,.09);--gf-act-fg:rgba(0,0,0,.84);--gf-act-hover:#ffffff;}' +
      '.em-root.is-dark .em-gfolder{--gf-paper-bg:#20242e;--gf-paper-back-bg:#171b23;--gf-paper-border:rgba(255,255,255,.09);--gf-paper-ink:#eef1f7;--gf-paper-sub:rgba(238,241,247,.58);--gf-paper-line:rgba(238,241,247,.14);--gf-lg-filter:blur(2.4px) saturate(165%) brightness(0.82);--gf-ink:rgba(255,255,255,.94);--gf-sub:rgba(235,235,245,.66);--gf-blend:plus-lighter;--gf-wall-filter:brightness(0.46) saturate(1.42) contrast(1.22) blur(1px);--gf-wall-shade:linear-gradient(180deg,rgba(0,0,0,.22) 0%,rgba(0,0,0,.48) 54%,rgba(0,0,0,.70) 100%);--gf-frost-wall:linear-gradient(180deg,#2c323f 0%,#1b1f28 58%,#101319 100%);--gf-act-bg:rgba(255,255,255,.16);--gf-act-border:rgba(255,255,255,.20);--gf-act-fg:#f4f6fa;--gf-act-hover:rgba(255,255,255,.26);}' +
      '.em-gfolder:hover,.em-gfolder:has(:focus-visible),.em-gfolder:active{z-index:4;}' +
      '.em-gf-desk-shadow{position:absolute;left:12px;right:12px;top:38px;bottom:-12px;border-radius:28px;background:rgba(15,23,42,.18);filter:blur(18px);transform:translate3d(0,10px,-22px);pointer-events:none;}' +
      '.em-root.is-dark .em-gf-desk-shadow{background:rgba(0,0,0,.64);}' +
      '.em-gf-contact-shadow{position:absolute;left:10px;right:10px;bottom:-10px;height:22px;border-radius:22px;background:rgba(15,23,42,.26);filter:blur(7px);transform:translateZ(-17px);pointer-events:none;}' +
      '.em-root.is-dark .em-gf-contact-shadow{background:rgba(0,0,0,.76);}' +
      '.em-gf-rig{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(calc(var(--gf-py)*-9deg)) rotateY(calc(var(--gf-px)*9deg));transition:transform 360ms cubic-bezier(.22,1,.36,1);}' +
      '.em-gfolder.is-orbiting{cursor:grabbing !important;z-index:8;}' +
      '.em-gfolder.is-orbiting .em-gf-rig{transition:none !important;transform:rotateX(var(--gf-rx,0deg)) rotateY(var(--gf-ry,0deg)) !important;}' +
      '.em-gfolder.is-orbited{z-index:6;}' +
      '.em-gfolder.is-orbited .em-gf-rig{transform:rotateX(var(--gf-rx,0deg)) rotateY(var(--gf-ry,0deg));}' +
      '.em-gf-zslice{position:absolute;inset:0;overflow:hidden;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;pointer-events:none;}' +
      '.em-gf-zslice-art{position:absolute;inset:0;background-size:cover;background-position:center;filter:var(--gf-wall-filter);}' +
      '.em-gf-zslice-shade{position:absolute;inset:0;background:var(--gf-wall-shade);}' +
      '.em-gfolder.is-frost .em-gf-zslice-art{display:none;}' +
      '.em-gfolder.is-frost .em-gf-zslice-shade{background:var(--gf-frost-wall);opacity:.94;}' +
      '.em-gf-back-slice.s1{transform:translateZ(-6px);}' +
      '.em-gf-back-slice.s2{transform:translateZ(-8px);}' +
      '.em-gf-back-slice.s3{transform:translateZ(-10px);}' +
      '.em-gf-back-slice.s4{transform:translateZ(-12px);}' +
      '.em-gf-u-spine{position:absolute;left:22px;right:22px;bottom:0;height:21px;border-radius:10px;overflow:hidden;transform-origin:50% 100%;transform:translateZ(-12px) rotateX(-90deg);pointer-events:none;}' +
      '.em-gf-u-spine-art{position:absolute;inset:0;background-size:cover;background-position:50% 100%;filter:var(--gf-wall-filter);}' +
      '.em-gf-u-spine-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.38) 0%,rgba(0,0,0,.18) 46%,rgba(0,0,0,.38) 100%);}' +
      '.em-gfolder.is-frost .em-gf-u-spine-art{display:none;}' +
      '.em-gfolder.is-frost .em-gf-u-spine-shade{background:var(--gf-frost-wall);opacity:.96;}' +
      '.em-gf-u-spine-crease{position:absolute;left:6%;right:6%;top:50%;height:3px;transform:translateY(-50%);border-radius:999px;background:linear-gradient(90deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.34) 22%,rgba(255,255,255,.46) 50%,rgba(255,255,255,.34) 78%,rgba(255,255,255,0) 100%);filter:blur(1px);pointer-events:none;}' +
      '.em-root.is-dark .em-gf-u-spine-crease{background:linear-gradient(90deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.16) 22%,rgba(255,255,255,.24) 50%,rgba(255,255,255,.16) 78%,rgba(255,255,255,0) 100%);}' +
      '.em-gf-spine-fill{position:absolute;inset:0;overflow:hidden;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;clip-path:inset(calc(100% - 14px) 0 0 0);pointer-events:none;}' +
      '.em-gf-spine-fill.b1{transform:translateZ(-2.5px);}' +
      '.em-gf-spine-fill.b2{transform:translateZ(-0.2px);}' +
      '.em-gfolder.is-frost .em-gf-spine-fill .em-gf-zslice-art{display:none;}' +
      '.em-gfolder.is-frost .em-gf-spine-fill .em-gf-zslice-shade{background:var(--gf-frost-wall);opacity:.94;}' +
      '.em-gf-spine-crease{position:absolute;left:10%;right:10%;bottom:3.5px;height:2.5px;border-radius:999px;background:linear-gradient(90deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.28) 24%,rgba(255,255,255,.38) 50%,rgba(255,255,255,.28) 76%,rgba(255,255,255,0) 100%);filter:blur(.8px);pointer-events:none;}' +
      '.em-root.is-dark .em-gf-spine-crease{background:linear-gradient(90deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.14) 24%,rgba(255,255,255,.20) 50%,rgba(255,255,255,.14) 76%,rgba(255,255,255,0) 100%);}' +
      '.em-gf-shell{position:absolute;inset:0;overflow:hidden;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;background-size:cover;background-position:center;transform:translateZ(-4px);pointer-events:none;}' +
      '.em-gf-art{position:absolute;inset:0;background-size:cover;background-position:center;}' +
      '.em-gf-back-vignette{position:absolute;inset:0;background:radial-gradient(120% 80% at 24% 0%,rgba(255,255,255,.16) 0%,transparent 48%),linear-gradient(180deg,transparent 46%,rgba(0,0,0,.22) 100%);pointer-events:none;}' +
      '.em-gf-shell-rim{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}' +
      '.em-gf-paper-stack{position:absolute;left:16px;right:16px;top:22px;bottom:24px;transform:translateZ(-1.5px);transform-style:preserve-3d;pointer-events:none;}' +
      '.em-gf-paper-back{position:absolute;left:10px;right:0;top:-5px;bottom:8px;border-radius:13px 13px 9px 9px;background:var(--gf-paper-back-bg);box-shadow:inset 0 0 0 .5px var(--gf-paper-border),0 2px 6px rgba(0,0,0,.10);transform:translateZ(-1px) rotate(1.1deg);transform-origin:50% 100%;transition:transform 440ms cubic-bezier(.22,1,.36,1);}' +
      '.em-gfolder:hover .em-gf-paper-back,.em-gfolder:has(:focus-visible) .em-gf-paper-back{transform:rotate(2.6deg) translate3d(2px,-14px,-1px);}' +
      '.em-gf-paper{position:absolute;inset:0;border-radius:13px 13px 9px 9px;background:var(--gf-paper-bg);padding:15px 17px 12px 17px;display:flex;flex-direction:column;gap:7px;overflow:hidden;box-shadow:inset 0 0 0 .5px var(--gf-paper-border),inset 0 -10px 18px -10px rgba(0,0,0,.10),0 3px 10px -2px rgba(0,0,0,.12),0 10px 24px -10px rgba(0,0,0,.16);transform:translateZ(0.5px);transition:transform 440ms cubic-bezier(.22,1,.36,1);}' +
      '.em-gfolder:hover .em-gf-paper,.em-gfolder:has(:focus-visible) .em-gf-paper{transform:translate3d(0,-18px,2px);}' +
      '.em-gf-mouth-ao{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transform-origin:50% 60%;transform:translate3d(0,-1px,0);filter:blur(3.5px);opacity:.88;transition:transform 440ms cubic-bezier(.22,1,.36,1),filter 440ms cubic-bezier(.22,1,.36,1),opacity 440ms cubic-bezier(.22,1,.36,1);will-change:transform,filter,opacity;}' +
      '.em-gfolder:hover .em-gf-mouth-ao,.em-gfolder:has(:focus-visible) .em-gf-mouth-ao{transform:translate3d(calc(var(--gf-px)*-5px),24px,0) scaleY(1.06);filter:blur(11px);opacity:.42;}' +
      '.em-gf-paper-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;}' +
      '.em-gf-paper-title{font-size:13.5px;font-weight:700;letter-spacing:-.01em;line-height:1.3;color:var(--gf-paper-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1;}' +
      '.em-gf-paper-chip{flex:none;max-width:96px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;font-weight:600;padding:2px 7px;border-radius:999px;background:rgba(15,23,42,.055);color:var(--gf-paper-sub);transition:opacity 160ms ease;}' +
      '.em-root.is-dark .em-gf-paper-chip{background:rgba(255,255,255,.08);}' +
      '.em-gfolder:hover .em-gf-paper-chip,.em-gfolder:has(:focus-visible) .em-gf-paper-chip,.em-gfolder:focus-within .em-gf-paper-chip{opacity:0;}' +
      '.em-gf-paper-lines{display:flex;flex-direction:column;gap:6px;margin-top:2px;}' +
      '.em-gf-paper-var{display:flex;align-items:center;gap:7px;min-width:0;}' +
      '.em-gf-vdot{width:5.5px;height:5.5px;border-radius:999px;flex:none;background:var(--dsw-alias-state-success-primary,#22c55e);}' +
      '.em-gf-vdot.miss{background:var(--dsw-alias-state-warn-primary,#f59e0b);}' +
      '.em-gf-vname{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10.5px;line-height:1.2;color:var(--gf-paper-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.em-gf-paper-empty{display:flex;flex-direction:column;gap:7.5px;padding-top:4px;}' +
      '.em-gf-skel-line{height:5px;border-radius:3px;background:var(--gf-paper-line);display:block;}' +
      '.em-gf-cover-btn{position:absolute;top:33px;right:28px;z-index:20;width:25px;height:25px;border-radius:7px;border:1px solid var(--gf-act-border);background:var(--gf-act-bg);color:var(--gf-act-fg);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 2px 8px rgba(0,0,0,.14);opacity:0;pointer-events:auto;transform:translate3d(0,-2px,0);transition:opacity 180ms ease,transform 260ms cubic-bezier(.22,1,.36,1),background 140ms ease;}' +
      '.em-gf-cover-btn:hover{background:var(--gf-act-hover);}' +
      '.em-gfolder:hover .em-gf-cover-btn,.em-gfolder:has(:focus-visible) .em-gf-cover-btn,.em-gfolder:focus-within .em-gf-cover-btn{opacity:1;transform:translate3d(0,-18px,0);}' +
      '@media (hover:none){.em-gf-cover-btn{opacity:1;transform:none;}}' +
      '.em-gf-pocket-wrap{position:absolute;inset:0;z-index:3;border-radius:24px;transform-style:preserve-3d;transform-origin:50% 99%;transform:translateZ(9px) rotateX(0deg);transition:transform 440ms cubic-bezier(.22,1,.36,1);outline:none;pointer-events:none;}' +
      '.em-gfolder:hover .em-gf-pocket-wrap,.em-gfolder:has(:focus-visible) .em-gf-pocket-wrap{transform:translateZ(13px) rotateX(-22deg);}' +
      '.em-gf-pocket-wrap:focus-visible{box-shadow:0 0 0 2px var(--dsw-alias-brand-primary);}' +
      '.em-gf-front-slice.s1{transform:translateZ(-1.9px);}' +
      '.em-gf-front-slice.s2{transform:translateZ(-3.8px);}' +
      '.em-gf-front-slice.s3{transform:translateZ(-5.7px);}' +
      '.em-gf-front-slice.s4{transform:translateZ(-7.6px);}' +
      '.em-gf-slab-wall-gloss{position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,.04) 18%,rgba(255,255,255,.18) 44%,rgba(0,0,0,.10) 72%,rgba(255,255,255,.24) 100%);pointer-events:none;}' +
      '.em-root.is-dark .em-gf-slab-wall-gloss{background:linear-gradient(90deg,rgba(255,255,255,.14) 0%,rgba(255,255,255,.02) 20%,rgba(255,255,255,.11) 46%,rgba(0,0,0,.18) 74%,rgba(255,255,255,.15) 100%);}' +
      '.em-gf-mouth-bevel{position:absolute;left:0;right:0;top:-3.5px;bottom:3.5px;overflow:hidden;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;transform:translateZ(-0.4px);pointer-events:none;opacity:.95;}' +
      '.em-gf-mouth-bevel-art{position:absolute;inset:0;background-size:cover;background-position:center;filter:blur(2px) saturate(150%) brightness(1.18);opacity:.58;}' +
      '.em-gf-mouth-bevel-wash{position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.78) 45%,rgba(255,255,255,.32) 66%,transparent 100%);}' +
      '.em-root.is-dark .em-gf-mouth-bevel-wash{background:linear-gradient(180deg,rgba(255,255,255,.36) 45%,rgba(255,255,255,.14) 66%,transparent 100%);}' +
      '.em-gfolder.is-frost .em-gf-mouth-bevel-art{opacity:.20;}' +
      '.em-gf-glass-clip{position:absolute;inset:0;overflow:hidden;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;transform:translateZ(0px);pointer-events:none;}' +
      '.em-gf-refract-scene{position:absolute;inset:0;filter:var(--gf-lg-filter) url(#em-gf-lg-lens);transform:translateZ(0);overflow:hidden;}' +
      '.em-gf-refract-art{position:absolute;inset:0;background-size:cover;background-position:center;}' +
      '.em-gf-refract-paper{position:absolute;left:16px;right:16px;top:22px;bottom:24px;border-radius:13px 13px 9px 9px;background:var(--gf-paper-bg);padding:15px 17px 12px 17px;display:flex;flex-direction:column;gap:7px;overflow:hidden;-webkit-mask-image:linear-gradient(180deg,#000 0%,#000 54%,rgba(0,0,0,.55) 74%,rgba(0,0,0,.06) 94%,transparent 100%);mask-image:linear-gradient(180deg,#000 0%,#000 54%,rgba(0,0,0,.55) 74%,rgba(0,0,0,.06) 94%,transparent 100%);transition:transform 440ms cubic-bezier(.22,1,.36,1);}' +
      '.em-gfolder:hover .em-gf-refract-paper,.em-gfolder:has(:focus-visible) .em-gf-refract-paper{transform:translate3d(0,-18px,0);}' +
      '.em-gf-lg-tint{position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.10) 45%,rgba(255,255,255,.26) 57%,rgba(255,255,255,.52) 76%,rgba(255,255,255,.54) 90%,rgba(255,255,255,.26) 100%);transition:filter 260ms ease;}' +
      '.em-root.is-dark .em-gf-lg-tint{background:linear-gradient(180deg,rgba(20,20,24,.18) 45%,rgba(20,20,24,.32) 58%,rgba(20,20,24,.48) 78%,rgba(20,20,24,.52) 91%,rgba(20,20,24,.34) 100%);}' +
      '.em-gfolder:hover .em-gf-lg-tint{filter:brightness(1.06);}' +
      '.em-gf-lg-inner{position:absolute;inset:0;background:radial-gradient(62% 52% at var(--gf-gx) var(--gf-gy),rgba(255,255,255,.32) 0%,rgba(255,255,255,0) 56%),linear-gradient(90deg,rgba(0,0,0,.09) 0%,transparent 5%,transparent 95%,rgba(0,0,0,.10) 100%),linear-gradient(180deg,rgba(255,255,255,.20) 46%,transparent 60%,transparent 89%,rgba(0,0,0,.14) 96%,rgba(0,0,0,.26) 100%);pointer-events:none;}' +
      '.em-root.is-dark .em-gf-lg-inner{background:radial-gradient(62% 52% at var(--gf-gx) var(--gf-gy),rgba(255,255,255,.12) 0%,rgba(255,255,255,0) 56%),linear-gradient(90deg,rgba(0,0,0,.26) 0%,transparent 5%,transparent 95%,rgba(0,0,0,.28) 100%),linear-gradient(180deg,rgba(255,255,255,.08) 46%,transparent 60%,transparent 89%,rgba(0,0,0,.30) 96%,rgba(0,0,0,.46) 100%);}' +
      '.em-gf-rim-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}' +
      '.em-gf-front{position:absolute;left:22px;right:16px;bottom:22px;display:flex;align-items:flex-end;justify-content:space-between;gap:10px;transform:translateZ(0.6px);pointer-events:none;}' +
      '.em-gf-front-meta{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto;}' +
      '.em-gf-title{font-size:18px;line-height:1.22;font-weight:700;letter-spacing:-.015em;color:var(--gf-ink);mix-blend-mode:var(--gf-blend);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}' +
      '.em-gf-sub{font-size:11.5px;line-height:1.3;color:var(--gf-sub);mix-blend-mode:var(--gf-blend);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '@media (prefers-reduced-transparency:reduce){.em-gf-refract-scene{filter:none;}.em-gf-lg-tint{background:var(--gf-paper-bg) !important;opacity:.96;}}' +
      '.em-gf-missing{color:var(--dsw-alias-state-warn-primary);font-weight:600;}' +
      '.em-gf-ok{opacity:.82;}' +
      '.em-gf-actions{display:inline-flex;align-items:center;gap:4px;flex:none;pointer-events:auto;opacity:0;transform:translate3d(0,4px,0);transition:opacity 200ms ease,transform 240ms cubic-bezier(.22,1,.36,1);}' +
      '.em-gfolder:hover .em-gf-actions,.em-gfolder:has(:focus-visible) .em-gf-actions,.em-gfolder:focus-within .em-gf-actions{opacity:1;transform:translate3d(0,0,0);}' +
      '@media (hover:none){.em-gf-actions{opacity:1;transform:none;}}' +
      '.em-gf-act{width:26px;height:26px;border-radius:7px;border:1px solid var(--gf-act-border);background:var(--gf-act-bg);color:var(--gf-act-fg);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;transition:background 140ms ease,transform 140ms ease,border-color 140ms ease;}' +
      '.em-gf-act:hover{background:var(--gf-act-hover);transform:translateY(-1px);}' +
      '.em-gf-act.primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:#fff;}' +
      '.em-gf-act.primary:hover{filter:brightness(1.06);background:var(--dsw-alias-brand-primary);}' +
      '.em-gf-act:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}' +
      '.em-gfolder.em-book-landing{opacity:0 !important;}' +
      '.em-saved-pill{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:var(--dsw-alias-state-success-primary,#16a34a);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 12%,transparent);padding:3px 8px;border-radius:999px;white-space:nowrap;}' +
      '.em-cover-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;}' +
      '.em-cover-swbtn{display:flex;flex-direction:column;gap:5px;padding:6px;border-radius:11px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);cursor:pointer;text-align:start;transition:border-color .15s ease-out,background .15s ease-out,transform .15s ease-out;}' +
      '.em-cover-swbtn:hover{background:var(--dsw-alias-bg-layer-2);transform:translateY(-1px);}' +
      '.em-cover-swbtn.on{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent);}' +
      '.em-cover-swchip{position:relative;display:block;width:100%;height:34px;border-radius:7px;overflow:hidden;border:1px solid rgba(128,128,128,.16);}' +
      '.em-cover-swchip::after{content:"";position:absolute;left:0;right:0;bottom:0;height:52%;background:linear-gradient(180deg,rgba(255,255,255,.32),rgba(255,255,255,.62));border-top:1.5px solid rgba(255,255,255,.88);box-shadow:0 -1px 3px rgba(15,23,42,.10);}' +
      '.em-root.is-dark .em-cover-swchip::after{background:linear-gradient(180deg,rgba(30,34,44,.28),rgba(18,22,30,.64));border-top:1.5px solid rgba(255,255,255,.34);box-shadow:0 -1px 4px rgba(0,0,0,.40);}' +
      '.em-cover-swname{font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 2px;}' +
      '.em-cover-picker-stage{display:flex;justify-content:center;align-items:center;padding:18px 12px 30px;flex:none;contain:layout style;}' +
      '.em-cover-picker-stage .em-gfolder{width:min(100%,308px);flex:none;}' +
      '.em-cover-upload-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}' +
      '.em-cover-preview-box{width:46px;height:36px;border-radius:8px;overflow:hidden;border:1px solid var(--dsw-alias-border-l2);flex:none;background-size:cover;background-position:center;}' +
      '@media (prefers-reduced-motion:reduce){.em-gf-rig,.em-gfolder:hover .em-gf-paper,.em-gfolder:has(:focus-visible) .em-gf-paper,.em-gfolder:hover .em-gf-paper-back,.em-gfolder:has(:focus-visible) .em-gf-paper-back,.em-gfolder:hover .em-gf-pocket-wrap,.em-gfolder:has(:focus-visible) .em-gf-pocket-wrap,.em-gfolder:hover .em-gf-refract-paper,.em-gfolder:has(:focus-visible) .em-gf-refract-paper,.em-gfolder:hover .em-gf-mouth-ao,.em-gfolder:has(:focus-visible) .em-gf-mouth-ao{transform:none;}}' +
      '.em-kcol{flex:0 0 264px;max-width:264px;border-radius:12px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;overflow:hidden;}' +
      '.em-kcol-head{display:flex;align-items:baseline;gap:6px;padding:8px 12px;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-kcol-name{font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.em-kcol-count{color:var(--dsw-alias-label-secondary);font-size:12px;margin-inline-start:auto;font-variant-numeric:tabular-nums;}' +
      '.em-kcol-actions{display:flex;gap:2px;align-items:center;flex:none;}' +
      '.em-kcol-body{display:flex;flex-direction:column;gap:8px;padding:8px;}' +
      '.em-kcol-empty{color:var(--dsw-alias-label-secondary);font-size:12px;padding:14px;text-align:center;}' +
      '.em-kcard{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);padding:8px 10px;cursor:pointer;}' +
      '.em-kcard:hover{background:var(--dsw-alias-bg-layer-2);}' +
      '.em-kcard-top{display:flex;align-items:center;gap:6px;}' +
      '.em-kcard-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;}' +
      '.em-kcard-note{margin-top:6px;font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.em-icon-btn{display:inline-flex;align-items:center;justify-content:center;border:0;background:transparent;color:var(--dsw-alias-label-secondary);padding:4px;min-width:26px;min-height:26px;border-radius:6px;cursor:pointer;line-height:0;transition:background .15s ease-out,color .15s ease-out;}' +
      '.em-icon-btn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}' +
      '.em-icon-btn.danger:hover{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);}' +
      '.em-batch{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 16px;border-block-start:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);}' +
      '.em-actionbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);}' +
      '.em-empty{padding:36px 16px;min-height:160px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;color:var(--dsw-alias-label-secondary);}' +
      '.em-empty b{color:var(--dsw-alias-label-primary);display:block;}' +
      /* --- EmptyState（page / card / row / menu）+ Kubai Icons duotone + 线框令牌 --- */
      '.em-root{--em-empty-accent:#7a869d;--em-wf-surface:var(--dsw-alias-bg-base);--em-wf-line:var(--dsw-alias-border-l2);--em-wf-slot:color-mix(in srgb,var(--dsw-alias-label-secondary) 14%,var(--dsw-alias-bg-base));--em-wf-bar:color-mix(in srgb,var(--dsw-alias-label-secondary) 28%,var(--dsw-alias-bg-base));--em-wf-title:color-mix(in srgb,var(--dsw-alias-label-secondary) 52%,var(--dsw-alias-bg-base));--em-wf-neutral:var(--dsw-alias-label-secondary);--em-wf-accent:var(--em-empty-accent);}' +
      '.em-root.is-dark{--em-empty-accent:#9aa4b8;}' +
      '.em-es{box-sizing:border-box;color:var(--dsw-alias-label-secondary);animation:em-es-in var(--em-list-dur,240ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1)) both;}' +
      '@keyframes em-es-in{0%{opacity:0;transform:translate3d(0,var(--em-list-offset,8px),0)}50%{opacity:1}100%{opacity:1;transform:translate3d(0,0,0)}}' +
      '.em-es-page{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px;padding:clamp(24px,8vh,64px) 20px clamp(40px,14vh,104px);min-height:220px;}' +
      '.em-es-page.is-compact{padding:24px 16px 34px;min-height:176px;}' +
      '.em-es-details-wrap{width:100%;max-width:min(440px,100%);}' +
      '.em-es-details-wrap>div{display:flex;justify-content:center;}' +
      '.em-es-pic{display:inline-flex;align-items:center;justify-content:center;margin-bottom:6px;color:var(--em-empty-accent);}' +
      '.em-es-pic.is-neutral{color:var(--dsw-alias-label-secondary);}' +
      '.em-es-wf{display:block;flex:none;}' +
      '.em-es-title{font-size:14px;font-weight:600;line-height:1.4;color:var(--dsw-alias-label-primary);max-width:400px;overflow-wrap:anywhere;}' +
      '.em-es-desc{font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);max-width:400px;overflow-wrap:anywhere;}' +
      '.em-es-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;margin-top:8px;}' +
      '.em-es-details{margin:10px 0 0;padding:8px 10px;border-radius:8px;max-width:min(440px,100%);width:100%;box-sizing:border-box;text-align:start;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:1.45;white-space:pre-wrap;word-break:break-word;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);}' +
      '.em-es-card{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 60%,transparent);}' +
      '.em-es-tile{width:40px;height:40px;border-radius:10px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--em-empty-accent) 12%,var(--dsw-alias-bg-base));color:var(--em-empty-accent);}' +
      '.em-es-tile.is-neutral{background:color-mix(in srgb,var(--dsw-alias-label-secondary) 11%,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-secondary);}' +
      '.em-es-card-title{font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-primary);min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.em-es-card-btn{margin-inline-start:auto;flex:none;}' +
      '.em-es-row{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:36px;padding:6px 12px;font-size:12px;color:var(--dsw-alias-label-secondary);}' +
      '.em-es-row-title{min-width:0;overflow:hidden;text-overflow:ellipsis;}' +
      '.em-es-inline-btn{flex:none;padding:3px 8px;font-size:12px;}' +
      '.em-es-menu{padding:6px 10px;font-size:12px;color:var(--dsw-alias-label-secondary);}' +
      '.em-kbi{display:block;flex:none;--kd-b:color-mix(in srgb,currentColor 38%,var(--dsw-alias-bg-base));}' +
      '.em-kbi [data-l]{transition:transform 260ms cubic-bezier(.32,.72,0,1);transform-box:fill-box;transform-origin:center;}' +
      '.em-kbi-layers:hover [data-l="0"]{transform:translateY(-1px);}.em-kbi-layers:hover [data-l="1"]{transform:translateY(-0.5px);}' +
      '.em-kbi-folder:hover [data-l="0"]{transform:translateY(-1px);}' +
      '.em-kbi-tag:hover [data-l="all"]{transform-origin:34% 50%;transform:rotate(6deg);}' +
      '.em-kbi-bell:hover [data-l="all"]{transform-origin:50% 12%;transform:rotate(7deg);}' +
      '.em-kbi-history:hover [data-l="0"],.em-kbi-history:hover [data-l="1"]{transform:rotate(-20deg);}.em-kbi-history:hover [data-l="2"]{transform:rotate(-45deg);}' +
      '.em-kbi-triangle-alert:hover [data-l="1"],.em-kbi-triangle-alert:hover [data-l="2"]{transform-origin:50% 78%;transform:rotate(-8deg);}' +
      '.em-kbi-lock:hover [data-l="0"]{transform:translateY(-0.8px) rotate(8deg);transform-origin:70% 42%;}' +
      '.em-kbi-wifi-off:hover [data-l="4"]{opacity:.65;transition:opacity 180ms ease-out;}' +
      '.em-kbi-circle-check:hover [data-l="1"]{transform:scale(1.08);}' +
      '.em-kbi-info:hover [data-l="1"],.em-kbi-info:hover [data-l="2"]{transform:translateY(-0.6px);}' +
      '.em-dialog.em-dlg-wave .em-es-tile{background:rgba(255,255,255,.08);color:rgba(238,240,248,.78);}' +
      '.em-dialog.em-dlg-wave.is-light .em-es-tile{background:rgba(20,20,40,.06);color:#5c667a;}' +
      '.em-dialog.em-dlg-wave .em-es-title{color:inherit;}' +
      '.em-dialog.em-dlg-wave .em-es-desc{color:rgba(238,240,248,.68);}' +
      '.em-dialog.em-dlg-wave.is-light .em-es-desc{color:rgba(23,22,37,.64);}' +
      '.em-holo-card .em-es-card{background:rgba(255,255,255,.12);}' +
      '.em-holo-wrap[data-finish="pearl"] .em-es-card,.em-holo-wrap[data-finish="chrome"] .em-es-card{background:rgba(255,255,255,.52);}' +
      '.em-holo-card .em-es-card-title{color:inherit;}' +
      '.em-holo-card .em-es-tile{background:rgba(255,255,255,.18);color:inherit;}' +
      '.em-wave-card .em-es-card{background:rgba(255,255,255,.05);}' +
      '.em-wave-card.is-light .em-es-card{background:rgba(20,20,40,.04);}' +
      '.em-wave-card .em-es-card-title{color:inherit;}' +
      '.em-wave-card .em-es-tile{background:rgba(255,255,255,.1);color:inherit;}' +
      '.em-wave-card.is-light .em-es-tile{background:rgba(20,20,40,.06);color:#5c667a;}' +
      '.em-select,.em-input,.em-textarea{width:100%;box-sizing:border-box;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;color:var(--dsw-alias-label-primary);padding:6px 9px;font-size:13px;outline:none;transition:border-color .15s ease-out;}' +
      '.em-select:focus-visible,.em-input:focus-visible,.em-textarea:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 25%,transparent);}' +
      '.em-textarea{resize:vertical;min-height:52px;font-family:inherit;scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--dsw-alias-label-secondary) 55%,transparent) transparent;}' +
      '.em-input.mono,.em-textarea.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;}' +
      '.em-overlay{position:fixed;inset:0;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;padding:24px 16px;box-sizing:border-box;z-index:9999;}' +
      '.em-dialog{width:min(620px,100%);max-height:calc(100vh - 48px);display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.35);}' +
      '.em-dialog.wide{width:min(900px,100%);}' +
      '.em-dialog-head{flex:none;display:flex;align-items:center;gap:8px;padding:12px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);font-weight:600;font-size:14px;}' +
      '.em-dialog-head .em-icon-btn{margin-inline-start:auto;}' +
      '.em-dialog-body{flex:1 1 auto;min-height:0;overflow:auto;overflow-anchor:auto;padding:16px;display:flex;flex-direction:column;gap:18px;}' +
      '.em-dialog-foot{flex:none;display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:12px 16px;border-block-start:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-overlay);}' +
      '.em-field{display:flex;flex-direction:column;gap:5px;min-width:0;}' +
      '.em-field>span{font-size:12px;color:var(--dsw-alias-label-secondary);}' +
      '.em-hint{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.4;}' +
      '.em-warn{font-size:12px;color:var(--dsw-alias-state-warn-primary);}' +
      '.em-name.copyable{cursor:pointer;}' +
      '.em-note{font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px;flex:0 1 auto;min-width:0;}' +
      '.em-val-copy{position:relative;cursor:pointer;}' +
      '.em-val-copyicon{display:inline-flex;align-items:center;margin-inline-start:6px;opacity:0;transition:opacity .12s;color:var(--dsw-alias-label-secondary);}' +
      '.em-row:hover .em-val-copyicon,.em-val-copy:hover .em-val-copyicon{opacity:1;}' +
      '.em-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}' +
      '.em-preview-box{min-height:48px;max-height:112px;overflow:auto;padding:8px 10px;padding-inline-end:16px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);}' +
      '.em-chip{font-size:12px;padding:3px 9px;border-radius:999px;border:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);cursor:pointer;}' +
      '.em-chip.on{background:var(--dsw-alias-brand-primary);color:#fff;}' +
      '.em-inline{display:flex;gap:6px;align-items:center;}' +
      '.em-sr-only{position:fixed;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;pointer-events:none;}' +
      '.em-field-err{font-size:11.5px;color:var(--dsw-alias-state-error-primary);line-height:1.35;margin-top:2px;}' +
      '.em-input.invalid,.em-textarea.invalid{border-color:var(--dsw-alias-state-error-primary);}' +
      /* --- 通知中心（铃铛 + 右上角 344px 卡片叠层） --- */
      '.em-bell-wrap{position:relative;display:inline-flex;}' +
      '.em-bell-badge{position:absolute;top:-3px;inset-inline-end:-3px;min-width:18px;height:15px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:var(--dsw-alias-state-error-primary);color:#fff;font-size:9.5px;font-weight:700;line-height:15px;text-align:center;font-variant-numeric:tabular-nums;pointer-events:none;box-shadow:0 0 0 2px var(--dsw-alias-bg-base);}' +
      '.em-inbox-pop{position:absolute;top:calc(100% + 8px);inset-inline-end:0;z-index:9200;width:min(352px,calc(100vw - 24px));max-height:min(440px,70vh);display:flex;flex-direction:column;border-radius:18px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);box-shadow:0 18px 46px rgba(17,24,39,.18),0 4px 12px rgba(17,24,39,.08);overflow:hidden;transform-origin:top right;opacity:0;transform:translate3d(0,calc(-1 * var(--em-menu-offset,6px)),0) scale(0.96,var(--em-menu-squash,0.86));transition:opacity var(--em-menu-close-dur,145ms) ease-in,transform var(--em-menu-close-dur,145ms) var(--em-ease-exit,cubic-bezier(0.4,0,1,1));}' +
      '[dir="rtl"] .em-inbox-pop{transform-origin:top left;}' +
      '.em-inbox-pop.open{opacity:1;transform:translate3d(0,0,0) scale(1,1);transition:opacity var(--em-menu-op-dur,170ms) ease,transform var(--em-menu-dur,360ms) var(--em-menu-curve,cubic-bezier(0.2,1.45,0.35,1));}' +
      '.em-inbox-pop .em-inbox-item{opacity:0;transform:translate3d(0,4px,0);transition:opacity 100ms ease-in,transform 100ms ease-in;}' +
      '.em-inbox-pop.open .em-inbox-item{opacity:1;transform:translate3d(0,0,0);transition:opacity var(--em-menu-op-dur,170ms) ease,transform var(--em-menu-dur,360ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1));transition-delay:calc(var(--em-menu-lead,25ms) + min(var(--em-i,0),8) * var(--em-menu-stagger,24ms));}' +
      '.em-inbox-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-block-end:1px solid var(--dsw-alias-border-l1);font-size:13px;font-weight:650;}' +
      '.em-inbox-list{flex:1 1 auto;min-height:0;overflow:auto;scrollbar-gutter:stable;padding:8px;display:flex;flex-direction:column;gap:6px;}' +
      '.em-inbox-item{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:12px;background:var(--dsw-alias-bg-layer-1);font-size:12px;}' +
      '.em-inbox-item.warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,var(--dsw-alias-bg-layer-1));}' +
      '.em-inbox-item-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;}' +
      '.em-inbox-item-title{font-weight:600;color:var(--dsw-alias-label-primary);}' +
      '.em-inbox-item-time{font-size:11px;color:var(--dsw-alias-label-secondary);flex:none;}' +
      '.em-inbox-item-body{color:var(--dsw-alias-label-secondary);line-height:1.45;}' +
      '.em-inbox-item-acts{display:flex;justify-content:flex-end;gap:6px;margin-top:4px;}' +
      '.em-inbox-empty{padding:28px 16px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12.5px;}' +
      '.em-notif-host{position:fixed;inset:auto;top:var(--em-notif-top,76px);inset-inline-end:16px;margin:0;padding:0;border:0;background:transparent;overflow:visible;width:min(344px,calc(100vw - 24px));z-index:9600;pointer-events:none;}' +
      '.em-notif-host:popover-open{display:block;}' +
      '.em-notif-stack{position:relative;width:100%;pointer-events:auto;display:flex;flex-direction:column;gap:8px;}' +
      '.em-notif-stack.collapsed{display:block;min-height:var(--em-stack-h,104px);}' +
      '.em-notif-card{position:relative;width:100%;box-sizing:border-box;border-radius:24px;padding:12px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);box-shadow:0 4px 12px rgba(17,24,39,.06);color:var(--dsw-alias-label-primary);transform-origin:top center;transition:transform var(--em-toast-dur,460ms) var(--em-toast-ease,cubic-bezier(0.22,1,0.36,1)),opacity var(--em-toast-op-dur,160ms) ease-out,box-shadow 320ms ease-out,max-height var(--em-toast-dur,460ms) var(--em-toast-ease,cubic-bezier(0.22,1,0.36,1));animation:em-notif-arrive var(--em-toast-dur,460ms) var(--em-toast-ease,cubic-bezier(0.22,1,0.36,1)) both;pointer-events:auto;}' +
      '.em-notif-stack.collapsed .em-notif-card{position:absolute;inset-inline:0;top:0;overflow:hidden;}' +
      '.em-notif-stack.collapsed .em-notif-card[data-idx="0"]{z-index:3;transform:translate3d(0,0,0) scale(1);opacity:1;box-shadow:0 18px 40px rgba(17,24,39,.14),0 4px 12px rgba(17,24,39,.07);}' +
      '.em-notif-stack.collapsed .em-notif-card[data-idx="1"]{z-index:2;max-height:var(--em-front-h,88px);transform:translate3d(0,12px,0) scale(.95);opacity:.96;}' +
      '.em-notif-stack.collapsed .em-notif-card[data-idx="2"]{z-index:1;max-height:var(--em-front-h,88px);transform:translate3d(0,24px,0) scale(.90);opacity:.90;}' +
      '.em-notif-stack.collapsed .em-notif-card[data-idx="1"] .em-notif-inner,.em-notif-stack.collapsed .em-notif-card[data-idx="2"] .em-notif-inner{opacity:.28;transition:opacity 200ms ease-out;}' +
      '.em-notif-stack.expanded .em-notif-card{position:relative;transform:translate3d(0,0,0) scale(1);opacity:1;max-height:240px;box-shadow:0 3px 10px rgba(17,24,39,.06);}' +
      '.em-notif-card.closing{opacity:0 !important;transform:translate3d(16px,0,0) scale(.96) !important;pointer-events:none;transition:transform var(--em-toast-out,150ms) var(--em-ease-exit,cubic-bezier(0.4,0,1,1)),opacity var(--em-toast-out,150ms) var(--em-ease-exit,cubic-bezier(0.4,0,1,1)) !important;}' +
      '.em-notif-card.is-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 42%,var(--dsw-alias-border-l2));}' +
      '.em-notif-close{position:absolute;top:-7px;inset-inline-start:-7px;width:24px;height:24px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;opacity:0;transform:scale(.9);box-shadow:0 2px 8px rgba(17,24,39,.14);transition:opacity 160ms ease-out,transform 180ms cubic-bezier(.32,.72,0,1),color 120ms ease-out;}' +
      '.em-notif-card:hover .em-notif-close,.em-notif-card:focus-within .em-notif-close,.em-notif-close:focus-visible{opacity:1;transform:scale(1);}' +
      '.em-notif-close:hover{color:var(--dsw-alias-label-primary);}' +
      '.em-notif-inner{display:flex;gap:10px;align-items:flex-start;min-width:0;transition:opacity 200ms ease-out;}' +
      '.em-notif-avatar{width:32px;height:32px;border-radius:10px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,transparent);color:var(--dsw-alias-brand-primary);--kd-b:color-mix(in srgb,currentColor 32%,transparent);}' +
      '.em-notif-card.is-warn .em-notif-avatar{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 14%,transparent);color:var(--dsw-alias-state-warn-primary);}' +
      '.em-notif-content{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px;}' +
      '.em-notif-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;}' +
      '.em-notif-title{font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.em-notif-time{font-size:11.5px;color:var(--dsw-alias-label-secondary);flex:none;font-variant-numeric:tabular-nums;}' +
      '.em-notif-body{font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}' +
      '.em-notif-acts{display:flex;justify-content:flex-end;gap:6px;margin-top:8px;}' +
      '.em-notif-btn{height:32px;padding:0 12px;border-radius:12px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12.5px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background 140ms ease-out;}' +
      '.em-notif-btn:hover{background:var(--dsw-alias-bg-layer-2);}' +
      '.em-notif-btn.primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:#fff;}' +
      '.em-notif-btn.primary:hover{opacity:.92;background:var(--dsw-alias-brand-primary);}' +
      '.em-notif-clear{align-self:flex-end;margin-top:2px;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;padding:4px 10px;border-radius:8px;cursor:pointer;transition:color 140ms ease-out,background 140ms ease-out;}' +
      '.em-notif-clear:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);}' +
      /* --- Toast（顶部居中 40px 同心圆角 16/8/10 + 流光 sheen + 进度→结果原地切换） --- */
      '.em-toast-host{position:fixed;inset:auto;top:var(--em-toast-top,76px);left:50%;transform:translateX(-50%);margin:0;padding:0;border:0;background:transparent;overflow:visible;z-index:10100;pointer-events:none;max-width:calc(100vw - 24px);}' +
      '.em-toast-host:popover-open{display:flex;justify-content:center;}' +
      '.em-toast{position:relative;display:inline-flex;align-items:center;gap:8px;min-height:40px;max-width:min(520px,calc(100vw - 24px));padding:6px 6px 6px 8px;box-sizing:border-box;border-radius:16px;background:linear-gradient(180deg,#ffffff,#f7f9fc);border:1px solid rgba(214,219,227,.95);box-shadow:0 16px 36px rgba(17,24,39,.08),0 3px 10px rgba(17,24,39,.05);color:#171822;font-size:14px;line-height:20px;overflow:hidden;pointer-events:auto;transition:width 320ms var(--em-ease,cubic-bezier(0.22,1,0.36,1)),opacity var(--em-toast-out,150ms) var(--em-ease-exit,cubic-bezier(0.4,0,1,1)),transform var(--em-toast-out,150ms) var(--em-ease-exit,cubic-bezier(0.4,0,1,1));}' +
      '.em-toast.is-dark{background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-alias-bg-overlay) 96%,#ffffff),var(--dsw-alias-bg-overlay));border-color:rgba(255,255,255,.12);box-shadow:0 18px 42px rgba(0,0,0,.42),0 3px 10px rgba(0,0,0,.28);color:var(--dsw-alias-label-primary);}' +
      '.em-toast.no-actions{padding-inline-end:14px;}' +
      '.em-toast.closing{opacity:0;transform:translate3d(0,calc(-1 * var(--em-toast-offset,12px) * 0.6),0) scale(.96);pointer-events:none;}' +
      '.em-toast.sheen::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 20%,rgba(255,255,255,.55) 50%,transparent 80%);transform:translateX(-110%);animation:em-toast-sheen 900ms ease-out both;}' +
      '.em-toast.is-dark.sheen::after{background:linear-gradient(105deg,transparent 20%,rgba(255,255,255,.16) 50%,transparent 80%);}' +
      '.em-toast-icon{width:24px;height:24px;border-radius:8px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,transparent);color:var(--dsw-alias-brand-primary);position:relative;--kd-b:color-mix(in srgb,currentColor 30%,transparent);}' +
      '.em-toast-icon.error{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent);color:var(--dsw-alias-state-error-primary);}' +
      '.em-toast-icon.warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 15%,transparent);color:var(--dsw-alias-state-warn-primary);}' +
      '.em-toast-icon.done{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent);color:var(--dsw-alias-state-success-primary);}' +
      '.em-toast-icon.swap-in{animation:em-toast-icon-in 360ms cubic-bezier(.32,.72,0,1) both;}' +
      '.em-toast-line{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:100%;transition:opacity 180ms ease-out,transform 180ms ease-out,filter 180ms ease-out;}' +
      '.em-toast-line.swap-out{opacity:0;transform:translate3d(0,-5px,0);filter:blur(4px);}' +
      '.em-toast-line.swap-in{animation:em-toast-line-in 300ms cubic-bezier(.32,.72,0,1) 100ms both;}' +
      '.em-toast-msg{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:340px;font-size:13.5px;line-height:20px;font-weight:500;}' +
      '.em-toast-act{height:28px;padding:0 10px;border-radius:10px;border:0;background:transparent;color:var(--dsw-alias-brand-primary);font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background 140ms ease-out;}' +
      '.em-toast-act:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,transparent);}' +
      '.em-toast-close{width:28px;height:28px;border-radius:10px;border:0;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;flex:none;transition:background 140ms ease-out,color 140ms ease-out;}' +
      '.em-toast-close:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);color:var(--dsw-alias-label-primary);}' +
      '.em-toast-ring{position:relative;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;}' +
      '.em-toast-ring svg{position:absolute;inset:0;width:24px;height:24px;transform:rotate(-90deg);}' +
      '.em-toast-ring span{font-size:10px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;color:var(--dsw-alias-brand-primary);}' +
      '.em-toast-spinner{width:16px;height:16px;border-radius:50%;border:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 24%,transparent);border-top-color:var(--dsw-alias-brand-primary);animation:em-spin .85s linear infinite;}' +
      '.em-list-line{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:12px;padding:8px 0;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-list-line:last-child{border-block-end:0;}' +
      '.em-backup-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:8px 0;border-block-end:1px solid var(--dsw-alias-border-l1);font-size:12px;}' +
      '.em-backup-row:last-child{border-block-end:0;}' +
      '.em-backup-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline;min-width:0;}' +
      '.em-backup-name{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:600;color:var(--dsw-alias-label-primary);}' +
      '.em-backup-ts{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);text-align:end;white-space:nowrap;}' +
      '.em-dry-box{padding:10px 12px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:6px;font-size:12px;}' +
      '.em-dry-row{display:grid;grid-template-columns:minmax(60px,1fr) repeat(3,minmax(42px,auto));gap:10px;align-items:baseline;font-variant-numeric:tabular-nums;}' +
      '.em-dry-row span:not(:first-child){text-align:end;}' +
      '.em-sa{position:relative;min-height:0;min-width:0;}' +
      '.em-sa.fill{display:flex;flex-direction:column;flex:1 1 auto;}' +
      '.em-sa-scroll{scrollbar-width:none;}' +
      '.em-sa-scroll::-webkit-scrollbar{display:none;width:0;height:0;}' +
      '.em-sb{position:absolute;top:0;right:0;bottom:0;width:16px;opacity:0;pointer-events:none;transition:opacity .2s ease-out;z-index:30;}' +
      '.em-sb.has{pointer-events:auto;}' +
      '.em-sb-h{top:auto;left:0;width:auto;height:16px;}' +
      '.em-sb-track{position:absolute;top:3px;right:4px;bottom:3px;width:8px;border-radius:999px;opacity:0;transition:opacity .15s ease-out,background-color .15s ease-out;}' +
      '.em-sb-h .em-sb-track{top:auto;left:3px;right:3px;bottom:4px;width:auto;height:8px;}' +
      '.em-sb-thumb{position:absolute;top:3px;right:6px;width:4px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 40%,transparent);cursor:pointer;touch-action:none;transition:width .15s ease-out,right .15s ease-out,height .15s ease-out,bottom .15s ease-out,background-color .15s ease-out;}' +
      '.em-sb-h .em-sb-thumb{top:auto;left:3px;bottom:6px;width:auto;height:4px;}' +
      '.em-sb.overlay .em-sb-thumb{background:color-mix(in srgb,var(--dsw-alias-label-primary) 30%,transparent);}' +
      '.em-sb:hover .em-sb-track,.em-sb.drag .em-sb-track{opacity:1;background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);}' +
      '.em-sb:hover .em-sb-thumb{width:8px;right:4px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 50%,transparent);}' +
      '.em-sb-h:hover .em-sb-thumb{width:auto;height:8px;bottom:4px;}' +
      '.em-sb.drag .em-sb-thumb{width:8px;right:4px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 60%,transparent);}' +
      '.em-sb-h.drag .em-sb-thumb{width:auto;height:8px;bottom:4px;}' +
      '@media (forced-colors:active){.em-sa-scroll{scrollbar-width:auto !important;}.em-sa-scroll::-webkit-scrollbar{display:block;width:auto;height:auto;}.em-sb{display:none !important;}}' +
      '.em-toolbar-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}' +
      '.em-toolbar-head{display:flex;flex-direction:column;gap:2px;min-width:0;margin-inline-end:auto;}' +
      '.em-toolbar-row .em-search{flex:1 1 200px;min-width:160px;}' +
      '.em-toolbar-row2{justify-content:space-between;gap:8px;min-height:30px;}' +
      '.em-toolbar-end{display:flex;align-items:center;gap:6px;margin-inline-start:auto;flex:none;}' +
      '.em-toolbar-more{position:relative;display:inline-flex;}' +
      '.em-overflow-menu{position:absolute;top:calc(100% + 6px);inset-inline-end:0;z-index:9000;min-width:184px;display:flex;flex-direction:column;padding:4px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.28);transform-origin:top right;opacity:0;transform:translate3d(0,calc(-1 * var(--em-menu-offset,6px)),0) scale(0.96,var(--em-menu-squash,0.86));transition:opacity var(--em-menu-close-dur,145ms) ease-in,transform var(--em-menu-close-dur,145ms) var(--em-ease-exit,cubic-bezier(0.4,0,1,1));}' +
      '.em-overflow-menu.flip-y{top:auto;bottom:calc(100% + 6px);transform-origin:bottom right;transform:translate3d(0,var(--em-menu-offset,6px),0) scale(0.96,var(--em-menu-squash,0.86));}' +
      '[dir="rtl"] .em-overflow-menu{transform-origin:top left;}' +
      '[dir="rtl"] .em-overflow-menu.flip-y{transform-origin:bottom left;}' +
      '.em-overflow-menu.flip-x{inset-inline-end:auto;inset-inline-start:0;transform-origin:top left;}' +
      '.em-overflow-menu.flip-x.flip-y{transform-origin:bottom left;}' +
      '.em-overflow-menu.open{opacity:1;transform:translate3d(0,0,0) scale(1,1);transition:opacity var(--em-menu-op-dur,170ms) ease,transform var(--em-menu-dur,360ms) var(--em-menu-curve,cubic-bezier(0.2,1.45,0.35,1));}' +
      '.em-overflow-hl{position:absolute;inset-inline:4px;top:0;border-radius:6px;background:var(--dsw-alias-bg-layer-2);pointer-events:none;opacity:0;transition:transform .16s var(--em-ease,cubic-bezier(0.22,1,0.36,1)),height .16s var(--em-ease,cubic-bezier(0.22,1,0.36,1)),opacity .12s ease-out;z-index:0;}' +
      '.em-overflow-item{position:relative;z-index:1;display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;color:var(--dsw-alias-label-primary);font-size:12.5px;text-align:start;padding:8px 10px;border-radius:6px;cursor:pointer;white-space:nowrap;opacity:0;transform:translate3d(0,4px,0);transition:opacity 100ms ease-in,transform 100ms ease-in;}' +
      '.em-overflow-menu.open .em-overflow-item{opacity:1;transform:translate3d(0,0,0);transition:opacity var(--em-menu-op-dur,170ms) ease,transform var(--em-menu-dur,360ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1));transition-delay:calc(var(--em-menu-lead,25ms) + min(var(--em-i,0),8) * var(--em-menu-stagger,24ms));}' +
      '.em-overflow-item:hover,.em-overflow-item:focus-visible{background:transparent;outline:none;}' +
      '.em-overflow-item:focus-visible{box-shadow:inset 0 0 0 1.5px var(--dsw-alias-brand-primary);}' +
      '.em-overflow-item svg,.em-overflow-item span{pointer-events:none;}' +
      '.em-overflow-sep{position:relative;z-index:1;height:1px;background:var(--dsw-alias-border-l1);margin:4px 6px;opacity:0;transition:opacity 100ms ease-in;}' +
      '.em-overflow-menu.open .em-overflow-sep{opacity:1;transition:opacity var(--em-menu-op-dur,170ms) ease;transition-delay:calc(var(--em-menu-lead,25ms) + 2 * var(--em-menu-stagger,24ms));}' +
      '.em-shared-ghost{position:fixed;z-index:9800;pointer-events:none;background-color:var(--dsw-alias-bg-base);background-image:linear-gradient(145deg,rgba(255,255,255,.06) 0%,transparent 48%,rgba(0,0,0,.03) 100%);border:1px solid var(--dsw-alias-border-l2);overflow:hidden;will-change:left,top,width,height,border-radius,opacity;}' +
      '.em-shared-ghost-spine{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(0,0,0,.09) 0px,rgba(0,0,0,.03) 5px,rgba(255,255,255,.10) 9px,rgba(0,0,0,.04) 12px,rgba(0,0,0,.15) 13px,rgba(255,255,255,.16) 14.5px,transparent 16px,transparent 100%);}' +
      '.em-shared-ghost.is-glass{background:transparent;background-image:none;border:0;overflow:visible;will-change:left,top,width,height,opacity;}' +
      '.em-sg-hero{position:absolute;inset:0;border-radius:12px;background-color:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);box-shadow:0 8px 24px rgba(0,0,0,.08),inset 0 1px 0 rgba(255,255,255,.08);pointer-events:none;}' +
      '.em-shared-ghost.is-glass.is-dark .em-sg-hero{box-shadow:0 10px 28px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.06);}' +
      '.em-sg-gf-back{position:absolute;inset:0;overflow:hidden;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;filter:drop-shadow(0 12px 24px rgba(15,23,42,.18));pointer-events:none;will-change:opacity,transform;}' +
      '.em-shared-ghost.is-glass.is-dark .em-sg-gf-back{filter:drop-shadow(0 14px 26px rgba(0,0,0,.55));}' +
      '.em-sg-gf-art{position:absolute;inset:0;background:linear-gradient(155deg,#e2e8f0 0%,#cbd5e1 100%);background-size:cover;background-position:center;}' +
      '.em-shared-ghost.is-glass.is-dark .em-sg-gf-art{background:linear-gradient(155deg,#334155 0%,#1e293b 100%);}' +
      '.em-sg-gf-vignette{position:absolute;inset:0;background:radial-gradient(120% 80% at 24% 0%,rgba(255,255,255,.18) 0%,transparent 48%),linear-gradient(180deg,transparent 46%,rgba(0,0,0,.20) 100%);pointer-events:none;}' +
      '.em-sg-gf-rim{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}' +
      '.em-sg-gf-paper{position:absolute;left:5%;right:5%;top:7.3%;bottom:8%;border-radius:13px 13px 9px 9px;background:#ffffff;border:1px solid rgba(0,0,0,.08);box-shadow:0 3px 12px rgba(0,0,0,.10);padding:14px 16px;display:flex;flex-direction:column;gap:7px;overflow:hidden;pointer-events:none;will-change:opacity,transform;}' +
      '.em-shared-ghost.is-glass.is-dark .em-sg-gf-paper{background:#20242e;border-color:rgba(255,255,255,.10);box-shadow:0 4px 14px rgba(0,0,0,.35);}' +
      '.em-sg-gf-paper-line{height:5px;border-radius:3px;background:rgba(18,21,29,.11);flex:none;}' +
      '.em-shared-ghost.is-glass.is-dark .em-sg-gf-paper-line{background:rgba(238,241,247,.14);}' +
      '.em-sg-gf-paper-line.is-title{height:9px;width:58%;border-radius:4px;background:rgba(18,21,29,.16);margin-bottom:4px;}' +
      '.em-shared-ghost.is-glass.is-dark .em-sg-gf-paper-line.is-title{background:rgba(238,241,247,.20);}' +
      '.em-sg-gf-paper-line.w1{width:76%;}' +
      '.em-sg-gf-paper-line.w2{width:62%;opacity:.82;}' +
      '.em-sg-gf-paper-line.w3{width:70%;opacity:.62;}' +
      '.em-sg-gf-pocket{position:absolute;inset:0;overflow:hidden;-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-backdrop-filter:blur(8px) saturate(150%);backdrop-filter:blur(8px) saturate(150%);pointer-events:none;will-change:opacity,transform;}' +
      '.em-sg-gf-pocket-tint{position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.22) 45%,rgba(255,255,255,.46) 58%,rgba(255,255,255,.72) 78%,rgba(255,255,255,.78) 92%,rgba(255,255,255,.52) 100%);}' +
      '.em-shared-ghost.is-glass.is-dark .em-sg-gf-pocket-tint{background:linear-gradient(180deg,rgba(26,28,36,.28) 45%,rgba(22,24,32,.52) 58%,rgba(18,20,28,.76) 78%,rgba(16,18,24,.82) 92%,rgba(14,16,22,.62) 100%);}' +
      '.em-sg-gf-pocket-inner{position:absolute;inset:0;background:radial-gradient(62% 52% at 24% 46%,rgba(255,255,255,.32) 0%,rgba(255,255,255,0) 56%),linear-gradient(90deg,rgba(0,0,0,.07) 0%,transparent 5%,transparent 95%,rgba(0,0,0,.08) 100%),linear-gradient(180deg,rgba(255,255,255,.22) 46%,transparent 60%,transparent 89%,rgba(0,0,0,.10) 96%,rgba(0,0,0,.20) 100%);}' +
      '.em-shared-ghost.is-glass.is-dark .em-sg-gf-pocket-inner{background:radial-gradient(62% 52% at 24% 46%,rgba(255,255,255,.12) 0%,rgba(255,255,255,0) 56%),linear-gradient(90deg,rgba(0,0,0,.22) 0%,transparent 5%,transparent 95%,rgba(0,0,0,.24) 100%),linear-gradient(180deg,rgba(255,255,255,.08) 46%,transparent 60%,transparent 89%,rgba(0,0,0,.24) 96%,rgba(0,0,0,.38) 100%);}' +
      '.em-shared-ghost-title{position:fixed;z-index:9801;pointer-events:none;color:var(--dsw-alias-label-primary);white-space:nowrap;will-change:transform,opacity;}' +
      '.em-book.em-book-landing .em-book-layer,.em-book.em-book-landing .em-book-shade,.em-book.em-book-landing .em-book-cover::after{transition:none !important;transform:translateZ(var(--em-z,0px)) rotateY(0deg) !important;opacity:0 !important;}' +
      '.em-book.em-book-landing .em-book-cover{opacity:0 !important;}' +
      '.em-book.em-book-landing .em-book-shadow{transition:none !important;opacity:0 !important;}' +
      '.em-sg-edit-controls{display:inline-flex;align-items:center;gap:8px;overflow:hidden;animation:em-sg-ctrl-in var(--em-tab-dur,240ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1)) both;}' +
      '.em-sg-mode-pane{animation:em-mode-in var(--em-tab-dur,240ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1)) both;}' +
      '@keyframes em-sg-ctrl-in{0%{opacity:0;transform:translate3d(calc(-1 * var(--em-tab-offset,8px)),0,0)}65%{opacity:1}100%{opacity:1;transform:translate3d(0,0,0)}}' +
      '@keyframes em-mode-in{0%{opacity:0;transform:translate3d(var(--em-tab-offset,8px),0,0)}65%{opacity:1}100%{opacity:1;transform:translate3d(0,0,0)}}' +
      '@keyframes em-toast-enter{0%{opacity:0;transform:translate3d(0,calc(-1 * var(--em-toast-offset,12px)),0) scale(.96)}40%{opacity:1}100%{opacity:1;transform:translate3d(0,0,0) scale(1)}}' +
      '@keyframes em-toast-sheen{from{transform:translateX(-110%)}to{transform:translateX(110%)}}' +
      '@keyframes em-toast-line-in{from{opacity:0;transform:translate3d(0,5px,0)}to{opacity:1;transform:translate3d(0,0,0)}}' +
      '@keyframes em-toast-icon-in{from{opacity:0;transform:scale(.7) rotate(-20deg)}to{opacity:1;transform:scale(1) rotate(0deg)}}' +
      '@keyframes em-notif-arrive{0%{opacity:0;transform:translate3d(0,calc(-1 * var(--em-toast-offset,12px)),0) scale(.96)}40%{opacity:1}100%{opacity:1;transform:translate3d(0,0,0) scale(1)}}' +
      '@keyframes em-card-enter{0%{opacity:0;transform:translate3d(0,var(--em-list-offset,8px),0)}50%{opacity:1}100%{opacity:1;transform:translate3d(0,0,0)}}' +
      '.em-enter-card{animation:em-card-enter var(--em-list-dur,240ms) var(--em-ease,cubic-bezier(0.22,1,0.36,1)) both;animation-delay:calc(min(var(--em-ci,0),8) * var(--em-list-stagger,30ms));}' +
      '@container (max-width:480px){.em-detail-sep{display:none;}.em-fields,.em-props,.em-props.cols-2,.em-summary-grid{grid-template-columns:1fr;}.em-backup-row{grid-template-columns:minmax(0,1fr) auto;}.em-backup-ts{grid-column:1;text-align:start;}.em-flat-row{grid-template-columns:10px minmax(0,1fr) auto 26px 26px;}.em-flat-row .em-flat-val,.em-flat-row .em-flat-purpose{grid-column:2 / -1;}}' +
      '@container (max-width:640px){.em-props{grid-template-columns:repeat(2,minmax(0,1fr));}.em-row{flex-wrap:wrap;row-gap:6px;}.em-row .em-name{flex:1 1 auto;max-width:none;}.em-row .em-val{flex:1 1 100%;padding-inline-start:23px;order:5;}.em-row .em-note{flex:1 1 100%;max-width:none;padding-inline-start:23px;order:6;}.em-row .em-badges{order:7;flex-wrap:wrap;}.em-row .em-badges:first-of-type{padding-inline-start:23px;}.em-row .em-row-actions{order:3;margin-inline-start:auto;}.em-var-grid,.em-var-card .em-var-grid{grid-template-columns:minmax(0,1fr) 88px 28px 28px;}.em-var-grid > :nth-child(1),.em-var-card .em-var-grid > :nth-child(1){grid-column:1 / 3;grid-row:1;}.em-var-grid > :nth-child(3),.em-var-card .em-var-grid > :nth-child(3){grid-column:3 / 5;grid-row:1;}.em-var-grid > :nth-child(2),.em-var-card .em-var-grid > :nth-child(2){grid-column:1 / -1;grid-row:2;}.em-var-grid > :nth-child(4),.em-var-card .em-var-grid > :nth-child(4){grid-column:1 / 3;grid-row:3;}.em-var-grid > :nth-child(5),.em-var-card .em-var-grid > :nth-child(5){grid-column:3;grid-row:3;}.em-var-grid > :nth-child(6),.em-var-card .em-var-grid > :nth-child(6){grid-column:4;grid-row:3;}.em-var-grid-edit{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 28px 28px;}.em-var-grid-edit > :nth-child(1){grid-column:1 / 3;grid-row:1;}.em-var-grid-edit > :nth-child(2){grid-column:3 / 5;grid-row:1;}.em-var-grid-edit > :nth-child(3){grid-column:1 / 3;grid-row:2;}.em-var-grid-edit > :nth-child(4){grid-column:3 / 5;grid-row:2;}.em-var-grid-edit > :nth-child(5){grid-column:1 / 3;grid-row:3;}.em-var-grid-edit > :nth-child(6){grid-column:3;grid-row:3;}.em-var-grid-edit > :nth-child(7){grid-column:4;grid-row:3;}.em-var-colhead,.em-sgview-head{display:none;}.em-sgview-row{grid-template-columns:8px minmax(0,1fr) auto 28px 28px;}}' +
      '@media (max-width:480px){.em-notif-host{inset-inline:12px;width:auto;}}' +
      '@media (prefers-reduced-motion:reduce){.em-spin,.em-skel,.em-es,.em-swap-face.swap-in,.em-swap-spinner,.em-notif-card,.em-toast,.em-toast.sheen::after,.em-toast-spinner,.em-toast-icon.swap-in,.em-toast-line.swap-in,.em-enter-card,.em-sg-edit-controls,.em-sg-mode-pane{animation:none !important;}.em-kbi [data-l]{transition:none !important;transform:none !important;}.em-stage,.em-stage.is-receded{transform:none !important;filter:none !important;transition:none !important;}.em-swap-btn,.em-reveal,.em-reveal > div,.em-rowmenu-reveal,.em-rowmenu-reveal.open,.em-rowmenu-btn,.em-rowmenu-reveal.open .em-rowmenu-btn,.em-row-more-btn svg,.em-holo-presets-wrap,.em-overflow-menu,.em-overflow-menu.open,.em-overflow-item,.em-overflow-menu.open .em-overflow-item,.em-overflow-hl,.em-overflow-sep,.em-overflow-menu.open .em-overflow-sep,.em-inbox-pop,.em-inbox-pop.open,.em-inbox-item,.em-inbox-pop.open .em-inbox-item,.em-slot-warn,.em-field-err-slot,.em-track-fill,.em-btn,.em-icon-btn,.em-seg-btn,.em-cb-box,.em-val-copyicon,.em-pcard,.em-select,.em-input,.em-textarea,.em-sb,.em-sb-track,.em-sb-thumb,.em-wave-card,.em-wave-sheet,.em-dlg-wave-inner,.em-notif-card,.em-notif-close,.em-toast,.em-toast-line{transition:opacity 150ms ease-out !important;transition-delay:0ms !important;}.em-overflow-menu,.em-inbox-pop,.em-overflow-item,.em-overflow-sep,.em-inbox-item,.em-rowmenu-btn,.em-reveal > div,.em-slot-warn.empty,.em-field-err-slot.empty,.em-toast.closing,.em-notif-card.closing{transform:none !important;filter:none !important;}.em-reveal,.em-rowmenu-reveal{transition:opacity 150ms ease-out !important;}}' +
      /* --- 分层波形光卡片 --- */
      '.em-wave-stage{position:relative;isolation:isolate;overflow:visible;}' +
      '.em-wave-canvas{position:absolute;pointer-events:none;z-index:0;}' +
      '.em-wave-board{position:relative;z-index:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(284px,1fr));gap:20px;align-items:stretch;}' +
      '.em-wave-card{position:relative;z-index:1;border-radius:28px;padding:10px;box-sizing:border-box;display:flex;flex-direction:column;cursor:pointer;outline:none;background:linear-gradient(180deg,#191823,#13121c);border:1px solid rgba(255,255,255,.12);color:#eef0f8;transition:background .45s ease,border-color .45s ease,box-shadow .45s ease,color .45s ease;}' +
      '.em-wave-card:not([data-wave-ready="1"]){background:#0f0e18;}' +
      '.em-wave-card.is-light{background:linear-gradient(180deg,#ffffff,#f8f8fb);border-color:transparent;box-shadow:0 3px 10px rgba(0,0,0,.045);color:#171625;}' +
      '.em-wave-card.is-light:not([data-wave-ready="1"]){background:#ffffff;}' +
      '.em-wave-card[data-wave-lit="1"]{background:transparent !important;border-color:transparent !important;box-shadow:none !important;}' +
      '.em-wave-card:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:3px;}' +
      '.em-wave-sheet{position:relative;z-index:2;flex:1 1 auto;display:flex;flex-direction:column;gap:12px;padding:15px;border-radius:18px;background:rgba(26,25,38,.56);-webkit-backdrop-filter:blur(20px) saturate(1.4);backdrop-filter:blur(20px) saturate(1.4);transition:background .45s ease,color .45s ease;}' +
      '.em-wave-card.is-light .em-wave-sheet{background:rgba(255,255,255,.58);}' +
      '.em-wave-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-width:0;}' +
      '.em-wave-title{font-size:14.5px;font-weight:650;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.em-wave-list{display:flex;flex-direction:column;gap:6px;min-width:0;flex:1 1 auto;}' +
      '.em-wave-row{display:grid;grid-template-columns:8px minmax(0,1fr) minmax(0,auto);gap:8px;align-items:center;font-size:12px;padding:5px 8px;border-radius:9px;background:rgba(255,255,255,.055);}' +
      '.em-wave-card.is-light .em-wave-row{background:rgba(20,20,40,.045);}' +
      '.em-wave-row .em-sg-name{color:inherit;}' +
      '.em-wave-row .em-val-btn{color:inherit;opacity:.76;}' +
      '.em-wave-row .em-val-btn:hover{opacity:1;color:inherit;}' +
      '.em-wave-meta{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-height:18px;}' +
      '.em-wave-meta .em-hint{color:inherit;opacity:.68;}' +
      '.em-wave-foot{display:flex;align-items:center;gap:6px;margin-top:auto;padding-top:2px;}' +
      '.em-wave-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;border-radius:10px;padding:6px 10px;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;border:0;background:rgba(255,255,255,.10);color:#eef0f8;transition:background .15s ease-out,opacity .15s ease-out;}' +
      '.em-wave-btn:hover{background:rgba(255,255,255,.17);}' +
      '.em-wave-btn.primary{margin-inline-end:auto;background:rgba(255,255,255,.92);color:#141320;font-weight:600;}' +
      '.em-wave-btn.primary:hover{background:#ffffff;}' +
      '.em-wave-btn.icon{padding:6px;min-width:29px;min-height:29px;line-height:0;}' +
      '.em-wave-btn.icon.active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 34%,transparent);}' +
      '.em-wave-card.is-light .em-wave-btn{background:rgba(20,20,40,.06);color:#171625;}' +
      '.em-wave-card.is-light .em-wave-btn:hover{background:rgba(20,20,40,.11);}' +
      '.em-wave-card.is-light .em-wave-btn.primary{background:#171625;color:#ffffff;}' +
      '.em-wave-card.is-light .em-wave-btn.primary:hover{background:#2a2840;}' +
      '.em-wave-card.is-light .em-hint,.em-wave-card.is-light .em-count{color:rgba(23,22,37,.66);}' +
      '.em-wave-card:not(.is-light) .em-hint,.em-wave-card:not(.is-light) .em-count{color:rgba(238,240,248,.66);}' +
      '.em-wave-card.is-light .em-track{background:rgba(20,20,40,.10);}' +
      '.em-wave-card:not(.is-light) .em-track{background:rgba(255,255,255,.14);}' +
      /* --- 卡片弹窗 UI 精修 + 波形光弹窗载体 --- */
      '.em-wave-dlg-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;}' +
      '.em-overlay.has-wave{background:rgba(8,8,13,.64);transition:background .45s ease;}' +
      '.em-overlay.has-wave.is-light{background:rgba(236,236,240,.66);}' +
      '.em-dialog.em-dlg-wave{position:relative;z-index:1;border-radius:26px;padding:10px;box-sizing:border-box;background:#0f0e18;border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 64px rgba(0,0,0,.44);overflow:visible;transition:background .45s ease,border-color .45s ease,box-shadow .45s ease;}' +
      '.em-dialog.em-dlg-wave.is-light{background:#ffffff;border-color:transparent;box-shadow:0 3px 10px rgba(0,0,0,.045),0 20px 56px rgba(24,24,42,.12);}' +
      '.em-dialog.em-dlg-wave[data-wave-lit="1"]{background:transparent !important;border-color:transparent !important;box-shadow:none !important;}' +
      '.em-dlg-wave-inner{position:relative;z-index:2;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden;border-radius:16px;background:rgba(24,23,35,.64);-webkit-backdrop-filter:blur(24px) saturate(1.4);backdrop-filter:blur(24px) saturate(1.4);color:#eef0f8;transition:background .45s ease,color .45s ease;}' +
      '.em-dialog.em-dlg-wave.is-light .em-dlg-wave-inner{background:rgba(255,255,255,.64);color:#171625;}' +
      '.em-dialog.em-dlg-wave .em-dialog-head{padding:14px 16px;border-block-end:1px solid rgba(255,255,255,.08);background:transparent;}' +
      '.em-dialog.em-dlg-wave.is-light .em-dialog-head{border-block-end-color:transparent;background:rgba(20,20,40,.025);}' +
      '.em-dialog.em-dlg-wave .em-dialog-foot{padding:12px 16px;border-block-start:1px solid rgba(255,255,255,.08);background:transparent;}' +
      '.em-dialog.em-dlg-wave.is-light .em-dialog-foot{border-block-start-color:transparent;background:rgba(20,20,40,.025);}' +
      '.em-dialog.em-dlg-wave .em-input,.em-dialog.em-dlg-wave .em-select{background:rgba(20,19,30,.55);border-color:rgba(255,255,255,.09);color:#eef0f8;}' +
      '.em-dialog.em-dlg-wave.is-light .em-input,.em-dialog.em-dlg-wave.is-light .em-select{background:rgba(20,20,40,.045);border-color:transparent;color:#171625;}' +
      '.em-dialog.em-dlg-wave .em-btn:not(.primary):not(.danger):not(.danger-solid):not(.ghost){background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.09);color:#eef0f8;}' +
      '.em-dialog.em-dlg-wave.is-light .em-btn:not(.primary):not(.danger):not(.danger-solid):not(.ghost){background:rgba(20,20,40,.055);border-color:transparent;color:#171625;}' +
      '.em-dialog.em-dlg-wave .em-icon-btn{color:rgba(238,240,248,.74);}' +
      '.em-dialog.em-dlg-wave .em-icon-btn:hover{background:rgba(255,255,255,.1);color:#fff;}' +
      '.em-dialog.em-dlg-wave.is-light .em-icon-btn{color:rgba(23,22,37,.66);}' +
      '.em-dialog.em-dlg-wave.is-light .em-icon-btn:hover{background:rgba(20,20,40,.08);color:#171625;}' +
      '.em-dialog.em-dlg-wave .em-hint{color:rgba(238,240,248,.66);}' +
      '.em-dialog.em-dlg-wave.is-light .em-hint{color:rgba(23,22,37,.62);}' +
      '.em-dialog.em-dlg-wave .em-seg{background:rgba(255,255,255,.08);}' +
      '.em-dialog.em-dlg-wave.is-light .em-seg{background:rgba(20,20,40,.06);}' +
      '.em-dialog.em-dlg-wave .em-seg-thumb{background:rgba(255,255,255,.16);box-shadow:none;}' +
      '.em-dialog.em-dlg-wave.is-light .em-seg-thumb{background:#ffffff;box-shadow:0 1px 2px rgba(0,0,0,.08);}' +
      '.em-dialog.em-dlg-wave .em-seg-btn{color:rgba(238,240,248,.68);}' +
      '.em-dialog.em-dlg-wave .em-seg-btn.on{color:#ffffff;}' +
      '.em-dialog.em-dlg-wave.is-light .em-seg-btn{color:rgba(23,22,37,.65);}' +
      '.em-dialog.em-dlg-wave.is-light .em-seg-btn.on{color:#171625;}' +
      '.em-dialog.em-dlg-wave .em-sgview-sheet,.em-dialog.em-dlg-wave .em-var-card{background:rgba(255,255,255,.055);}' +
      '.em-dialog.em-dlg-wave.is-light .em-sgview-sheet,.em-dialog.em-dlg-wave.is-light .em-var-card{background:rgba(20,20,40,.038);}' +
      '.em-dialog.em-dlg-wave .em-val-chip{background:rgba(255,255,255,.08);color:rgba(238,240,248,.86);}' +
      '.em-dialog.em-dlg-wave.is-light .em-val-chip{background:rgba(20,20,40,.048);color:#2c2b3d;}' +
      '.em-dialog.em-dlg-wave .em-sgv-row{border-block-start-color:rgba(255,255,255,.07);}' +
      '.em-dialog.em-dlg-wave.is-light .em-sgv-row{border-block-start-color:rgba(20,20,40,.055);}' +
      '.em-dialog.em-dlg-wave .em-sg-name{color:inherit;}' +
      '.em-dialog.em-dlg-wave .em-card-count{color:inherit;opacity:.7;}' +
      '.em-dlg-titlewrap{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 auto;}' +
      '.em-dlg-titleicon{width:28px;height:28px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;flex:none;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-brand-primary);}' +
      '.em-dlg-titletext{font-size:15px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}' +
      '.em-dlg-statpill{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:3px 9px;min-width:11ch;border-radius:999px;font-size:11.5px;font-variant-numeric:tabular-nums;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);flex:none;box-sizing:border-box;}' +
      '.em-dialog.em-dlg-wave .em-dlg-statpill{background:rgba(255,255,255,.08);color:rgba(238,240,248,.78);}' +
      '.em-dialog.em-dlg-wave.is-light .em-dlg-statpill{background:rgba(20,20,40,.055);color:rgba(23,22,37,.72);}' +
      '.em-dlg-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:2px 0;}' +
      '.em-dlg-btngrp{display:inline-flex;align-items:center;gap:4px;padding:2px;border-radius:9px;background:var(--dsw-alias-bg-layer-1);}' +
      '.em-dialog.em-dlg-wave .em-dlg-btngrp{background:rgba(255,255,255,.065);}' +
      '.em-dialog.em-dlg-wave.is-light .em-dlg-btngrp{background:rgba(20,20,40,.045);}' +
      '.em-dlg-btngrp .em-icon-btn{min-width:28px;min-height:28px;border-radius:7px;}' +
      '.em-sgview-sheet{border-radius:14px;background:var(--dsw-alias-bg-layer-1);overflow:hidden;}' +
      '.em-sgv-head{display:grid;grid-template-columns:10px minmax(140px,1.2fr) 68px minmax(110px,1.05fr) minmax(140px,1.45fr) 30px 30px;gap:10px;align-items:center;padding:10px 14px;font-size:11.5px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 55%,transparent);border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-dialog.em-dlg-wave .em-sgv-head{color:rgba(238,240,248,.62);background:rgba(255,255,255,.035);border-block-end-color:rgba(255,255,255,.07);}' +
      '.em-dialog.em-dlg-wave.is-light .em-sgv-head{color:rgba(23,22,37,.58);background:rgba(20,20,40,.032);border-block-end-color:transparent;}' +
      '.em-sgv-row{display:grid;grid-template-columns:10px minmax(140px,1.2fr) 68px minmax(110px,1.05fr) minmax(140px,1.45fr) 30px 30px;gap:10px;align-items:center;padding:10px 14px;border-block-start:1px solid var(--dsw-alias-border-l1);transition:background .14s ease-out;}' +
      '.em-sgv-row:first-of-type{border-block-start:0;}' +
      '.em-sgv-row:hover{background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 48%,transparent);}' +
      '.em-dialog.em-dlg-wave .em-sgv-row:hover{background:rgba(255,255,255,.045);}' +
      '.em-dialog.em-dlg-wave.is-light .em-sgv-row:hover{background:rgba(20,20,40,.04);}' +
      '.em-sgv-row.compact,.em-sgv-head.compact{grid-template-columns:10px minmax(150px,1.25fr) minmax(150px,1.65fr) 30px 30px;}' +
      '.em-dot.halo-ok{box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-success-primary) 22%,transparent);}' +
      '.em-key-btn{border:0;background:transparent;padding:2px 4px;margin:-2px -4px;border-radius:6px;text-align:start;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;font-weight:600;color:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;min-width:0;transition:background .12s ease-out;}' +
      '.em-key-btn:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);}' +
      '.em-req-pill{display:inline-flex;align-items:center;justify-content:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:500;line-height:1.35;white-space:nowrap;width:fit-content;}' +
      '.em-req-pill.req{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-brand-primary);}' +
      '.em-req-pill.opt{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);}' +
      '.em-dialog.em-dlg-wave:not(.is-light) .em-req-pill.opt{background:rgba(255,255,255,.08);color:rgba(238,240,248,.68);}' +
      '.em-dialog.em-dlg-wave.is-light .em-req-pill.opt{background:rgba(20,20,40,.06);color:rgba(23,22,37,.64);}' +
      '.em-val-chip{display:inline-flex;align-items:center;max-width:100%;min-width:0;padding:4px 9px;border-radius:8px;border:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:color .14s ease-out,background .14s ease-out;}' +
      '.em-val-chip:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary);}' +
      '.em-val-chip:disabled{cursor:default;opacity:.56;}' +
      '.em-val-chip>span{overflow:hidden;text-overflow:ellipsis;}' +
      '.em-var-cardlist{display:flex;flex-direction:column;gap:12px;}' +
      '.em-var-card{border-radius:12px;padding:12px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:8px;}' +
      '.em-var-card .em-var-grid{grid-template-columns:minmax(130px,1.15fr) minmax(110px,1.2fr) 88px minmax(130px,1.25fr) 30px 30px;gap:8px;}' +
      '.em-var-card-meta{display:flex;align-items:center;gap:8px;padding-top:6px;border-block-start:1px dashed var(--dsw-alias-border-l1);font-size:11.5px;color:var(--dsw-alias-label-secondary);min-width:0;}' +
      '.em-dialog.em-dlg-wave .em-var-card-meta{border-block-start-color:rgba(255,255,255,.08);color:rgba(238,240,248,.66);}' +
      '.em-dialog.em-dlg-wave.is-light .em-var-card-meta{border-block-start-color:rgba(20,20,40,.065);color:rgba(23,22,37,.62);}' +
      '.em-dlg-empty{padding:34px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;border-radius:14px;background:var(--dsw-alias-bg-layer-1);border:1px dashed var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);}' +
      '.em-dialog.em-dlg-wave .em-dlg-empty{background:rgba(255,255,255,.035);border-color:rgba(255,255,255,.12);color:rgba(238,240,248,.68);}' +
      '.em-dialog.em-dlg-wave.is-light .em-dlg-empty{background:rgba(20,20,40,.03);border-color:rgba(20,20,40,.14);color:rgba(23,22,37,.62);}' +
      '.em-dlg-empty b{font-size:13.5px;color:var(--dsw-alias-label-primary);}' +
      '.em-dialog.em-dlg-wave .em-dlg-empty b{color:inherit;}' +
      /* --- 滑块与配置页 --- */
      '.em-config-page{display:flex;flex-direction:column;gap:18px;max-width:1120px;margin:0 auto;padding:4px 4px 48px;}' +
      '.em-config-header{display:flex;flex-direction:column;gap:4px;}' +
      '.em-config-title{font-size:17px;font-weight:700;margin:0;}' +
      '.em-config-grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(310px,.95fr);gap:22px;align-items:start;}' +
      '.em-config-col{display:flex;flex-direction:column;gap:18px;min-width:0;}' +
      '.em-config-section{border-radius:16px;padding:16px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:12px;}' +
      '.em-config-sechead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;}' +
      '.em-config-sectitle{font-size:13.5px;font-weight:650;margin:0;display:inline-flex;align-items:center;gap:6px;}' +
      '.em-pal-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;}' +
      '.em-pal-btn{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:12px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);cursor:pointer;text-align:start;transition:border-color .15s ease-out,background .15s ease-out;}' +
      '.em-pal-btn:hover{background:var(--dsw-alias-bg-layer-2);}' +
      '.em-pal-btn.on{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent);}' +
      '.em-pal-bar{height:10px;border-radius:999px;width:100%;}' +
      '.em-pal-meta{display:flex;align-items:baseline;justify-content:space-between;gap:6px;font-size:12px;}' +
      '.em-pal-name{font-weight:600;}' +
      '.em-pal-pat{font-size:10.5px;color:var(--dsw-alias-label-secondary);}' +
      '.em-slider-list{display:flex;flex-direction:column;gap:12px;}' +
      '.em-slider-row{display:grid;grid-template-columns:minmax(118px,148px) minmax(0,1fr) 58px;gap:12px;align-items:center;}' +
      '.em-slider-row.is-compact{grid-template-columns:minmax(78px,100px) minmax(0,1fr) 62px;gap:10px;}' +
      '.em-slider-trackwrap{position:relative;display:flex;align-items:center;min-width:0;}' +
      '.em-slider-default-mark{position:absolute;top:50%;width:2px;height:12px;border-radius:1px;background:var(--dsw-alias-label-secondary);opacity:.65;transform:translate(-50%,-50%);pointer-events:none;z-index:1;}' +
      '.em-slider-label{font-size:12.5px;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.em-slider{position:relative;z-index:2;-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:999px;outline:none;cursor:pointer;background:linear-gradient(to right,var(--dsw-alias-brand-primary) 0%,var(--dsw-alias-brand-primary) var(--em-pct,50%),var(--dsw-alias-border-l2) var(--em-pct,50%),var(--dsw-alias-border-l2) 100%);}' +
      '.em-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:8px;height:18px;border-radius:4px;background:var(--dsw-alias-label-primary);border:2px solid var(--dsw-alias-bg-base);box-shadow:0 1px 4px rgba(0,0,0,.32);cursor:ew-resize;}' +
      '.em-slider::-moz-range-thumb{width:8px;height:18px;border-radius:4px;background:var(--dsw-alias-label-primary);border:2px solid var(--dsw-alias-bg-base);box-shadow:0 1px 4px rgba(0,0,0,.32);cursor:ew-resize;}' +
      '.em-slider:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:4px;}' +
      '.em-slider-val{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;font-size:12px;text-align:end;padding:2px 0;color:var(--dsw-alias-label-secondary);min-width:6ch;box-sizing:border-box;}' +
      '.em-slider-val.is-boxed{padding:3px 6px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);}' +
      /* --- Motion Tuner floating panel --- */
      '.em-tuner{position:fixed;right:16px;bottom:16px;z-index:10200;width:min(368px,calc(100vw - 24px));max-height:calc(100vh - 32px);display:flex;flex-direction:column;gap:10px;padding:12px;box-sizing:border-box;border-radius:14px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);box-shadow:0 18px 48px rgba(0,0,0,.34),0 4px 12px rgba(0,0,0,.16);color:var(--dsw-alias-label-primary);overflow:auto;}' +
      '.em-tuner-head{display:flex;align-items:center;gap:6px;justify-content:space-between;}' +
      '.em-tuner-title{font-size:12.5px;font-weight:650;white-space:nowrap;}' +
      '.em-tuner-controls{display:inline-flex;align-items:center;gap:4px;}' +
      '.em-tuner-tabs{overflow-x:auto;scrollbar-width:none;padding-bottom:2px;}' +
      '.em-tuner-tabs::-webkit-scrollbar{display:none;}' +
      '.em-tuner-tabs .em-seg-btn{padding:4px 8px;font-size:11.5px;}' +
      '.em-tuner-rows{display:flex;flex-direction:column;gap:10px;padding:4px 0;}' +
      '.em-tuner-curve{position:relative;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);padding:8px 10px 6px;}' +
      '.em-tuner-curve-meta{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;margin-bottom:4px;}' +
      '.em-tuner-curve svg{display:block;width:100%;height:72px;overflow:visible;}' +
      '.em-tuner-preview-bar{display:flex;align-items:center;justify-content:center;height:44px;border-radius:8px;border:1px dashed var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);overflow:hidden;}' +
      '.em-tuner-preview-box{padding:5px 14px;border-radius:7px;background:var(--dsw-alias-brand-primary);color:#fff;font-size:11.5px;font-weight:600;white-space:nowrap;}' +
      '.em-tuner-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;}' +
      '.em-tuner-speed{display:inline-flex;background:var(--dsw-alias-bg-layer-1);border-radius:6px;padding:2px;gap:1px;}' +
      '.em-tuner-speed button{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font-size:11px;font-variant-numeric:tabular-nums;padding:2px 6px;border-radius:4px;cursor:pointer;}' +
      '.em-tuner-speed button.on{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(0,0,0,.1);}' +
      '.em-config-preview{position:sticky;top:8px;border-radius:18px;padding:18px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:14px;}' +
      '.em-config-preview-stage{position:relative;display:flex;align-items:center;justify-content:center;padding:42px 24px;border-radius:14px;overflow:hidden;background:#08080d;transition:background .45s ease;min-height:494px;box-sizing:border-box;}' +
      '.em-config-preview-stage.is-light{background:#ececf0;}' +
      '.em-config-preview-stage.is-plain,.em-config-preview-stage.is-holo,.em-config-preview-stage.is-cover{background:var(--dsw-alias-bg-base);}' +
      '.em-config-preview-stage .em-wave-stage{width:100%;display:flex;justify-content:center;align-items:center;}' +
      '.em-config-preview-stage .em-wave-card{width:100%;max-width:308px;}' +
      '@container (max-width:780px){.em-config-grid{grid-template-columns:1fr;}.em-config-preview{position:static;}}' +
      '@container (max-width:640px){.em-sgv-head{display:none;}.em-sgv-row{grid-template-columns:10px minmax(0,1fr) auto 30px 30px;}.em-sgv-row .em-sgv-purpose,.em-sgv-row .em-sgv-val{grid-column:2 / -1;}.em-slider-row{grid-template-columns:1fr 56px;}.em-slider-label{grid-column:1 / -1;}}' +
      '';

    /* ------------------------------------------------------------------ */
    /* 侧栏图标                                                            */
    /* ------------------------------------------------------------------ */
    function SidebarIcon(props) {
      var size = props && typeof props.size === 'number' && props.size > 0 ? props.size : 18;
      var active = props && props.active === true;
      // 用户提供的线性图标（环境变量管理：数据/变量库 + 时钟），viewBox 48、stroke-width 4；
      // 描边用 currentColor 跟随侧栏主题色，与宿主其它线性图标同一套视觉。
      return h(
        'span',
        {
          'aria-hidden': true,
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: size,
            height: size,
            flex: 'none',
            opacity: active ? 1 : 0.7,
          },
        },
        h(
          'svg',
          {
            width: size,
            height: size,
            viewBox: '0 0 48 48',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 4,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          },
          h('path', {
            d: 'M34 12V20V21C31.0449 21 28.3892 22.2818 26.5585 24.3198C24.9678 26.0906 24 28.4323 24 31C24 31.5789 24.0492 32.1463 24.1436 32.6983C24.6579 35.7046 26.5143 38.2529 29.0741 39.7046C26.4116 40.5096 22.8776 41 19 41C10.7157 41 4 38.7614 4 36V28V20V12',
          }),
          h('path', {
            d: 'M34 12C34 14.7614 27.2843 17 19 17C10.7157 17 4 14.7614 4 12C4 9.23858 10.7157 7 19 7C27.2843 7 34 9.23858 34 12Z',
          }),
          h('path', { d: 'M4 28C4 30.7614 10.7157 33 19 33C20.807 33 22.5393 32.8935 24.1436 32.6983' }),
          h('path', { d: 'M4 20C4 22.7614 10.7157 25 19 25C21.7563 25 24.339 24.7522 26.5585 24.3198' }),
          h('path', {
            d: 'M44 31C44 36.5228 39.5228 41 34 41C32.2091 41 30.5281 40.5292 29.0741 39.7046C26.5143 38.2529 24.6579 35.7046 24.1436 32.6983C24.0492 32.1463 24 31.5789 24 31C24 28.4323 24.9678 26.0906 26.5585 24.3198C28.3892 22.2818 31.0449 21 34 21C39.5228 21 44 25.4772 44 31Z',
          }),
          h('path', {
            d: 'M34.0002 27V31M37.4643 29L34.0002 31M37.4643 33L34.0002 31M34.0002 35V31M30.5361 33L34.0002 31M30.5361 29L34.0002 31',
          }),
        ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* 面板                                                                */
    /* ------------------------------------------------------------------ */
    function EnvManagerPanel() {
      var dataState = useState(null);
      var data = dataState[0];
      var setData = dataState[1];
      var loadState = useState(true);
      var loading = loadState[0];
      var setLoading = loadState[1];
      var errState = useState(null);
      var error = errState[0];
      var setError = errState[1];
      var sgCardMenuState = useState(null);
      var openSgCardMenu = sgCardMenuState[0];
      var setOpenSgCardMenu = sgCardMenuState[1];
      var qState = useState('');
      var query = qState[0];
      var setQuery = qState[1];
      var dqState = useState('');
      var debouncedQuery = dqState[0];
      var setDebouncedQuery = dqState[1];
      var showState = useState(false);
      var showValues = showState[0];
      var setShowValues = showState[1];
      var srcState = useState([]);
      var sourceFilters = srcState[0];
      var setSourceFilters = srcState[1];
      var vkState = useState('profiles');
      var viewKind = vkState[0];
      var setViewKind = vkState[1];
      var bdState = useState('group');
      var boardDim = bdState[0];
      var setBoardDim = bdState[1];
      var soState = useState('name');
      var sortBy = soState[0];
      var setSortBy = soState[1];
      var hfState = useState('all');
      var healthFilter = hfState[0];
      var setHealthFilter = hfState[1];
      var selState = useState({});
      var selected = selState[0];
      var setSelected = selState[1];
      var fmtState = useState('kv');
      var format = fmtState[0];
      var setFormat = fmtState[1];
      var toastState = useState(null);
      var toast = toastState[0];
      var setToast = toastState[1];
      var toastTimerRef = useRef(0);
      var toastExitTimerRef = useRef(0);
      var dialogState = useState(null);
      var dialog = dialogState[0];
      var setDialogRaw = dialogState[1];
      var dialogRef = useRef(null);
      dialogRef.current = dialog;
      var dialogOriginRef = useRef(null);
      var dialogFocusBackRef = useRef(null);
      var dialogPrevTypeRef = useRef(null);
      var dialogCloseTimerRef = useRef(0);
      var closingDialogState = useState(null);
      var closingDialog = closingDialogState[0];
      var setClosingDialog = closingDialogState[1];
      var overlayElRef = useRef(null);
      var dialogElRef = useRef(null);
      var stageElRef = useRef(null);
      var lastTriggerRef = useRef(null);
      var lastClickPtRef = useRef(null);
      var toastElRef = useRef(null);
      var configPreviewRef = useRef(null);
      var configPreviewDirRef = useRef(0);
      var lastConfigPreviewTabRef = useRef('modal');
      var varsLoadedAnimRef = useRef(false);
      var menuState = useState(null);
      var openMenu = menuState[0];
      var setOpenMenu = menuState[1];
      var ovState = useState(false);
      var openOverflow = ovState[0];
      var setOpenOverflow = ovState[1];
      var ovMountedState = useState(false);
      var overflowMounted = ovMountedState[0];
      var setOverflowMounted = ovMountedState[1];
      var ovVisibleState = useState(false);
      var overflowVisible = ovVisibleState[0];
      var setOverflowVisible = ovVisibleState[1];
      var ovFlipState = useState({ x: false, y: false });
      var ovFlip = ovFlipState[0];
      var setOvFlip = ovFlipState[1];
      var ovHlRef = useRef(null);
      var ovMenuRef = useRef(null);
      var inboxMountedState = useState(false);
      var inboxMounted = inboxMountedState[0];
      var setInboxMounted = inboxMountedState[1];
      var inboxVisibleState = useState(false);
      var inboxVisible = inboxVisibleState[0];
      var setInboxVisible = inboxVisibleState[1];
      var inboxTimerRef = useRef(0);
      var inboxRafRef = useRef(0);
      var motionCfgState = useState(emLoadMotionConfig);
      var motionCfg = motionCfgState[0];
      var setMotionCfgState = motionCfgState[1];
      var playbackState = useState(1);
      var playbackSpeed = playbackState[0];
      var setPlaybackSpeedState = playbackState[1];
      var tunerOpenState = useState(emLoadTunerOpen);
      var tunerOpen = tunerOpenState[0];
      var setTunerOpenState = tunerOpenState[1];
      var tunerTabState = useState('menu');
      var tunerTab = tunerTabState[0];
      var setTunerTab = tunerTabState[1];
      var tunerPreviewBoxRef = useRef(null);
      var ovTimerRef = useRef(0);
      var ovRafRef = useRef(0);
      var closingNoticesState = useState({});
      var closingNotices = closingNoticesState[0];
      var setClosingNotices = closingNoticesState[1];
      var noticesRef = useRef(null);
      var noticesPrevRef = useRef(null);
      var justLoadedState = useState(false);
      var justLoaded = justLoadedState[0];
      var setJustLoaded = justLoadedState[1];
      var viewDirRef = useRef(0);
      var bodyPaneRef = useRef(null);
      var profileGridRef = useRef(null);
      var profileGridPrevRef = useRef(null);
      var varsListRef = useRef(null);
      var varsListPrevRef = useRef(null);
      var sgBoardRef = useRef(null);
      var sgBoardPrevRef = useRef(null);
      var detailHeadRef = useRef(null);
      var detailTitleRef = useRef(null);
      var detailSummaryRef = useRef(null);
      var bookGridScrollTopRef = useRef(0);
      var detailTransRef = useRef(null);
      var lastProfileIdRef = useRef(null);
      var lastSearchQueryRef = useRef('');
      var lastViewTabKeyRef = useRef('profiles:board');

      function setDialog(next) {
        if (typeof next === 'function') {
          setDialogRaw(function (cur) {
            var resolved = next(cur);
            if (!cur && resolved) captureDialogOrigin();
            if (cur && !resolved) beginDialogClose(cur);
            return resolved;
          });
          return;
        }
        var cur = dialogRef.current;
        if (!cur && next) {
          if (dialogCloseTimerRef.current) {
            clearTimeout(dialogCloseTimerRef.current);
            dialogCloseTimerRef.current = 0;
          }
          setClosingDialog(null);
          captureDialogOrigin();
        } else if (cur && !next) {
          beginDialogClose(cur);
        }
        setDialogRaw(next);
      }

      function captureDialogOrigin() {
        var el = lastTriggerRef.current;
        if (!el || !el.isConnected) {
          el = typeof document !== 'undefined' ? document.activeElement : null;
        }
        if (el && el === document.body) el = null;
        var rect = el ? emSnapRect(el) : null;
        dialogOriginRef.current = rect ? { rect: rect, el: el } : null;
        dialogFocusBackRef.current = el && typeof el.focus === 'function' ? el : null;
      }

      function beginDialogClose(cur) {
        var el = overlayElRef.current;
        var dlg = dialogElRef.current;
        if (!el || !dlg) {
          restoreDialogFocus();
          return;
        }
        if (dialogCloseTimerRef.current) {
          clearTimeout(dialogCloseTimerRef.current);
          dialogCloseTimerRef.current = 0;
        }
        var reduced = sbReducedMotion();
        var isPreview = !!(cur && (cur.type === 'columnDetail' || cur.type === 'subgroupEdit'));
        var dur = reduced ? EM_MOTION.reducedFade : isPreview ? EM_MOTION.previewClose : EM_MOTION.dialogClose;
        var liveOverlay = emReadCurrentVisual(el);
        var liveDlg = emReadCurrentVisual(dlg);
        setClosingDialog(cur);
        emCancelAnims(el);
        emCancelAnims(dlg);
        emRunWaapi(
          el,
          [{ opacity: liveOverlay ? liveOverlay.opacity : 1 }, { opacity: 0 }],
          { duration: dur, easing: EM_MOTION.easeExit, fill: 'forwards' },
          'opacity',
        );
        if (reduced) {
          emRunWaapi(
            dlg,
            [{ opacity: liveDlg ? liveDlg.opacity : 1 }, { opacity: 0 }],
            { duration: dur, easing: 'ease-out', fill: 'forwards' },
            'opacity',
          );
        } else {
          emRunWaapi(
            dlg,
            [
              {
                transform: liveDlg ? liveDlg.transform : 'translate3d(0,0,0) scale(1)',
                opacity: liveDlg ? liveDlg.opacity : 1,
              },
              {
                transform: isPreview ? 'scale(0.92)' : 'translate3d(0,6px,0) scale(0.96)',
                opacity: 0,
              },
            ],
            { duration: dur, easing: EM_MOTION.easeExit, fill: 'forwards' },
            'transform, opacity',
          );
        }
        dialogCloseTimerRef.current = setTimeout(function () {
          dialogCloseTimerRef.current = 0;
          setClosingDialog(null);
          restoreDialogFocus();
        }, dur);
      }

      function restoreDialogFocus() {
        var back = dialogFocusBackRef.current;
        dialogFocusBackRef.current = null;
        if (back && back.isConnected && typeof back.focus === 'function') {
          try {
            back.focus({ preventScroll: true });
          } catch (ignored) {
            try {
              back.focus();
            } catch (ignored2) {
              /* ignore */
            }
          }
        }
      }
      var gfState = useState(null);
      var groupFilter = gfState[0];
      var setGroupFilter = gfState[1];
      var tfState = useState([]);
      var tagFilters = tfState[0];
      var setTagFilters = tfState[1];
      var scrollRef = useRef(null);
      var scrollHState = useState(null);
      var scrollH = scrollHState[0];
      var setScrollH = scrollHState[1];
      var prevItemsRef = useRef(null);
      var loadSeqRef = useRef(0);
      var changesState = useState(null);
      var changes = changesState[0];
      var setChanges = changesState[1];
      var nlState = useState('');
      var nlText = nlState[0];
      var setNlText = nlState[1];
      var selPState = useState(null);
      var selectedProfileId = selPState[0];
      var setSelectedProfileId = selPState[1];
      var flatState = useState(false);
      var flatView = flatState[0];
      var setFlatView = flatState[1];
      var pdState = useState(null);
      var profileDraft = pdState[0];
      var setProfileDraft = pdState[1];
      var disState = useState({});
      var dismissedNotices = disState[0];
      var setDismissedNotices = disState[1];
      var nrState = useState([]);
      var notifRecords = nrState[0];
      var setNotifRecords = nrState[1];
      var inboxState = useState(false);
      var inboxOpen = inboxState[0];
      var setInboxOpen = inboxState[1];
      var neState = useState(false);
      var notifExpanded = neState[0];
      var setNotifExpanded = neState[1];
      var nfhState = useState(96);
      var notifFrontH = nfhState[0];
      var setNotifFrontH = nfhState[1];
      var srState = useState('');
      var srAnnouncement = srState[0];
      var setSrAnnouncement = srState[1];
      var nReadState = useState({});
      var clearedInboxIds = nReadState[0];
      var setClearedInboxIds = nReadState[1];
      var toastHostRef = useRef(null);
      var notifHostRef = useRef(null);
      var toastRemainRef = useRef(0);
      var toastDeadlineRef = useRef(0);
      var toastPausedRef = useRef(false);
      var toastTickRef = useRef(0);
      var toastSeqRef = useRef(0);
      var toastActiveRef = useRef(null);
      var origTitleRef = useRef(null);
      var inboxWrapRef = useRef(null);
      var notifFrontRef = useRef(null);
      var revState = useState({});
      var revealedVars = revState[0];
      var setRevealedVars = revState[1];
      var sgStyleState = useState(loadSubgroupCardStyle);
      var subgroupCardStyle = sgStyleState[0];
      var setSubgroupCardStyleState = sgStyleState[1];
      var dwState = useState(loadDialogWaveEnabled);
      var dialogWaveEnabled = dwState[0];
      var setDialogWaveEnabledState = dwState[1];
      var cpTabState = useState('modal');
      var configPreviewTab = cpTabState[0];
      var setConfigPreviewTab = cpTabState[1];
      var wpState = useState(loadWavePalette);
      var wavePalette = wpState[0];
      var setWavePaletteState = wpState[1];
      var wpmState = useState(loadWaveParams);
      var waveParams = wpmState[0];
      var setWaveParamsState = wpmState[1];
      var wTuneState = useState(false);
      var waveTuning = wTuneState[0];
      var setWaveTuning = wTuneState[1];
      var wglState = useState(true);
      var waveWebglOk = wglState[0];
      var setWaveWebglOk = wglState[1];
      var waveIsLight = useWaveIsLight();
      var waveDlgCtrlRef = useRef(null);
      var waveTuneTimerRef = useRef(0);
      var hfState2 = useState(loadHoloFinish);
      var holoFinish = hfState2[0];
      var setHoloFinishState = hfState2[1];
      var pctState = useState(loadProfileCoverTheme);
      var profileCoverTheme = pctState[0];
      var setProfileCoverThemeState = pctState[1];
      var gdcState = useState(loadGlassDefaultCover);
      var glassDefaultCover = gdcState[0];
      var setGlassDefaultCoverState = gdcState[1];
      var gpcState = useState(loadGlassProfileCovers);
      var glassProfileCovers = gpcState[0];
      var setGlassProfileCoversState = gpcState[1];

      function buildUiPrefs(theme, defCover, coverMap) {
        var presets = {};
        if (coverMap && typeof coverMap === 'object') {
          Object.keys(coverMap).forEach(function (k) {
            var ent = coverMap[k];
            if (ent && ent.type === 'preset' && ent.id) presets[k] = ent.id;
          });
        }
        return {
          profileCoverTheme: theme === 'glass' ? 'glass' : 'book',
          glassDefaultCover: defCover || 'auto',
          glassProfilePresets: presets,
        };
      }

      function persistUiPrefsToMeta(theme, defCover, coverMap, okMsg) {
        if (!data || !data.meta) return;
        var nextMeta = Object.assign({}, data.meta, { uiPrefs: buildUiPrefs(theme, defCover, coverMap) });
        callApi('saveMeta', { meta: nextMeta })
          .then(function (res) {
            if (res && res.ok) {
              setData(function (cur) {
                return cur ? Object.assign({}, cur, { meta: res.meta || nextMeta }) : cur;
              });
              if (okMsg) showToast(okMsg);
            }
          })
          .catch(function () {
            /* localStorage copy already attempted; avoid double noise */
          });
      }

      function writeLocalSafe(key, val) {
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(key, val);
            return true;
          }
        } catch (ignored) {
          /* fall through */
        }
        return false;
      }

      function setProfileCoverTheme(theme) {
        var next = theme === 'glass' ? 'glass' : 'book';
        setProfileCoverThemeState(next);
        var lsOk = writeLocalSafe(PROFILE_COVER_THEME_KEY, next);
        if (!lsOk) showToast(tt('cover.storageFail'), true);
        persistUiPrefsToMeta(next, glassDefaultCover, glassProfileCovers, lsOk ? tt('cover.savedToast') : null);
      }

      function setGlassDefaultCover(presetId) {
        var next =
          presetId === 'auto' ||
          GLASS_COVERS.some(function (c) {
            return c.id === presetId;
          })
            ? presetId
            : 'auto';
        setGlassDefaultCoverState(next);
        var lsOk = writeLocalSafe(GLASS_DEFAULT_COVER_KEY, next);
        if (!lsOk) showToast(tt('cover.storageFail'), true);
        persistUiPrefsToMeta(profileCoverTheme, next, glassProfileCovers, lsOk ? tt('cover.savedToast') : null);
      }

      function setProfileGlassCover(profileId, spec) {
        if (profileId == null) return true;
        var key = String(profileId);
        var next = Object.assign({}, glassProfileCovers || {});
        if (!spec) {
          delete next[key];
        } else {
          next[key] = spec;
        }
        var lsOk = writeLocalSafe(GLASS_PROFILE_COVERS_KEY, JSON.stringify(next));
        if (!lsOk) {
          if (spec && spec.type === 'image') {
            showToast(tt('cover.quotaFail'), true);
            return false;
          }
          showToast(tt('cover.storageFail'), true);
        }
        setGlassProfileCoversState(next);
        if (!spec || spec.type === 'preset') {
          persistUiPrefsToMeta(profileCoverTheme, glassDefaultCover, next, lsOk ? tt('cover.savedToast') : null);
        } else if (lsOk) {
          showToast(tt('cover.savedToast'));
        }
        return true;
      }

      function resetAllGlassCovers() {
        var next = {};
        var lsOk = writeLocalSafe(GLASS_PROFILE_COVERS_KEY, '{}');
        setGlassProfileCoversState(next);
        persistUiPrefsToMeta(profileCoverTheme, glassDefaultCover, next, tt('cover.resetAllDone'));
        if (!lsOk) showToast(tt('cover.storageFail'), true);
      }

      function setSubgroupCardStyle(mode) {
        if (sgBoardRef.current) {
          sgBoardPrevRef.current = emCaptureMap(sgBoardRef.current, 'data-flip-sg', 32);
        }
        var next = mode === 'plain' ? 'plain' : 'holo';
        setSubgroupCardStyleState(next);
        try {
          if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(SUBGROUP_STYLE_KEY, next);
        } catch (ignored) {
          /* ignore */
        }
      }

      function setDialogWaveEnabled(on) {
        var next = !!on;
        setDialogWaveEnabledState(next);
        if (next) bumpWaveTuning();
        try {
          if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(DIALOG_WAVE_KEY, next ? '1' : '0');
        } catch (ignored) {
          /* ignore */
        }
      }

      function bumpWaveTuning() {
        setWaveTuning(true);
        if (waveTuneTimerRef.current) clearTimeout(waveTuneTimerRef.current);
        waveTuneTimerRef.current = setTimeout(function () {
          waveTuneTimerRef.current = 0;
          setWaveTuning(false);
        }, 2800);
      }

      function setWavePalette(id) {
        setWavePaletteState(id);
        bumpWaveTuning();
        try {
          if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(WAVE_PALETTE_KEY, id);
        } catch (ignored) {
          /* ignore */
        }
      }

      function setWaveParam(key, val) {
        setWaveParamsState(function (prev) {
          var next = Object.assign({}, prev || WAVE_DEFAULTS);
          next[key] = val;
          try {
            if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(WAVE_PARAMS_KEY, JSON.stringify(next));
          } catch (ignored) {
            /* ignore */
          }
          return next;
        });
        bumpWaveTuning();
      }

      function resetWaveParams() {
        var next = Object.assign({}, WAVE_DEFAULTS);
        setWaveParamsState(next);
        try {
          if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(WAVE_PARAMS_KEY, JSON.stringify(next));
        } catch (ignored) {
          /* ignore */
        }
        bumpWaveTuning();
      }

      function setHoloFinish(id) {
        setHoloFinishState(id);
        try {
          if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(HOLO_FINISH_KEY, id);
        } catch (ignored) {
          /* ignore */
        }
      }

      useEffect(function () {
        return function () {
          if (waveTuneTimerRef.current) clearTimeout(waveTuneTimerRef.current);
        };
      }, []);

      function isVarRevealed(name) {
        if (showValues) return true;
        var key = String(name || '').toUpperCase();
        return key ? revealedVars[key] === true : false;
      }

      function toggleVarReveal(name) {
        var key = String(name || '').toUpperCase();
        if (!key) return;
        setRevealedVars(function (cur) {
          var next = Object.assign({}, cur);
          if (next[key]) delete next[key];
          else next[key] = true;
          return next;
        });
      }

      function areAllVarsRevealed(names) {
        if (showValues) return true;
        var list = (names || [])
          .map(function (n) {
            return String(n || '').toUpperCase();
          })
          .filter(Boolean);
        if (!list.length) return false;
        return list.every(function (k) {
          return revealedVars[k] === true;
        });
      }

      function toggleManyVarsReveal(names, currentlyAllShown) {
        var list = (names || [])
          .map(function (n) {
            return String(n || '').toUpperCase();
          })
          .filter(Boolean);
        if (currentlyAllShown && showValues) {
          setShowValues(false);
        }
        setRevealedVars(function (cur) {
          var next = Object.assign({}, cur);
          list.forEach(function (k) {
            if (currentlyAllShown) delete next[k];
            else next[k] = true;
          });
          return next;
        });
      }
      function stopToastTimers() {
        if (toastTimerRef.current) {
          clearTimeout(toastTimerRef.current);
          toastTimerRef.current = 0;
        }
        if (toastExitTimerRef.current) {
          clearTimeout(toastExitTimerRef.current);
          toastExitTimerRef.current = 0;
        }
        if (toastTickRef.current) {
          clearTimeout(toastTickRef.current);
          toastTickRef.current = 0;
        }
      }

      function dismissToast() {
        stopToastTimers();
        toastActiveRef.current = null;
        var el = toastElRef.current;
        var reduced = sbReducedMotion();
        var dur = reduced ? EM_MOTION.reducedFade : EM_MOTION.toastOut;
        var live = el ? emReadCurrentVisual(el) : null;
        if (el) {
          emCancelAnims(el);
          var off = (EM_MOTION.config && EM_MOTION.config.toast && EM_MOTION.config.toast.offset) || 12;
          emRunWaapi(
            el,
            reduced
              ? [{ opacity: live ? live.opacity : 1 }, { opacity: 0 }]
              : [
                  { transform: live ? live.transform : 'translate3d(0,0,0) scale(1)', opacity: live ? live.opacity : 1 },
                  { transform: 'translate3d(0,' + (-off * 0.6).toFixed(1) + 'px,0) scale(0.96)', opacity: 0 },
                ],
            { duration: dur, easing: EM_MOTION.easeExit, fill: 'forwards' },
            reduced ? 'opacity' : 'transform, opacity',
          );
        }
        setToast(function (cur) {
          return cur ? Object.assign({}, cur, { closing: true }) : null;
        });
        toastExitTimerRef.current = setTimeout(function () {
          toastExitTimerRef.current = 0;
          setToast(null);
        }, dur);
      }

      function scheduleToastAutoClose(durationMs, isAction) {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        if (toastTickRef.current) clearTimeout(toastTickRef.current);
        if (!durationMs || durationMs <= 0) return;
        toastRemainRef.current = durationMs;
        toastDeadlineRef.current = Date.now() + durationMs;
        toastTimerRef.current = setTimeout(function () {
          toastTimerRef.current = 0;
          if (!toastPausedRef.current) dismissToast();
        }, durationMs);
        if (isAction) {
          var tick = function () {
            toastTickRef.current = 0;
            if (toastPausedRef.current) return;
            var left = Math.max(0, toastDeadlineRef.current - Date.now());
            setToast(function (cur) {
              return cur && !cur.closing ? Object.assign({}, cur, { remainMs: left }) : cur;
            });
            if (left > 0) toastTickRef.current = setTimeout(tick, 120);
          };
          toastTickRef.current = setTimeout(tick, 120);
        }
      }

      function pauseToast() {
        if (toastPausedRef.current) return;
        if (!toastActiveRef.current || toastActiveRef.current.kind === 'progress') return;
        toastPausedRef.current = true;
        if (toastTimerRef.current) {
          clearTimeout(toastTimerRef.current);
          toastTimerRef.current = 0;
          toastRemainRef.current = Math.max(400, toastDeadlineRef.current - Date.now());
        }
        if (toastTickRef.current) {
          clearTimeout(toastTickRef.current);
          toastTickRef.current = 0;
        }
      }

      function resumeToast() {
        if (!toastPausedRef.current) return;
        toastPausedRef.current = false;
        var cur = toastActiveRef.current;
        if (!cur || cur.kind === 'progress' || cur.sticky) return;
        scheduleToastAutoClose(toastRemainRef.current || 2000, cur.kind === 'action');
      }

      function announceSR(text) {
        var s = String(text || '').trim();
        if (!s) return;
        setSrAnnouncement('');
        setTimeout(function () {
          setSrAnnouncement(s);
        }, 16);
      }

      function pushNotification(item) {
        if (!item || !item.id) return;
        var ts = new Date();
        var hh = String(ts.getHours()).padStart(2, '0');
        var mm = String(ts.getMinutes()).padStart(2, '0');
        var entry = Object.assign({ time: hh + ':' + mm, sticky: false, warn: false }, item);
        setNotifRecords(function (prev) {
          var filtered = prev.filter(function (x) {
            return x.id !== entry.id;
          });
          return [entry].concat(filtered).slice(0, 20);
        });
        setDismissedNotices(function (cur) {
          if (!cur[entry.id]) return cur;
          var next = Object.assign({}, cur);
          delete next[entry.id];
          return next;
        });
        announceSR((entry.title ? entry.title + ': ' : '') + (entry.text || ''));
      }

      function showToast(msg, optsOrErr) {
        var opts = typeof optsOrErr === 'object' && optsOrErr !== null ? optsOrErr : { error: !!optsOrErr };
        var kind = opts.kind || (opts.actionLabel ? 'action' : 'status');
        var isErr = !!opts.error;
        var isWarn = !!opts.warn;
        var text = String(msg || '');
        var defaultDur =
          kind === 'progress' ? 0 : kind === 'action' ? 5600 : isErr ? 4500 : Math.min(5000, Math.max(3000, 2200 + text.length * 60));
        var duration = typeof opts.duration === 'number' ? opts.duration : defaultDur;
        var sheen = opts.sheen != null ? !!opts.sheen : kind === 'status' && !isErr && !isWarn;
        var id = opts.id || 't' + ++toastSeqRef.current;
        stopToastTimers();
        toastPausedRef.current = false;
        var next = {
          id: id,
          kind: kind,
          msg: text,
          error: isErr,
          warn: isWarn,
          sheen: sheen,
          actionLabel: opts.actionLabel || null,
          onAction: typeof opts.onAction === 'function' ? opts.onAction : null,
          duration: duration,
          remainMs: duration,
          closing: false,
          swapped: false,
          swapOut: false,
          sticky: !!opts.sticky,
          seq: ++toastSeqRef.current,
        };
        toastActiveRef.current = next;
        setToast(next);
        if (text) announceSR(text);
        if (duration > 0 && !next.sticky) {
          scheduleToastAutoClose(duration, kind === 'action');
        }
        return id;
      }

      function updateToastProgress(id, patch) {
        var cur = toastActiveRef.current;
        if (!cur || (id && cur.id !== id)) {
          showToast(patch.msg, Object.assign({ kind: 'status' }, patch));
          return;
        }
        stopToastTimers();
        toastPausedRef.current = false;
        setToast(function (t) {
          return t ? Object.assign({}, t, { swapOut: true }) : t;
        });
        setTimeout(
          function () {
            var nextKind = patch.kind || (patch.actionLabel ? 'action' : 'status');
            var text = String(patch.msg || '');
            var isErr = !!patch.error;
            var isWarn = !!patch.warn;
            var duration = typeof patch.duration === 'number' ? patch.duration : nextKind === 'action' ? 5600 : isErr ? 4800 : 3200;
            var updated = {
              id: cur.id,
              kind: nextKind,
              msg: text,
              error: isErr,
              warn: isWarn,
              sheen: patch.sheen != null ? !!patch.sheen : !isErr && !isWarn,
              actionLabel: patch.actionLabel || null,
              onAction: typeof patch.onAction === 'function' ? patch.onAction : null,
              duration: duration,
              remainMs: duration,
              closing: false,
              swapOut: false,
              swapped: true,
              sticky: !!patch.sticky,
              seq: ++toastSeqRef.current,
            };
            toastActiveRef.current = updated;
            setToast(updated);
            if (text) announceSR(text);
            if (duration > 0 && !updated.sticky) {
              scheduleToastAutoClose(duration, nextKind === 'action');
            }
          },
          sbReducedMotion() ? 60 : 180,
        );
      }

      useEffect(function () {
        return function () {
          stopToastTimers();
          if (origTitleRef.current != null && typeof document !== 'undefined') {
            try {
              document.title = origTitleRef.current;
            } catch (ignored) {
              /* ignore */
            }
          }
        };
      }, []);

      useEffect(
        function () {
          if (!inboxOpen) return undefined;
          function onDown(e) {
            if (inboxWrapRef.current && e.target && !inboxWrapRef.current.contains(e.target)) {
              setInboxOpen(false);
            }
          }
          document.addEventListener('mousedown', onDown);
          return function () {
            document.removeEventListener('mousedown', onDown);
          };
        },
        [inboxOpen],
      );

      useEffect(
        function () {
          if (!toast) {
            emHidePopover(toastHostRef.current);
            return;
          }
          emShowPopover(toastHostRef.current);
          function onKey(e) {
            if (e && e.key === 'Escape' && !dialogRef.current) {
              dismissToast();
            }
          }
          window.addEventListener('keydown', onKey);
          return function () {
            window.removeEventListener('keydown', onKey);
          };
        },
        [toast && toast.seq],
      );

      var load = useCallback(function (force) {
        var seq = ++loadSeqRef.current;
        // 已有数据时点刷新不清空列表：保留旧数据，仅用 loading 切刷新按钮的 spinning/disabled；无数据才显示占位。
        if (!prevItemsRef.current) setLoading(true);
        setError(null);
        // 用户主动刷新时带 force，绕过 Host 侧 10s 读取缓存，确保读到最新配置。
        callApi('list', force === true ? { force: true } : {})
          .then(function (res) {
            if (seq !== loadSeqRef.current) return;
            if (!res || !res.ok) throw new Error((res && res.message) || 'unknown');
            var nextItems = res.items || [];
            var snap = {};
            nextItems.forEach(function (it) {
              snap[it.name] = it;
            });
            var prev = prevItemsRef.current;
            if (prev) {
              var added = {};
              var updated = {};
              nextItems.forEach(function (it) {
                var p = prev[it.name];
                if (!p) added[it.name] = true;
                else if (p.value !== it.value || (p.sources || []).join(',') !== (it.sources || []).join(',')) updated[it.name] = true;
              });
              var removed = Object.keys(prev).filter(function (n) {
                return !Object.prototype.hasOwnProperty.call(snap, n);
              });
              setChanges({ added: added, updated: updated, removed: removed });
            }
            var hadPrev = !!prevItemsRef.current;
            prevItemsRef.current = snap;
            var loadedMeta = res.meta || { groups: [], tags: [], entries: {} };
            if (!hadPrev && loadedMeta.uiPrefs && typeof loadedMeta.uiPrefs === 'object') {
              var up = loadedMeta.uiPrefs;
              if (up.profileCoverTheme === 'glass' || up.profileCoverTheme === 'book') {
                setProfileCoverThemeState(up.profileCoverTheme);
                writeLocalSafe(PROFILE_COVER_THEME_KEY, up.profileCoverTheme);
              }
              if (
                up.glassDefaultCover === 'auto' ||
                (typeof up.glassDefaultCover === 'string' &&
                  GLASS_COVERS.some(function (c) {
                    return c.id === up.glassDefaultCover;
                  }))
              ) {
                setGlassDefaultCoverState(up.glassDefaultCover);
                writeLocalSafe(GLASS_DEFAULT_COVER_KEY, up.glassDefaultCover);
              }
              if (up.glassProfilePresets && typeof up.glassProfilePresets === 'object') {
                setGlassProfileCoversState(function (cur) {
                  var merged = Object.assign({}, cur || {});
                  var changed = false;
                  Object.keys(up.glassProfilePresets).forEach(function (k) {
                    if (!merged[k]) {
                      merged[k] = { type: 'preset', id: up.glassProfilePresets[k] };
                      changed = true;
                    }
                  });
                  if (changed) writeLocalSafe(GLASS_PROFILE_COVERS_KEY, JSON.stringify(merged));
                  return changed ? merged : cur;
                });
              }
            }
            setData({
              items: nextItems,
              meta: loadedMeta,
              unsupported: res.unsupported === true,
              degraded: res.degraded === true,
            });
            setLoading(false);
            if (!hadPrev && !sbReducedMotion()) {
              setJustLoaded(true);
              setTimeout(function () {
                setJustLoaded(false);
              }, 620);
            }
          })
          .catch(function (e) {
            if (seq !== loadSeqRef.current) return;
            var mapped = mapApiError(e);
            if (prevItemsRef.current) {
              showToast(tt(mapped.titleKey), {
                kind: 'action',
                error: true,
                actionLabel: tt('empty.tryAgain'),
                onAction: function () {
                  load(true);
                },
              });
            } else setError(mapped);
            setLoading(false);
          });
      }, []);
      useEffect(
        function () {
          load();
        },
        [load],
      );
      useEffect(function () {
        panelVisible = true;
        return function () {
          panelVisible = false;
        };
      }, []);
      useEffect(
        function () {
          var t = setTimeout(function () {
            if (profileGridRef.current) {
              profileGridPrevRef.current = emCaptureMap(profileGridRef.current, 'data-flip-profile', 48);
            }
            if (varsListRef.current) {
              varsListPrevRef.current = emCaptureMap(varsListRef.current, 'data-flip-var', 44);
            }
            setDebouncedQuery(query);
          }, 180);
          return function () {
            clearTimeout(t);
          };
        },
        [query],
      );
      /* 记录最近点击/聚焦的控件与精确坐标，用于弹窗与预览窗体定位动画原点。 */
      useEffect(function () {
        function onCapture(e) {
          var t = e && e.target;
          if (!t || typeof t.closest !== 'function') return;
          if (t.closest('.em-overlay') || t.closest('.em-tuner')) return;
          if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
            lastClickPtRef.current = { x: e.clientX, y: e.clientY };
          }
          var hit = t.closest('.em-book, .em-gfolder, .em-pcard, .em-holo-wrap, button, [role="button"], .em-overflow-item');
          if (hit) lastTriggerRef.current = hit;
        }
        function onKeyCapture(e) {
          if (e && (e.key === 'Enter' || e.key === ' ')) {
            lastTriggerRef.current = null;
            lastClickPtRef.current = null;
          }
          if (e && (e.ctrlKey || e.metaKey) && e.shiftKey && String(e.key || '').toLowerCase() === 'm') {
            e.preventDefault();
            setTunerOpenState(function (v) {
              var next = !v;
              try {
                if (typeof window !== 'undefined' && window.localStorage) {
                  window.localStorage.setItem(MOTION_TUNER_OPEN_KEY, next ? '1' : '0');
                }
              } catch (ignored) {
                /* ignore */
              }
              return next;
            });
          }
        }
        document.addEventListener('pointerdown', onCapture, true);
        document.addEventListener('keydown', onKeyCapture, true);
        return function () {
          document.removeEventListener('pointerdown', onCapture, true);
          document.removeEventListener('keydown', onKeyCapture, true);
        };
      }, []);
      /* 同步动效配置与播放倍率到全局令牌及 top-layer popover 宿主。 */
      useEffect(
        function () {
          emSyncMotionGlobals(motionCfg, playbackSpeed);
          var vars = emBuildMotionCssVars(motionCfg, playbackSpeed);
          if (toastHostRef.current) emApplyMotionVarsToNode(toastHostRef.current, vars);
          if (notifHostRef.current) emApplyMotionVarsToNode(notifHostRef.current, vars);
        },
        [motionCfg, playbackSpeed],
      );
      /* Toast 入场：弹簧 linear() 从顶部边缘滑入，中断时无缝衔接。 */
      useLayoutEffect(
        function () {
          var el = toastElRef.current;
          if (!toast || toast.closing || !el) return;
          var reduced = sbReducedMotion();
          var cfg = (EM_MOTION.config && EM_MOTION.config.toast) || EM_MOTION_DEFAULTS.toast;
          var off = cfg.offset || 12;
          var sp = emSampleSpring({ stiffness: 600, damping: 30, durationMs: cfg.duration, steps: 22 });
          var dur = reduced ? EM_MOTION.reducedFade : emScaleDur(sp.durationMs, cfg.speed);
          emCancelAnims(el);
          if (reduced) {
            emRunWaapi(el, [{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'ease-out' }, 'opacity');
          } else {
            emRunWaapi(
              el,
              [{ transform: 'translate3d(0,' + -off + 'px,0) scale(0.96)' }, { transform: 'translate3d(0,0,0) scale(1)' }],
              { duration: dur, easing: emSupportsLinear() ? sp.linear : EM_MOTION.easeBounce },
              'transform',
            );
            emRunWaapi(
              el,
              [{ opacity: 0 }, { opacity: 1 }],
              { duration: Math.max(70, Math.round(dur * 0.35)), easing: 'ease-out' },
              'opacity',
            );
          }
        },
        [toast && toast.id, toast && toast.seq],
      );
      /* 弹窗首次打开时：2c 居中弹簧面板 / 2d 点击点预览窗体 + 背景退让（1d）。 */
      useLayoutEffect(
        function () {
          var curType = dialog ? dialog.type : null;
          var prevType = dialogPrevTypeRef.current;
          dialogPrevTypeRef.current = curType;
          if (!dialog || prevType) return;
          var el = overlayElRef.current;
          var dlg = dialogElRef.current;
          if (!el || !dlg) return;
          var reduced = sbReducedMotion();
          var isPreview = dialog.type === 'columnDetail' || dialog.type === 'subgroupEdit';
          var liveOverlay = emReadCurrentVisual(el);
          var liveDlg = emReadCurrentVisual(dlg);
          emCancelAnims(el);
          emCancelAnims(dlg);
          if (reduced) {
            emRunWaapi(
              el,
              [{ opacity: liveOverlay ? liveOverlay.opacity : 0 }, { opacity: 1 }],
              { duration: EM_MOTION.reducedFade, easing: 'ease-out' },
              'opacity',
            );
            emRunWaapi(
              dlg,
              [{ opacity: liveDlg ? liveDlg.opacity : 0 }, { opacity: 1 }],
              { duration: EM_MOTION.reducedFade, easing: 'ease-out' },
              'opacity',
            );
          } else if (isPreview) {
            var pCfg = (EM_MOTION.config && EM_MOTION.config.preview) || EM_MOTION_DEFAULTS.preview;
            var pSp = emSampleSpring({ stiffness: 600, damping: pCfg.damping, steps: 24 });
            var pDur = emScaleDur(pSp.durationMs, pCfg.speed);
            var pOpDur = emScaleDur(110, pCfg.speed);
            var dr = emSnapRect(dlg);
            var pt = lastClickPtRef.current;
            var originCss = pt && dr ? emClampOrigin(pt.x, pt.y, dr) : 'center center';
            dlg.style.transformOrigin = originCss;
            emRunWaapi(el, [{ opacity: 0 }, { opacity: 1 }], { duration: EM_MOTION.recedeDur, easing: EM_MOTION.easeRecede }, 'opacity');
            emRunWaapi(
              dlg,
              [{ transform: 'scale(' + pCfg.startScale + ')' }, { transform: 'scale(1)' }],
              { duration: pDur, easing: emSupportsLinear() ? pSp.linear : EM_MOTION.easeBounce },
              'transform',
            );
            emRunWaapi(dlg, [{ opacity: 0 }, { opacity: 1 }], { duration: pOpDur, easing: 'ease-out' }, 'opacity');
            /* 窗体内按钮滞后 60ms，使用更柔和弹簧 (k=640, c=38)。 */
            var btnSp = emSampleSpring({ stiffness: 640, damping: 38, steps: 20 });
            var btnDur = emScaleDur(btnSp.durationMs, pCfg.speed);
            var btnDelay = emScaleDur(60, pCfg.speed);
            var dlgBtns = dlg.querySelectorAll('.em-dialog-head .em-icon-btn, .em-dialog-foot button');
            for (var bi = 0; bi < dlgBtns.length; bi++) {
              emCancelAnims(dlgBtns[bi]);
              emRunWaapi(
                dlgBtns[bi],
                [
                  { transform: 'scale(0.7)', opacity: 0 },
                  { transform: 'scale(1)', opacity: 1 },
                ],
                {
                  duration: btnDur,
                  delay: btnDelay,
                  easing: emSupportsLinear() ? btnSp.linear : EM_MOTION.ease,
                  fill: 'backwards',
                },
                'transform, opacity',
              );
            }
          } else {
            var cCfg = (EM_MOTION.config && EM_MOTION.config.panel) || EM_MOTION_DEFAULTS.panel;
            var cSp = emSampleSpring({ mode: 'zeta', dampingRatio: cCfg.dampingRatio, durationMs: 180, steps: 20 });
            var useLin = emSupportsLinear();
            var cDur = emScaleDur(useLin ? cSp.durationMs : 150, cCfg.speed);
            var cOpDur = emScaleDur(80, cCfg.speed);
            dlg.style.transformOrigin = 'center center';
            emRunWaapi(el, [{ opacity: 0 }, { opacity: 1 }], { duration: EM_MOTION.recedeDur, easing: EM_MOTION.easeRecede }, 'opacity');
            emRunWaapi(
              dlg,
              [{ transform: 'translate3d(0,8px,0) scale(' + cCfg.startScale + ')' }, { transform: 'translate3d(0,0,0) scale(1)' }],
              { duration: cDur, easing: useLin ? cSp.linear : EM_MOTION.dialogFallbackCurve },
              'transform',
            );
            emRunWaapi(dlg, [{ opacity: 0 }, { opacity: 1 }], { duration: cOpDur, easing: 'ease-out' }, 'opacity');
            var bodyNodes = dlg.querySelectorAll('.em-dialog-body, .em-dialog-foot');
            var leadMs = emScaleDur(24, cCfg.speed);
            for (var i = 0; i < bodyNodes.length; i++) {
              emCancelAnims(bodyNodes[i]);
              emRunWaapi(
                bodyNodes[i],
                [
                  { opacity: 0, transform: 'translate3d(0,6px,0)' },
                  { opacity: 1, transform: 'translate3d(0,0,0)' },
                ],
                { duration: Math.max(120, cDur), delay: leadMs, easing: EM_MOTION.ease, fill: 'backwards' },
                'transform, opacity',
              );
            }
          }
          try {
            var firstFocus = dlg.querySelector(
              'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)',
            );
            if (firstFocus && typeof firstFocus.focus === 'function') firstFocus.focus({ preventScroll: true });
          } catch (ignored) {
            /* ignore */
          }
        },
        [dialog],
      );
      /* 溢出菜单：展开/收起过渡生命周期 + 视口翻转检测 + 指针滑动高亮。 */
      useEffect(
        function () {
          if (ovTimerRef.current) {
            clearTimeout(ovTimerRef.current);
            ovTimerRef.current = 0;
          }
          if (ovRafRef.current) {
            cancelAnimationFrame(ovRafRef.current);
            ovRafRef.current = 0;
          }
          if (openOverflow) {
            if (ovHlRef.current) ovHlRef.current.style.opacity = '0';
            setOverflowMounted(true);
            if (sbReducedMotion()) {
              setOverflowVisible(true);
            } else {
              ovRafRef.current = requestAnimationFrame(function () {
                if (ovMenuRef.current && typeof ovMenuRef.current.getBoundingClientRect === 'function') {
                  var mr = ovMenuRef.current.getBoundingClientRect();
                  var vw = window.innerWidth || 0;
                  var vh = window.innerHeight || 0;
                  var flipY = vh > 0 && mr.bottom > vh - 12 && mr.top > mr.height + 16;
                  var flipX = vw > 0 && mr.left < 8;
                  setOvFlip(function (prev) {
                    return prev.x === flipX && prev.y === flipY ? prev : { x: flipX, y: flipY };
                  });
                }
                ovRafRef.current = requestAnimationFrame(function () {
                  setOverflowVisible(true);
                });
              });
            }
          } else {
            setOverflowVisible(false);
            if (overflowMounted) {
              ovTimerRef.current = setTimeout(
                function () {
                  setOverflowMounted(false);
                  ovTimerRef.current = 0;
                },
                sbReducedMotion() ? EM_MOTION.reducedFade : EM_MOTION.menuClose,
              );
            }
          }
          return function () {
            if (ovTimerRef.current) clearTimeout(ovTimerRef.current);
            if (ovRafRef.current) cancelAnimationFrame(ovRafRef.current);
          };
        },
        [openOverflow],
      );
      /* 通知收件箱弹层：与溢出菜单相同的 2a 展开/收起生命周期。 */
      useEffect(
        function () {
          if (inboxTimerRef.current) {
            clearTimeout(inboxTimerRef.current);
            inboxTimerRef.current = 0;
          }
          if (inboxRafRef.current) {
            cancelAnimationFrame(inboxRafRef.current);
            inboxRafRef.current = 0;
          }
          if (inboxOpen) {
            setInboxMounted(true);
            if (sbReducedMotion()) {
              setInboxVisible(true);
            } else {
              inboxRafRef.current = requestAnimationFrame(function () {
                inboxRafRef.current = requestAnimationFrame(function () {
                  setInboxVisible(true);
                });
              });
            }
          } else {
            setInboxVisible(false);
            if (inboxMounted) {
              inboxTimerRef.current = setTimeout(
                function () {
                  setInboxMounted(false);
                  inboxTimerRef.current = 0;
                },
                sbReducedMotion() ? EM_MOTION.reducedFade : EM_MOTION.menuClose,
              );
            }
          }
          return function () {
            if (inboxTimerRef.current) clearTimeout(inboxTimerRef.current);
            if (inboxRafRef.current) cancelAnimationFrame(inboxRafRef.current);
          };
        },
        [inboxOpen],
      );
      /* 清理定时器和共享过渡层，防止卸载后悬空节点。 */
      useEffect(function () {
        return function () {
          emClearDetailGhost();
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          if (toastExitTimerRef.current) clearTimeout(toastExitTimerRef.current);
          if (dialogCloseTimerRef.current) clearTimeout(dialogCloseTimerRef.current);
          if (inboxTimerRef.current) clearTimeout(inboxTimerRef.current);
          if (inboxRafRef.current) cancelAnimationFrame(inboxRafRef.current);
        };
      }, []);
      /* 主视图切换方向过渡（2j：8px 方向滑入，opacity 160ms，曲线 0.22,1,0.36,1）。 */
      useLayoutEffect(
        function () {
          var dir = viewDirRef.current;
          if (!dir) return;
          viewDirRef.current = 0;
          var el = bodyPaneRef.current;
          if (!el) return;
          emCancelAnims(el);
          if (sbReducedMotion()) {
            emRunWaapi(el, [{ opacity: 0.45 }, { opacity: 1 }], { duration: EM_MOTION.reducedFade, easing: 'ease-out' }, 'opacity');
          } else {
            var tCfg = (EM_MOTION.config && EM_MOTION.config.tab) || EM_MOTION_DEFAULTS.tab;
            var off = tCfg.offset || 8;
            emRunWaapi(
              el,
              [{ transform: 'translate3d(' + (dir > 0 ? off : -off) + 'px,0,0)' }, { transform: 'translate3d(0,0,0)' }],
              { duration: EM_MOTION.tabIn, easing: EM_MOTION.ease },
              'transform',
            );
            emRunWaapi(el, [{ opacity: 0 }, { opacity: 1 }], { duration: EM_MOTION.tabOpacity, easing: 'ease-out' }, 'opacity');
          }
        },
        [viewKind, flatView],
      );
      /* 变量列表首次加载/切换进入：前 8 项 30ms 错峰上升 8px。 */
      useLayoutEffect(
        function () {
          if (viewKind !== 'vars' || !varsListRef.current) {
            varsLoadedAnimRef.current = false;
            return;
          }
          if (varsLoadedAnimRef.current) return;
          varsLoadedAnimRef.current = true;
          var reduced = sbReducedMotion();
          var rows = varsListRef.current.querySelectorAll('[data-flip-var]');
          var lCfg = (EM_MOTION.config && EM_MOTION.config.list) || EM_MOTION_DEFAULTS.list;
          var off = lCfg.offset || 8;
          var step = EM_MOTION.stagger || 30;
          var limit = Math.min(rows.length, 32);
          for (var i = 0; i < limit; i++) {
            var rEl = rows[i];
            var delay = reduced ? 0 : emStaggerDelay(i, step, EM_MOTION.staggerCap);
            emCancelAnims(rEl);
            if (reduced) {
              emRunWaapi(rEl, [{ opacity: 0 }, { opacity: 1 }], { duration: EM_MOTION.reducedFade, easing: 'ease-out' }, 'opacity');
            } else {
              emRunWaapi(
                rEl,
                [
                  { opacity: 0, transform: 'translate3d(0,' + off + 'px,0)' },
                  { opacity: 1, transform: 'translate3d(0,0,0)' },
                ],
                { duration: EM_MOTION.searchFlip, delay: delay, easing: EM_MOTION.ease, fill: delay > 0 ? 'backwards' : 'none' },
                'transform, opacity',
              );
            }
          }
        },
        [viewKind, loading],
      );
      /* 外观配置页预览 Tab 切换（2j：方向 8px 滑入）。 */
      useLayoutEffect(
        function () {
          var dir = configPreviewDirRef.current;
          if (!dir || !configPreviewRef.current) return;
          configPreviewDirRef.current = 0;
          var el = configPreviewRef.current;
          emCancelAnims(el);
          if (sbReducedMotion()) {
            emRunWaapi(el, [{ opacity: 0.45 }, { opacity: 1 }], { duration: EM_MOTION.reducedFade, easing: 'ease-out' }, 'opacity');
          } else {
            var tCfg = (EM_MOTION.config && EM_MOTION.config.tab) || EM_MOTION_DEFAULTS.tab;
            var off = tCfg.offset || 8;
            emRunWaapi(
              el,
              [{ transform: 'translate3d(' + (dir > 0 ? off : -off) + 'px,0,0)' }, { transform: 'translate3d(0,0,0)' }],
              { duration: EM_MOTION.tabIn, easing: EM_MOTION.ease },
              'transform',
            );
            emRunWaapi(el, [{ opacity: 0 }, { opacity: 1 }], { duration: EM_MOTION.tabOpacity, easing: 'ease-out' }, 'opacity');
          }
        },
        [configPreviewTab],
      );
      /* 搜索过滤前先记一次位置，变化后执行 FLIP（配置单网格 + 变量列表前 44 项）。 */
      useLayoutEffect(
        function () {
          if (lastSearchQueryRef.current === debouncedQuery) return;
          lastSearchQueryRef.current = debouncedQuery;
          if (profileGridRef.current && profileGridPrevRef.current) {
            emFlipMap(profileGridRef.current, 'data-flip-profile', profileGridPrevRef.current, {
              duration: EM_MOTION.searchFlip,
              easing: EM_MOTION.easeMove,
              gridRowAware: true,
              fadeEnter: true,
              maxItems: 48,
            });
          }
          if (varsListRef.current && varsListPrevRef.current) {
            emFlipMap(varsListRef.current, 'data-flip-var', varsListPrevRef.current, {
              duration: EM_MOTION.searchFlip,
              easing: EM_MOTION.easeMove,
              fadeEnter: true,
              maxItems: 44,
            });
          }
          profileGridPrevRef.current = null;
          varsListPrevRef.current = null;
        },
        [debouncedQuery],
      );
      /* 全息卡片 ⇄ 普通子组卡片切换 FLIP（只作用于外层容器，不碰内部 3D 变换）。 */
      useLayoutEffect(
        function () {
          if (!sgBoardRef.current || !sgBoardPrevRef.current) return;
          emFlipMap(sgBoardRef.current, 'data-flip-sg', sgBoardPrevRef.current, {
            duration: EM_MOTION.holoFlip,
            easing: EM_MOTION.ease,
            scaleSize: true,
            gridRowAware: false,
            maxItems: 32,
          });
          sgBoardPrevRef.current = null;
        },
        [subgroupCardStyle],
      );
      /* Notice 横幅关闭后剩余条目平滑滑动补位。 */
      useLayoutEffect(
        function () {
          if (!noticesRef.current || !noticesPrevRef.current) return;
          emFlipMap(noticesRef.current, 'data-flip-notice', noticesPrevRef.current, {
            duration: EM_MOTION.noticeClose,
            easing: EM_MOTION.ease,
            maxItems: 8,
          });
          noticesPrevRef.current = null;
        },
        [dismissedNotices],
      );
      /* 配置单书本卡片 ⇄ 详情页共享元素过渡（平滑曲线 + 滚动位置恢复 + 无重影交接 + 邻卡错峰）。 */
      useLayoutEffect(
        function () {
          var tr = detailTransRef.current;
          if (!tr) return;
          detailTransRef.current = null;
          var reduced = sbReducedMotion();

          if (tr.dir === 'forward' && selectedProfileId) {
            if (scrollRef.current) {
              try {
                scrollRef.current.scrollTop = 0;
              } catch (ignored) {
                /* ignore */
              }
            }
            var head = detailHeadRef.current;
            var summary = detailSummaryRef.current;
            var title = detailTitleRef.current;
            var headRect = emSnapRect(head);
            var sumRect = summary ? emSnapRect(summary) : null;
            var heroRect = headRect
              ? {
                  left: headRect.left,
                  top: headRect.top,
                  width: headRect.width,
                  height: sumRect ? Math.max(headRect.height, sumRect.top + sumRect.height - headRect.top) : headRect.height,
                  radius: '12px',
                }
              : null;
            var toTitleRect = emSnapRect(title);
            var toFs = 13.5;
            var toFw = '600';
            if (title && window.getComputedStyle) {
              try {
                var tcs = window.getComputedStyle(title);
                toFs = parseFloat(tcs.fontSize) || 13.5;
                toFw = tcs.fontWeight || '600';
              } catch (ignored) {
                /* ignore */
              }
            }
            var useGhost = !reduced && tr.fromRect && heroRect && emInViewport(tr.fromRect);
            if (useGhost) {
              emRunDetailGhost({
                dir: 'forward',
                variant: tr.variant,
                coverStyle: tr.coverStyle,
                isDark: tr.isDark,
                isFrost: tr.isFrost,
                glow: tr.glow,
                fromRect: tr.fromRect,
                toRect: heroRect,
                titleText: tr.titleText,
                fromTitleRect: tr.fromTitleRect,
                toTitleRect: toTitleRect,
                fromTitleFontSize: tr.fromTitleFontSize,
                toTitleFontSize: toFs,
                toTitleFontWeight: toFw,
                realTitleEl: title,
                duration: EM_MOTION.detailOpen,
                easing: EM_MOTION.easeBook,
                cleanup: function () {
                  if (title) {
                    emCancelAnims(title);
                    title.style.opacity = '';
                  }
                },
              });
            }
            if (bodyPaneRef.current) {
              emCancelAnims(bodyPaneRef.current);
              emRunWaapi(
                bodyPaneRef.current,
                reduced
                  ? [{ opacity: 0 }, { opacity: 1 }]
                  : [
                      { opacity: useGhost ? 0.01 : 0, offset: 0 },
                      { opacity: useGhost ? 0.18 : 0.4, offset: 0.28 },
                      { opacity: 1, offset: 1 },
                    ],
                { duration: reduced ? EM_MOTION.reducedFade : EM_MOTION.detailOpen, easing: EM_MOTION.easeBook },
              );
            }
            if (!reduced && sgBoardRef.current) {
              var sgCards = sgBoardRef.current.querySelectorAll('[data-flip-sg]');
              var sgCfg = (EM_MOTION.config && EM_MOTION.config.list) || EM_MOTION_DEFAULTS.list;
              var sgOff = sgCfg.offset || 8;
              var sgStep = EM_MOTION.stagger || 30;
              var sgCap = Math.min(sgCards.length, 32);
              for (var si = 0; si < sgCap; si++) {
                var sc = sgCards[si];
                emCancelAnims(sc);
                emRunWaapi(
                  sc,
                  [
                    { opacity: 0, transform: 'translate3d(0,' + sgOff + 'px,0)' },
                    { opacity: 1, transform: 'translate3d(0,0,0)' },
                  ],
                  {
                    duration: EM_MOTION.searchFlip,
                    delay: 80 + emStaggerDelay(si, sgStep, EM_MOTION.staggerCap),
                    easing: EM_MOTION.ease,
                    fill: 'backwards',
                  },
                  'transform, opacity',
                );
              }
            }
          } else if (tr.dir === 'back' && !selectedProfileId) {
            if (scrollRef.current) {
              try {
                scrollRef.current.scrollTop = bookGridScrollTopRef.current || 0;
              } catch (ignored) {
                /* ignore */
              }
            }
            var targetId = tr.profileId;
            var allBooks = profileGridRef.current ? profileGridRef.current.querySelectorAll('[data-flip-profile]') : [];
            var bookEl = null;
            var bookIdx = -1;
            for (var bi = 0; bi < allBooks.length; bi++) {
              if (allBooks[bi].getAttribute('data-flip-profile') === String(targetId)) {
                bookEl = allBooks[bi];
                bookIdx = bi;
                break;
              }
            }
            var bookGeom = bookEl ? emMeasureBookRest(bookEl) : null;
            var bookRect = bookGeom ? bookGeom.coverRect : null;
            var canMorph = !reduced && tr.fromRect && bookRect && emInViewport(bookRect);

            if (canMorph && bookEl) {
              var isGlassBack = !!(bookGeom && bookGeom.variant === 'glass');
              var landingEl = bookEl;
              if (!isGlassBack) landingEl.classList.add('em-book-landing');
              emRunDetailGhost({
                dir: 'back',
                variant: bookGeom.variant,
                coverStyle: bookGeom.coverStyle,
                isDark: bookGeom.isDark,
                isFrost: bookGeom.isFrost,
                glow: bookGeom.glow,
                landingEl: isGlassBack ? landingEl : null,
                fromRect: tr.fromRect,
                toRect: bookRect,
                titleText: tr.titleText,
                fromTitleRect: tr.fromTitleRect,
                toTitleRect: bookGeom.titleRect,
                fromTitleFontSize: tr.fromTitleFontSize || 13.5,
                toTitleFontSize: bookGeom.titleFs || 23,
                toTitleFontWeight: bookGeom.titleFw || '700',
                duration: EM_MOTION.detailClose,
                easing: EM_MOTION.easeBook,
                cleanup: function () {
                  if (isGlassBack) {
                    emCancelAnims(landingEl);
                    landingEl.style.opacity = '';
                  } else {
                    landingEl.classList.remove('em-book-landing');
                  }
                },
              });
            }
            if (bodyPaneRef.current) {
              emCancelAnims(bodyPaneRef.current);
              emRunWaapi(
                bodyPaneRef.current,
                reduced ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: canMorph ? 0.35 : 0 }, { opacity: 1 }],
                { duration: reduced ? EM_MOTION.reducedFade : Math.round(EM_MOTION.detailClose * 0.75), easing: EM_MOTION.easeBook },
              );
            }
            if (!reduced && allBooks.length) {
              for (var oi = 0; oi < allBooks.length; oi++) {
                if (allBooks[oi] === bookEl) continue;
                var ob = allBooks[oi];
                var dist = bookIdx >= 0 ? Math.min(4, Math.abs(oi - bookIdx)) : Math.min(4, oi);
                emCancelAnims(ob);
                emRunWaapi(
                  ob,
                  [
                    { opacity: 0, transform: 'translate3d(0,10px,0) scale(0.965)' },
                    { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' },
                  ],
                  {
                    duration: 380,
                    delay: dist * 26,
                    easing: EM_MOTION.easeBook,
                    fill: 'backwards',
                  },
                );
              }
            }
            if (bookEl && tr.restoreFocus) {
              var coverBtn = bookEl.querySelector('.em-book-cover, .em-gfolder-hit');
              if (coverBtn && typeof coverBtn.focus === 'function') {
                try {
                  coverBtn.focus({ preventScroll: true });
                } catch (ignored) {
                  /* ignore */
                }
              }
            }
          }
        },
        [selectedProfileId],
      );
      /* 键盘可关闭：Esc 关闭当前对话框。 */
      useEffect(
        function () {
          if (!dialog) return undefined;
          function onKey(e) {
            if (e && e.key === 'Escape') {
              e.stopPropagation();
              setDialog(null);
            }
          }
          window.addEventListener('keydown', onKey);
          return function () {
            window.removeEventListener('keydown', onKey);
          };
        },
        [dialog],
      );
      /* 子组卡片更多菜单：点击外部或 Esc 关闭。 */
      useEffect(
        function () {
          if (openSgCardMenu == null) return undefined;
          function onDown(e) {
            var t = e && e.target;
            if (t && typeof t.closest === 'function' && t.closest('.em-pcard-more')) return;
            setOpenSgCardMenu(null);
          }
          function onKey(e) {
            if (e && e.key === 'Escape') setOpenSgCardMenu(null);
          }
          document.addEventListener('mousedown', onDown);
          window.addEventListener('keydown', onKey);
          return function () {
            document.removeEventListener('mousedown', onDown);
            window.removeEventListener('keydown', onKey);
          };
        },
        [openSgCardMenu],
      );
      /* 溢出菜单：点击外部或 Esc 关闭。 */
      useEffect(
        function () {
          if (!openOverflow) return undefined;
          function onDown(e) {
            var t = e && e.target;
            if (t && typeof t.closest === 'function' && t.closest('.em-toolbar-more')) return;
            setOpenOverflow(false);
          }
          function onKey(e) {
            if (e && e.key === 'Escape') setOpenOverflow(false);
          }
          document.addEventListener('mousedown', onDown);
          window.addEventListener('keydown', onKey);
          return function () {
            document.removeEventListener('mousedown', onDown);
            window.removeEventListener('keydown', onKey);
          };
        },
        [openOverflow],
      );
      /* 鼠标后退键（button === 3）返回上一级：对话框 → 弹层/菜单 → 卡片详情页 → 平铺视图 → 上一个标签页。 */
      var viewHistoryRef = useRef([]);
      var prevViewKindRef = useRef(viewKind);
      var backPoppingRef = useRef(false);
      useEffect(
        function () {
          if (backPoppingRef.current) {
            backPoppingRef.current = false;
            prevViewKindRef.current = viewKind;
            return;
          }
          var prev = prevViewKindRef.current;
          if (prev && prev !== viewKind) {
            var hist = viewHistoryRef.current;
            hist.push(prev);
            if (hist.length > 20) hist.shift();
          }
          prevViewKindRef.current = viewKind;
        },
        [viewKind],
      );
      var backCtxRef = useRef(null);
      backCtxRef.current = {
        dialog: dialog,
        inboxOpen: inboxOpen,
        openOverflow: openOverflow,
        openSgCardMenu: openSgCardMenu,
        selectedProfileId: selectedProfileId,
        flatView: flatView,
        viewKind: viewKind,
        meta: meta,
        closeProfileDetail: closeProfileDetail,
      };
      useEffect(function () {
        function isInsideEnvHub(ev) {
          var t = ev && ev.target;
          return !!(t && typeof t.closest === 'function' && t.closest('.em-root'));
        }
        function canGoBack(ctx) {
          return !!(
            ctx &&
            (ctx.dialog ||
              ctx.inboxOpen ||
              ctx.openOverflow ||
              ctx.openSgCardMenu != null ||
              ctx.selectedProfileId != null ||
              (ctx.viewKind === 'profiles' && ctx.flatView) ||
              ctx.viewKind !== 'profiles')
          );
        }
        function onBackDown(e) {
          if (!e || e.button !== 3) return;
          if (!isInsideEnvHub(e) || !canGoBack(backCtxRef.current)) return;
          if (e.preventDefault) e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
        }
        function onBackAux(e) {
          if (!e || e.button !== 3) return;
          if (!isInsideEnvHub(e) || !canGoBack(backCtxRef.current)) return;
          if (e.preventDefault) e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
        }
        function onBackUp(e) {
          if (!e || e.button !== 3) return;
          var ctx = backCtxRef.current;
          if (!isInsideEnvHub(e) || !canGoBack(ctx)) return;
          if (e.preventDefault) e.preventDefault();
          if (e.stopPropagation) e.stopPropagation();
          if (ctx.dialog) {
            setDialog(null);
            return;
          }
          if (ctx.inboxOpen) {
            setInboxOpen(false);
            return;
          }
          if (ctx.openOverflow) {
            setOpenOverflow(false);
            return;
          }
          if (ctx.openSgCardMenu != null) {
            setOpenSgCardMenu(null);
            return;
          }
          if (ctx.selectedProfileId != null) {
            var curProf = null;
            var profs = ctx.meta && ctx.meta.profiles ? ctx.meta.profiles : [];
            for (var i = 0; i < profs.length; i++) {
              if (String(profs[i].id) === String(ctx.selectedProfileId)) {
                curProf = profs[i];
                break;
              }
            }
            ctx.closeProfileDetail(curProf, false);
            return;
          }
          if (ctx.viewKind === 'profiles' && ctx.flatView) {
            setFlatView(false);
            return;
          }
          if (ctx.viewKind !== 'profiles') {
            var hist = viewHistoryRef.current;
            var target = hist.length ? hist.pop() : 'profiles';
            if (target === ctx.viewKind) target = 'profiles';
            backPoppingRef.current = true;
            setViewKind(target);
          }
        }
        window.addEventListener('mousedown', onBackDown, true);
        window.addEventListener('mouseup', onBackUp, true);
        window.addEventListener('auxclick', onBackAux, true);
        return function () {
          window.removeEventListener('mousedown', onBackDown, true);
          window.removeEventListener('mouseup', onBackUp, true);
          window.removeEventListener('auxclick', onBackAux, true);
        };
      }, []);
      useEffect(
        function () {
          var raf = 0;
          function calc() {
            try {
              var el = scrollRef.current;
              if (!el || typeof window === 'undefined') return;
              var top = el.getBoundingClientRect().top;
              var h = Math.max(200, Math.floor(window.innerHeight - top - 12));
              setScrollH(function (prev) {
                return Math.abs((prev || 0) - h) > 1 ? h : prev;
              });
            } catch (ignored) {
              /* ignore */
            }
          }
          function schedule() {
            if (raf) cancelAnimationFrame(raf);
            raf = requestAnimationFrame(calc);
          }
          schedule();
          window.addEventListener('resize', schedule);
          return function () {
            window.removeEventListener('resize', schedule);
            if (raf) cancelAnimationFrame(raf);
          };
        },
        [loading, data, groupFilter, tagFilters, sourceFilters, showValues],
      );

      var meta = (data && data.meta) || { groups: [], tags: [], entries: {} };
      var items = (data && data.items) || [];

      function entryOf(name) {
        return (meta.entries && meta.entries[name]) || null;
      }

      /* 预建索引：标签/分组 id→name、各维度计数。一次遍历 O(n)，替代原先每帧多次全量扫描。 */
      var tagNameById = useMemo(
        function () {
          var m = {};
          (meta.tags || []).forEach(function (t) {
            m[t.id] = t.name || t.id;
          });
          return m;
        },
        [meta],
      );

      var groupNameById = useMemo(
        function () {
          var m = {};
          (meta.groups || []).forEach(function (g) {
            m[g.id] = g.name || g.id;
          });
          return m;
        },
        [meta],
      );

      var itemByUpper = useMemo(
        function () {
          var map = Object.create(null);
          for (var i = 0; i < items.length; i++) {
            var it = items[i];
            map[String(it.name).toUpperCase()] = it;
          }
          return map;
        },
        [items],
      );

      var EMPTY_TAGS = useMemo(function () {
        return [];
      }, []);

      var tagNamesByVar = useMemo(
        function () {
          var map = Object.create(null);
          var es = meta.entries || {};
          for (var i = 0; i < items.length; i++) {
            var nm = items[i].name;
            var e = es[nm];
            if (e && e.tags && e.tags.length) {
              map[nm] = e.tags.map(function (tid) {
                return tagNameById[tid] || tid;
              });
            }
          }
          return map;
        },
        [items, meta, tagNameById],
      );

      var pinByName = useMemo(
        function () {
          var m = {};
          var es = meta.entries || {};
          Object.keys(es).forEach(function (name) {
            if (es[name] && es[name].pinned === true) m[name] = true;
          });
          return m;
        },
        [meta],
      );

      var facets = useMemo(
        function () {
          var gCount = {},
            tCount = {},
            srcCount = { process: 0, user: 0, machine: 0 };
          var ungrouped = 0,
            untagged = 0;
          for (var i = 0; i < items.length; i++) {
            var it = items[i];
            var e = (meta.entries && meta.entries[it.name]) || null;
            if (e && e.group) gCount[e.group] = (gCount[e.group] || 0) + 1;
            else ungrouped += 1;
            var ts = (e && e.tags) || [];
            if (!ts.length) untagged += 1;
            for (var j = 0; j < ts.length; j++) tCount[ts[j]] = (tCount[ts[j]] || 0) + 1;
            var ss = it.sources || [];
            for (var k = 0; k < ss.length; k++) {
              var s = ss[k];
              if (Object.prototype.hasOwnProperty.call(srcCount, s)) srcCount[s] += 1;
            }
          }
          return { gCount: gCount, tCount: tCount, srcCount: srcCount, ungrouped: ungrouped, untagged: untagged };
        },
        [items, meta],
      );

      var filtered = useMemo(
        function () {
          var raw = debouncedQuery.trim();
          var include = [];
          var exclude = [];
          var groupTerm = null;
          var tagTerms = [];
          var sourceTerms = [];
          var tokens = raw ? raw.split(/\s+/) : [];
          for (var ti = 0; ti < tokens.length; ti++) {
            var tok = tokens[ti];
            var neg = false;
            if (tok.charAt(0) === '-') {
              neg = true;
              tok = tok.slice(1);
            }
            if (!tok) continue;
            var mm = /^(group|tag|source):(.*)$/i.exec(tok);
            if (mm) {
              if (neg) continue;
              var val = mm[2].toLowerCase();
              if (!val) continue;
              var kind = mm[1].toLowerCase();
              if (kind === 'group') groupTerm = val;
              else if (kind === 'tag') tagTerms.push(val);
              else sourceTerms.push(val);
            } else if (neg) exclude.push(tok.toLowerCase());
            else include.push(tok.toLowerCase());
          }
          return items.filter(function (it) {
            if (
              sourceFilters &&
              sourceFilters.length &&
              !it.sources.some(function (s) {
                return sourceFilters.indexOf(s) !== -1;
              })
            )
              return false;
            var e = entryOf(it.name);
            if (groupFilter === '__none__') {
              if (e && e.group) return false;
            } else if (groupFilter) {
              if (!(e && e.group === groupFilter)) return false;
            }
            if (tagFilters && tagFilters.length) {
              var etags0 = (e && e.tags) || [];
              var hit0 = tagFilters.some(function (t) {
                return t === '__none__' ? etags0.length === 0 : etags0.indexOf(t) !== -1;
              });
              if (!hit0) return false;
            }
            var nameLc = it.name.toLowerCase();
            var needValLc = (include.length > 0 && showValues) || exclude.length > 0;
            var valLc = needValLc ? String(it.value == null ? '' : it.value).toLowerCase() : '';
            if (groupTerm) {
              var gid = e && e.group;
              var gname = gid ? String(groupNameById[gid] || '').toLowerCase() : '';
              if (!(gname.indexOf(groupTerm) !== -1 || (gid && String(gid).toLowerCase() === groupTerm))) return false;
            }
            if (tagTerms.length) {
              var ets = (e && e.tags) || [];
              var okTag = tagTerms.every(function (term) {
                return ets.some(function (tid) {
                  return (tagNameById[tid] || '').toLowerCase().indexOf(term) !== -1 || String(tid).toLowerCase() === term;
                });
              });
              if (!okTag) return false;
            }
            if (sourceTerms.length) {
              if (
                !sourceTerms.every(function (s) {
                  return it.sources.indexOf(s) !== -1;
                })
              )
                return false;
            }
            if (include.length) {
              var hay = nameLc + '\n' + (showValues ? valLc : '');
              if (
                !include.every(function (t) {
                  return hay.indexOf(t) !== -1;
                })
              )
                return false;
            }
            if (exclude.length) {
              var exHay = nameLc + '\n' + valLc;
              if (
                exclude.some(function (t) {
                  return exHay.indexOf(t) !== -1;
                })
              )
                return false;
            }
            return true;
          });
        },
        [items, debouncedQuery, sourceFilters, showValues, groupFilter, tagFilters, meta, groupNameById, tagNameById],
      );

      var displayed = useMemo(
        function () {
          var arr = filtered.slice();
          arr.sort(function (a, b) {
            var pa = pinByName[a.name] ? 0 : 1;
            var pb = pinByName[b.name] ? 0 : 1;
            if (pa !== pb) return pa - pb;
            if (sortBy === 'source') {
              var sa = (a.sources && a.sources[0]) || '';
              var sb = (b.sources && b.sources[0]) || '';
              if (sa !== sb) return sa < sb ? -1 : 1;
            } else if (sortBy === 'group') {
              var ea = entryOf(a.name);
              var eb = entryOf(b.name);
              var ga = (ea && ea.group && groupNameById[ea.group]) || '\uffff';
              var gb = (eb && eb.group && groupNameById[eb.group]) || '\uffff';
              if (ga !== gb) return ga < gb ? -1 : 1;
            }
            return a.name.localeCompare(b.name);
          });
          return arr;
        },
        [filtered, sortBy, pinByName, meta, groupNameById],
      );

      /* 体检：空值 / 超长 / 重复值 / 疑似明文（在 displayed 基础上统计）。 */
      var LONG_THRESHOLD = 1024;
      var health = useMemo(
        function () {
          var empty = [];
          var long = [];
          var sensitive = [];
          var valCount = {};
          displayed.forEach(function (it) {
            var v = it.value == null ? '' : String(it.value);
            if (v === '') empty.push(it);
            if (v.length > LONG_THRESHOLD) long.push(it);
            if (it.sensitive && v !== '') sensitive.push(it);
            if (v !== '') valCount[v] = (valCount[v] || 0) + 1;
          });
          var dup = displayed.filter(function (it) {
            var v = it.value == null ? '' : String(it.value);
            return v !== '' && valCount[v] > 1;
          });
          return { empty: empty, long: long, dup: dup, sensitive: sensitive, valCount: valCount };
        },
        [displayed],
      );

      var selectedItems = useMemo(
        function () {
          return items.filter(function (it) {
            return selected[it.name] === true;
          });
        },
        [items, selected],
      );

      function saveMeta(nextMeta, okMsg) {
        return callApi('saveMeta', { meta: nextMeta })
          .then(function (res) {
            if (!res || !res.ok) throw new Error((res && res.message) || 'save failed');
            setData(function (cur) {
              return cur ? Object.assign({}, cur, { meta: res.meta || nextMeta }) : cur;
            });
            if (okMsg) showToast(okMsg);
            return true;
          })
          .catch(function (e) {
            showToast(tt('toast.saveFailed', { msg: String((e && e.message) || e) }), true);
            return false;
          });
      }

      var toggleSelect = useCallback(function (name) {
        setSelected(function (cur) {
          var next = Object.assign({}, cur);
          if (next[name]) delete next[name];
          else next[name] = true;
          return next;
        });
      }, []);
      var onToggleRevealStable = useCallback(function (name) {
        var key = String(name || '').toUpperCase();
        if (!key) return;
        setRevealedVars(function (cur) {
          var next = Object.assign({}, cur);
          if (next[key]) delete next[key];
          else next[key] = true;
          return next;
        });
      }, []);
      var onMenuToggleStable = useCallback(function (nm) {
        setOpenMenu(function (cur) {
          return cur === nm ? null : nm;
        });
      }, []);
      var varRowHandlersRef = useRef({ copyOne: null, openMetaEditor: null, openValueEditor: null });
      var onCopyRowStable = useCallback(function (it, withVal) {
        if (varRowHandlersRef.current.copyOne) varRowHandlersRef.current.copyOne(it, withVal);
      }, []);
      var onMetaRowStable = useCallback(function (target) {
        setOpenMenu(null);
        if (varRowHandlersRef.current.openMetaEditor) varRowHandlersRef.current.openMetaEditor(target);
      }, []);
      var onValueRowStable = useCallback(function (target) {
        setOpenMenu(null);
        if (varRowHandlersRef.current.openValueEditor) varRowHandlersRef.current.openValueEditor(target);
      }, []);
      function selectMany(list, on) {
        setSelected(function (cur) {
          var next = Object.assign({}, cur);
          list.forEach(function (it) {
            if (on) next[it.name] = true;
            else delete next[it.name];
          });
          return next;
        });
      }
      function selectedCount() {
        return Object.keys(selected).length;
      }

      function doCopy(list, withValues, skipConfirm) {
        if (!list.length) return;
        // 批量复制含明文值前加一次轻量确认，避免敏感值外流。
        if (withValues === true && skipConfirm !== true) {
          setDialog({ type: 'copyConfirm', list: list, format: format });
          return;
        }
        var text = formatItems(list, withValues === true, format);
        copyText(text).then(function (ok) {
          if (ok) showToast(withValues === true ? tt('toast.copiedKeyValue') : tt('toast.copiedKey'));
          else showToast(tt('toast.copyFailed'), true);
        });
      }

      function copyOne(it, withVal) {
        if (withVal === true && !isVarRevealed(it.name)) {
          showToast(tt('toast.showFirst'), { warn: true, sheen: false });
          return;
        }
        var text = formatItems([it], withVal === true, format);
        copyText(text).then(function (ok) {
          showToast(ok ? (withVal === true ? tt('toast.copiedKeyValue') : tt('toast.copiedKey')) : tt('toast.copyFailed'), !ok);
        });
      }

      /* ---------- 配置单（值仍只在 OS 环境变量；插件只存引用/标签/用途/提示词） ---------- */
      function profilesList() {
        return (meta && meta.profiles) || [];
      }
      function findItem(name) {
        var up = String(name || '').toUpperCase();
        return up ? itemByUpper[up] || null : null;
      }
      function defaultProfilePrompt(p) {
        var lines = [
          '以下变量已注入本机环境变量，直接通过环境变量引用使用；禁止打印/回显值，缺失只报告变量名并提醒用户在面板注入或新开终端。不要把值写入代码、日志或提交。',
        ];
        if (p && p.purpose) lines.push('用途：' + p.purpose);
        return lines.join('\n');
      }
      function profileAgentText(p) {
        var head = [
          '【配置单：' + p.name + '】' + (p.tags && p.tags.length ? ' 标签：' + p.tags.join(', ') : ''),
          p.purpose ? '用途：' + p.purpose : '',
          p.prompt && String(p.prompt).trim() ? String(p.prompt) : defaultProfilePrompt(p),
          '变量清单：',
        ];
        var groups = {};
        var order = [];
        (p.vars || []).forEach(function (v) {
          var g = (v.group && String(v.group).trim()) || '未分组';
          if (!groups[g]) {
            groups[g] = [];
            order.push(g);
          }
          groups[g].push(v);
        });
        var lines = [];
        order.forEach(function (g) {
          lines.push('子组「' + g + '」：');
          groups[g].forEach(function (v) {
            lines.push(
              '- ' +
                v.name +
                (v.required ? '（必填）' : '（可选）') +
                (v.purpose ? '：' + v.purpose : '') +
                (findItem(v.name) ? '' : ' [本机未注入]'),
            );
          });
        });
        return head.concat(lines).join('\n');
      }
      function saveProfiles(nextProfiles, okMsg) {
        var next = JSON.parse(JSON.stringify(meta || {}));
        next.profiles = nextProfiles;
        return saveMeta(next, okMsg);
      }
      function profileToDraft(p) {
        if (!p)
          return {
            id: null,
            name: '',
            tagsText: '',
            purpose: '',
            prompt: '',
            vars: [{ name: '', required: true, purpose: '', group: '', value: '' }],
          };
        var draft = {
          id: p.id,
          name: p.name,
          tagsText: (p.tags || []).join(', '),
          purpose: p.purpose || '',
          prompt: p.prompt || '',
          vars: (p.vars || []).map(function (v) {
            return { name: v.name, required: v.required === true, purpose: v.purpose || '', group: v.group || '', value: '' };
          }),
        };
        if (!draft.vars.length) draft.vars = [{ name: '', required: true, purpose: '', group: '', value: '' }];
        return draft;
      }
      function openProfileEditor(p, preset) {
        setDialog({ type: 'profileEdit', draft: preset || profileToDraft(p) });
      }
      function openProfileDetail(p, sourceEl) {
        if (scrollRef.current) {
          bookGridScrollTopRef.current = scrollRef.current.scrollTop || 0;
        }
        var bookEl = sourceEl || null;
        var geom = bookEl ? emMeasureBookRest(bookEl) : null;
        lastProfileIdRef.current = p ? p.id : null;
        detailTransRef.current = geom
          ? {
              dir: 'forward',
              variant: geom.variant,
              coverStyle: geom.coverStyle,
              isDark: geom.isDark,
              isFrost: geom.isFrost,
              glow: geom.glow,
              profileId: p.id,
              fromRect: geom.coverRect,
              fromTitleRect: geom.titleRect,
              titleText: p.name || '',
              fromTitleFontSize: geom.titleFs,
            }
          : null;
        setSelectedProfileId(p.id);
        setProfileDraft(profileToDraft(p));
      }
      function closeProfileDetail(p, fromKeyboard) {
        var headEl = detailHeadRef.current;
        var sumEl = detailSummaryRef.current;
        var titleEl = detailTitleRef.current;
        var headRect = headEl ? emSnapRect(headEl) : null;
        var sumRect = sumEl ? emSnapRect(sumEl) : null;
        var fromRect = headRect
          ? {
              left: headRect.left,
              top: headRect.top,
              width: headRect.width,
              height: sumRect ? Math.max(headRect.height, sumRect.top + sumRect.height - headRect.top) : headRect.height,
              radius: '12px',
            }
          : null;
        var fromTitleRect = titleEl ? emSnapRect(titleEl) : null;
        var fromFs = 13.5;
        if (titleEl && window.getComputedStyle) {
          try {
            fromFs = parseFloat(window.getComputedStyle(titleEl).fontSize) || 13.5;
          } catch (ignored) {
            /* ignore */
          }
        }
        detailTransRef.current = {
          dir: 'back',
          profileId: (p && p.id) || lastProfileIdRef.current,
          fromRect: fromRect,
          fromTitleRect: fromTitleRect,
          titleText: (p && p.name) || (profileDraft && profileDraft.name) || '',
          fromTitleFontSize: fromFs,
          restoreFocus: !!fromKeyboard,
        };
        setSelectedProfileId(null);
      }
      function sequentialSetVars(pairs) {
        var chain = Promise.resolve();
        var done = 0;
        var failed = 0;
        pairs.forEach(function (pr) {
          chain = chain.then(function () {
            return callApi('setVar', { name: pr.name, value: pr.value, scope: pr.scope || 'user' }).then(
              function (r) {
                if (r && r.ok) done += 1;
                else failed += 1;
              },
              function () {
                failed += 1;
              },
            );
          });
        });
        return chain.then(function () {
          return { done: done, failed: failed };
        });
      }
      function applyProfileSave() {
        if (!dialog || dialog.type !== 'profileEdit') return;
        saveProfileDraft(dialog.draft);
      }
      function saveProfileDraft(d, onSaved) {
        var name = String(d.name || '').trim();
        if (!name) {
          if (dialog && dialog.type === 'profileEdit') {
            setDialog(Object.assign({}, dialog, { errField: 'name', errMsg: tt('err.nameRequired') }));
          } else {
            showToast(tt('err.nameRequired'), { error: true });
          }
          return;
        }
        var seen = {};
        var vars = [];
        var toWrite = [];
        for (var i = 0; i < (d.vars || []).length; i++) {
          var v = d.vars[i];
          var vn = String(v.name || '').trim();
          if (!vn) continue;
          if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(vn)) {
            if (dialog && dialog.type === 'profileEdit') {
              setDialog(Object.assign({}, dialog, { errField: 'vars', errMsg: tt('err.invalidVarName', { name: vn }) }));
            } else {
              showToast(tt('err.invalidVarName', { name: vn }), { error: true });
            }
            return;
          }
          var up = vn.toUpperCase();
          if (seen[up]) continue;
          seen[up] = true;
          vars.push({
            name: vn,
            required: v.required === true,
            purpose: String(v.purpose || ''),
            group: String(v.group || '').trim(),
          });
          if (v.value) toWrite.push({ name: vn, value: String(v.value), scope: 'user' });
        }
        var tags = [];
        String(d.tagsText || '')
          .split(/[,，、\s]+/)
          .forEach(function (t) {
            var s = t.trim();
            if (s && tags.indexOf(s) === -1) tags.push(s);
          });
        var profile = {
          id: d.id || 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          name: name,
          tags: tags,
          purpose: String(d.purpose || ''),
          prompt: String(d.prompt || '').trim() || defaultProfilePrompt({ purpose: String(d.purpose || '') }),
          vars: vars,
          updatedAt: new Date().toISOString(),
        };
        var nextProfiles = profilesList().slice();
        var replaced = false;
        nextProfiles = nextProfiles.map(function (x) {
          if (String(x.id) === String(profile.id)) {
            replaced = true;
            return profile;
          }
          return x;
        });
        if (!replaced) nextProfiles.push(profile);
        saveProfiles(nextProfiles, toWrite.length ? '' : tt('toast.saved')).then(function (ok) {
          if (!ok) return;
          setDialog(null);
          if (onSaved) onSaved(profile);
          if (toWrite.length) {
            var tid = showToast(tt('toast.injecting', { count: toWrite.length }), { kind: 'progress' });
            sequentialSetVars(toWrite).then(function (r) {
              if (r.failed) {
                updateToastProgress(tid, {
                  kind: 'action',
                  warn: true,
                  msg: tt('toast.injectPartial', { done: r.done, failed: r.failed }),
                  actionLabel: tt('toast.viewDetails'),
                  onAction: function () {
                    setInboxOpen(true);
                  },
                });
                pushNotification({
                  id: 'batch-fail-' + Date.now(),
                  title: tt('notif.titleBatchFail'),
                  text: tt('toast.injectPartial', { done: r.done, failed: r.failed }),
                  warn: true,
                  sticky: true,
                });
              } else {
                updateToastProgress(tid, { kind: 'status', msg: tt('toast.injectDone', { done: r.done }) });
              }
              load(true);
            });
          }
        });
      }
      function copyProfileAgent(p) {
        copyText(profileAgentText(p)).then(function (ok) {
          showToast(ok ? tt('profiles.copiedAgent', { name: p.name }) : tt('toast.copyFailed'), !ok);
        });
      }
      function copyProfileEnv(p) {
        var present = [];
        (p.vars || []).forEach(function (v) {
          var it = findItem(v.name);
          if (it) present.push(it);
        });
        if (!present.length) {
          showToast(tt('profiles.missing', { count: (p.vars || []).length }), true);
          return;
        }
        setDialog({ type: 'copyConfirm', list: present, format: 'dotenv' });
      }
      function injectProfile(p) {
        var pairs = [];
        (p.vars || []).forEach(function (v) {
          var it = findItem(v.name);
          if (it) pairs.push({ name: it.name, value: it.value, scope: pickScope(it) });
        });
        if (!pairs.length) {
          showToast(tt('profiles.missing', { count: (p.vars || []).length }), { warn: true, sheen: false });
          return;
        }
        var tid = showToast(tt('toast.injecting', { count: pairs.length }), { kind: 'progress' });
        sequentialSetVars(pairs).then(function (r) {
          if (r.failed) {
            updateToastProgress(tid, {
              kind: 'action',
              warn: true,
              msg: tt('toast.injectPartial', { done: r.done, failed: r.failed }),
              actionLabel: tt('toast.viewDetails'),
              onAction: function () {
                setInboxOpen(true);
              },
            });
            pushNotification({
              id: 'batch-fail-p-' + p.id,
              title: tt('notif.titleBatchFail'),
              text: p.name + ' · ' + tt('toast.injectPartial', { done: r.done, failed: r.failed }),
              warn: true,
              sticky: true,
            });
          } else {
            updateToastProgress(tid, { kind: 'status', msg: tt('toast.injectDone', { done: r.done }) });
          }
          load(true);
        });
      }
      function subgroupStoredVars(p, sg) {
        return (p.vars || []).filter(function (v) {
          return (v.group || '') === sg;
        });
      }
      function copySubgroup(p, sg) {
        var vars = subgroupStoredVars(p, sg);
        if (!vars.length) {
          showToast(tt('profiles.saveHint'), true);
          return;
        }
        var fake = Object.assign({}, p, { name: p.name + ' / ' + (sg || '未分组'), vars: vars });
        copyText(profileAgentText(fake)).then(function (ok) {
          showToast(ok ? tt('profiles.copiedAgent', { name: fake.name }) : tt('toast.copyFailed'), !ok);
        });
      }
      function injectSubgroup(p, sg) {
        var vars = subgroupStoredVars(p, sg);
        var pairs = [];
        vars.forEach(function (v) {
          var it = findItem(v.name);
          if (it) pairs.push({ name: it.name, value: it.value, scope: pickScope(it) });
        });
        if (!pairs.length) {
          showToast(tt('profiles.missing', { count: vars.length }), { warn: true, sheen: false });
          return;
        }
        var tid = showToast(tt('toast.injecting', { count: pairs.length }), { kind: 'progress' });
        sequentialSetVars(pairs).then(function (r) {
          if (r.failed) {
            updateToastProgress(tid, {
              kind: 'action',
              warn: true,
              msg: tt('toast.injectPartial', { done: r.done, failed: r.failed }),
              actionLabel: tt('toast.viewDetails'),
              onAction: function () {
                setInboxOpen(true);
              },
            });
            pushNotification({
              id: 'batch-fail-sg-' + p.id + '-' + (sg || 'ungrouped'),
              title: tt('notif.titleBatchFail'),
              text: (sg || tt('group.ungrouped')) + ' · ' + tt('toast.injectPartial', { done: r.done, failed: r.failed }),
              warn: true,
              sticky: true,
            });
          } else {
            updateToastProgress(tid, { kind: 'status', msg: tt('toast.injectDone', { done: r.done }) });
          }
          load(true);
        });
      }
      function groupVarsBySubgroup(vars) {
        var map = {};
        var order = [];
        (vars || []).forEach(function (v) {
          var key = (v.group && String(v.group).trim()) || '';
          if (!map[key]) {
            map[key] = [];
            order.push(key);
          }
          map[key].push(v);
        });
        return { map: map, order: order };
      }
      function parseQuickLines(text) {
        var rows = [];
        var invalid = 0;
        String(text || '')
          .split(/\r?\n/)
          .forEach(function (raw) {
            var line = String(raw || '').trim();
            if (!line || line.charAt(0) === '#') return;
            line = line.replace(/^export\s+/, '');
            var m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([\s\S]*)$/);
            if (!m) {
              invalid += 1;
              return;
            }
            var val = m[2];
            if (
              val.length >= 2 &&
              ((val.charAt(0) === '"' && val.charAt(val.length - 1) === '"') ||
                (val.charAt(0) === "'" && val.charAt(val.length - 1) === "'"))
            )
              val = val.slice(1, -1);
            rows.push({ name: m[1], value: val });
          });
        return { rows: rows, invalid: invalid };
      }
      function applyQuickAdd() {
        if (!dialog || dialog.type !== 'quickAdd') return;
        var d = dialog.draft;
        var parsed = parseQuickLines(d.text);
        if (!parsed.rows.length) {
          setDialog(Object.assign({}, dialog, { errMsg: tt('quickadd.empty') }));
          return;
        }
        var pairs = parsed.rows.map(function (r) {
          return { name: r.name, value: r.value, scope: 'user' };
        });
        var tid = showToast(tt('toast.injecting', { count: pairs.length }), { kind: 'progress' });
        sequentialSetVars(pairs).then(function (r) {
          var finish = function () {
            setDialog(null);
            if (r.failed) {
              updateToastProgress(tid, {
                kind: 'action',
                warn: true,
                msg: tt('toast.injectPartial', { done: r.done, failed: r.failed }),
                actionLabel: tt('toast.viewDetails'),
                onAction: function () {
                  setInboxOpen(true);
                },
              });
              pushNotification({
                id: 'batch-fail-qa-' + Date.now(),
                title: tt('notif.titleBatchFail'),
                text: tt('toast.injectPartial', { done: r.done, failed: r.failed }),
                warn: true,
                sticky: true,
              });
            } else {
              updateToastProgress(tid, { kind: 'status', msg: tt('quickadd.done', { count: r.done }) });
            }
            load(true);
          };
          if (d.profileId && r.done) {
            var nextProfiles = profilesList().map(function (p) {
              if (String(p.id) !== String(d.profileId)) return p;
              var have = {};
              (p.vars || []).forEach(function (v) {
                have[String(v.name).toUpperCase()] = true;
              });
              var vars = (p.vars || []).slice();
              parsed.rows.forEach(function (row) {
                if (!have[String(row.name).toUpperCase()]) vars.push({ name: row.name, required: true, purpose: '' });
              });
              return Object.assign({}, p, { vars: vars, updatedAt: new Date().toISOString() });
            });
            saveProfiles(nextProfiles).then(finish);
          } else finish();
        });
      }
      function draftFromDescription(text) {
        var vars = [];
        var seen = {};
        function add(name, purpose) {
          var up = String(name).toUpperCase();
          if (seen[up]) return;
          seen[up] = true;
          vars.push({ name: up, required: true, purpose: purpose || '', group: '', value: '' });
        }
        var raw = String(text || '');
        (raw.match(/[A-Z][A-Z0-9_]{2,}/g) || []).forEach(function (t) {
          add(t, '');
        });
        var low = raw.toLowerCase();
        var rules = [
          [/openai/, 'OPENAI_API_KEY', '模型调用密钥'],
          [/anthropic|claude/, 'ANTHROPIC_API_KEY', '模型调用密钥'],
          [/deepseek/, 'DEEPSEEK_API_KEY', '模型调用密钥'],
          [/supabase/, 'SUPABASE_URL', '项目地址'],
          [/supabase/, 'SUPABASE_KEY', '服务端密钥'],
          [/github/, 'GITHUB_TOKEN', 'GitHub 访问令牌'],
          [/redis/, 'REDIS_URL', 'Redis 连接串'],
          [/postgres/, 'DATABASE_URL', 'PostgreSQL 连接串'],
          [/mysql/, 'DATABASE_URL', 'MySQL 连接串'],
          [/数据库|database/, 'DATABASE_URL', '数据库连接串'],
          [/jwt/, 'JWT_SECRET', 'JWT 签名密钥'],
          [/webhook/, 'WEBHOOK_URL', 'Webhook 地址'],
          [/aws/, 'AWS_ACCESS_KEY_ID', 'AWS 访问密钥 ID'],
          [/aws/, 'AWS_SECRET_ACCESS_KEY', 'AWS 访问密钥'],
          [/api\s?key|接口密钥|开放平台/, 'API_KEY', '接口密钥'],
          [/token|令牌/, 'API_TOKEN', '访问令牌'],
          [/密码|password/, 'APP_PASSWORD', '登录密码'],
          [/服务地址|项目地址|app\s?url|base\s?url/, 'APP_URL', '服务地址'],
        ];
        rules.forEach(function (r) {
          if (r[0].test(low)) add(r[1], r[2]);
        });
        var tags = [];
        (raw.match(/#([^\s#]+)/g) || []).forEach(function (t) {
          var s = t.slice(1);
          if (tags.indexOf(s) === -1) tags.push(s);
        });
        var name = raw
          .replace(/#[^\s#]+/g, '')
          .split(/[。！？\n]/)[0]
          .trim()
          .slice(0, 24);
        return {
          id: null,
          name: name || '未命名配置',
          tagsText: tags.join(', '),
          purpose: raw.trim().slice(0, 200),
          prompt: '',
          vars: vars.length ? vars : [{ name: '', required: true, purpose: '', value: '' }],
        };
      }
      function generateProfilesFromGroups() {
        var existing = {};
        profilesList().forEach(function (p) {
          existing[String(p.name).toUpperCase()] = true;
        });
        var created = [];
        var tagNameById = {};
        (meta.tags || []).forEach(function (t) {
          tagNameById[t.id] = t.name || t.id;
        });
        (meta.groups || []).forEach(function (g) {
          if (existing[String(g.name || '').toUpperCase()]) return;
          var vars = [];
          var tags = [];
          items.forEach(function (it) {
            var e = entryOf(it.name);
            if (!(e && e.group === g.id)) return;
            var varTags = (e.tags || []).map(function (tid) {
              return tagNameById[tid] || tid;
            });
            varTags.forEach(function (tn) {
              if (tags.indexOf(tn) === -1) tags.push(tn);
            });
            vars.push({ name: it.name, required: true, purpose: e.note || '', group: varTags[0] || '' });
          });
          if (!vars.length) return;
          created.push({
            id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            name: g.name || g.id,
            tags: tags,
            purpose: '由分组「' + (g.name || g.id) + '」迁移生成：标签已升至配置单层，单内子组取原第一标签',
            prompt: '',
            vars: vars,
            updatedAt: new Date().toISOString(),
          });
        });
        if (!created.length) {
          showToast(tt('profiles.groupsGenerated', { count: 0 }), true);
          return;
        }
        created.forEach(function (p) {
          p.prompt = defaultProfilePrompt(p);
        });
        saveProfiles(profilesList().concat(created), tt('profiles.groupsGenerated', { count: created.length }));
      }

      /* ---------- 元数据编辑 ---------- */
      function openMetaEditor(item) {
        var e = entryOf(item.name) || { group: null, tags: [], note: '', pinned: false };
        setDialog({
          type: 'meta',
          item: item,
          draft: { group: e.group || null, tags: (e.tags || []).slice(), note: e.note || '', pinned: e.pinned === true },
        });
      }
      function openValueEditor(item) {
        setDialog({
          type: 'value',
          item: item,
          draft: { value: item ? item.value : '', scope: (item && pickScope(item)) || 'user', name: item ? item.name : '', isNew: !item },
        });
      }
      function pickScope(item) {
        if (item.sources.indexOf('user') !== -1) return 'user';
        if (item.sources.indexOf('machine') !== -1 && item.sources.indexOf('user') === -1) return 'machine';
        return 'user';
      }

      function applyMetaSave() {
        if (!dialog || dialog.type !== 'meta') return;
        var draft = dialog.draft;
        var next = JSON.parse(JSON.stringify(meta));
        next.entries = next.entries || {};
        next.entries[dialog.item.name] = {
          group: draft.group || null,
          tags: draft.tags.slice(),
          note: draft.note || '',
          pinned: draft.pinned === true,
          order: 0,
        };
        saveMeta(next, tt('toast.saved')).then(function (ok) {
          if (ok) setDialog(null);
        });
      }

      /* 统一备份列表加载：带失败态与重试，避免请求异常时骨架屏永远转圈。 */
      function openBackupsDialog() {
        setDialog({ type: 'backups', items: null, error: null });
        callApi('listBackups')
          .then(function (r) {
            if (!r || r.ok === false) {
              var apiErr = new Error((r && r.message) || 'read-failed');
              if (r && r.code) apiErr.code = r.code;
              setDialog({ type: 'backups', items: null, error: mapApiError(apiErr) });
              return;
            }
            setDialog({ type: 'backups', items: r.items || [], error: null });
          })
          .catch(function (e) {
            setDialog({ type: 'backups', items: null, error: mapApiError(e) });
          });
      }

      /* 统一写错误文案：access-denied 提示管理员权限，其余保留语义化描述。 */
      function formatWriteError(resOrErr) {
        if (resOrErr && resOrErr.code === 'access-denied') return tt('empty.adminRequired');
        var msg = (resOrErr && resOrErr.message) || String(resOrErr || '');
        if (/access-denied|UnauthorizedAccess|拒绝访问|提升/.test(msg)) return tt('empty.adminRequired');
        return tt('toast.writeFailed', { msg: msg });
      }

      /* 真正执行值写入（确认框点“确认写入”后调用）。 */
      function commitValueSave() {
        if (!dialog || dialog.type !== 'valueConfirm') return;
        var c = dialog;
        callApi('setVar', { name: c.name, value: c.value, scope: c.scope })
          .then(function (res) {
            if (res && res.ok) {
              setDialog(null);
              showToast(tt('toast.written'), { duration: 4200 });
              load();
            } else {
              setDialog(Object.assign({}, c, { errMsg: formatWriteError(res) }));
            }
          })
          .catch(function (e) {
            setDialog(Object.assign({}, c, { errMsg: formatWriteError(e) }));
          });
      }

      function applyValueSave() {
        if (!dialog || dialog.type !== 'value') return;
        var d = dialog.draft;
        var targetName = d.isNew ? d.name : dialog.item && dialog.item.name;
        // 新建直接写入；覆盖已有变量改为自定义确认框（含旧值→新值对比），不再用原生 window.confirm。
        if (d.isNew) {
          callApi('setVar', { name: targetName, value: d.value, scope: d.scope })
            .then(function (res) {
              if (res && res.ok) {
                setDialog(null);
                showToast(tt('toast.written'), { duration: 4200 });
                load();
              } else {
                setDialog(Object.assign({}, dialog, { errMsg: formatWriteError(res) }));
              }
            })
            .catch(function (e) {
              setDialog(Object.assign({}, dialog, { errMsg: formatWriteError(e) }));
            });
          return;
        }
        var item = dialog.item;
        var oldValue = item ? item.value : '';
        var protectedFlag = !!(item && item.protected);
        setDialog({
          type: 'valueConfirm',
          name: targetName,
          value: d.value,
          scope: d.scope,
          oldValue: oldValue,
          protected: protectedFlag,
          reveal: false,
        });
      }

      function deleteVar(item) {
        // 删除前弹自定义 overlay 确认框，展示旧值预览（默认打码，可展开），替代原生 window.confirm。
        setDialog({ type: 'deleteConfirm', item: item, reveal: false });
      }

      /* 删除确认框点“删除”后调用。 */
      function commitDelete() {
        if (!dialog || dialog.type !== 'deleteConfirm' || !dialog.item) return;
        var curDlg = dialog;
        var item = dialog.item;
        callApi('unsetVar', { name: item.name, scope: pickScope(item), confirmProtected: item.protected === true })
          .then(function (res) {
            if (res && res.ok) {
              setDialog(null);
              showToast(tt('toast.deleted'), {
                kind: 'action',
                sheen: true,
                actionLabel: tt('toast.viewBackup'),
                onAction: function () {
                  openBackupsDialog();
                },
              });
              load();
            } else {
              setDialog(Object.assign({}, curDlg, { errMsg: formatWriteError(res) }));
            }
          })
          .catch(function (e) {
            setDialog(Object.assign({}, curDlg, { errMsg: formatWriteError(e) }));
          });
      }

      /* 打码替身：非空值统一显示圆点。 */
      function maskValue(v) {
        return v === '' || v == null ? '∅' : '••••••';
      }

      /* “旧值”预览块：无边框只读浅底块，默认打码，可点“显示/隐藏”切换明文。 */
      function renderMaskedValue(label, value, reveal, onToggle) {
        return h(
          'div',
          { className: 'em-prop' },
          h(
            'div',
            { className: 'em-prop-head' },
            h('span', { className: 'em-prop-label' }, label),
            h(
              'button',
              {
                className: 'em-icon-btn',
                type: 'button',
                title: reveal ? tt('edit.mask') : tt('edit.reveal'),
                'aria-label': reveal ? tt('edit.mask') : tt('edit.reveal'),
                'aria-pressed': reveal ? 'true' : 'false',
                onClick: onToggle,
              },
              Icon(reveal ? 'eyeOff' : 'eye', 13),
            ),
          ),
          h('div', { className: 'em-readonly-val' }, reveal ? valueTextOf(value) : maskValue(value)),
        );
      }

      function valueTextOf(v) {
        return v === '' || v == null ? '∅' : String(v);
      }

      /* ---------- 导出 / 导入 / 备份 ---------- */
      function doExport(useSelected, withValues, exportFormat) {
        var chosen = useSelected ? selectedItems : filtered.length ? filtered : items;
        var fmt = exportFormat || 'json';
        var dateStr = new Date().toISOString().slice(0, 10);
        var filename = '';
        var ok;
        if (fmt === 'json') {
          var variables = chosen.map(function (it) {
            var row = { name: it.name, scope: pickScope(it), kind: it.kind || null };
            if (withValues) row.value = it.value;
            return row;
          });
          var payload = {
            format: 'dsh-envhub',
            version: 1,
            exportedAt: new Date().toISOString(),
            includeValues: !!withValues,
            meta: meta,
            variables: variables,
          };
          ok = downloadText((filename = 'envhub-' + dateStr + '.json'), JSON.stringify(payload, null, 2), 'application/json');
        } else {
          var ext = fmt === 'dotenv' ? 'env' : fmt === 'export' ? 'sh' : fmt === 'ps' ? 'ps1' : 'txt';
          ok = downloadText(
            (filename = 'envhub-' + dateStr + '.' + ext),
            formatItems(chosen, withValues === true, fmt),
            'text/plain;charset=utf-8',
          );
        }
        if (ok) {
          setDialog(null);
          showToast(tt('toast.exported', { count: chosen.length, file: filename }));
        } else showToast(tt('toast.copyFailed'), true);
      }

      function onImportFile(ev) {
        var file = ev.target.files && ev.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var payload = JSON.parse(String(reader.result));
            if (payload.format !== 'dsh-envhub') throw new Error('format mismatch');
            setDialog({ type: 'import', payload: payload, mergeMode: 'merge', writeValues: false });
          } catch (e) {
            setDialog(Object.assign({}, dialog, { errMsg: tt('err.invalidFile') }));
          }
        };
        reader.readAsText(file);
      }

      function doImportPreview() {
        if (!dialog || dialog.type !== 'import' || !dialog.payload) return;
        callApi('importApply', { payload: dialog.payload, mergeMode: dialog.mergeMode, writeValues: dialog.writeValues, dryRun: true })
          .then(function (res) {
            if (res && res.ok) setDialog(Object.assign({}, dialog, { dryResult: res.summary || {} }));
            else showToast(tt('toast.saveFailed', { msg: (res && res.message) || '' }), true);
          })
          .catch(function (e) {
            showToast(tt('toast.saveFailed', { msg: String((e && e.message) || e) }), true);
          });
      }

      function doImport() {
        if (!dialog || dialog.type !== 'import' || !dialog.payload) return;
        var curDlg = dialog;
        var tid = showToast(tt('toast.importing'), { kind: 'progress' });
        callApi('importApply', { payload: dialog.payload, mergeMode: dialog.mergeMode, writeValues: dialog.writeValues })
          .then(function (res) {
            if (res && res.ok) {
              var s = res.summary || {};
              var missCount = (s.missing || []).length;
              var summaryText = tt('toast.imported', {
                entries: s.entries || 0,
                missing: missCount,
                written: (s.written || []).length,
              });
              if (missCount > 0) {
                updateToastProgress(tid, {
                  kind: 'action',
                  warn: true,
                  msg: summaryText,
                  actionLabel: tt('toast.viewDetails'),
                  onAction: function () {
                    setInboxOpen(true);
                  },
                });
                pushNotification({
                  id: 'import-miss-' + Date.now(),
                  title: tt('notif.titleImportMissing'),
                  text: summaryText,
                  warn: true,
                  sticky: false,
                });
              } else {
                updateToastProgress(tid, { kind: 'status', msg: summaryText, duration: 4200 });
              }
              setDialog(null);
              load();
            } else {
              var errTxt = tt('toast.saveFailed', { msg: (res && res.message) || '' });
              updateToastProgress(tid, { kind: 'status', error: true, msg: errTxt });
              setDialog(Object.assign({}, curDlg, { errMsg: errTxt }));
            }
          })
          .catch(function (e) {
            var errTxt = tt('toast.saveFailed', { msg: String((e && e.message) || e) });
            updateToastProgress(tid, { kind: 'status', error: true, msg: errTxt });
            setDialog(Object.assign({}, curDlg, { errMsg: errTxt }));
          });
      }

      /* ---------- 渲染片段 ---------- */
      function groupFacets() {
        var groups = (meta.groups || []).slice().sort(function (a, b) {
          return (a.order || 0) - (b.order || 0);
        });
        return groups.map(function (g) {
          return { id: g.id, name: g.name || g.id, color: g.color, count: facets.gCount[g.id] || 0 };
        });
      }

      function tagFacets() {
        var tags = (meta.tags || []).slice().sort(function (a, b) {
          return (a.order || 0) - (b.order || 0);
        });
        return tags.map(function (t) {
          return { id: t.id, name: t.name || t.id, color: t.color, count: facets.tCount[t.id] || 0 };
        });
      }

      function renderLoadingSkeleton() {
        if (viewKind === 'vars') {
          return h(
            'div',
            { className: 'em-section-bare em-cq', 'aria-busy': 'true', 'aria-label': tt('loading') },
            h(
              'div',
              { className: 'em-vars-list' },
              [0, 1, 2, 3, 4, 5].map(function (idx) {
                return h(
                  'div',
                  { key: 'vsk:' + idx, className: 'em-row' },
                  h('span', { className: 'em-skel', style: { width: '15px', height: '15px', borderRadius: '4px', flex: 'none' } }),
                  h('span', { className: 'em-skel', style: { width: idx % 2 ? '168px' : '132px', height: '14px', flex: 'none' } }),
                  h('span', { className: 'em-skel', style: { flex: '1', height: '12px', maxWidth: '240px' } }),
                  h('span', {
                    className: 'em-skel',
                    style: { width: '52px', height: '18px', borderRadius: '999px', marginInlineStart: 'auto' },
                  }),
                );
              }),
            ),
          );
        }
        if (flatView) {
          return h(
            'div',
            { className: 'em-profiles-wrap', 'aria-busy': 'true', 'aria-label': tt('loading') },
            [0, 1].map(function (idx) {
              return h(
                'div',
                { key: 'fsk:' + idx, className: 'em-subprof' },
                h('div', { className: 'em-skel', style: { height: '16px', width: '140px' } }),
                h('div', { className: 'em-skel', style: { height: '24px', width: '100%' } }),
                h('div', { className: 'em-skel', style: { height: '24px', width: '88%' } }),
              );
            }),
          );
        }
        return h(
          'div',
          { className: 'em-profiles-wrap', 'aria-busy': 'true', 'aria-label': tt('loading') },
          h(
            'div',
            { className: 'em-nlbar' },
            h('span', { className: 'em-skel', style: { flex: '1 1 240px', height: '32px', borderRadius: '8px' } }),
            h('span', { className: 'em-skel', style: { width: '76px', height: '32px', borderRadius: '8px' } }),
          ),
          h(
            'div',
            { className: 'em-pgrid' + (profileCoverTheme === 'glass' ? ' is-glass' : '') },
            [0, 1, 2].map(function (idx) {
              if (profileCoverTheme === 'glass') {
                return h(
                  'div',
                  {
                    key: 'sk:' + idx,
                    className: 'em-gfolder',
                    style: { cursor: 'default', pointerEvents: 'none' },
                  },
                  h('div', { className: 'em-gf-shell em-skel', style: { borderRadius: '18px' } }),
                );
              }
              return h(
                'div',
                {
                  key: 'sk:' + idx,
                  className: 'em-book',
                  style: { cursor: 'default', pointerEvents: 'none' },
                },
                h(
                  'div',
                  {
                    className: 'em-book-cover',
                    style: { cursor: 'default', transform: 'none', padding: '15px 14px 13px 24px' },
                  },
                  h(
                    'div',
                    { className: 'em-book-eyebrow' },
                    h('span', { className: 'em-skel', style: { height: '12px', width: '56px' } }),
                    h('span', { className: 'em-skel', style: { height: '12px', width: '40px' } }),
                  ),
                  h('div', { className: 'em-skel', style: { height: '28px', width: '78%' } }),
                  h('div', { className: 'em-skel', style: { height: '3px', width: '28px' } }),
                  h('div', { className: 'em-skel', style: { height: '42px', width: '100%' } }),
                  h(
                    'div',
                    { className: 'em-book-tags' },
                    h('span', { className: 'em-skel', style: { height: '18px', width: '48px', borderRadius: '999px' } }),
                    h('span', { className: 'em-skel', style: { height: '18px', width: '56px', borderRadius: '999px' } }),
                  ),
                  h(
                    'div',
                    { className: 'em-book-lower' },
                    h('div', { className: 'em-skel', style: { height: '12px', width: '62%' } }),
                    h('div', { className: 'em-skel', style: { height: '6px', width: '100%', borderRadius: '999px' } }),
                  ),
                  h(
                    'div',
                    { className: 'em-pcard-foot' },
                    h('span', { className: 'em-skel', style: { height: '28px', width: '96px', marginInlineEnd: 'auto' } }),
                    h('span', { className: 'em-skel', style: { height: '28px', width: '28px' } }),
                    h('span', { className: 'em-skel', style: { height: '28px', width: '28px' } }),
                  ),
                ),
              );
            }),
          ),
        );
      }

      function renderVarsList() {
        varRowHandlersRef.current.copyOne = copyOne;
        varRowHandlersRef.current.openMetaEditor = openMetaEditor;
        varRowHandlersRef.current.openValueEditor = openValueEditor;
        return h(
          'div',
          { className: 'em-section-bare em-cq' },
          h(
            'div',
            { className: 'em-card-head', style: { borderBlockEnd: 0, padding: 0 } },
            h('span', { className: 'em-card-name' }, tt('view.vars')),
            h('span', { className: 'em-card-count em-count' }, String(displayed.length)),
            h(
              'div',
              { className: 'em-head-actions' },
              h(
                'button',
                {
                  className: 'em-btn ghost',
                  type: 'button',
                  onClick: function () {
                    openValueEditor(null);
                  },
                },
                Icon('plus', 13),
                tt('toolbar.new'),
              ),
            ),
          ),
          displayed.length
            ? h(
                'div',
                { ref: varsListRef, className: 'em-vars-list' },
                displayed.map(function (it) {
                  var e = entryOf(it.name);
                  return h(VarRowView, {
                    key: it.name,
                    item: it,
                    showValues: isVarRevealed(it.name),
                    onRevealToggle: onToggleRevealStable,
                    selected: selected[it.name] === true,
                    onToggle: toggleSelect,
                    onCopy: onCopyRowStable,
                    tagNames: tagNamesByVar[it.name] || EMPTY_TAGS,
                    note: (e && e.note) || '',
                    changedAdded: !!(changes && changes.added && changes.added[it.name]),
                    changedUpdated: !!(changes && changes.updated && changes.updated[it.name]),
                    menuOpen: openMenu === it.name,
                    onMenuToggle: onMenuToggleStable,
                    onMeta: onMetaRowStable,
                    onValue: onValueRowStable,
                  });
                }),
              )
            : items.length === 0
              ? h(EmptyState, {
                  size: 'page',
                  kind: 'first',
                  picture: h(EmptyWireframe, { variant: 'vars' }),
                  title: tt('empty.varsFirstTitle'),
                  description: data && data.unsupported ? tt('empty.varsFirstReadonlyDesc') : tt('empty.varsFirstDesc'),
                  primaryAction:
                    data && data.unsupported
                      ? null
                      : {
                          label: tt('toolbar.new'),
                          icon: 'plus',
                          onClick: function () {
                            openValueEditor(null);
                          },
                        },
                })
              : h(EmptyState, {
                  size: 'page',
                  kind: 'search',
                  picture: h(EmptyWireframe, { variant: 'search' }),
                  title: tt('empty.varsNoResults', { q: String(debouncedQuery || query || '').trim() }),
                  description: tt('empty.varsNoResultsDesc'),
                  primaryAction: {
                    label: tt('profiles.clearSearch'),
                    onClick: function () {
                      setQuery('');
                    },
                  },
                }),
        );
      }

      function renderBody() {
        // 配置页使用静态预览数据，不受实时读取加载/失败影响。
        if (viewKind === 'config') return h('div', { ref: bodyPaneRef }, renderConfigPage());
        // 已有数据时刷新不清空列表；仅首次加载（items 为空）显示与当前视图匹配的骨架占位，避免加载完跳动。
        if (loading && items.length === 0) return renderLoadingSkeleton();
        if (error) {
          var errInfo = typeof error === 'object' ? error : mapApiError(error);
          var isNoAccess = errInfo.kind === 'noaccess';
          var isOffline = errInfo.kind === 'offline';
          return h(EmptyState, {
            size: 'page',
            kind: errInfo.kind,
            picture: isNoAccess
              ? h(EmptyWireframe, { variant: 'locked' })
              : h(KubaiDuotone, { name: isOffline ? 'wifi-off' : 'triangle-alert', size: 48 }),
            title: tt(errInfo.titleKey),
            description: errInfo.descKey ? tt(errInfo.descKey) : '',
            primaryAction: {
              label: tt('empty.tryAgain'),
              icon: 'refresh',
              spinning: loading,
              disabled: loading,
              onClick: function () {
                load(true);
              },
            },
            details: errInfo.raw || null,
          });
        }
        var content =
          viewKind === 'vars'
            ? renderVarsList()
            : viewKind === 'profiles'
              ? renderProfiles()
              : h(EmptyState, {
                  size: 'page',
                  kind: 'first',
                  picture: h(EmptyWireframe, { variant: 'profiles' }),
                  title: tt('profiles.empty'),
                  description: tt('profiles.emptyDesc'),
                  primaryAction: {
                    label: tt('profiles.new'),
                    icon: 'plus',
                    onClick: function () {
                      openProfileEditor(null);
                    },
                  },
                });
        return h('div', { ref: bodyPaneRef }, content);
      }

      var subtitle =
        viewKind === 'config'
          ? tt('config.title')
          : viewKind === 'vars'
            ? tt('panel.subtitle', {
                count: items.length,
                groups: (meta.groups || []).length,
                tags: (meta.tags || []).length,
                profiles: (meta.profiles || []).length,
              })
            : tt('panel.profileSubtitle', {
                profiles: (meta.profiles || []).length,
              });

      var lastAnnouncedEmptyRef = useRef('');
      useEffect(
        function () {
          var q = String(debouncedQuery || '').trim();
          if (!q || loading || error) {
            lastAnnouncedEmptyRef.current = '';
            return;
          }
          var isEmptyVars = viewKind === 'vars' && items.length > 0 && displayed.length === 0;
          var isEmptyProfs = false;
          if (viewKind === 'profiles' && !selectedProfileId) {
            var allProfs = (meta && meta.profiles) || [];
            if (allProfs.length > 0) {
              var qLow = q.toLowerCase();
              var hasMatch = allProfs.some(function (p) {
                var hay = [
                  p.name,
                  p.purpose || '',
                  (p.tags || []).join(' '),
                  (p.vars || [])
                    .map(function (v) {
                      return v.name + ' ' + (v.purpose || '');
                    })
                    .join(' '),
                ]
                  .join('\n')
                  .toLowerCase();
                return hay.indexOf(qLow) !== -1;
              });
              isEmptyProfs = !hasMatch;
            }
          }
          var key = isEmptyVars ? 'vars:' + q : isEmptyProfs ? 'profiles:' + q : '';
          if (key && lastAnnouncedEmptyRef.current !== key) {
            lastAnnouncedEmptyRef.current = key;
            announceSR(tt('empty.announcedNoResults', { q: q }));
          } else if (!key) {
            lastAnnouncedEmptyRef.current = '';
          }
        },
        [viewKind, debouncedQuery, loading, error, items.length, displayed.length, meta, selectedProfileId],
      );

      var addedCount = changes ? Object.keys(changes.added).length : 0;
      var updatedCount = changes ? Object.keys(changes.updated).length : 0;
      var removedCount = changes ? changes.removed.length : 0;
      var changeKey = addedCount + updatedCount + removedCount > 0 ? addedCount + ':' + updatedCount + ':' + removedCount : null;
      var systemNotifs = [];
      if (data && data.unsupported) {
        systemNotifs.push({
          id: 'unsupported',
          title: tt('notif.titleSystem'),
          text: tt('unsupported'),
          warn: true,
          sticky: true,
          time: tt('notif.now'),
        });
      }
      if (data && data.degraded) {
        systemNotifs.push({
          id: 'degraded',
          title: tt('notif.titleDegraded'),
          text: tt('degraded'),
          warn: true,
          sticky: true,
          time: tt('notif.now'),
          actionLabel: tt('toast.retry'),
          onAction: function () {
            load(true);
          },
        });
      }
      if (changeKey) {
        systemNotifs.push({
          id: 'change',
          key: changeKey,
          title: tt('notif.titleChange'),
          text: tt('change.banner', {
            added: addedCount,
            updated: updatedCount,
            removed: removedCount,
          }),
          warn: false,
          sticky: false,
          time: tt('notif.now'),
          actionLabel: tt('toast.viewDetails'),
          onAction: function () {
            setSelectedProfileId(null);
            setViewKind('vars');
          },
        });
      }
      var allNotifications = notifRecords.concat(systemNotifs).filter(function (n) {
        return !clearedInboxIds[n.id] || clearedInboxIds[n.id] !== (n.key || n.time || true);
      });
      var activeNotices = allNotifications.filter(function (n) {
        if (!dismissedNotices[n.id]) return true;
        return n.key ? dismissedNotices[n.id] !== n.key : false;
      });
      var stackNotices = activeNotices.slice(0, 3);
      var unreadNotifCount = allNotifications.length;

      useEffect(
        function () {
          if (typeof document === 'undefined') return;
          if (origTitleRef.current == null) {
            origTitleRef.current = document.title.replace(/^\(\d+\)\s*/, '');
          }
          var base = origTitleRef.current || '';
          var nextTitle = unreadNotifCount > 0 ? '(' + unreadNotifCount + ') ' + base : base;
          if (document.title !== nextTitle) document.title = nextTitle;
        },
        [unreadNotifCount],
      );

      useEffect(
        function () {
          if (!stackNotices.length) {
            emHidePopover(notifHostRef.current);
            setNotifExpanded(false);
            return;
          }
          emShowPopover(notifHostRef.current);
        },
        [stackNotices.length],
      );

      useLayoutEffect(
        function () {
          var el = notifFrontRef.current;
          if (!el) return;
          var hPx = Math.round(el.getBoundingClientRect().height);
          if (hPx > 40 && Math.abs(hPx - notifFrontH) > 2) setNotifFrontH(hPx);
        },
        [stackNotices.length, notifExpanded],
      );

      function dismissNoticeCard(n) {
        if (!n || closingNotices[n.id]) return;
        setClosingNotices(function (cur) {
          var p = {};
          p[n.id] = true;
          return Object.assign({}, cur, p);
        });
        setTimeout(
          function () {
            setDismissedNotices(function (cur) {
              var patch = {};
              patch[n.id] = n.key || true;
              return Object.assign({}, cur, patch);
            });
            setClosingNotices(function (cur) {
              var next = Object.assign({}, cur);
              delete next[n.id];
              return next;
            });
          },
          sbReducedMotion() ? EM_MOTION.reducedFade : EM_MOTION.noticeClose,
        );
      }

      function clearAllStackNotices() {
        var patch = {};
        activeNotices.forEach(function (n) {
          patch[n.id] = n.key || true;
        });
        setDismissedNotices(function (cur) {
          return Object.assign({}, cur, patch);
        });
        setNotifExpanded(false);
      }

      function clearAllInbox() {
        var patch = {};
        var stackPatch = {};
        allNotifications.forEach(function (n) {
          stackPatch[n.id] = n.key || true;
          if (!n.sticky) patch[n.id] = n.key || n.time || true;
        });
        setDismissedNotices(function (cur) {
          return Object.assign({}, cur, stackPatch);
        });
        setClearedInboxIds(function (cur) {
          return Object.assign({}, cur, patch);
        });
      }

      function setMotionTunerOpen(next) {
        var val = !!next;
        setTunerOpenState(val);
        try {
          if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(MOTION_TUNER_OPEN_KEY, val ? '1' : '0');
          }
        } catch (ignored) {
          /* ignore */
        }
      }

      function updateMotionParam(kind, key, val) {
        setMotionCfgState(function (cur) {
          var next = Object.assign({}, cur);
          next[kind] = Object.assign({}, cur[kind]);
          next[kind][key] = val;
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              window.localStorage.setItem(MOTION_CONFIG_KEY, JSON.stringify(next));
            }
          } catch (ignored) {
            /* ignore */
          }
          emSyncMotionGlobals(next, playbackSpeed);
          return next;
        });
      }

      function resetMotionKind(kind) {
        setMotionCfgState(function (cur) {
          var next = Object.assign({}, cur);
          next[kind] = Object.assign({}, EM_MOTION_DEFAULTS[kind]);
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              window.localStorage.setItem(MOTION_CONFIG_KEY, JSON.stringify(next));
            }
          } catch (ignored) {
            /* ignore */
          }
          emSyncMotionGlobals(next, playbackSpeed);
          return next;
        });
        replayMotionKind(kind);
      }

      function isMotionKindDirty(kind) {
        var cur = motionCfg[kind];
        var def = EM_MOTION_DEFAULTS[kind];
        if (!cur || !def) return false;
        var keys = Object.keys(def);
        for (var i = 0; i < keys.length; i++) {
          if (Math.abs(Number(cur[keys[i]]) - Number(def[keys[i]])) > 0.0005) return true;
        }
        return false;
      }

      function replayMotionKind(kind) {
        var reduced = sbReducedMotion();
        var k = kind || tunerTab;
        var cfg = motionCfg[k] || EM_MOTION_DEFAULTS[k];
        var box = tunerPreviewBoxRef.current;
        if (box) {
          emCancelAnims(box);
          if (reduced) {
            emRunWaapi(box, [{ opacity: 0 }, { opacity: 1 }], { duration: EM_MOTION.reducedFade, easing: 'ease-out' }, 'opacity');
          } else if (k === 'menu') {
            var mCurve = 'cubic-bezier(0.2, ' + Number(cfg.y1).toFixed(2) + ', 0.35, 1)';
            box.style.transformOrigin = 'top right';
            emRunWaapi(
              box,
              [
                { transform: 'translate3d(0,' + -cfg.offset + 'px,0) scale(0.96,' + cfg.squash + ')' },
                { transform: 'translate3d(0,0,0) scale(1,1)' },
              ],
              { duration: emScaleDur(360, cfg.speed), easing: mCurve },
              'transform',
            );
            emRunWaapi(box, [{ opacity: 0 }, { opacity: 1 }], { duration: emScaleDur(170, cfg.speed), easing: 'ease' }, 'opacity');
          } else if (k === 'panel') {
            var pSp = emSampleSpring({ mode: 'zeta', dampingRatio: cfg.dampingRatio, durationMs: 180, steps: 20 });
            box.style.transformOrigin = 'center center';
            emRunWaapi(
              box,
              [{ transform: 'translate3d(0,8px,0) scale(' + cfg.startScale + ')' }, { transform: 'translate3d(0,0,0) scale(1)' }],
              {
                duration: emScaleDur(emSupportsLinear() ? pSp.durationMs : 150, cfg.speed),
                easing: emSupportsLinear() ? pSp.linear : EM_MOTION.dialogFallbackCurve,
              },
              'transform',
            );
            emRunWaapi(box, [{ opacity: 0 }, { opacity: 1 }], { duration: emScaleDur(80, cfg.speed), easing: 'ease-out' }, 'opacity');
          } else if (k === 'preview') {
            var pvSp = emSampleSpring({ stiffness: 600, damping: cfg.damping, steps: 24 });
            box.style.transformOrigin = '20% 25%';
            emRunWaapi(
              box,
              [{ transform: 'scale(' + cfg.startScale + ')' }, { transform: 'scale(1)' }],
              {
                duration: emScaleDur(pvSp.durationMs, cfg.speed),
                easing: emSupportsLinear() ? pvSp.linear : EM_MOTION.easeBounce,
              },
              'transform',
            );
            emRunWaapi(box, [{ opacity: 0 }, { opacity: 1 }], { duration: emScaleDur(110, cfg.speed), easing: 'ease-out' }, 'opacity');
          } else if (k === 'accordion') {
            box.style.transformOrigin = 'top center';
            emRunWaapi(
              box,
              [
                { transform: 'translate3d(0,' + -cfg.offset + 'px,0) scaleY(0.85)', opacity: 0 },
                { transform: 'translate3d(0,0,0) scaleY(1)', opacity: 1 },
              ],
              { duration: emScaleDur(cfg.duration, cfg.speed), easing: EM_MOTION.ease },
              'transform, opacity',
            );
          } else if (k === 'list') {
            box.style.transformOrigin = 'center bottom';
            emRunWaapi(
              box,
              [
                { transform: 'translate3d(0,' + cfg.offset + 'px,0)', opacity: 0 },
                { transform: 'translate3d(0,0,0)', opacity: 1 },
              ],
              { duration: emScaleDur(cfg.duration, cfg.speed), easing: EM_MOTION.ease },
              'transform, opacity',
            );
          } else if (k === 'toast') {
            var tSp = emSampleSpring({ stiffness: 600, damping: 30, durationMs: cfg.duration, steps: 22 });
            box.style.transformOrigin = 'top center';
            emRunWaapi(
              box,
              [{ transform: 'translate3d(0,' + -cfg.offset + 'px,0) scale(0.96)' }, { transform: 'translate3d(0,0,0) scale(1)' }],
              {
                duration: emScaleDur(tSp.durationMs, cfg.speed),
                easing: emSupportsLinear() ? tSp.linear : EM_MOTION.easeBounce,
              },
              'transform',
            );
            emRunWaapi(
              box,
              [{ opacity: 0 }, { opacity: 1 }],
              { duration: Math.max(70, Math.round(emScaleDur(tSp.durationMs, cfg.speed) * 0.35)), easing: 'ease-out' },
              'opacity',
            );
          } else if (k === 'tab') {
            box.style.transformOrigin = 'center center';
            emRunWaapi(
              box,
              [{ transform: 'translate3d(' + cfg.offset + 'px,0,0)' }, { transform: 'translate3d(0,0,0)' }],
              { duration: emScaleDur(cfg.duration, cfg.speed), easing: EM_MOTION.ease },
              'transform',
            );
            emRunWaapi(
              box,
              [{ opacity: 0 }, { opacity: 1 }],
              { duration: emScaleDur(Math.round(cfg.duration * (160 / 240)), cfg.speed), easing: 'ease-out' },
              'opacity',
            );
          }
        }
        /* 同时重播屏幕上的真实目标元素（如已打开）。 */
        if (k === 'toast') {
          showToast(tt('motion.tab.toast') + ' · ' + Math.round(cfg.duration) + 'ms', { sheen: false });
        } else if (k === 'menu' && ovMenuRef.current && openOverflow) {
          setOverflowVisible(false);
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              setOverflowVisible(true);
            });
          });
        } else if ((k === 'panel' || k === 'preview') && dialog && dialogElRef.current) {
          var dlg = dialogElRef.current;
          emCancelAnims(dlg);
          if (k === 'preview') {
            var rPv = emSampleSpring({ stiffness: 600, damping: cfg.damping, steps: 24 });
            emRunWaapi(
              dlg,
              [{ transform: 'scale(' + cfg.startScale + ')' }, { transform: 'scale(1)' }],
              { duration: emScaleDur(rPv.durationMs, cfg.speed), easing: emSupportsLinear() ? rPv.linear : EM_MOTION.easeBounce },
              'transform',
            );
          } else {
            var rPl = emSampleSpring({ mode: 'zeta', dampingRatio: cfg.dampingRatio, durationMs: 180, steps: 20 });
            emRunWaapi(
              dlg,
              [{ transform: 'translate3d(0,8px,0) scale(' + cfg.startScale + ')' }, { transform: 'translate3d(0,0,0) scale(1)' }],
              {
                duration: emScaleDur(emSupportsLinear() ? rPl.durationMs : 150, cfg.speed),
                easing: emSupportsLinear() ? rPl.linear : EM_MOTION.dialogFallbackCurve,
              },
              'transform',
            );
          }
        } else if (k === 'list' && (profileGridRef.current || varsListRef.current)) {
          var host = profileGridRef.current || varsListRef.current;
          var items = host.querySelectorAll('[data-flip-profile], [data-flip-var]');
          var lim = Math.min(items.length, 24);
          for (var i = 0; i < lim; i++) {
            var it = items[i];
            emCancelAnims(it);
            emRunWaapi(
              it,
              [
                { opacity: 0, transform: 'translate3d(0,' + cfg.offset + 'px,0)' },
                { opacity: 1, transform: 'translate3d(0,0,0)' },
              ],
              {
                duration: emScaleDur(cfg.duration, cfg.speed),
                delay: reduced ? 0 : emStaggerDelay(i, emScaleDur(cfg.stagger, cfg.speed), EM_MOTION.staggerCap),
                easing: EM_MOTION.ease,
                fill: 'backwards',
              },
              'transform, opacity',
            );
          }
        } else if (k === 'tab' && bodyPaneRef.current) {
          var bp = bodyPaneRef.current;
          emCancelAnims(bp);
          emRunWaapi(
            bp,
            [{ transform: 'translate3d(' + cfg.offset + 'px,0,0)' }, { transform: 'translate3d(0,0,0)' }],
            { duration: emScaleDur(cfg.duration, cfg.speed), easing: EM_MOTION.ease },
            'transform',
          );
          emRunWaapi(
            bp,
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: emScaleDur(Math.round(cfg.duration * (160 / 240)), cfg.speed), easing: 'ease-out' },
            'opacity',
          );
        }
      }

      function computeMotionCurve(kind) {
        var cfg = motionCfg[kind] || EM_MOTION_DEFAULTS[kind];
        if (kind === 'menu') return emSampleBezier(0.2, cfg.y1, 0.35, 1, emScaleDur(360, cfg.speed), 64);
        if (kind === 'panel') {
          var ps = emSampleSpring({ mode: 'zeta', dampingRatio: cfg.dampingRatio, durationMs: 180, steps: 48 });
          return Object.assign({}, ps, { durationMs: emScaleDur(ps.durationMs, cfg.speed), peakMs: emScaleDur(ps.peakMs, cfg.speed) });
        }
        if (kind === 'preview') {
          var pvs = emSampleSpring({ stiffness: 600, damping: cfg.damping, steps: 48 });
          return Object.assign({}, pvs, { durationMs: emScaleDur(pvs.durationMs, cfg.speed), peakMs: emScaleDur(pvs.peakMs, cfg.speed) });
        }
        if (kind === 'toast') {
          var ts = emSampleSpring({ stiffness: 600, damping: 30, durationMs: cfg.duration, steps: 48 });
          return Object.assign({}, ts, { durationMs: emScaleDur(ts.durationMs, cfg.speed), peakMs: emScaleDur(ts.peakMs, cfg.speed) });
        }
        return emSampleBezier(0.22, 1, 0.36, 1, emScaleDur(cfg.duration, cfg.speed), 48);
      }

      function copyMotionTokens() {
        var text = emFormatMotionTokens(motionCfg);
        var done = function () {
          showToast(tt('motion.copied'));
        };
        var fail = function () {
          try {
            console.info('[envhub] EM_MOTION tokens:\n' + text);
          } catch (ignored) {
            /* ignore */
          }
          showToast(tt('motion.copyFail'), true);
        };
        if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(text).then(done, fail);
        } else {
          fail();
        }
      }

      function renderMotionTuner() {
        if (!tunerOpen) return null;
        var kind = tunerTab;
        var cfg = motionCfg[kind];
        var def = EM_MOTION_DEFAULTS[kind];
        var curve = computeMotionCurve(kind);
        var svgW = 300;
        var svgH = 72;
        var maxVal = Math.max(1.22, curve.peakY + 0.08);
        var yToPx = function (v) {
          return svgH - 8 - ((v - 0) / maxVal) * (svgH - 16);
        };
        var pathD = curve.points
          .map(function (pt, idx) {
            return (idx === 0 ? 'M' : 'L') + (pt.x * svgW).toFixed(1) + ',' + yToPx(pt.y).toFixed(1);
          })
          .join(' ');
        var targetY = yToPx(1).toFixed(1);
        var hasPeak = curve.overshootPct > 0.2;
        var peakXpx = (curve.peakX * svgW).toFixed(1);
        var peakYpx = yToPx(curve.peakY).toFixed(1);
        var menuBouncePct = function (y1Val) {
          var s = emSampleBezier(0.2, y1Val, 0.35, 1, 360, 80);
          return '+' + s.overshootPct.toFixed(1) + '%';
        };
        var rows = [];
        var addRow = function (key, label, min, max, step, unit, fmt) {
          rows.push(
            h(RangeSlider, {
              key: kind + ':' + key,
              compact: true,
              boxed: true,
              label: label,
              min: min,
              max: max,
              step: step,
              unit: unit || '',
              defaultValue: def[key],
              value: cfg[key],
              formatValue: fmt,
              onChange: function (v) {
                updateMotionParam(kind, key, v);
              },
              onInteractEnd: function () {
                replayMotionKind(kind);
              },
            }),
          );
        };
        if (kind === 'menu') {
          addRow('squash', tt('motion.param.squash'), 0.5, 1, 0.01, '', function (v) {
            return Number(v).toFixed(2);
          });
          addRow('offset', tt('motion.param.offset'), 0, 24, 1, 'px');
          addRow('y1', tt('motion.param.bounce'), 1, 2.2, 0.01, '', menuBouncePct);
        } else if (kind === 'panel') {
          addRow('startScale', tt('motion.param.startScale'), 0.6, 1, 0.01, '', function (v) {
            return Number(v).toFixed(2);
          });
          addRow('dampingRatio', tt('motion.param.dampingRatio'), 0.35, 1, 0.01, '', function (v) {
            return Number(v).toFixed(2);
          });
        } else if (kind === 'preview') {
          addRow('startScale', tt('motion.param.startScale'), 0.5, 1, 0.01, '', function (v) {
            return Number(v).toFixed(2);
          });
          addRow('damping', tt('motion.param.damping'), 16, 50, 1, '');
        } else if (kind === 'accordion') {
          addRow('duration', tt('motion.param.duration'), 120, 600, 10, 'ms');
          addRow('offset', tt('motion.param.offset'), 0, 24, 1, 'px');
          addRow('stagger', tt('motion.param.stagger'), 0, 120, 5, 'ms');
        } else if (kind === 'list') {
          addRow('duration', tt('motion.param.duration'), 120, 600, 10, 'ms');
          addRow('offset', tt('motion.param.offset'), 0, 24, 1, 'px');
          addRow('stagger', tt('motion.param.stagger'), 0, 80, 5, 'ms');
        } else if (kind === 'toast') {
          addRow('duration', tt('motion.param.duration'), 200, 800, 10, 'ms');
          addRow('offset', tt('motion.param.offset'), 0, 36, 1, 'px');
          addRow('stagger', tt('motion.param.stagger'), 0, 80, 5, 'ms');
        } else if (kind === 'tab') {
          addRow('duration', tt('motion.param.duration'), 120, 600, 10, 'ms');
          addRow('offset', tt('motion.param.offset'), 0, 24, 1, 'px');
          addRow('stagger', tt('motion.param.stagger'), 0, 60, 5, 'ms');
        }
        addRow('speed', tt('motion.param.speed'), 0.5, 2, 0.05, 'x', function (v) {
          return (
            Number(v)
              .toFixed(2)
              .replace(/\.?0+$/, '') + 'x'
          );
        });
        var dirty = isMotionKindDirty(kind);
        return h(
          'aside',
          { className: 'em-tuner', role: 'region', 'aria-label': tt('motion.tunerTitle') },
          h(
            'div',
            { className: 'em-tuner-head' },
            h('span', { className: 'em-tuner-title' }, tt('motion.tunerTitle')),
            h(
              'div',
              { className: 'em-tuner-controls' },
              h(
                'div',
                { className: 'em-tuner-speed', role: 'group', 'aria-label': 'Playback speed' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: playbackSpeed === 1 ? 'on' : '',
                    onClick: function () {
                      setPlaybackSpeedState(1);
                    },
                  },
                  '1x',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: playbackSpeed === 0.25 ? 'on' : '',
                    onClick: function () {
                      setPlaybackSpeedState(0.25);
                    },
                  },
                  '0.25x',
                ),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'em-btn ghost',
                  style: { padding: '3px 7px', fontSize: '11.5px' },
                  onClick: function () {
                    replayMotionKind(kind);
                  },
                },
                tt('motion.replay'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'em-icon-btn',
                  title: tt('common.close'),
                  'aria-label': tt('common.close'),
                  onClick: function () {
                    setMotionTunerOpen(false);
                  },
                },
                Icon('close', 14),
              ),
            ),
          ),
          h(
            'div',
            { className: 'em-tuner-tabs' },
            h(SegmentedControl, {
              ariaLabel: tt('motion.tunerTitle'),
              activeKey: tunerTab,
              items: [
                { key: 'menu', label: tt('motion.tab.menu') },
                { key: 'panel', label: tt('motion.tab.panel') },
                { key: 'preview', label: tt('motion.tab.preview') },
                { key: 'accordion', label: tt('motion.tab.accordion') },
                { key: 'list', label: tt('motion.tab.list') },
                { key: 'toast', label: tt('motion.tab.toast') },
                { key: 'tab', label: tt('motion.tab.tab') },
              ],
              onChange: function (nextKind) {
                setTunerTab(nextKind);
                setTimeout(function () {
                  replayMotionKind(nextKind);
                }, 20);
              },
            }),
          ),
          h('div', { className: 'em-tuner-rows' }, rows),
          h(
            'div',
            { className: 'em-tuner-curve' },
            h(
              'div',
              { className: 'em-tuner-curve-meta' },
              h('span', null, curve.durationMs + 'ms'),
              h(
                'span',
                null,
                hasPeak
                  ? tt('motion.peak') + ' +' + curve.overshootPct.toFixed(1) + '% · ' + curve.peakMs + 'ms'
                  : tt('motion.noOvershoot'),
              ),
            ),
            h(
              'svg',
              { viewBox: '0 0 ' + svgW + ' ' + svgH, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
              h('line', {
                x1: 0,
                y1: targetY,
                x2: svgW,
                y2: targetY,
                stroke: 'var(--dsw-alias-border-l2)',
                strokeDasharray: '4 3',
                strokeWidth: 1,
              }),
              h('path', {
                d: pathD,
                fill: 'none',
                stroke: 'var(--dsw-alias-brand-primary)',
                strokeWidth: 2,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
              }),
              hasPeak
                ? h('circle', {
                    cx: peakXpx,
                    cy: peakYpx,
                    r: 3.5,
                    fill: 'var(--dsw-alias-state-warn-primary)',
                    stroke: 'var(--dsw-alias-bg-overlay)',
                    strokeWidth: 1.5,
                  })
                : null,
            ),
          ),
          h(
            'div',
            { className: 'em-tuner-preview-bar' },
            h('div', { ref: tunerPreviewBoxRef, className: 'em-tuner-preview-box' }, tt('motion.tab.' + kind)),
          ),
          h(
            'div',
            { className: 'em-tuner-foot' },
            dirty
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'em-btn ghost',
                    onClick: function () {
                      resetMotionKind(kind);
                    },
                  },
                  Icon('reset', 13),
                  tt('motion.reset'),
                )
              : h('span', null),
            h(
              'button',
              {
                type: 'button',
                className: 'em-btn primary',
                onClick: copyMotionTokens,
              },
              Icon('copy', 13),
              tt('motion.copy'),
            ),
          ),
        );
      }

      function renderToastNode(t) {
        if (!t) return null;
        var hasAction = !!t.actionLabel && typeof t.onAction === 'function';
        var showClose = hasAction || t.kind === 'action';
        var remainSec = t.kind === 'action' && t.duration > 0 ? Math.max(0, Math.ceil((t.remainMs || 0) / 1000)) : 0;
        var ringFrac = t.kind === 'action' && t.duration > 0 ? Math.max(0, Math.min(1, (t.remainMs || 0) / t.duration)) : 0;
        var circ = 2 * Math.PI * 10;
        var iconCls =
          'em-toast-icon' + (t.error ? ' error' : t.warn ? ' warn' : t.kind === 'status' ? ' done' : '') + (t.swapped ? ' swap-in' : '');
        var iconEl =
          t.kind === 'progress'
            ? h('span', { className: 'em-toast-spinner', 'aria-hidden': true })
            : t.kind === 'action' && t.duration > 0 && !t.sticky
              ? h(
                  'span',
                  { className: 'em-toast-ring', 'aria-hidden': true },
                  h(
                    'svg',
                    { viewBox: '0 0 24 24' },
                    h('circle', {
                      cx: 12,
                      cy: 12,
                      r: 10,
                      fill: 'none',
                      stroke: 'color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,transparent)',
                      strokeWidth: 2,
                    }),
                    h('circle', {
                      cx: 12,
                      cy: 12,
                      r: 10,
                      fill: 'none',
                      stroke: 'var(--dsw-alias-brand-primary)',
                      strokeWidth: 2,
                      strokeDasharray: circ.toFixed(1),
                      strokeDashoffset: (circ * (1 - ringFrac)).toFixed(1),
                      strokeLinecap: 'round',
                    }),
                  ),
                  h('span', null, String(remainSec)),
                )
              : t.error || t.warn
                ? h(KubaiDuotone, { name: 'triangle-alert', size: 15 })
                : h(KubaiDuotone, { name: t.kind === 'status' ? 'circle-check' : 'info', size: 15 });
        var lineCls = 'em-toast-line' + (t.swapOut ? ' swap-out' : t.swapped ? ' swap-in' : '');
        return h(
          'div',
          {
            key: t.id,
            ref: toastElRef,
            className:
              'em-toast' +
              (waveIsLight ? '' : ' is-dark') +
              (!showClose && !hasAction ? ' no-actions' : '') +
              (t.sheen ? ' sheen' : '') +
              (t.closing ? ' closing' : ''),
            onPointerEnter: pauseToast,
            onPointerLeave: resumeToast,
            onFocus: pauseToast,
            onBlur: resumeToast,
          },
          h('span', { className: iconCls }, iconEl),
          h(
            'div',
            { className: lineCls },
            h('span', { className: 'em-toast-msg', title: t.msg }, t.msg),
            hasAction
              ? h(
                  'button',
                  {
                    className: 'em-toast-act',
                    type: 'button',
                    onClick: function () {
                      var fn = t.onAction;
                      dismissToast();
                      if (fn) fn();
                    },
                  },
                  t.actionLabel,
                )
              : null,
            showClose
              ? h(
                  'button',
                  {
                    className: 'em-toast-close',
                    type: 'button',
                    title: tt('common.close'),
                    'aria-label': tt('common.close'),
                    onClick: dismissToast,
                  },
                  Icon('close', 13),
                )
              : null,
          ),
        );
      }

      return h(
        'div',
        { className: 'em-root ' + (waveIsLight ? 'is-light' : 'is-dark') },
        h(GlassFolderSvgDefs, {
          active:
            profileCoverTheme === 'glass' ||
            viewKind === 'config' ||
            !!(dialog && dialog.type === 'coverPicker') ||
            !!(closingDialog && closingDialog.type === 'coverPicker'),
        }),
        h(
          'div',
          { ref: stageElRef, className: 'em-stage' + (dialog ? ' is-receded' : '') },
          h(
            'div',
            { className: 'em-toolbar' },
            h(
              'div',
              { className: 'em-toolbar-row' },
              h(
                'div',
                { className: 'em-toolbar-head' },
                h(
                  'div',
                  { className: 'em-baseline' },
                  h('span', { className: 'em-title' }, tt('panel.title')),
                  h('span', { className: 'em-sub' }, subtitle),
                ),
              ),
              h(
                'label',
                { className: 'em-search' },
                Icon('tag', 14),
                h('input', {
                  value: query,
                  placeholder: tt('toolbar.search'),
                  'aria-label': tt('toolbar.search'),
                  onChange: function (e) {
                    setQuery(e.target.value);
                  },
                }),
              ),
            ),
            h(
              'div',
              { className: 'em-toolbar-row em-toolbar-row2' },
              h(SegmentedControl, {
                ariaLabel: tt('profiles.title'),
                activeKey: viewKind === 'vars' ? 'vars' : viewKind === 'config' ? 'config' : flatView ? 'profiles:flat' : 'profiles:board',
                items: [
                  { key: 'profiles:board', label: tt('profiles.board') },
                  { key: 'profiles:flat', label: tt('profiles.flat') },
                  { key: 'vars', label: tt('view.vars') },
                  { key: 'config', label: tt('view.config') },
                ],
                onChange: function (nextKey) {
                  var order = { 'profiles:board': 0, 'profiles:flat': 1, vars: 2, config: 3 };
                  var curKey = lastViewTabKeyRef.current;
                  if (curKey !== nextKey) {
                    viewDirRef.current = (order[nextKey] || 0) >= (order[curKey] || 0) ? 1 : -1;
                    lastViewTabKeyRef.current = nextKey;
                  }
                  if (nextKey === 'profiles:board') {
                    setViewKind('profiles');
                    setFlatView(false);
                  } else if (nextKey === 'profiles:flat') {
                    setViewKind('profiles');
                    setFlatView(true);
                  } else if (nextKey === 'config') {
                    setSelectedProfileId(null);
                    setViewKind('config');
                  } else {
                    setSelectedProfileId(null);
                    setViewKind('vars');
                  }
                },
              }),
              h(
                'div',
                { className: 'em-toolbar-end' },
                h(
                  'div',
                  { ref: inboxWrapRef, className: 'em-bell-wrap' },
                  h(
                    'button',
                    {
                      className: 'em-btn icon' + (inboxOpen ? ' active' : ''),
                      type: 'button',
                      title: tt('notif.bell'),
                      'aria-label': tt('notif.bell'),
                      'aria-expanded': inboxOpen ? 'true' : 'false',
                      'aria-haspopup': 'dialog',
                      onClick: function () {
                        setInboxOpen(function (v) {
                          return !v;
                        });
                      },
                    },
                    Icon('bell', 15),
                  ),
                  unreadNotifCount > 0
                    ? h('span', { className: 'em-bell-badge' }, unreadNotifCount > 9 ? '9+' : String(unreadNotifCount))
                    : null,
                  inboxMounted
                    ? h(
                        'div',
                        { className: 'em-inbox-pop' + (inboxVisible ? ' open' : ''), role: 'dialog', 'aria-label': tt('notif.bell') },
                        h(
                          'div',
                          { className: 'em-inbox-head' },
                          h('span', null, tt('notif.bell') + (unreadNotifCount ? ' (' + unreadNotifCount + ')' : '')),
                          allNotifications.length
                            ? h(
                                'button',
                                {
                                  className: 'em-btn ghost',
                                  type: 'button',
                                  style: { padding: '2px 8px', fontSize: '11.5px' },
                                  onClick: clearAllInbox,
                                },
                                tt('notif.clearAll'),
                              )
                            : null,
                        ),
                        h(
                          'div',
                          { className: 'em-inbox-list' },
                          allNotifications.length
                            ? allNotifications.map(function (n, idx) {
                                return h(
                                  'div',
                                  { key: n.id, className: 'em-inbox-item' + (n.warn ? ' warn' : ''), style: { '--em-i': idx } },
                                  h(
                                    'div',
                                    { className: 'em-inbox-item-top' },
                                    h('span', { className: 'em-inbox-item-title' }, n.title || tt('notif.titleSystem')),
                                    h('span', { className: 'em-inbox-item-time' }, n.time || ''),
                                  ),
                                  h('span', { className: 'em-inbox-item-body' }, n.text),
                                  n.actionLabel && n.onAction
                                    ? h(
                                        'div',
                                        { className: 'em-inbox-item-acts' },
                                        h(
                                          'button',
                                          {
                                            className: 'em-btn',
                                            type: 'button',
                                            onClick: function () {
                                              setInboxOpen(false);
                                              n.onAction();
                                            },
                                          },
                                          n.actionLabel,
                                        ),
                                      )
                                    : null,
                                );
                              })
                            : h(EmptyState, {
                                size: 'card',
                                kind: 'done',
                                picture: h(KubaiDuotone, { name: 'bell', size: 22, neutral: true }),
                                title: tt('notif.empty'),
                              }),
                        ),
                      )
                    : null,
                ),
                h(
                  'button',
                  {
                    className: 'em-btn icon' + (showValues ? ' active' : ''),
                    type: 'button',
                    title: showValues ? tt('toolbar.hideValues') : tt('toolbar.showValues'),
                    'aria-label': showValues ? tt('toolbar.hideValues') : tt('toolbar.showValues'),
                    'aria-pressed': showValues ? 'true' : 'false',
                    onClick: function () {
                      setShowValues(function (v) {
                        return !v;
                      });
                    },
                  },
                  Icon(showValues ? 'eyeOff' : 'eye', 15),
                ),
                h(
                  'button',
                  {
                    className: 'em-btn icon',
                    type: 'button',
                    title: tt('toolbar.refresh'),
                    'aria-label': tt('toolbar.refresh'),
                    disabled: loading,
                    onClick: function () {
                      load(true);
                    },
                  },
                  Icon('refresh', 15, { style: loading ? { animation: 'em-spin .9s linear infinite' } : null }),
                ),
                h(
                  'div',
                  { className: 'em-toolbar-more' },
                  h(
                    'button',
                    {
                      className: 'em-btn icon',
                      type: 'button',
                      title: tt('toolbar.more'),
                      'aria-label': tt('toolbar.more'),
                      'aria-haspopup': 'menu',
                      'aria-expanded': openOverflow ? 'true' : 'false',
                      onClick: function () {
                        setOpenOverflow(!openOverflow);
                      },
                    },
                    Icon('more', 16),
                  ),
                  overflowMounted
                    ? h(
                        'div',
                        {
                          ref: ovMenuRef,
                          className:
                            'em-overflow-menu' +
                            (overflowVisible ? ' open' : '') +
                            (ovFlip.y ? ' flip-y' : '') +
                            (ovFlip.x ? ' flip-x' : ''),
                          role: 'menu',
                          onPointerLeave: function () {
                            if (ovHlRef.current) ovHlRef.current.style.opacity = '0';
                          },
                          onPointerMove: function (e) {
                            var t = e && e.target;
                            var item = t && typeof t.closest === 'function' ? t.closest('.em-overflow-item') : null;
                            var hl = ovHlRef.current;
                            if (!hl || !item) return;
                            hl.style.opacity = '1';
                            hl.style.height = item.offsetHeight + 'px';
                            hl.style.transform = 'translate3d(0,' + item.offsetTop + 'px,0)';
                          },
                          onFocus: function (e) {
                            var t = e && e.target;
                            var item = t && typeof t.closest === 'function' ? t.closest('.em-overflow-item') : null;
                            var hl = ovHlRef.current;
                            if (!hl || !item) return;
                            hl.style.opacity = '1';
                            hl.style.height = item.offsetHeight + 'px';
                            hl.style.transform = 'translate3d(0,' + item.offsetTop + 'px,0)';
                          },
                        },
                        h('span', { ref: ovHlRef, className: 'em-overflow-hl', 'aria-hidden': true }),
                        h(
                          'button',
                          {
                            className: 'em-overflow-item',
                            role: 'menuitem',
                            tabIndex: overflowVisible ? 0 : -1,
                            style: { '--em-i': 0 },
                            onClick: function () {
                              setOpenOverflow(false);
                              setDialog({ type: 'quickAdd', draft: { text: '', profileId: '' } });
                            },
                          },
                          Icon('plus', 14),
                          h('span', null, tt('quickadd.title')),
                        ),
                        h(
                          'button',
                          {
                            className: 'em-overflow-item',
                            role: 'menuitem',
                            tabIndex: overflowVisible ? 0 : -1,
                            style: { '--em-i': 1 },
                            onClick: function () {
                              setOpenOverflow(false);
                              generateProfilesFromGroups();
                            },
                          },
                          Icon('layers', 14),
                          h('span', null, tt('profiles.fromGroups')),
                        ),
                        h('div', { className: 'em-overflow-sep', role: 'separator' }),
                        h(
                          'button',
                          {
                            className: 'em-overflow-item',
                            role: 'menuitem',
                            tabIndex: overflowVisible ? 0 : -1,
                            style: { '--em-i': 2 },
                            onClick: function () {
                              setOpenOverflow(false);
                              setDialog({ type: 'export' });
                            },
                          },
                          Icon('download', 14),
                          h('span', null, tt('toolbar.export')),
                        ),
                        h(
                          'button',
                          {
                            className: 'em-overflow-item',
                            role: 'menuitem',
                            tabIndex: overflowVisible ? 0 : -1,
                            style: { '--em-i': 3 },
                            onClick: function () {
                              setOpenOverflow(false);
                              setDialog({ type: 'importPick' });
                            },
                          },
                          Icon('upload', 14),
                          h('span', null, tt('toolbar.import')),
                        ),
                        h(
                          'button',
                          {
                            className: 'em-overflow-item',
                            role: 'menuitem',
                            tabIndex: overflowVisible ? 0 : -1,
                            style: { '--em-i': 4 },
                            onClick: function () {
                              setOpenOverflow(false);
                              openBackupsDialog();
                            },
                          },
                          Icon('history', 14),
                          h('span', null, tt('toolbar.backupsFull')),
                        ),
                      )
                    : null,
                ),
                h(
                  'button',
                  {
                    className: 'em-btn primary',
                    type: 'button',
                    onClick: function () {
                      setViewKind('profiles');
                      openProfileEditor(null);
                    },
                  },
                  Icon('plus', 14),
                  tt('profiles.new'),
                ),
              ),
            ),
          ),
          h(
            ScrollArea,
            {
              fill: true,
              className: 'em-scroll',
              scrollRef: scrollRef,
              style: scrollH ? { height: scrollH + 'px', maxHeight: scrollH + 'px' } : null,
            },
            renderBody(),
          ),
        ),
        h('div', { className: 'em-sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, srAnnouncement),
        stackNotices.length
          ? h(
              'div',
              {
                ref: notifHostRef,
                className: 'em-notif-host',
                popover: emSupportsPopover() ? 'manual' : undefined,
              },
              h(
                'div',
                {
                  ref: noticesRef,
                  className: 'em-notif-stack ' + (notifExpanded || stackNotices.length === 1 ? 'expanded' : 'collapsed'),
                  style: {
                    '--em-front-h': notifFrontH + 'px',
                    '--em-stack-h': notifFrontH + Math.min(2, Math.max(0, stackNotices.length - 1)) * 12 + 'px',
                  },
                  onPointerEnter: function (e) {
                    if (e && e.pointerType === 'mouse' && stackNotices.length > 1) setNotifExpanded(true);
                  },
                  onPointerLeave: function () {
                    setNotifExpanded(false);
                  },
                  onClick: function (e) {
                    if (!notifExpanded && stackNotices.length > 1 && !(e.target && e.target.closest && e.target.closest('button'))) {
                      setNotifExpanded(true);
                    }
                  },
                },
                stackNotices.map(function (n, idx) {
                  var isClosing = closingNotices[n.id] === true;
                  return h(
                    'div',
                    {
                      key: n.id,
                      ref: idx === 0 ? notifFrontRef : null,
                      'data-idx': String(idx),
                      'data-flip-notice': n.id,
                      className: 'em-notif-card' + (n.warn ? ' is-warn' : '') + (isClosing ? ' closing' : ''),
                    },
                    h(
                      'button',
                      {
                        className: 'em-notif-close',
                        type: 'button',
                        title: tt('common.close'),
                        'aria-label': tt('common.close'),
                        onClick: function (e) {
                          e.stopPropagation();
                          dismissNoticeCard(n);
                        },
                      },
                      Icon('close', 12),
                    ),
                    h(
                      'div',
                      { className: 'em-notif-inner' },
                      h(
                        'span',
                        { className: 'em-notif-avatar', 'aria-hidden': true },
                        h(KubaiDuotone, { name: n.warn ? 'triangle-alert' : 'bell', size: 17 }),
                      ),
                      h(
                        'div',
                        { className: 'em-notif-content' },
                        h(
                          'div',
                          { className: 'em-notif-head' },
                          h('span', { className: 'em-notif-title' }, n.title || tt('notif.titleSystem')),
                          h('span', { className: 'em-notif-time' }, n.time || ''),
                        ),
                        h('div', { className: 'em-notif-body' }, n.text),
                        n.actionLabel && n.onAction
                          ? h(
                              'div',
                              { className: 'em-notif-acts' },
                              h(
                                'button',
                                {
                                  className: 'em-notif-btn primary',
                                  type: 'button',
                                  onClick: function (e) {
                                    e.stopPropagation();
                                    dismissNoticeCard(n);
                                    n.onAction();
                                  },
                                },
                                n.actionLabel,
                              ),
                            )
                          : null,
                      ),
                    ),
                  );
                }),
                notifExpanded && stackNotices.length > 1
                  ? h(
                      'button',
                      {
                        className: 'em-notif-clear',
                        type: 'button',
                        onClick: clearAllStackNotices,
                      },
                      tt('notif.clearAll'),
                    )
                  : null,
              ),
            )
          : null,
        dialog || closingDialog ? safeDialog() : null,
        renderMotionTuner(),
        toast
          ? h(
              'div',
              {
                ref: toastHostRef,
                className: 'em-toast-host',
                popover: emSupportsPopover() ? 'manual' : undefined,
              },
              renderToastNode(toast),
            )
          : null,
      );

      /* ---------- 对话框 ---------- */
      function openGroupTagEdit(kind, item) {
        setDialog({
          type: kind === 'group' ? 'groupEdit' : 'tagEdit',
          kind: kind,
          id: item ? item.id : null,
          name: item ? item.name || '' : '',
          color: item ? item.color : null,
          isNew: !item,
        });
      }

      function saveGroupTag(kind, d) {
        var name = (d.name || '').trim();
        if (!name) {
          setDialog(Object.assign({}, dialog, { errMsg: tt('err.nameRequired') }));
          return;
        }
        var next = JSON.parse(JSON.stringify(meta));
        var arr = kind === 'group' ? (next.groups = next.groups || []) : (next.tags = next.tags || []);
        var dup = arr.some(function (x) {
          return x.id !== d.id && (x.name || '').trim() === name;
        });
        if (dup) {
          setDialog(Object.assign({}, dialog, { errMsg: tt('err.duplicateName', { name: name }) }));
          return;
        }
        if (d.id) {
          arr.forEach(function (x) {
            if (x.id === d.id) {
              x.name = name;
              x.color = d.color || null;
            }
          });
        } else {
          arr.push({ id: (kind === 'group' ? 'g' : 't') + Date.now().toString(36), name: name, color: d.color || null, order: arr.length });
        }
        saveMeta(next, tt('toast.saved')).then(function (ok) {
          if (ok) setDialog(null);
        });
      }

      function deleteGroupTag(kind, id) {
        if (kind === 'group' && groupFilter === id) setGroupFilter(null);
        if (kind === 'tag' && (tagFilters || []).indexOf(id) !== -1)
          setTagFilters(
            tagFilters.filter(function (x) {
              return x !== id;
            }),
          );
        var next = JSON.parse(JSON.stringify(meta));
        next.entries = next.entries || {};
        if (kind === 'group') {
          next.groups = (next.groups || []).filter(function (g) {
            return g.id !== id;
          });
          Object.keys(next.entries).forEach(function (k) {
            if (next.entries[k] && next.entries[k].group === id) next.entries[k].group = null;
          });
        } else {
          next.tags = (next.tags || []).filter(function (t) {
            return t.id !== id;
          });
          Object.keys(next.entries).forEach(function (k) {
            var e = next.entries[k];
            if (e && Array.isArray(e.tags))
              e.tags = e.tags.filter(function (x) {
                return x !== id;
              });
          });
        }
        saveMeta(next, tt('toast.saved')).then(function (ok) {
          if (ok) setDialog(null);
        });
      }

      function moveGroupTag(kind, id, dir) {
        var next = JSON.parse(JSON.stringify(meta));
        var arr = kind === 'group' ? (next.groups = next.groups || []) : (next.tags = next.tags || []);
        arr.sort(function (a, b) {
          return (a.order || 0) - (b.order || 0);
        });
        var i = -1;
        arr.forEach(function (x, idx) {
          if (x.id === id) i = idx;
        });
        var j = i + dir;
        if (i < 0 || j < 0 || j >= arr.length) return;
        var tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
        arr.forEach(function (x, idx) {
          x.order = idx;
        });
        saveMeta(next, null);
      }

      function renderManageDialog() {
        var kind = dialog.kind;
        var list = kind === 'group' ? groupFacets() : tagFacets();
        var body = list.length
          ? [
              h(
                'div',
                { className: 'em-inline', style: { justifyContent: 'flex-end' } },
                h(
                  'button',
                  {
                    className: 'em-btn primary',
                    onClick: function () {
                      openGroupTagEdit(kind, null);
                    },
                  },
                  Icon('plus', 13),
                  kind === 'group' ? tt('group.new') : tt('tag.new'),
                ),
              ),
            ]
          : [];
        if (!list.length)
          body.push(
            h(EmptyState, {
              size: 'page',
              compact: true,
              kind: 'first',
              picture: h(KubaiDuotone, { name: kind === 'group' ? 'folder' : 'tag', size: 48 }),
              title: kind === 'group' ? tt('groups.empty') : tt('tags.empty'),
              description: kind === 'group' ? tt('empty.groupsDesc') : tt('empty.tagsDesc'),
              primaryAction: {
                label: kind === 'group' ? tt('group.new') : tt('tag.new'),
                icon: 'plus',
                onClick: function () {
                  openGroupTagEdit(kind, null);
                },
              },
            }),
          );
        list.forEach(function (f, idx) {
          body.push(
            h(
              'div',
              { key: f.id, className: 'em-list-line' },
              h(
                'span',
                { className: 'em-inline' },
                f.color ? h('span', { className: 'em-dot', style: { background: f.color } }) : null,
                h('b', null, f.name),
                h('span', { className: 'em-hint' }, '  ' + tt('empty.countUnit', { count: f.count })),
              ),
              h(
                'span',
                { className: 'em-manage-acts' },
                h(
                  'button',
                  {
                    className: 'em-btn icon',
                    type: 'button',
                    title: tt('gt.moveUp'),
                    'aria-label': tt('gt.moveUp'),
                    disabled: idx === 0,
                    onClick: function () {
                      moveGroupTag(kind, f.id, -1);
                    },
                  },
                  Icon('up', 13),
                ),
                h(
                  'button',
                  {
                    className: 'em-btn icon',
                    type: 'button',
                    title: tt('gt.moveDown'),
                    'aria-label': tt('gt.moveDown'),
                    disabled: idx === list.length - 1,
                    onClick: function () {
                      moveGroupTag(kind, f.id, 1);
                    },
                  },
                  Icon('down', 13),
                ),
                h(
                  'button',
                  {
                    className: 'em-btn icon',
                    type: 'button',
                    title: kind === 'group' ? tt('group.edit') : tt('tag.edit'),
                    'aria-label': kind === 'group' ? tt('group.edit') : tt('tag.edit'),
                    onClick: function () {
                      openGroupTagEdit(kind, { id: f.id, name: f.name, color: f.color });
                    },
                  },
                  Icon('pencil', 13),
                ),
                h(
                  'button',
                  {
                    className: 'em-btn icon danger',
                    type: 'button',
                    title: tt('gt.delete'),
                    'aria-label': tt('gt.delete'),
                    onClick: function () {
                      setDialog({
                        type: 'gtDeleteConfirm',
                        kind: kind,
                        id: f.id,
                        name: f.name,
                      });
                    },
                  },
                  Icon('trash', 13),
                ),
              ),
            ),
          );
        });
        return overlay(tt('filter.manage') + ' · ' + (kind === 'group' ? tt('filter.group') : tt('filter.tag')), body, [
          h(
            'button',
            {
              className: 'em-btn',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('common.close'),
          ),
        ]);
      }

      function renderGroupTagEdit() {
        var kind = dialog.kind;
        var d = dialog;
        function setDraft(patch) {
          setDialog(Object.assign({}, dialog, patch));
        }
        var COLORS = ['#ef4444', '#f59e0b', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899'];
        var body = [
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('gt.name')),
            h('input', {
              className: 'em-input' + (d.errMsg ? ' invalid' : ''),
              value: d.name || '',
              autoFocus: true,
              onChange: function (e) {
                setDraft({ name: e.target.value, errMsg: null });
              },
              onKeyDown: function (e) {
                if (e.key === 'Enter') saveGroupTag(kind, d);
              },
            }),
            h(
              'span',
              { className: 'em-field-err-slot' + (d.errMsg ? '' : ' empty'), role: d.errMsg ? 'alert' : undefined },
              d.errMsg || '',
            ),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('gt.color')),
            h(
              'div',
              { className: 'em-swatches' },
              COLORS.map(function (c) {
                return h('button', {
                  key: c,
                  className: 'em-swatch' + (d.color === c ? ' on' : ''),
                  style: { background: c },
                  title: c,
                  onClick: function () {
                    setDraft({ color: c });
                  },
                });
              }),
              h('button', {
                className: 'em-swatch none' + (d.color == null ? ' on' : ''),
                title: tt('gt.none'),
                onClick: function () {
                  setDraft({ color: null });
                },
              }),
            ),
          ),
        ];
        var foot = [];
        if (!d.isNew)
          foot.push(
            h(
              'button',
              {
                className: 'em-btn danger',
                type: 'button',
                style: { marginInlineEnd: 'auto' },
                onClick: function () {
                  setDialog({
                    type: 'gtDeleteConfirm',
                    kind: kind,
                    id: d.id,
                    name: d.name,
                  });
                },
              },
              Icon('trash', 13),
              tt('gt.delete'),
            ),
          );
        foot.push(
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('meta.cancel'),
          ),
        );
        foot.push(
          h(
            'button',
            {
              className: 'em-btn primary',
              type: 'button',
              onClick: function () {
                saveGroupTag(kind, d);
              },
            },
            tt('gt.save'),
          ),
        );
        return overlay(
          kind === 'group' ? (d.isNew ? tt('group.new') : tt('group.edit')) : d.isNew ? tt('tag.new') : tt('tag.edit'),
          body,
          foot,
        );
      }

      function renderConfigPage() {
        var dirty = waveParamsDirty(waveParams);
        var reduced = sbReducedMotion();
        var sampleCol = {
          id: '__preview__',
          name: 'OSS',
          items: [
            { name: 'AGENT_OSS_ACCESS_KEY_ID', value: 'LTAI5t-demo', sources: ['user'], sensitive: true, missing: false },
            { name: 'AGENT_OSS_BASE_URL', value: 'https://oss-cn.aliyuncs.com', sources: ['user'], sensitive: false, missing: false },
            { name: 'VITE_OSS_BUCKET', value: 'envhub-preview', sources: ['process'], sensitive: false, missing: false },
            { name: 'VITE_OSS_REGION', value: '', sources: [], sensitive: false, missing: true },
          ],
        };
        var sampleProfile = {
          id: '__preview_profile__',
          name: 'OSS 部署',
          purpose: '阿里云 OSS 静态站点发布与图床凭据清单',
          tags: ['oss', 'deploy'],
          vars: [
            { name: 'AGENT_OSS_ACCESS_KEY_ID', group: 'OSS', required: true },
            { name: 'AGENT_OSS_BASE_URL', group: 'OSS', required: true },
            { name: 'VITE_OSS_BUCKET', group: 'OSS', required: false },
            { name: 'VITE_OSS_REGION', group: 'OSS', required: false },
          ],
        };
        var sampleGlassCover = resolveGlassCover(
          sampleProfile.id,
          sampleProfile.name,
          glassDefaultCover === 'auto' ? 'lapis' : glassDefaultCover,
          null,
          waveIsLight,
        );
        var previewBookNode = h(
          'div',
          {
            className: 'em-book',
            style: { width: 'min(100%, 248px)', cursor: 'default' },
          },
          h('div', { className: 'em-book-shadow em-book-sh-rest', 'aria-hidden': true }),
          h('div', { className: 'em-book-shadow em-book-sh-amb', 'aria-hidden': true }),
          h('div', { className: 'em-book-shadow em-book-sh-open', 'aria-hidden': true }),
          h('div', { className: 'em-book-back', 'aria-hidden': true }),
          h('div', { className: 'em-book-edge-b', 'aria-hidden': true }),
          h('div', { className: 'em-book-edge-r', 'aria-hidden': true }),
          h(
            'div',
            { className: 'em-book-page em-book-base-page', 'aria-hidden': true },
            h(
              'div',
              { className: 'em-book-pcontent' },
              h('div', { className: 'em-book-phead-row' }, h('div', { className: 'em-book-phead' })),
              h(
                'div',
                { className: 'em-book-plines' },
                [90, 82, 92, 68, 86, 74, 88].map(function (w, i) {
                  return h('div', { key: i, className: i % 3 === 2 ? 'em-book-pline dim' : 'em-book-pline', style: { width: w + '%' } });
                }),
              ),
            ),
          ),
          h(
            'div',
            {
              className: 'em-book-page em-book-layer',
              'aria-hidden': true,
              style: { '--em-angle': '-24deg', '--em-z': '1.6px', '--em-d-open': '45ms', '--em-d-rest': '30ms', '--em-shade-open': '0.6' },
            },
            h(
              'div',
              { className: 'em-book-pcontent' },
              h(
                'div',
                { className: 'em-book-phead-row' },
                h('div', { className: 'em-book-phead' }),
                h('span', { className: 'em-book-pfolio' }, '01'),
              ),
              h(
                'div',
                { className: 'em-book-plines' },
                [94, 78, 88, 70, 84, 62, 90].map(function (w, i) {
                  return h('div', { key: i, className: i % 3 === 2 ? 'em-book-pline dim' : 'em-book-pline', style: { width: w + '%' } });
                }),
              ),
            ),
            h('div', { className: 'em-book-shade' }),
          ),
          h(
            'div',
            {
              className: 'em-book-cover em-book-layer',
              style: { '--em-angle': '-40deg', '--em-z': '2.6px', '--em-d-open': '0ms', '--em-d-rest': '80ms', cursor: 'default' },
            },
            h(
              'div',
              { className: 'em-book-eyebrow', style: { justifyContent: 'flex-end' } },
              h('span', null, tt('card.count', { count: 4 })),
            ),
            h('div', { className: 'em-book-title' }, sampleProfile.name),
            h('div', { className: 'em-book-rule', 'aria-hidden': true }),
            h('div', { className: 'em-book-purpose' }, sampleProfile.purpose),
            h(
              'div',
              { className: 'em-book-lower' },
              h(
                'div',
                { className: 'em-book-status' },
                h('div', { className: 'em-book-status-line' }, h('span', null, '3/4 · ' + tt('profiles.present'))),
                h('div', { className: 'em-track em-book-track' }, h('div', { className: 'em-track-fill', style: { width: '75%' } })),
              ),
            ),
          ),
        );
        var previewCoverNode =
          profileCoverTheme === 'glass'
            ? h(GlassFolderCard, {
                profile: sampleProfile,
                cover: sampleGlassCover,
                isLight: waveIsLight,
                totalVars: 4,
                presentCount: 3,
                previewVars: sampleCol.items.map(function (it) {
                  return { name: it.name, present: !it.missing };
                }),
                subLabels: ['OSS ×4'],
                previewOnly: true,
              })
            : previewBookNode;
        var previewNode =
          configPreviewTab === 'cover'
            ? previewCoverNode
            : configPreviewTab === 'modal'
              ? dialogWaveEnabled
                ? h(
                    WaveBoardStage,
                    {
                      isLight: waveIsLight,
                      paletteId: wavePalette,
                      params: waveParams,
                      onReady: setWaveWebglOk,
                    },
                    function (ctrlRef) {
                      return h(WaveGroupCard, {
                        cardId: 'config:preview-modal',
                        ctrlRef: ctrlRef,
                        col: sampleCol,
                        isLight: waveIsLight,
                        forceLit: waveTuning,
                        defaultLit: true,
                        isRevealed: function () {
                          return false;
                        },
                        onCopy: function () {
                          showToast(tt('toast.copiedKey'));
                        },
                        onOpen: function () {
                          setDialog({ type: 'columnDetail', profileId: '', origKey: 'OSS', col: sampleCol });
                        },
                      });
                    },
                  )
                : h(
                    'div',
                    {
                      className: 'em-pcard',
                      style: { width: '100%', maxWidth: '308px' },
                      role: 'button',
                      tabIndex: 0,
                      onClick: function () {
                        setDialog({ type: 'columnDetail', profileId: '', origKey: 'OSS', col: sampleCol });
                      },
                    },
                    h(
                      'div',
                      { className: 'em-pcard-top' },
                      h('span', { className: 'em-pcard-name' }, sampleCol.name),
                      h('span', { className: 'em-hint em-count' }, '3/4'),
                    ),
                    h(
                      'div',
                      { className: 'em-sg-list' },
                      sampleCol.items.map(function (it) {
                        return h(
                          'div',
                          { key: it.name, className: 'em-sg-row' },
                          h('span', { className: 'em-dot ' + (it.missing ? 'miss' : 'ok') }),
                          h('span', { className: 'em-sg-name' }, it.name),
                          h('span', { className: 'em-hint em-sg-val' }, it.missing ? tt('profiles.absent') : '••••••'),
                        );
                      }),
                    ),
                  )
              : subgroupCardStyle === 'holo'
                ? h(HoloGroupCard, {
                    col: sampleCol,
                    finish: holoFinish,
                    showValues: false,
                    isRevealed: function () {
                      return false;
                    },
                    allShown: false,
                    onDetail: function () {
                      setDialog({ type: 'columnDetail', profileId: '', origKey: 'OSS', col: sampleCol });
                    },
                    onEdit: function () {
                      setDialog({ type: 'columnDetail', profileId: '', origKey: 'OSS', col: sampleCol });
                    },
                    onCopy: function () {
                      showToast(tt('toast.copiedKey'));
                    },
                  })
                : h(
                    'div',
                    {
                      className: 'em-pcard',
                      style: { width: '100%', maxWidth: '308px' },
                      role: 'button',
                      tabIndex: 0,
                      onClick: function () {
                        setDialog({ type: 'columnDetail', profileId: '', origKey: 'OSS', col: sampleCol });
                      },
                    },
                    h(
                      'div',
                      { className: 'em-pcard-top' },
                      h('span', { className: 'em-pcard-name' }, sampleCol.name),
                      h('span', { className: 'em-hint em-count' }, '3/4'),
                    ),
                    h(
                      'div',
                      { className: 'em-sg-list' },
                      sampleCol.items.map(function (it) {
                        return h(
                          'div',
                          { key: it.name, className: 'em-sg-row' },
                          h('span', { className: 'em-dot ' + (it.missing ? 'miss' : 'ok') }),
                          h('span', { className: 'em-sg-name' }, it.name),
                          h('span', { className: 'em-hint em-sg-val' }, it.missing ? tt('profiles.absent') : '••••••'),
                        );
                      }),
                    ),
                    h('div', { className: 'em-pcard-foot' }, h('span', { className: 'em-hint' }, tt('card.count', { count: 4 }))),
                  );

        return h(
          'div',
          { className: 'em-config-page em-cq' },
          h(
            'div',
            {
              className: 'em-config-header',
              style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' },
            },
            h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 } },
              h('h2', { className: 'em-config-title' }, tt('config.title')),
              h('span', { className: 'em-hint' }, tt('config.subtitle')),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'em-btn' + (tunerOpen ? ' primary' : ''),
                title: tt('motion.openTunerHint'),
                'aria-pressed': tunerOpen ? 'true' : 'false',
                onClick: function () {
                  setMotionTunerOpen(!tunerOpen);
                },
              },
              Icon('sparkles', 13),
              tt('motion.openTuner'),
            ),
          ),
          h(
            'div',
            { className: 'em-config-grid' },
            h(
              'div',
              { className: 'em-config-col' },
              h(
                'div',
                { className: 'em-config-section' },
                h(
                  'div',
                  { className: 'em-config-sechead' },
                  h(
                    'h3',
                    { className: 'em-config-sectitle' },
                    Icon('folder', 14),
                    tt('cover.section'),
                    h('span', { className: 'em-saved-pill' }, Icon('check', 11), tt('cover.savedPill')),
                  ),
                  h(SegmentedControl, {
                    ariaLabel: tt('cover.section'),
                    activeKey: profileCoverTheme,
                    items: [
                      { key: 'book', label: tt('cover.themeBook') },
                      { key: 'glass', label: tt('cover.themeGlass') },
                    ],
                    onChange: function (nextTheme) {
                      setProfileCoverTheme(nextTheme);
                      setConfigPreviewTab('cover');
                    },
                  }),
                ),
                h('span', { className: 'em-hint' }, tt('cover.hint')),
                h(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      opacity: profileCoverTheme === 'glass' ? 1 : 0.62,
                    },
                  },
                  h('span', { className: 'em-subhead' }, tt('cover.presetLabel')),
                  h('span', { className: 'em-hint' }, tt('cover.presetHint')),
                  h(
                    'div',
                    { className: 'em-cover-grid', role: 'group', 'aria-label': tt('cover.presetLabel') },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'em-cover-swbtn' + (glassDefaultCover === 'auto' ? ' on' : ''),
                        'aria-pressed': glassDefaultCover === 'auto' ? 'true' : 'false',
                        onClick: function () {
                          setGlassDefaultCover('auto');
                          if (profileCoverTheme !== 'glass') setProfileCoverTheme('glass');
                          setConfigPreviewTab('cover');
                        },
                      },
                      h('span', {
                        className: 'em-cover-swchip',
                        style: {
                          background: 'conic-gradient(from 180deg at 50% 50%,#3c6ee6,#ec4899,#f59e0b,#34d399,#38bdf8,#3c6ee6)',
                        },
                        'aria-hidden': true,
                      }),
                      h('span', { className: 'em-cover-swname' }, tt('cover.auto')),
                    ),
                    GLASS_COVERS.map(function (c) {
                      var on = glassDefaultCover === c.id;
                      return h(
                        'button',
                        {
                          key: c.id,
                          type: 'button',
                          className: 'em-cover-swbtn' + (on ? ' on' : ''),
                          'aria-pressed': on ? 'true' : 'false',
                          onClick: function () {
                            setGlassDefaultCover(c.id);
                            if (profileCoverTheme !== 'glass') setProfileCoverTheme('glass');
                            setConfigPreviewTab('cover');
                          },
                        },
                        h('span', {
                          className: 'em-cover-swchip',
                          style: { background: !waveIsLight && c.darkBg ? c.darkBg : c.bg },
                          'aria-hidden': true,
                        }),
                        h('span', { className: 'em-cover-swname' }, tt(c.labelKey)),
                      );
                    }),
                  ),
                  Object.keys(glassProfileCovers || {}).length > 0
                    ? h(
                        'div',
                        { style: { display: 'flex', justifyContent: 'flex-end', paddingTop: '2px' } },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'em-btn ghost',
                            onClick: resetAllGlassCovers,
                          },
                          Icon('reset', 12),
                          tt('cover.resetAll', { count: Object.keys(glassProfileCovers || {}).length }),
                        ),
                      )
                    : null,
                ),
              ),
              h(
                'div',
                { className: 'em-config-section' },
                h(
                  'div',
                  { className: 'em-config-sechead' },
                  h('h3', { className: 'em-config-sectitle' }, Icon('sparkles', 14), tt('config.subgroupSection')),
                  h(SegmentedControl, {
                    ariaLabel: tt('config.subgroupSection'),
                    activeKey: subgroupCardStyle,
                    items: [
                      { key: 'holo', label: tt('config.effectHolo') },
                      { key: 'plain', label: tt('config.effectPlain') },
                    ],
                    onChange: function (nextMode) {
                      setSubgroupCardStyle(nextMode);
                      setConfigPreviewTab('card');
                    },
                  }),
                ),
                h('span', { className: 'em-hint' }, tt('config.subgroupHint')),
                h(
                  'div',
                  {
                    className: 'em-holo-presets',
                    role: 'group',
                    'aria-label': tt('holo.finish'),
                    style: { opacity: subgroupCardStyle === 'holo' ? 1 : 0.6 },
                  },
                  HOLO_FINISHES.map(function (f) {
                    var on = holoFinish === f.id;
                    return h(
                      'button',
                      {
                        key: f.id,
                        type: 'button',
                        className: 'em-holo-swbtn' + (on ? ' on' : ''),
                        'aria-pressed': on ? 'true' : 'false',
                        onClick: function () {
                          setHoloFinish(f.id);
                          if (subgroupCardStyle !== 'holo') setSubgroupCardStyle('holo');
                          setConfigPreviewTab('card');
                        },
                      },
                      h('span', { className: 'em-holo-swdot', style: { background: f.swatch }, 'aria-hidden': true }),
                      h('span', { className: 'em-holo-swbtn-label', 'data-label': tt(f.labelKey) }, tt(f.labelKey)),
                    );
                  }),
                ),
              ),
              h(
                'div',
                { className: 'em-config-section' },
                h(
                  'div',
                  { className: 'em-config-sechead' },
                  h('h3', { className: 'em-config-sectitle' }, Icon('layers', 14), tt('config.dialogWaveSection')),
                  h(SegmentedControl, {
                    ariaLabel: tt('config.dialogWaveSection'),
                    activeKey: dialogWaveEnabled ? 'on' : 'off',
                    items: [
                      { key: 'on', label: tt('config.waveOn') },
                      { key: 'off', label: tt('config.waveOff') },
                    ],
                    onChange: function (nextKey) {
                      setDialogWaveEnabled(nextKey === 'on');
                      setConfigPreviewTab('modal');
                    },
                  }),
                ),
                h('span', { className: 'em-hint' }, tt('config.dialogWaveHint')),
                !waveWebglOk && dialogWaveEnabled
                  ? h('div', { className: 'em-warnbox' }, Icon('lock', 14), tt('config.fallbackHint'))
                  : null,
                reduced && dialogWaveEnabled ? h('div', { className: 'em-hint' }, tt('config.reducedMotionHint')) : null,
                h(
                  'div',
                  {
                    style: { display: 'flex', flexDirection: 'column', gap: '12px', opacity: dialogWaveEnabled ? 1 : 0.6 },
                  },
                  h('span', { className: 'em-subhead' }, tt('config.waveSection')),
                  h('span', { className: 'em-hint' }, tt('config.waveHint')),
                  h(
                    'div',
                    { className: 'em-pal-grid', role: 'group', 'aria-label': tt('config.waveSection') },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'em-pal-btn' + (wavePalette === 'auto' ? ' on' : ''),
                        'aria-pressed': wavePalette === 'auto' ? 'true' : 'false',
                        onClick: function () {
                          setWavePalette('auto');
                          if (!dialogWaveEnabled) setDialogWaveEnabled(true);
                          setConfigPreviewTab('modal');
                        },
                      },
                      h('span', {
                        className: 'em-pal-bar',
                        style: {
                          background: waveIsLight
                            ? 'linear-gradient(90deg,#8c64ff,#ffc86e,#ffebaa)'
                            : 'linear-gradient(90deg,#508cff,#ff6eb4,#ffbe8c)',
                        },
                      }),
                      h(
                        'div',
                        { className: 'em-pal-meta' },
                        h('span', { className: 'em-pal-name' }, tt('config.paletteAuto')),
                        h('span', { className: 'em-pal-pat' }, waveIsLight ? 'Spark' : 'Aurora'),
                      ),
                    ),
                    WAVE_PALETTES.map(function (pal) {
                      var on = wavePalette === pal.id;
                      return h(
                        'button',
                        {
                          key: pal.id,
                          type: 'button',
                          className: 'em-pal-btn' + (on ? ' on' : ''),
                          'aria-pressed': on ? 'true' : 'false',
                          onClick: function () {
                            setWavePalette(pal.id);
                            if (!dialogWaveEnabled) setDialogWaveEnabled(true);
                            setConfigPreviewTab('modal');
                          },
                        },
                        h('span', {
                          className: 'em-pal-bar',
                          style: { background: 'linear-gradient(90deg,' + pal.hueA + ',' + pal.hueB + ',' + pal.bright + ')' },
                        }),
                        h(
                          'div',
                          { className: 'em-pal-meta' },
                          h('span', { className: 'em-pal-name' }, pal.name),
                          h('span', { className: 'em-pal-pat' }, tt(pal.patKey)),
                        ),
                      );
                    }),
                  ),
                ),
                h(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      marginTop: '4px',
                      opacity: dialogWaveEnabled ? 1 : 0.6,
                    },
                  },
                  h(
                    'div',
                    { className: 'em-config-sechead' },
                    h('span', { className: 'em-subhead' }, tt('config.waveParams')),
                    dirty
                      ? h(
                          'button',
                          {
                            className: 'em-btn ghost',
                            type: 'button',
                            onClick: resetWaveParams,
                          },
                          Icon('reset', 13),
                          tt('config.reset'),
                        )
                      : null,
                  ),
                  h(
                    'div',
                    { className: 'em-slider-list' },
                    WAVE_SLIDERS.map(function (sl) {
                      return h(RangeSlider, {
                        key: sl.key,
                        label: tt(sl.labelKey),
                        min: sl.min,
                        max: sl.max,
                        step: sl.step,
                        unit: sl.unit,
                        value: waveParams[sl.key],
                        onInteractStart: function () {
                          if (!dialogWaveEnabled) setDialogWaveEnabled(true);
                          setConfigPreviewTab('modal');
                          bumpWaveTuning();
                        },
                        onInteractEnd: bumpWaveTuning,
                        onChange: function (val) {
                          setWaveParam(sl.key, val);
                        },
                      });
                    }),
                  ),
                ),
              ),
            ),
            h(
              'div',
              { className: 'em-config-preview' },
              h(
                'div',
                { className: 'em-config-sechead', style: { flexWrap: 'wrap' } },
                h(SegmentedControl, {
                  ariaLabel: tt('config.preview'),
                  activeKey: configPreviewTab,
                  items: [
                    { key: 'cover', label: tt('config.previewCover') },
                    { key: 'card', label: tt('config.previewCard') },
                    { key: 'modal', label: tt('config.previewModal') },
                  ],
                  onChange: function (nextTab) {
                    if (nextTab !== lastConfigPreviewTabRef.current) {
                      var tabOrder = { cover: 0, card: 1, modal: 2 };
                      configPreviewDirRef.current = (tabOrder[nextTab] || 0) >= (tabOrder[lastConfigPreviewTabRef.current] || 0) ? 1 : -1;
                      lastConfigPreviewTabRef.current = nextTab;
                    }
                    setConfigPreviewTab(nextTab);
                  },
                }),
                h(
                  'button',
                  {
                    className: 'em-btn',
                    type: 'button',
                    onClick: function () {
                      setDialog({ type: 'columnDetail', profileId: '', origKey: 'OSS', col: sampleCol });
                    },
                  },
                  tt('config.previewDialog'),
                ),
              ),
              h(
                'div',
                {
                  ref: configPreviewRef,
                  className:
                    'em-config-preview-stage is-' +
                    (configPreviewTab === 'cover'
                      ? 'cover'
                      : configPreviewTab === 'modal'
                        ? dialogWaveEnabled
                          ? 'wave'
                          : 'plain'
                        : subgroupCardStyle) +
                    (waveIsLight ? ' is-light' : ''),
                },
                previewNode,
              ),
              h('span', { className: 'em-hint' }, tt('config.previewHint')),
            ),
          ),
        );
      }

      function renderProfiles() {
        if (selectedProfileId) {
          var sp = profilesList().filter(function (x) {
            return String(x.id) === String(selectedProfileId);
          })[0];
          if (sp && profileDraft) return renderProfileDetail(sp, profileDraft);
        }
        var q = String(debouncedQuery || '')
          .trim()
          .toLowerCase();
        var list = profilesList().filter(function (p) {
          if (!q) return true;
          var hay = [
            p.name,
            p.purpose || '',
            (p.tags || []).join(' '),
            (p.vars || [])
              .map(function (v) {
                return v.name + ' ' + (v.purpose || '');
              })
              .join(' '),
          ]
            .join('\n')
            .toLowerCase();
          return hay.indexOf(q) !== -1;
        });
        var cards = list.map(function (p, cardIdx) {
          var presentCount = 0;
          var subGroups = {};
          var subOrder = [];
          (p.vars || []).forEach(function (v) {
            var sg = (v.group && String(v.group).trim()) || '未分组';
            if (!subGroups[sg]) {
              subGroups[sg] = [];
              subOrder.push(sg);
            }
            subGroups[sg].push(v);
          });
          var rows = [];
          subOrder.forEach(function (sg) {
            rows.push(
              h('div', { key: 'sg:' + sg, className: 'em-hint', style: { padding: '6px 12px 0', fontWeight: 600 } }, '子组 · ' + sg),
            );
            subGroups[sg].forEach(function (v) {
              var it = findItem(v.name);
              if (it) presentCount += 1;
              rows.push(
                h(
                  'div',
                  { key: v.name, className: 'em-row', style: { flexWrap: 'wrap' } },
                  h('span', { className: 'em-tag' + '', title: it ? tt('profiles.present') : tt('profiles.absent') }, it ? '●' : '○'),
                  h(
                    'span',
                    {
                      className: 'em-input',
                      style: { flex: '1 1 160px', border: 0, background: 'transparent', fontFamily: 'ui-monospace,monospace' },
                    },
                    v.name,
                  ),
                  h('span', { className: 'em-tag' }, v.required ? tt('profiles.required') : tt('profiles.optional')),
                  h('span', { className: 'em-hint', style: { flex: '2 1 200px' } }, v.purpose || ''),
                ),
              );
            });
          });
          var missing = (p.vars || []).length - presentCount;
          var totalVars = (p.vars || []).length;
          var pct = Math.round((presentCount / (totalVars || 1)) * 100);
          var tagLabels = (p.tags || []).map(function (t) {
            return '#' + t;
          });
          var subLabels = subOrder.map(function (sg) {
            return sg + ' ×' + subGroups[sg].length;
          });
          if (profileCoverTheme === 'glass') {
            var gfPreviewVars = (p.vars || []).slice(0, 7).map(function (v) {
              return { name: v.name, present: !!findItem(v.name) };
            });
            var gfCover = resolveGlassCover(p.id, p.name, glassDefaultCover, glassProfileCovers, waveIsLight);
            return h(GlassFolderCard, {
              key: p.id,
              profile: p,
              cover: gfCover,
              isLight: waveIsLight,
              totalVars: totalVars,
              presentCount: presentCount,
              previewVars: gfPreviewVars,
              subLabels: subLabels,
              cardIdx: cardIdx,
              justLoaded: justLoaded,
              onOpen: function (node) {
                openProfileDetail(p, node);
              },
              onPickCover: function () {
                setDialog({ type: 'coverPicker', profile: p });
              },
              onCopyAgent: function () {
                copyProfileAgent(p);
              },
              onCopyEnv: function () {
                copyProfileEnv(p);
              },
              onInject: function () {
                injectProfile(p);
              },
            });
          }
          function makeBookLines(widths) {
            return widths.map(function (w, idx) {
              return h('div', { key: idx, className: idx % 3 === 2 ? 'em-book-pline dim' : 'em-book-pline', style: { width: w + '%' } });
            });
          }
          function makeBookPageContent(widths, folio) {
            return h(
              'div',
              { className: 'em-book-pcontent' },
              h(
                'div',
                { className: 'em-book-phead-row' },
                h('div', { className: 'em-book-phead' }),
                folio ? h('span', { className: 'em-book-pfolio' }, folio) : null,
              ),
              h('div', { className: 'em-book-plines' }, makeBookLines(widths)),
            );
          }
          var bookPageSpecs = [
            { ang: 31, z: 2.2, dOpen: 35, dRest: 60, shade: 0.78, folio: '01', widths: [94, 82, 90, 68, 86, 74, 92, 62, 88, 79, 84, 56] },
            { ang: 19, z: 1.6, dOpen: 70, dRest: 30, shade: 0.58, folio: '02', widths: [88, 95, 76, 92, 80, 90, 72, 86, 94, 68, 82, 74] },
            { ang: 8, z: 1.0, dOpen: 105, dRest: 0, shade: 0.42, folio: '', widths: [92, 78, 88, 72, 94, 84, 76, 90, 66, 86, 80, 70] },
          ];
          var bookPages = bookPageSpecs.map(function (spec, idx) {
            return h(
              'div',
              {
                key: 'bp' + (idx + 1),
                'aria-hidden': true,
                className: 'em-book-page em-book-layer',
                style: {
                  '--em-angle': -spec.ang + 'deg',
                  '--em-z': spec.z + 'px',
                  '--em-d-open': spec.dOpen + 'ms',
                  '--em-d-rest': spec.dRest + 'ms',
                  '--em-shade-open': String(spec.shade),
                },
              },
              makeBookPageContent(spec.widths, spec.folio),
              h('div', { className: 'em-book-shade' }),
            );
          });
          var bookLayers = [
            h('div', { key: 'sh-rest', 'aria-hidden': true, className: 'em-book-shadow em-book-sh-rest' }),
            h('div', { key: 'sh-amb', 'aria-hidden': true, className: 'em-book-shadow em-book-sh-amb' }),
            h('div', { key: 'sh-open', 'aria-hidden': true, className: 'em-book-shadow em-book-sh-open' }),
            h('div', { key: 'back', 'aria-hidden': true, className: 'em-book-back' }),
            h('div', { key: 'edge-b', 'aria-hidden': true, className: 'em-book-edge-b' }),
            h('div', { key: 'edge-r', 'aria-hidden': true, className: 'em-book-edge-r' }),
            h(
              'div',
              { key: 'base', 'aria-hidden': true, className: 'em-book-page em-book-base-page' },
              makeBookPageContent([90, 82, 95, 70, 86, 78, 92, 64, 84, 76, 88, 60], ''),
            ),
          ].concat(bookPages);
          return h(
            'div',
            {
              key: p.id,
              'data-flip-profile': p.id,
              className: 'em-book' + (justLoaded ? ' em-enter-card' : ''),
              style: {
                '--em-thick': Math.round(Math.max(6, Math.min(11, 5 + totalVars * 0.25))) + 'px',
                '--em-ci': cardIdx,
              },
              onClick: function (e) {
                openProfileDetail(p, e && e.currentTarget);
              },
            },
            bookLayers,
            h(
              'div',
              {
                className: 'em-book-cover em-book-layer',
                role: 'button',
                tabIndex: 0,
                'aria-label': p.name + ' · ' + tt('profiles.open'),
                title: tt('profiles.open'),
                style: { '--em-angle': '-44deg', '--em-z': '2.8px', '--em-d-open': '0ms', '--em-d-rest': '90ms' },
                onKeyDown: function (e) {
                  if (e && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    var bookNode = e.currentTarget && e.currentTarget.closest ? e.currentTarget.closest('.em-book') : null;
                    openProfileDetail(p, bookNode);
                  }
                },
              },
              h(
                'div',
                { className: 'em-book-eyebrow', style: { justifyContent: 'flex-end' } },
                h('span', null, tt('card.count', { count: totalVars })),
              ),
              h('div', { className: 'em-book-title', title: p.name }, p.name),
              h('div', { className: 'em-book-rule', 'aria-hidden': true }),
              p.purpose ? h('div', { className: 'em-book-purpose', title: p.purpose }, p.purpose) : null,
              tagLabels.length ? h('div', { className: 'em-book-tags' }, renderCollapsedChips(tagLabels, 3, 'ptag:' + p.id)) : null,
              h(
                'div',
                { className: 'em-book-lower' },
                subLabels.length ? h('div', { className: 'em-book-contents' }, renderCollapsedChips(subLabels, 2, 'psub:' + p.id)) : null,
                h(
                  'div',
                  { className: 'em-book-status' },
                  h(
                    'div',
                    { className: 'em-book-status-line' },
                    h('span', null, presentCount + '/' + totalVars + ' · ' + tt('profiles.present')),
                    h(
                      'span',
                      { className: 'em-book-missing', style: { visibility: missing ? 'visible' : 'hidden' } },
                      missing ? tt('profiles.missing', { count: missing }) : tt('profiles.missing', { count: 0 }),
                    ),
                  ),
                  h(
                    'div',
                    {
                      className: 'em-track em-book-track',
                      role: 'progressbar',
                      'aria-valuenow': pct,
                      'aria-valuemin': 0,
                      'aria-valuemax': 100,
                    },
                    h('div', {
                      className: 'em-track-fill',
                      style: { width: pct + '%' },
                    }),
                  ),
                ),
              ),
              h(
                'div',
                { className: 'em-pcard-foot' },
                h(
                  'button',
                  {
                    className: 'em-btn primary',
                    type: 'button',
                    onClick: function (e) {
                      e.stopPropagation();
                      copyProfileAgent(p);
                    },
                  },
                  Icon('copy', 13),
                  tt('profiles.copyAgent'),
                ),
                h(
                  'button',
                  {
                    className: 'em-btn icon',
                    type: 'button',
                    title: tt('profiles.copyEnv'),
                    'aria-label': tt('profiles.copyEnv'),
                    onClick: function (e) {
                      e.stopPropagation();
                      copyProfileEnv(p);
                    },
                  },
                  Icon('download', 14),
                ),
                h(
                  'button',
                  {
                    className: 'em-btn icon',
                    type: 'button',
                    title: tt('profiles.inject'),
                    'aria-label': tt('profiles.inject'),
                    onClick: function (e) {
                      e.stopPropagation();
                      injectProfile(p);
                    },
                  },
                  Icon('layers', 14),
                ),
              ),
            ),
          );
        });
        return h(
          'div',
          { className: 'em-profiles-wrap em-cq' },
          h(
            'div',
            { className: 'em-nlbar' },
            h('input', {
              className: 'em-input',
              style: { flex: '1 1 240px' },
              value: nlText,
              placeholder: tt('profiles.nlPlaceholder'),
              'aria-label': tt('profiles.nlPlaceholder'),
              onChange: function (e) {
                setNlText(e.target.value);
              },
              onKeyDown: function (e) {
                if (e.key === 'Enter' && nlText.trim()) {
                  openProfileEditor(null, draftFromDescription(nlText));
                  setNlText('');
                }
              },
            }),
            h(
              'button',
              {
                className: 'em-btn',
                type: 'button',
                onClick: function () {
                  if (nlText.trim()) {
                    openProfileEditor(null, draftFromDescription(nlText));
                    setNlText('');
                  }
                },
              },
              tt('profiles.nlDraft'),
            ),
          ),
          list.length
            ? flatView
              ? renderProfilesFlat(list)
              : h('div', { ref: profileGridRef, className: 'em-pgrid' + (profileCoverTheme === 'glass' ? ' is-glass' : '') }, cards)
            : profilesList().length === 0
              ? h(EmptyState, {
                  size: 'page',
                  kind: 'first',
                  picture: h(EmptyWireframe, { variant: 'profiles' }),
                  title: tt('profiles.empty'),
                  description: tt('profiles.emptyDesc'),
                  primaryAction: {
                    label: tt('profiles.new'),
                    icon: 'plus',
                    onClick: function () {
                      openProfileEditor(null);
                    },
                  },
                  secondaryAction: (meta.groups || []).length
                    ? {
                        label: tt('profiles.fromGroups'),
                        icon: 'layers',
                        onClick: generateProfilesFromGroups,
                      }
                    : null,
                })
              : h(EmptyState, {
                  size: 'page',
                  kind: 'search',
                  picture: h(EmptyWireframe, { variant: 'search' }),
                  title: tt('profiles.emptyNoResults', { q: String(debouncedQuery || query || '').trim() }),
                  description: tt('profiles.emptyNoResultsDesc'),
                  primaryAction: {
                    label: tt('profiles.clearSearch'),
                    onClick: function () {
                      setQuery('');
                    },
                  },
                }),
        );
      }

      function renderProfilesFlat(list) {
        return h(
          'div',
          { className: 'em-pane em-cq' },
          list.map(function (p) {
            var grouped = groupVarsBySubgroup(p.vars);
            var present = 0;
            (p.vars || []).forEach(function (v) {
              if (findItem(v.name)) present += 1;
            });
            var tagLabels = (p.tags || []).map(function (t) {
              return '#' + t;
            });
            var blocks = grouped.order.map(function (sg) {
              var vars = grouped.map[sg];
              var sgPresent = 0;
              vars.forEach(function (v) {
                if (findItem(v.name)) sgPresent += 1;
              });
              return h(
                'div',
                { key: sg, className: 'em-subprof' },
                h(
                  'div',
                  { className: 'em-subprof-head' },
                  h('span', { className: 'em-card-name' }, sg || '未分组'),
                  h('span', { className: 'em-card-count em-count' }, sgPresent + '/' + vars.length),
                  h(
                    'div',
                    { className: 'em-head-actions' },
                    h(
                      'button',
                      {
                        className: 'em-btn icon',
                        type: 'button',
                        title: tt('profiles.copyAgent'),
                        'aria-label': tt('profiles.copyAgent'),
                        onClick: function () {
                          copySubgroup(p, sg);
                        },
                      },
                      Icon('copy', 13),
                    ),
                    h(
                      'button',
                      {
                        className: 'em-btn icon',
                        type: 'button',
                        title: tt('profiles.inject'),
                        'aria-label': tt('profiles.inject'),
                        onClick: function () {
                          injectSubgroup(p, sg);
                        },
                      },
                      Icon('layers', 13),
                    ),
                  ),
                ),
                h(
                  'div',
                  null,
                  vars.map(function (v) {
                    var it = findItem(v.name);
                    var rev = isVarRevealed(v.name);
                    var valDisplay = !it ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value);
                    return h(
                      'div',
                      { key: v.name, className: 'em-flat-row' },
                      h('span', {
                        className: 'em-dot ' + (it ? 'ok' : 'miss'),
                        title: it ? tt('profiles.present') : tt('profiles.absent'),
                      }),
                      h(
                        'span',
                        {
                          title: v.name,
                          style: {
                            fontFamily: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
                            minWidth: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          },
                        },
                        v.name,
                      ),
                      h(
                        'button',
                        {
                          className: 'em-val-btn em-flat-val',
                          type: 'button',
                          disabled: !it,
                          title: !it
                            ? tt('profiles.absent')
                            : rev
                              ? tt('row.copyKV') + ' · ' + valueTextOf(it.value)
                              : tt('toast.showFirst'),
                          onClick: function () {
                            if (it) copyOne(it, true);
                          },
                        },
                        valDisplay,
                      ),
                      h('span', { className: 'em-tagplain' }, v.required ? tt('profiles.required') : tt('profiles.optional')),
                      h('span', { className: 'em-hint em-flat-purpose', title: v.purpose || '' }, v.purpose || ''),
                      h(
                        'button',
                        {
                          className: 'em-icon-btn',
                          type: 'button',
                          disabled: !it,
                          title: rev ? tt('row.hide') : tt('row.reveal'),
                          'aria-label': rev ? tt('row.hide') : tt('row.reveal'),
                          'aria-pressed': rev ? 'true' : 'false',
                          onClick: function () {
                            if (it) toggleVarReveal(v.name);
                          },
                        },
                        Icon(rev ? 'eyeOff' : 'eye', 13),
                      ),
                      h(
                        'button',
                        {
                          className: 'em-icon-btn',
                          type: 'button',
                          disabled: !it,
                          title: tt('row.copyKV'),
                          'aria-label': tt('row.copyKV'),
                          onClick: function () {
                            if (it) copyOne(it, true);
                          },
                        },
                        Icon('copy', 13),
                      ),
                    );
                  }),
                ),
              );
            });
            return h(
              'div',
              { key: p.id, className: 'em-section-bare' },
              h(
                'div',
                { className: 'em-card-head' },
                h('span', { className: 'em-card-name' }, p.name),
                h('span', { className: 'em-card-count em-count' }, present + '/' + (p.vars || []).length),
                h('div', { className: 'em-chips' }, renderCollapsedChips(tagLabels, 3, 'ftag:' + p.id)),
                h(
                  'div',
                  { className: 'em-head-actions' },
                  h(
                    'button',
                    {
                      className: 'em-btn',
                      type: 'button',
                      onClick: function () {
                        copyProfileAgent(p);
                      },
                    },
                    Icon('copy', 13),
                    tt('profiles.copyAgent'),
                  ),
                  h(
                    'button',
                    {
                      className: 'em-btn icon',
                      type: 'button',
                      title: tt('profiles.inject'),
                      'aria-label': tt('profiles.inject'),
                      onClick: function () {
                        injectProfile(p);
                      },
                    },
                    Icon('layers', 14),
                  ),
                  h(
                    'button',
                    {
                      className: 'em-btn icon',
                      type: 'button',
                      title: tt('profiles.open'),
                      'aria-label': tt('profiles.open'),
                      onClick: function () {
                        openProfileDetail(p);
                      },
                    },
                    Icon('pencil', 14),
                  ),
                ),
              ),
              p.purpose ? h('div', { className: 'em-hint' }, p.purpose) : null,
              blocks.length
                ? blocks
                : h(EmptyState, {
                    size: 'row',
                    kind: 'first',
                    title: tt('profiles.emptyProfileVars'),
                    primaryAction: {
                      label: tt('profiles.open'),
                      icon: 'pencil',
                      onClick: function () {
                        openProfileDetail(p);
                      },
                    },
                  }),
            );
          }),
        );
      }

      function renderProfileDetail(p, d) {
        function setDraft(patch) {
          setProfileDraft(Object.assign({}, d, patch));
        }
        function setVarAt(i, patch) {
          setProfileDraft(
            Object.assign({}, d, {
              vars: (d.vars || []).map(function (v, idx) {
                return idx === i ? Object.assign({}, v, patch) : v;
              }),
            }),
          );
        }
        var have = {};
        (d.vars || []).forEach(function (v) {
          have[String(v.name || '').toUpperCase()] = true;
        });
        var presentCount = 0;
        (d.vars || []).forEach(function (v) {
          if (v.name && findItem(v.name)) presentCount += 1;
        });
        var grouped = groupVarsBySubgroup(d.vars);
        function renameSubgroup(oldKey, newVal) {
          setDraft({
            vars: (d.vars || []).map(function (v) {
              return (v.group || '') === oldKey ? Object.assign({}, v, { group: newVal }) : v;
            }),
          });
        }
        var totalVarsCount = (d.vars || []).filter(function (v) {
          return v.name;
        }).length;
        var profilePct = Math.round((presentCount / (totalVarsCount || 1)) * 100);
        var profileTags = String(d.tagsText || '')
          .split(/[,，、\s]+/)
          .map(function (t) {
            return t.trim();
          })
          .filter(Boolean)
          .map(function (t) {
            return '#' + t;
          });

        function openInfoDialog() {
          setDialog({
            type: 'profileInfo',
            profileId: p.id,
            draft: { name: d.name, tagsText: d.tagsText, purpose: d.purpose, prompt: d.prompt },
          });
        }

        function openSubgroupDialog(sgKey, seedVars, startMode) {
          var rows = seedVars
            ? seedVars.slice()
            : (grouped.map[sgKey] || []).map(function (v) {
                return Object.assign({}, v);
              });
          if (!rows.length) rows = [{ name: '', required: true, purpose: '', group: sgKey, value: '' }];
          setDialog({
            type: 'subgroupEdit',
            profileId: p.id,
            origKey: sgKey,
            name: sgKey,
            vars: rows,
            isNew: !!seedVars,
            mode: seedVars ? 'edit' : startMode || 'view',
          });
        }

        function addExistingVar(nm) {
          if (!nm) return;
          var nextDraft = Object.assign({}, d, {
            vars: (d.vars || []).concat([{ name: nm, required: true, purpose: '', group: '', value: '' }]),
          });
          setProfileDraft(nextDraft);
          if (!flatView) {
            saveProfileDraft(nextDraft, function (saved) {
              setProfileDraft(profileToDraft(saved));
            });
          }
        }

        function handleNewSubgroup() {
          var taken = {};
          (d.vars || []).forEach(function (v) {
            taken[(v.group || '').trim()] = true;
          });
          var nm = '新子组';
          var k = 2;
          while (taken[nm]) nm = '新子组' + k++;
          if (flatView) {
            setDraft({ vars: (d.vars || []).concat([{ name: '', required: true, purpose: '', group: nm, value: '' }]) });
          } else {
            openSubgroupDialog(nm, [{ name: '', required: true, purpose: '', group: nm, value: '' }]);
          }
        }

        function renderSubgroupBoardCards() {
          if (!grouped.order.length)
            return h(EmptyState, {
              size: 'page',
              compact: true,
              kind: 'first',
              picture: h(EmptyWireframe, { variant: 'subgroups' }),
              title: tt('profiles.emptyDetail'),
              description: tt('profiles.emptyDetailDesc'),
              primaryAction: {
                label: tt('profiles.newSubgroup'),
                icon: 'plus',
                onClick: handleNewSubgroup,
              },
              secondaryAction: {
                label: tt('profiles.addVar'),
                onClick: function () {
                  openSubgroupDialog('', null, 'edit');
                },
              },
            });
          if (subgroupCardStyle === 'holo') {
            return h(
              'div',
              { ref: sgBoardRef, className: 'em-holo-board' },
              grouped.order.map(function (sg) {
                var rawEntries = grouped.map[sg] || [];
                var resolvedItems = rawEntries
                  .map(function (v) {
                    if (!v.name) return null;
                    var found = findItem(v.name);
                    return found || { name: v.name, value: '', sources: [], sensitive: false, missing: true };
                  })
                  .filter(Boolean);
                var col = { id: sg, name: sg || tt('group.ungrouped'), items: resolvedItems };
                var sgVarKeys = rawEntries.map(function (v, idx) {
                  return v.name || '__sg_' + idx;
                });
                var sgAllShown = areAllVarsRevealed(sgVarKeys);
                return h(
                  'div',
                  { key: 'hcw:' + sg, 'data-flip-sg': sg || '__ungrouped__', style: { display: 'inline-flex', flex: '0 0 auto' } },
                  h(HoloGroupCard, {
                    key: 'hc:' + sg,
                    col: col,
                    finish: holoFinish,
                    showValues: showValues,
                    isRevealed: isVarRevealed,
                    allShown: sgAllShown,
                    onToggleRevealAll: function () {
                      toggleManyVarsReveal(sgVarKeys, sgAllShown);
                    },
                    onDetail: function (targetCol) {
                      setDialog({ type: 'columnDetail', profileId: p.id, origKey: sg, col: targetCol });
                    },
                    onEdit: function () {
                      openSubgroupDialog(sg, null, 'edit');
                    },
                    onCopy: function () {
                      copySubgroup(p, sg);
                    },
                    onMove: function () {
                      var others = profilesList().filter(function (x) {
                        return String(x.id) !== String(p.id);
                      });
                      setDialog({
                        type: 'subgroupMove',
                        sourceProfileId: p.id,
                        origKey: sg,
                        targetProfileId: others[0] ? others[0].id : '',
                        targetGroupName: sg,
                      });
                    },
                    onOpenItem: function (it) {
                      if (!it || it.missing) return;
                      copyOne(it, true);
                    },
                  }),
                );
              }),
            );
          }
          return h(
            'div',
            { ref: sgBoardRef, className: 'em-pgrid' },
            grouped.order.map(function (sg) {
              var entries = (grouped.map[sg] || []).filter(function (v) {
                return v.name;
              });
              var rawEntries = grouped.map[sg] || [];
              var sgPresent = 0;
              rawEntries.forEach(function (v) {
                if (v.name && findItem(v.name)) sgPresent += 1;
              });
              var sgTotal = rawEntries.length;
              var sgPct = Math.round((sgPresent / (sgTotal || 1)) * 100);
              var sgMissing = sgTotal - sgPresent;
              var preview = rawEntries.slice(0, 6);
              var hiddenCount = Math.max(0, rawEntries.length - preview.length);
              var sgVarKeys = rawEntries.map(function (v, idx) {
                return v.name || '__sg_' + idx;
              });
              var sgAllShown = areAllVarsRevealed(sgVarKeys);
              return h(
                'div',
                {
                  key: 'sgc:' + sg,
                  'data-flip-sg': sg || '__ungrouped__',
                  className: 'em-pcard',
                  role: 'button',
                  tabIndex: 0,
                  'aria-label': (sg || '未分组') + ' · ' + tt('profiles.viewSubgroup'),
                  title: tt('profiles.viewSubgroup'),
                  onClick: function () {
                    openSubgroupDialog(sg, null, 'view');
                  },
                  onKeyDown: function (e) {
                    if (e && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      openSubgroupDialog(sg, null, 'view');
                    }
                  },
                },
                h(
                  'div',
                  { className: 'em-pcard-top' },
                  h('span', { className: 'em-pcard-name', title: sg || '未分组' }, sg || '未分组'),
                  h(
                    'span',
                    { className: 'em-pcard-status' },
                    h(
                      'div',
                      { className: 'em-track', role: 'progressbar', 'aria-valuenow': sgPct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
                      h('div', { className: 'em-track-fill', style: { width: sgPct + '%' } }),
                    ),
                    h('span', { className: 'em-hint em-count' }, sgPresent + '/' + sgTotal),
                  ),
                ),
                h(
                  'div',
                  { className: 'em-sg-list' },
                  preview.map(function (v, idx) {
                    var it = v.name ? findItem(v.name) : null;
                    var rev = isVarRevealed(v.name || '__sg_' + idx);
                    var valDisp = !it ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value);
                    return h(
                      'div',
                      { key: v.name || idx, className: 'em-sg-row', title: (v.name || '') + (v.purpose ? ' · ' + v.purpose : '') },
                      h('span', { className: 'em-dot ' + (it ? 'ok' : 'miss') }),
                      h('span', { className: 'em-sg-name' }, v.name || '—'),
                      h(
                        'button',
                        {
                          className: 'em-val-btn em-sg-val',
                          type: 'button',
                          disabled: !it,
                          title: !it
                            ? tt('profiles.absent')
                            : rev
                              ? tt('row.copyKV') + ' · ' + valueTextOf(it.value)
                              : tt('toast.showFirst'),
                          onClick: function (e) {
                            e.stopPropagation();
                            if (it) copyOne(it, true);
                          },
                        },
                        valDisp,
                      ),
                    );
                  }),
                ),
                h(
                  'div',
                  { className: 'em-pcard-meta' },
                  h(
                    'span',
                    { className: 'em-hint em-num' },
                    hiddenCount ? tt('profiles.moreVars', { count: hiddenCount }) : tt('card.count', { count: entries.length }),
                  ),
                  h(
                    'span',
                    { className: 'em-hint em-num', style: { visibility: sgMissing ? 'visible' : 'hidden' } },
                    sgMissing ? tt('profiles.missing', { count: sgMissing }) : '0',
                  ),
                ),
                h(
                  'div',
                  { className: 'em-pcard-foot' },
                  h(
                    'button',
                    {
                      className: 'em-btn primary',
                      type: 'button',
                      onClick: function (e) {
                        e.stopPropagation();
                        copySubgroup(p, sg);
                      },
                    },
                    Icon('copy', 13),
                    tt('profiles.copyAgent'),
                  ),
                  h(
                    'button',
                    {
                      className: 'em-btn icon' + (sgAllShown ? ' active' : ''),
                      type: 'button',
                      title: sgAllShown ? tt('profiles.hideAllVals') : tt('profiles.showAllVals'),
                      'aria-label': sgAllShown ? tt('profiles.hideAllVals') : tt('profiles.showAllVals'),
                      'aria-pressed': sgAllShown ? 'true' : 'false',
                      onClick: function (e) {
                        e.stopPropagation();
                        toggleManyVarsReveal(sgVarKeys, sgAllShown);
                      },
                    },
                    Icon(sgAllShown ? 'eyeOff' : 'eye', 14),
                  ),
                  h(
                    'button',
                    {
                      className: 'em-btn icon',
                      type: 'button',
                      title: tt('profiles.editSubgroup'),
                      'aria-label': tt('profiles.editSubgroup'),
                      onClick: function (e) {
                        e.stopPropagation();
                        openSubgroupDialog(sg, null, 'edit');
                      },
                    },
                    Icon('pencil', 14),
                  ),
                  h(
                    'div',
                    { className: 'em-pcard-more' },
                    h(
                      'button',
                      {
                        className: 'em-btn icon' + (openSgCardMenu === sg ? ' active' : ''),
                        type: 'button',
                        title: tt('row.more'),
                        'aria-label': tt('row.more'),
                        'aria-haspopup': 'menu',
                        'aria-expanded': openSgCardMenu === sg ? 'true' : 'false',
                        onClick: function (e) {
                          e.stopPropagation();
                          setOpenSgCardMenu(function (cur) {
                            return cur === sg ? null : sg;
                          });
                        },
                      },
                      Icon('more', 14),
                    ),
                    openSgCardMenu === sg
                      ? h(
                          'div',
                          { className: 'em-pcard-pop', role: 'menu' },
                          h(
                            'button',
                            {
                              className: 'em-pcard-popitem',
                              type: 'button',
                              role: 'menuitem',
                              onClick: function (e) {
                                e.stopPropagation();
                                setOpenSgCardMenu(null);
                                injectSubgroup(p, sg);
                              },
                            },
                            Icon('layers', 13),
                            tt('profiles.inject'),
                          ),
                          h(
                            'button',
                            {
                              className: 'em-pcard-popitem',
                              type: 'button',
                              role: 'menuitem',
                              onClick: function (e) {
                                e.stopPropagation();
                                setOpenSgCardMenu(null);
                                var others = profilesList().filter(function (x) {
                                  return String(x.id) !== String(p.id);
                                });
                                setDialog({
                                  type: 'subgroupMove',
                                  sourceProfileId: p.id,
                                  origKey: sg,
                                  targetProfileId: others[0] ? others[0].id : '',
                                  targetGroupName: sg,
                                });
                              },
                            },
                            Icon('move', 13),
                            tt('profiles.moveSubgroup'),
                          ),
                        )
                      : null,
                  ),
                ),
              );
            }),
          );
        }

        var varRows = grouped.order.map(function (sg) {
          var entries = grouped.map[sg];
          var sgPresent = 0;
          entries.forEach(function (v) {
            if (v.name && findItem(v.name)) sgPresent += 1;
          });
          var head = h(
            'div',
            { className: 'em-subprof-head' },
            h('input', {
              className: 'em-input',
              style: { width: '160px', flex: '0 1 180px' },
              value: sg,
              placeholder: '未分组',
              title: tt('profiles.subgroup'),
              'aria-label': tt('profiles.subgroup'),
              onChange: function (e) {
                renameSubgroup(sg, e.target.value);
              },
            }),
            h('span', { className: 'em-card-count em-count' }, sgPresent + '/' + entries.length),
            h(
              'div',
              { className: 'em-head-actions' },
              h(
                'button',
                {
                  className: 'em-btn icon',
                  type: 'button',
                  title: tt('profiles.copyAgent'),
                  'aria-label': tt('profiles.copyAgent'),
                  onClick: function () {
                    copySubgroup(p, sg);
                  },
                },
                Icon('copy', 13),
              ),
              h(
                'button',
                {
                  className: 'em-btn icon',
                  type: 'button',
                  title: tt('profiles.inject'),
                  'aria-label': tt('profiles.inject'),
                  onClick: function () {
                    injectSubgroup(p, sg);
                  },
                },
                Icon('layers', 13),
              ),
              h(
                'button',
                {
                  className: 'em-btn icon',
                  type: 'button',
                  title: tt('profiles.moveSubgroup'),
                  'aria-label': tt('profiles.moveSubgroup'),
                  onClick: function () {
                    var others = profilesList().filter(function (x) {
                      return String(x.id) !== String(p.id);
                    });
                    setDialog({
                      type: 'subgroupMove',
                      sourceProfileId: p.id,
                      origKey: sg,
                      targetProfileId: others[0] ? others[0].id : '',
                      targetGroupName: sg,
                    });
                  },
                },
                Icon('move', 13),
              ),
              h(
                'button',
                {
                  className: 'em-btn ghost',
                  type: 'button',
                  disabled: !sg,
                  onClick: function () {
                    if (!sg) return;
                    setDraft({
                      vars: (d.vars || []).map(function (v) {
                        return (v.group || '') === sg ? Object.assign({}, v, { group: '' }) : v;
                      }),
                    });
                  },
                },
                tt('profiles.ungroup'),
              ),
            ),
          );
          var colHead = h(
            'div',
            { className: 'em-var-colhead' },
            h('span', null, tt('profiles.colName')),
            h('span', null, tt('profiles.colPurpose')),
            h('span', null, tt('profiles.colReq')),
            h('span', null, tt('profiles.colNewValue')),
            h('span', null, ''),
            h('span', null, ''),
          );
          var rows = entries.map(function (v) {
            var i = (d.vars || []).indexOf(v);
            var it = v.name ? findItem(v.name) : null;
            var rev = isVarRevealed(v.name || '__idx_' + i);
            var curText = !it ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value);
            return h(
              'div',
              { key: i, className: 'em-var-wrap' },
              h(
                'div',
                { className: 'em-var-grid' },
                h('input', {
                  className: 'em-input mono',
                  value: v.name,
                  placeholder: tt('profiles.varName'),
                  'aria-label': tt('profiles.varName'),
                  onChange: function (e) {
                    setVarAt(i, { name: e.target.value });
                  },
                }),
                h('input', {
                  className: 'em-input',
                  value: v.purpose,
                  placeholder: tt('profiles.varPurpose'),
                  'aria-label': tt('profiles.varPurpose'),
                  onChange: function (e) {
                    setVarAt(i, { purpose: e.target.value });
                  },
                }),
                h(
                  'select',
                  {
                    className: 'em-select',
                    value: v.required === true ? '1' : '0',
                    title: tt('profiles.required'),
                    'aria-label': tt('profiles.required'),
                    onChange: function (e) {
                      setVarAt(i, { required: e.target.value === '1' });
                    },
                  },
                  h('option', { value: '1' }, tt('profiles.required')),
                  h('option', { value: '0' }, tt('profiles.optional')),
                ),
                h('input', {
                  className: 'em-input mono',
                  type: rev ? 'text' : 'password',
                  value: v.value || '',
                  placeholder: tt('profiles.valueHint'),
                  title: tt('profiles.valueHint'),
                  'aria-label': tt('profiles.valueHint'),
                  onChange: function (e) {
                    setVarAt(i, { value: e.target.value });
                  },
                }),
                h(
                  'button',
                  {
                    className: 'em-icon-btn',
                    type: 'button',
                    title: rev ? tt('row.hide') : tt('row.reveal'),
                    'aria-label': rev ? tt('row.hide') : tt('row.reveal'),
                    'aria-pressed': rev ? 'true' : 'false',
                    onClick: function () {
                      toggleVarReveal(v.name || '__idx_' + i);
                    },
                  },
                  Icon(rev ? 'eyeOff' : 'eye', 14),
                ),
                h(
                  'button',
                  {
                    className: 'em-icon-btn danger',
                    type: 'button',
                    title: tt('profiles.removeVar'),
                    'aria-label': tt('profiles.removeVar'),
                    onClick: function () {
                      setDraft({
                        vars: (d.vars || []).filter(function (_, idx) {
                          return idx !== i;
                        }),
                      });
                    },
                  },
                  Icon('trash', 14),
                ),
              ),
              h(
                'div',
                { className: 'em-var-cur' },
                h('span', { className: 'em-dot ' + (it ? 'ok' : 'miss') }),
                h(
                  'button',
                  {
                    className: 'em-val-btn',
                    type: 'button',
                    disabled: !it,
                    title: !it ? tt('profiles.absent') : rev ? tt('row.copyKV') + ' · ' + valueTextOf(it.value) : tt('toast.showFirst'),
                    onClick: function () {
                      if (it) copyOne(it, true);
                    },
                  },
                  curText,
                ),
              ),
            );
          });
          return h('div', { key: 'sub:' + sg, className: 'em-subprof' }, head, colHead, h('div', null, rows));
        });

        var missingCount = Math.max(0, totalVarsCount - presentCount);
        return h(
          'div',
          { className: 'em-pane em-cq' },
          h(
            'div',
            { ref: detailHeadRef, className: 'em-detail-head' },
            h(
              'button',
              {
                className: 'em-btn back',
                type: 'button',
                onClick: function (e) {
                  closeProfileDetail(p, !!(e && e.detail === 0));
                },
              },
              h('span', { className: 'em-back-chev', 'aria-hidden': true }, '‹'),
              tt('profiles.back'),
            ),
            h('span', { className: 'em-detail-sep', 'aria-hidden': true }),
            h(
              'div',
              { className: 'em-detail-id' },
              h('span', { ref: detailTitleRef, className: 'em-detail-title', title: d.name || p.name }, d.name || p.name),
              h(
                'div',
                {
                  className: 'em-detail-stat' + (missingCount > 0 ? ' has-missing' : ''),
                  title:
                    tt('profiles.present') +
                    ' ' +
                    presentCount +
                    '/' +
                    totalVarsCount +
                    (missingCount > 0 ? ' · ' + tt('profiles.missing', { count: missingCount }) : ''),
                },
                h('span', { className: 'em-detail-stat-label' }, tt('profiles.present')),
                h('span', { className: 'em-detail-stat-num' }, presentCount + '/' + totalVarsCount),
                h(
                  'div',
                  {
                    className: 'em-track em-detail-stat-track',
                    role: 'progressbar',
                    'aria-label': tt('profiles.present'),
                    'aria-valuenow': profilePct,
                    'aria-valuemin': 0,
                    'aria-valuemax': 100,
                  },
                  h('div', { className: 'em-track-fill', style: { width: profilePct + '%' } }),
                ),
                missingCount > 0 ? h('span', { className: 'em-detail-stat-miss' }, tt('profiles.missing', { count: missingCount })) : null,
              ),
            ),
            h(
              'div',
              { className: 'em-head-actions' },
              h(
                'button',
                {
                  className: 'em-btn',
                  type: 'button',
                  onClick: openInfoDialog,
                },
                Icon('pencil', 13),
                tt('profiles.editInfo'),
              ),
              h(
                'button',
                {
                  className: 'em-btn icon',
                  type: 'button',
                  title: tt('profiles.copyAgent'),
                  'aria-label': tt('profiles.copyAgent'),
                  onClick: function () {
                    copyProfileAgent(p);
                  },
                },
                Icon('copy', 14),
              ),
              h(
                'button',
                {
                  className: 'em-btn icon',
                  type: 'button',
                  title: tt('profiles.copyEnv'),
                  'aria-label': tt('profiles.copyEnv'),
                  onClick: function () {
                    copyProfileEnv(p);
                  },
                },
                Icon('download', 14),
              ),
              h(
                'button',
                {
                  className: 'em-btn icon',
                  type: 'button',
                  title: tt('profiles.inject'),
                  'aria-label': tt('profiles.inject'),
                  onClick: function () {
                    injectProfile(p);
                  },
                },
                Icon('layers', 14),
              ),
            ),
          ),
          h(
            'div',
            {
              ref: detailSummaryRef,
              className: 'em-props flush' + (profileTags.length ? ' cols-2' : ''),
              style: profileTags.length ? undefined : { gridTemplateColumns: '1fr' },
            },
            h(
              'div',
              { className: 'em-prop' },
              h('span', { className: 'em-prop-label' }, tt('profiles.subgroup')),
              h('span', { className: 'em-prop-val num' }, String(grouped.order.length)),
            ),
            profileTags.length
              ? h(
                  'div',
                  { className: 'em-prop' },
                  h('span', { className: 'em-prop-label' }, tt('view.tags')),
                  h('div', { className: 'em-chips' }, renderCollapsedChips(profileTags, 5, 'dtag:' + p.id)),
                )
              : null,
            d.purpose
              ? h(
                  'div',
                  { className: 'em-prop full' },
                  h('span', { className: 'em-prop-label' }, tt('profiles.purpose')),
                  h('span', { className: 'em-detail-purpose' }, d.purpose),
                )
              : null,
          ),
          h(
            'div',
            { className: 'em-section-bare' },
            h(
              'div',
              { className: 'em-card-head' },
              h('span', { className: 'em-card-name' }, tt('profiles.vars')),
              h('span', { className: 'em-card-count em-count' }, String(totalVarsCount)),
              h(
                'div',
                { className: 'em-head-actions' },
                h(
                  'select',
                  {
                    className: 'em-select',
                    style: { width: 'auto', minWidth: '150px', maxWidth: '210px' },
                    value: '',
                    'aria-label': tt('profiles.addExisting'),
                    onChange: function (e) {
                      addExistingVar(e.target.value);
                    },
                  },
                  h('option', { value: '' }, tt('profiles.addExisting')),
                  items.length === 0
                    ? h('option', { value: '', disabled: true }, tt('profiles.emptyAddNone'))
                    : items.filter(function (it) {
                          return !have[String(it.name).toUpperCase()];
                        }).length === 0
                      ? h('option', { value: '', disabled: true }, tt('profiles.emptyAddAllDone'))
                      : null,
                  items
                    .filter(function (it) {
                      return !have[String(it.name).toUpperCase()];
                    })
                    .map(function (it) {
                      return h('option', { key: it.name, value: it.name }, it.name);
                    }),
                ),
                h(
                  'button',
                  {
                    className: 'em-btn',
                    type: 'button',
                    onClick: function () {
                      if (flatView) {
                        setDraft({ vars: (d.vars || []).concat([{ name: '', required: true, purpose: '', group: '', value: '' }]) });
                      } else {
                        openSubgroupDialog('', null, 'edit');
                      }
                    },
                  },
                  Icon('plus', 13),
                  tt('profiles.addVar'),
                ),
                !flatView
                  ? h(
                      'button',
                      {
                        className: 'em-btn icon',
                        type: 'button',
                        title: tt('config.title'),
                        'aria-label': tt('view.config'),
                        onClick: function () {
                          setSelectedProfileId(null);
                          setViewKind('config');
                        },
                      },
                      Icon('sliders', 14),
                    )
                  : null,
                h(
                  'button',
                  {
                    className: 'em-btn',
                    type: 'button',
                    onClick: handleNewSubgroup,
                  },
                  tt('profiles.newSubgroup'),
                ),
              ),
            ),
            flatView
              ? varRows.length
                ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, varRows)
                : h(EmptyState, {
                    size: 'page',
                    compact: true,
                    kind: 'first',
                    picture: h(EmptyWireframe, { variant: 'subgroups' }),
                    title: tt('profiles.emptyDetail'),
                    description: tt('profiles.emptyDetailDesc'),
                    primaryAction: {
                      label: tt('profiles.newSubgroup'),
                      icon: 'plus',
                      onClick: handleNewSubgroup,
                    },
                    secondaryAction: {
                      label: tt('profiles.addVar'),
                      onClick: function () {
                        setDraft({ vars: (d.vars || []).concat([{ name: '', required: true, purpose: '', group: '', value: '' }]) });
                      },
                    },
                  })
              : renderSubgroupBoardCards(),
            flatView ? h('div', { className: 'em-hint' }, tt('profiles.valueHint')) : null,
          ),
          flatView
            ? h(
                'div',
                { className: 'em-detail-foot' },
                h(
                  'button',
                  {
                    className: 'em-btn danger',
                    type: 'button',
                    onClick: function () {
                      setDialog({ type: 'profileDeleteConfirm', profile: { id: p.id, name: p.name } });
                    },
                  },
                  Icon('trash', 13),
                  tt('profiles.delete'),
                ),
                h('span', { style: { flex: '1' } }),
                h(
                  'button',
                  {
                    className: 'em-btn primary',
                    type: 'button',
                    onClick: function () {
                      saveProfileDraft(d, function (saved) {
                        setProfileDraft(profileToDraft(saved));
                      });
                    },
                  },
                  tt('profiles.save'),
                ),
              )
            : null,
        );
      }

      function renderProfileEditor() {
        var d = dialog.draft;
        function setDraft(patch) {
          setDialog(Object.assign({}, dialog, { draft: Object.assign({}, d, patch) }));
        }
        function setVarAt(i, patch) {
          setDraft({
            vars: (d.vars || []).map(function (v, idx) {
              return idx === i ? Object.assign({}, v, patch) : v;
            }),
          });
        }
        var have = {};
        (d.vars || []).forEach(function (v) {
          have[String(v.name || '').toUpperCase()] = true;
        });
        var body = [
          h(
            'div',
            { className: 'em-fields' },
            h(
              'div',
              { className: 'em-field' },
              h('span', null, tt('profiles.name')),
              h('input', {
                className: 'em-input' + (dialog.errField === 'name' ? ' invalid' : ''),
                value: d.name,
                onChange: function (e) {
                  setDialog(
                    Object.assign({}, dialog, { errField: null, errMsg: null, draft: Object.assign({}, d, { name: e.target.value }) }),
                  );
                },
              }),
              h(
                'span',
                {
                  className: 'em-field-err-slot' + (dialog.errField === 'name' && dialog.errMsg ? '' : ' empty'),
                  role: dialog.errField === 'name' && dialog.errMsg ? 'alert' : undefined,
                },
                dialog.errField === 'name' && dialog.errMsg ? dialog.errMsg : '',
              ),
            ),
            h(
              'div',
              { className: 'em-field' },
              h('span', null, tt('profiles.tags')),
              h('input', {
                className: 'em-input',
                value: d.tagsText,
                placeholder: '后端, 云服务',
                onChange: function (e) {
                  setDraft({ tagsText: e.target.value });
                },
              }),
            ),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('profiles.purpose')),
            h('textarea', {
              className: 'em-textarea',
              rows: 2,
              value: d.purpose,
              onChange: function (e) {
                setDraft({ purpose: e.target.value });
              },
            }),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('profiles.prompt')),
            h('textarea', {
              className: 'em-textarea',
              rows: 3,
              value: d.prompt,
              onChange: function (e) {
                setDraft({ prompt: e.target.value });
              },
            }),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('profiles.vars')),
            h(
              'select',
              {
                className: 'em-select',
                value: '',
                onChange: function (e) {
                  var nm = e.target.value;
                  if (!nm) return;
                  setDraft({ vars: (d.vars || []).concat([{ name: nm, required: true, purpose: '', value: '' }]) });
                },
              },
              h('option', { value: '' }, tt('profiles.addExisting')),
              items.length === 0
                ? h('option', { value: '', disabled: true }, tt('profiles.emptyAddNone'))
                : items.filter(function (it) {
                      return !have[String(it.name).toUpperCase()];
                    }).length === 0
                  ? h('option', { value: '', disabled: true }, tt('profiles.emptyAddAllDone'))
                  : null,
              items
                .filter(function (it) {
                  return !have[String(it.name).toUpperCase()];
                })
                .map(function (it) {
                  return h('option', { key: it.name, value: it.name }, it.name);
                }),
            ),
          ),
          h(
            'div',
            null,
            !(d.vars || []).length
              ? h(EmptyState, {
                  size: 'row',
                  kind: 'first',
                  title: tt('profiles.emptyEditorVars'),
                  primaryAction: {
                    label: tt('profiles.addVar'),
                    icon: 'plus',
                    onClick: function () {
                      setDraft({ vars: (d.vars || []).concat([{ name: '', required: true, purpose: '', value: '' }]) });
                    },
                  },
                })
              : null,
            (d.vars || []).map(function (v, i) {
              var it = v.name ? findItem(v.name) : null;
              var rev = isVarRevealed(v.name || '__ed_' + i);
              var curText = !it ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value);
              return h(
                'div',
                { key: i, className: 'em-var-wrap' },
                h(
                  'div',
                  { className: 'em-var-grid-edit' },
                  h('input', {
                    className: 'em-input mono',
                    value: v.name,
                    placeholder: tt('profiles.varName'),
                    'aria-label': tt('profiles.varName'),
                    onChange: function (e) {
                      setVarAt(i, { name: e.target.value });
                    },
                  }),
                  h('input', {
                    className: 'em-input',
                    value: v.group || '',
                    placeholder: tt('profiles.subgroup'),
                    title: tt('profiles.subgroup'),
                    'aria-label': tt('profiles.subgroup'),
                    onChange: function (e) {
                      setVarAt(i, { group: e.target.value });
                    },
                  }),
                  h('input', {
                    className: 'em-input',
                    value: v.purpose,
                    placeholder: tt('profiles.varPurpose'),
                    'aria-label': tt('profiles.varPurpose'),
                    onChange: function (e) {
                      setVarAt(i, { purpose: e.target.value });
                    },
                  }),
                  h(
                    'select',
                    {
                      className: 'em-select',
                      value: v.required === true ? '1' : '0',
                      title: tt('profiles.required'),
                      'aria-label': tt('profiles.required'),
                      onChange: function (e) {
                        setVarAt(i, { required: e.target.value === '1' });
                      },
                    },
                    h('option', { value: '1' }, tt('profiles.required')),
                    h('option', { value: '0' }, tt('profiles.optional')),
                  ),
                  h('input', {
                    className: 'em-input mono',
                    type: rev ? 'text' : 'password',
                    value: v.value || '',
                    placeholder: tt('profiles.valueHint'),
                    title: tt('profiles.valueHint'),
                    'aria-label': tt('profiles.valueHint'),
                    onChange: function (e) {
                      setVarAt(i, { value: e.target.value });
                    },
                  }),
                  h(
                    'button',
                    {
                      className: 'em-icon-btn',
                      type: 'button',
                      title: rev ? tt('row.hide') : tt('row.reveal'),
                      'aria-label': rev ? tt('row.hide') : tt('row.reveal'),
                      'aria-pressed': rev ? 'true' : 'false',
                      onClick: function () {
                        toggleVarReveal(v.name || '__ed_' + i);
                      },
                    },
                    Icon(rev ? 'eyeOff' : 'eye', 14),
                  ),
                  h(
                    'button',
                    {
                      className: 'em-icon-btn danger',
                      type: 'button',
                      title: tt('profiles.removeVar'),
                      'aria-label': tt('profiles.removeVar'),
                      onClick: function () {
                        setDraft({
                          vars: (d.vars || []).filter(function (_, idx) {
                            return idx !== i;
                          }),
                        });
                      },
                    },
                    Icon('trash', 14),
                  ),
                ),
                h(
                  'div',
                  { className: 'em-var-cur' },
                  h('span', { className: 'em-dot ' + (it ? 'ok' : 'miss') }),
                  h(
                    'button',
                    {
                      className: 'em-val-btn',
                      type: 'button',
                      disabled: !it,
                      title: !it ? tt('profiles.absent') : rev ? tt('row.copyKV') + ' · ' + valueTextOf(it.value) : tt('toast.showFirst'),
                      onClick: function () {
                        if (it) copyOne(it, true);
                      },
                    },
                    curText,
                  ),
                ),
              );
            }),
          ),
          h(
            'div',
            { className: 'em-inline', style: { justifyContent: 'space-between', flexWrap: 'wrap' } },
            h(
              'button',
              {
                className: 'em-btn',
                type: 'button',
                onClick: function () {
                  setDraft({ vars: (d.vars || []).concat([{ name: '', required: true, purpose: '', value: '' }]) });
                },
              },
              Icon('plus', 13),
              tt('profiles.addVar'),
            ),
            h('span', { className: 'em-hint' }, tt('profiles.valueHint')),
          ),
          h(
            'div',
            {
              className: 'em-slot-warn error' + (dialog.errField === 'vars' && dialog.errMsg ? '' : ' empty'),
              role: dialog.errField === 'vars' && dialog.errMsg ? 'alert' : undefined,
            },
            Icon('alert', 14),
            h('span', null, dialog.errField === 'vars' && dialog.errMsg ? dialog.errMsg : ''),
          ),
        ];
        var foot = [];
        if (d.id)
          foot.push(
            h(
              'button',
              {
                className: 'em-btn danger',
                type: 'button',
                style: { marginInlineEnd: 'auto' },
                onClick: function () {
                  setDialog({ type: 'profileDeleteConfirm', profile: { id: d.id, name: d.name } });
                },
              },
              Icon('trash', 13),
              tt('profiles.delete'),
            ),
          );
        foot.push(
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('profiles.cancel'),
          ),
        );
        foot.push(h('button', { className: 'em-btn primary', type: 'button', onClick: applyProfileSave }, tt('profiles.save')));
        return overlay(d.id ? tt('profiles.edit') : tt('profiles.new'), body, foot);
      }

      function renderProfileDeleteConfirm() {
        var p = dialog.profile || {};
        return overlay(
          tt('profiles.delete'),
          [
            h(
              'div',
              { className: 'em-warnbox error' },
              Icon('trash', 14),
              h('span', null, tt('profiles.deleteConfirm', { name: p.name || '' })),
            ),
          ],
          [
            h(
              'button',
              {
                className: 'em-btn',
                type: 'button',
                onClick: function () {
                  setDialog(null);
                },
              },
              tt('profiles.cancel'),
            ),
            h(
              'button',
              {
                className: 'em-btn danger-solid',
                type: 'button',
                onClick: function () {
                  saveProfiles(
                    profilesList().filter(function (x) {
                      return String(x.id) !== String(p.id);
                    }),
                    tt('toast.saved'),
                  ).then(function (ok) {
                    if (ok) setDialog(null);
                  });
                },
              },
              tt('profiles.delete'),
            ),
          ],
        );
      }

      function renderQuickAdd() {
        var d = dialog.draft;
        function setDraft(patch) {
          setDialog(Object.assign({}, dialog, { draft: Object.assign({}, d, patch) }));
        }
        var parsed = parseQuickLines(d.text);
        var parsedNames = parsed.rows.map(function (r) {
          return r.name;
        });
        var body = [
          h('div', { className: 'em-hint' }, tt('quickadd.hint')),
          h('textarea', {
            className: 'em-textarea mono',
            rows: 7,
            value: d.text,
            placeholder: tt('quickadd.placeholder'),
            onChange: function (e) {
              setDraft({ text: e.target.value });
            },
          }),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('quickadd.target')),
            h(
              'select',
              {
                className: 'em-select',
                value: d.profileId || '',
                onChange: function (e) {
                  setDraft({ profileId: e.target.value });
                },
              },
              h('option', { value: '' }, profilesList().length ? tt('quickadd.none') : tt('profiles.emptyTargetOpt')),
              profilesList().map(function (p) {
                return h('option', { key: p.id, value: p.id }, p.name);
              }),
            ),
          ),
          h(
            ScrollArea,
            { className: 'em-preview-box' },
            parsedNames.length
              ? h('div', { className: 'em-chips' }, renderCollapsedChips(parsedNames, 8, 'qa'))
              : h(EmptyState, {
                  size: 'menu',
                  kind: String(d.text || '').trim() ? 'search' : 'first',
                  title: String(d.text || '').trim() ? tt('quickadd.previewInvalid') : tt('quickadd.previewEmpty'),
                }),
          ),
          h(
            'div',
            { className: 'em-slot-msg em-num' + (parsed.invalid ? '' : ' empty'), 'aria-live': 'polite' },
            parsed.invalid ? tt('quickadd.invalid', { count: parsed.invalid }) : '0',
          ),
          h(
            'div',
            {
              className: 'em-slot-warn error' + (dialog.errMsg && !dialog.errField ? '' : ' empty'),
              role: dialog.errMsg && !dialog.errField ? 'alert' : undefined,
            },
            Icon('alert', 14),
            h('span', null, dialog.errMsg && !dialog.errField ? dialog.errMsg : ''),
          ),
        ];
        return overlay(tt('quickadd.title'), body, [
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('profiles.cancel'),
          ),
          h('button', { className: 'em-btn primary', type: 'button', onClick: applyQuickAdd }, tt('quickadd.apply')),
        ]);
      }

      function renderProfileInfoDialog() {
        var d = dialog.draft || {};
        function setInfoDraft(patch) {
          setDialog(Object.assign({}, dialog, { draft: Object.assign({}, d, patch) }));
        }
        var body = [
          h(
            'div',
            { className: 'em-fields' },
            h(
              'div',
              { className: 'em-field' },
              h('span', null, tt('profiles.name')),
              h('input', {
                className: 'em-input',
                value: d.name || '',
                onChange: function (e) {
                  setInfoDraft({ name: e.target.value });
                },
              }),
            ),
            h(
              'div',
              { className: 'em-field' },
              h('span', null, tt('profiles.tags')),
              h('input', {
                className: 'em-input',
                value: d.tagsText || '',
                placeholder: '后端, 云服务',
                onChange: function (e) {
                  setInfoDraft({ tagsText: e.target.value });
                },
              }),
            ),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('profiles.purpose')),
            h('textarea', {
              className: 'em-textarea',
              rows: 2,
              value: d.purpose || '',
              onChange: function (e) {
                setInfoDraft({ purpose: e.target.value });
              },
            }),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('profiles.prompt')),
            h('textarea', {
              className: 'em-textarea',
              rows: 4,
              value: d.prompt || '',
              onChange: function (e) {
                setInfoDraft({ prompt: e.target.value });
              },
            }),
          ),
          h('div', { className: 'em-hint' }, tt('profiles.saveHint')),
        ];
        return overlay(tt('profiles.editInfo'), body, [
          h(
            'button',
            {
              className: 'em-btn danger',
              type: 'button',
              style: { marginInlineEnd: 'auto' },
              onClick: function () {
                setDialog({ type: 'profileDeleteConfirm', profile: { id: dialog.profileId, name: d.name || '' } });
              },
            },
            Icon('trash', 13),
            tt('profiles.delete'),
          ),
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('profiles.cancel'),
          ),
          h(
            'button',
            {
              className: 'em-btn primary',
              type: 'button',
              onClick: function () {
                var base =
                  profileDraft ||
                  profileToDraft(
                    profilesList().filter(function (x) {
                      return String(x.id) === String(dialog.profileId);
                    })[0],
                  );
                var merged = Object.assign({}, base, {
                  name: d.name,
                  tagsText: d.tagsText,
                  purpose: d.purpose,
                  prompt: d.prompt,
                });
                saveProfileDraft(merged, function (saved) {
                  setProfileDraft(profileToDraft(saved));
                });
              },
            },
            tt('profiles.save'),
          ),
        ]);
      }

      function renderSubgroupEditDialog() {
        var origKey = dialog.origKey || '';
        var sgName = dialog.name != null ? dialog.name : '';
        var rows = dialog.vars || [];
        var isView = dialog.mode === 'view' && !dialog.isNew;
        var p = profilesList().filter(function (x) {
          return String(x.id) === String(dialog.profileId);
        })[0];
        var sgKeys = rows.map(function (v, idx) {
          return v.name || '__sgd_' + idx;
        });
        var allShown = areAllVarsRevealed(sgKeys);

        function updateDialog(patch) {
          setDialog(Object.assign({}, dialog, patch));
        }
        function setRowAt(i, patch) {
          updateDialog({
            vars: rows.map(function (v, idx) {
              return idx === i ? Object.assign({}, v, patch) : v;
            }),
          });
        }
        function commitSubgroup(overrideName, overrideVars) {
          var targetName = overrideName != null ? String(overrideName).trim() : String(sgName).trim();
          var base = profileDraft || profileToDraft(p);
          var kept = (base.vars || []).filter(function (v) {
            return (v.group || '') !== origKey;
          });
          var edited = (overrideVars || rows).map(function (v) {
            return Object.assign({}, v, { group: targetName });
          });
          var merged = Object.assign({}, base, { vars: kept.concat(edited) });
          saveProfileDraft(merged, function (saved) {
            setProfileDraft(profileToDraft(saved));
          });
        }

        function makeDlgTitle(iconName, text, present, total) {
          var pct = total > 0 ? Math.round((present / total) * 100) : 0;
          return h(
            'div',
            { className: 'em-dlg-titlewrap' },
            h('span', { className: 'em-dlg-titleicon', 'aria-hidden': true }, Icon(iconName, 14)),
            h('span', { className: 'em-dlg-titletext', title: text }, text),
            h(
              'span',
              { className: 'em-dlg-statpill' },
              h(
                'div',
                {
                  className: 'em-track',
                  style: { width: '36px', height: '5px' },
                  role: 'progressbar',
                  'aria-valuenow': pct,
                  'aria-valuemin': 0,
                  'aria-valuemax': 100,
                },
                h('div', { className: 'em-track-fill', style: { width: pct + '%' } }),
              ),
              tt('dialog.injectedStat', { present: present, total: total }),
            ),
          );
        }

        var presentCount = rows.filter(function (v) {
          return v.name && findItem(v.name);
        }).length;

        var topBar = h(
          'div',
          { className: 'em-dlg-toolbar' },
          !dialog.isNew
            ? h(SegmentedControl, {
                ariaLabel: tt('profiles.editSubgroup'),
                activeKey: isView ? 'view' : 'edit',
                items: [
                  { key: 'view', label: tt('profiles.modeView') },
                  { key: 'edit', label: tt('profiles.modeEdit') },
                ],
                onChange: function (nextMode) {
                  updateDialog({ mode: nextMode });
                },
              })
            : null,
          !isView
            ? h(
                'div',
                { className: 'em-sg-edit-controls' },
                h('input', {
                  className: 'em-input',
                  style: { width: '168px', flex: '0 1 190px' },
                  value: sgName,
                  placeholder: tt('group.ungrouped'),
                  'aria-label': tt('profiles.subgroup'),
                  onChange: function (e) {
                    updateDialog({ name: e.target.value });
                  },
                }),
                h(
                  'button',
                  {
                    className: 'em-btn ghost',
                    type: 'button',
                    disabled: !origKey,
                    onClick: function () {
                      if (!origKey) return;
                      commitSubgroup('', rows);
                    },
                  },
                  tt('profiles.ungroup'),
                ),
              )
            : null,
          h(
            'div',
            { className: 'em-head-actions' },
            h(
              'button',
              {
                className: 'em-btn' + (allShown ? ' primary' : ''),
                type: 'button',
                'aria-pressed': allShown ? 'true' : 'false',
                onClick: function () {
                  toggleManyVarsReveal(sgKeys, allShown);
                },
              },
              Icon(allShown ? 'eyeOff' : 'eye', 13),
              allShown ? tt('profiles.hideAllVals') : tt('profiles.showAllVals'),
            ),
            p
              ? h(
                  'div',
                  { className: 'em-dlg-btngrp' },
                  h(
                    'button',
                    {
                      className: 'em-icon-btn',
                      type: 'button',
                      title: tt('profiles.copyAgent'),
                      'aria-label': tt('profiles.copyAgent'),
                      onClick: function () {
                        copySubgroup(p, origKey);
                      },
                    },
                    Icon('copy', 14),
                  ),
                  h(
                    'button',
                    {
                      className: 'em-icon-btn',
                      type: 'button',
                      title: tt('profiles.moveSubgroup'),
                      'aria-label': tt('profiles.moveSubgroup'),
                      disabled: !!dialog.isNew,
                      onClick: function () {
                        var others = profilesList().filter(function (x) {
                          return String(x.id) !== String(p.id);
                        });
                        setDialog({
                          type: 'subgroupMove',
                          sourceProfileId: p.id,
                          origKey: origKey,
                          targetProfileId: others[0] ? others[0].id : '',
                          targetGroupName: sgName || origKey,
                        });
                      },
                    },
                    Icon('move', 14),
                  ),
                  h(
                    'button',
                    {
                      className: 'em-icon-btn',
                      type: 'button',
                      title: tt('profiles.inject'),
                      'aria-label': tt('profiles.inject'),
                      onClick: function () {
                        injectSubgroup(p, origKey);
                      },
                    },
                    Icon('layers', 14),
                  ),
                )
              : null,
          ),
        );

        var body;
        if (isView) {
          var viewHead = h(
            'div',
            { className: 'em-sgv-head' },
            h('span', null, ''),
            h('span', null, tt('profiles.colName')),
            h('span', null, tt('profiles.colReq')),
            h('span', null, tt('profiles.colPurpose')),
            h('span', null, tt('profiles.curVal')),
            h('span', null, ''),
            h('span', null, ''),
          );
          var viewRows = rows.map(function (v, i) {
            var it = v.name ? findItem(v.name) : null;
            var rev = isVarRevealed(v.name || '__sgd_' + i);
            var curText = !it ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value);
            return h(
              'div',
              { key: v.name || i, className: 'em-sgv-row' },
              h('span', { className: 'em-dot ' + (it ? 'ok halo-ok' : 'miss') }),
              h(
                'button',
                {
                  className: 'em-key-btn',
                  type: 'button',
                  title: (v.name || '') + ' · ' + tt('dialog.copyKeyHint'),
                  onClick: function () {
                    if (v.name)
                      copyText(v.name).then(function (ok) {
                        showToast(ok ? tt('toast.copiedKey') : tt('toast.copyFailed'), !ok);
                      });
                  },
                },
                v.name || '—',
              ),
              h(
                'span',
                { className: 'em-req-pill ' + (v.required ? 'req' : 'opt') },
                v.required ? tt('profiles.required') : tt('profiles.optional'),
              ),
              h(
                'span',
                {
                  className: 'em-hint em-sgv-purpose',
                  style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
                  title: v.purpose || '',
                },
                v.purpose || '—',
              ),
              h(
                'button',
                {
                  className: 'em-val-chip em-sgv-val',
                  type: 'button',
                  disabled: !it,
                  title: !it ? tt('profiles.absent') : rev ? tt('row.copyKV') + ' · ' + valueTextOf(it.value) : tt('toast.showFirst'),
                  onClick: function () {
                    if (it) copyOne(it, true);
                  },
                },
                h('span', null, curText),
              ),
              h(
                'button',
                {
                  className: 'em-icon-btn',
                  type: 'button',
                  disabled: !it,
                  title: rev ? tt('row.hide') : tt('row.reveal'),
                  'aria-label': rev ? tt('row.hide') : tt('row.reveal'),
                  'aria-pressed': rev ? 'true' : 'false',
                  onClick: function () {
                    if (it) toggleVarReveal(v.name || '__sgd_' + i);
                  },
                },
                Icon(rev ? 'eyeOff' : 'eye', 14),
              ),
              h(
                'button',
                {
                  className: 'em-icon-btn',
                  type: 'button',
                  disabled: !it,
                  title: tt('row.copyKV'),
                  'aria-label': tt('row.copyKV'),
                  onClick: function () {
                    if (it) copyOne(it, true);
                  },
                },
                Icon('copy', 13),
              ),
            );
          });
          body = [
            h('div', { key: 'sg-topbar' }, topBar),
            h(
              'div',
              { key: 'sg-mode-view', className: 'em-sg-mode-pane' },
              rows.length
                ? h('div', { className: 'em-sgview-sheet', 'data-keep': '1' }, viewHead, viewRows)
                : h(EmptyState, {
                    size: 'page',
                    compact: true,
                    kind: 'first',
                    picture: h(KubaiDuotone, { name: 'layers', size: 48 }),
                    title: tt('dialog.emptySubgroup'),
                    description: tt('dialog.emptySubgroupHint'),
                    primaryAction: {
                      label: tt('profiles.modeEdit'),
                      icon: 'pencil',
                      onClick: function () {
                        updateDialog({ mode: 'edit' });
                      },
                    },
                  }),
            ),
          ];
          return overlay(
            makeDlgTitle('folder', origKey || tt('group.ungrouped'), presentCount, rows.length),
            body,
            [
              h(
                'button',
                {
                  className: 'em-btn',
                  type: 'button',
                  onClick: function () {
                    setDialog(null);
                  },
                },
                tt('common.close'),
              ),
              h(
                'button',
                {
                  className: 'em-btn primary',
                  type: 'button',
                  onClick: function () {
                    updateDialog({ mode: 'edit' });
                  },
                },
                Icon('pencil', 13),
                tt('profiles.modeEdit'),
              ),
            ],
            'wide',
            dialogWaveEnabled,
          );
        }

        var colHead = h(
          'div',
          { className: 'em-var-colhead', style: { padding: '0 12px 6px', borderBlockEnd: 0 } },
          h('span', null, tt('profiles.colName')),
          h('span', null, tt('profiles.colPurpose')),
          h('span', null, tt('profiles.colReq')),
          h('span', null, tt('profiles.colNewValue')),
          h('span', null, ''),
          h('span', null, ''),
        );
        body = [
          h('div', { key: 'sg-topbar' }, topBar),
          h(
            'div',
            { key: 'sg-mode-edit', className: 'em-sg-mode-pane' },
            rows.length ? colHead : null,
            rows.length
              ? h(
                  'div',
                  { className: 'em-var-cardlist', 'data-keep': '1' },
                  rows.map(function (v, i) {
                    var it = v.name ? findItem(v.name) : null;
                    var rev = isVarRevealed(v.name || '__sgd_' + i);
                    var curText = !it ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value);
                    return h(
                      'div',
                      { key: i, className: 'em-var-card' },
                      h(
                        'div',
                        { className: 'em-var-grid' },
                        h('input', {
                          className: 'em-input mono',
                          value: v.name || '',
                          placeholder: tt('profiles.varName'),
                          'aria-label': tt('profiles.varName'),
                          onChange: function (e) {
                            setRowAt(i, { name: e.target.value });
                          },
                        }),
                        h('input', {
                          className: 'em-input',
                          value: v.purpose || '',
                          placeholder: tt('profiles.varPurpose'),
                          'aria-label': tt('profiles.varPurpose'),
                          onChange: function (e) {
                            setRowAt(i, { purpose: e.target.value });
                          },
                        }),
                        h(
                          'select',
                          {
                            className: 'em-select',
                            value: v.required === true ? '1' : '0',
                            title: tt('profiles.required'),
                            'aria-label': tt('profiles.required'),
                            onChange: function (e) {
                              setRowAt(i, { required: e.target.value === '1' });
                            },
                          },
                          h('option', { value: '1' }, tt('profiles.required')),
                          h('option', { value: '0' }, tt('profiles.optional')),
                        ),
                        h('input', {
                          className: 'em-input mono',
                          type: rev ? 'text' : 'password',
                          value: v.value || '',
                          placeholder: tt('profiles.valueHint'),
                          title: tt('profiles.valueHint'),
                          'aria-label': tt('profiles.valueHint'),
                          onChange: function (e) {
                            setRowAt(i, { value: e.target.value });
                          },
                        }),
                        h(
                          'button',
                          {
                            className: 'em-icon-btn',
                            type: 'button',
                            title: rev ? tt('row.hide') : tt('row.reveal'),
                            'aria-label': rev ? tt('row.hide') : tt('row.reveal'),
                            'aria-pressed': rev ? 'true' : 'false',
                            onClick: function () {
                              toggleVarReveal(v.name || '__sgd_' + i);
                            },
                          },
                          Icon(rev ? 'eyeOff' : 'eye', 14),
                        ),
                        h(
                          'button',
                          {
                            className: 'em-icon-btn danger',
                            type: 'button',
                            title: tt('profiles.removeVar'),
                            'aria-label': tt('profiles.removeVar'),
                            onClick: function () {
                              updateDialog({
                                vars: rows.filter(function (_, idx) {
                                  return idx !== i;
                                }),
                              });
                            },
                          },
                          Icon('trash', 14),
                        ),
                      ),
                      h(
                        'div',
                        { className: 'em-var-card-meta' },
                        h('span', { className: 'em-dot ' + (it ? 'ok halo-ok' : 'miss') }),
                        h(
                          'button',
                          {
                            className: 'em-val-chip',
                            type: 'button',
                            disabled: !it,
                            title: !it
                              ? tt('profiles.absent')
                              : rev
                                ? tt('row.copyKV') + ' · ' + valueTextOf(it.value)
                                : tt('toast.showFirst'),
                            onClick: function () {
                              if (it) copyOne(it, true);
                            },
                          },
                          h('span', null, curText),
                        ),
                      ),
                    );
                  }),
                )
              : h(EmptyState, {
                  size: 'page',
                  compact: true,
                  kind: 'first',
                  picture: h(KubaiDuotone, { name: 'layers', size: 48 }),
                  title: tt('dialog.emptySubgroup'),
                  description: tt('dialog.emptySubgroupHint'),
                  primaryAction: {
                    label: tt('profiles.addVar'),
                    icon: 'plus',
                    onClick: function () {
                      updateDialog({ vars: rows.concat([{ name: '', required: true, purpose: '', group: sgName, value: '' }]) });
                    },
                  },
                }),
          ),
          h(
            'div',
            { className: 'em-inline', style: { justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' } },
            h(
              'button',
              {
                className: 'em-btn',
                type: 'button',
                onClick: function () {
                  updateDialog({ vars: rows.concat([{ name: '', required: true, purpose: '', group: sgName, value: '' }]) });
                },
              },
              Icon('plus', 13),
              tt('profiles.addVar'),
            ),
            h('span', { className: 'em-hint' }, tt('dialog.editHint')),
          ),
        ];
        return overlay(
          makeDlgTitle(
            'pencil',
            (dialog.isNew ? tt('profiles.newSubgroup') : tt('profiles.editSubgroup')) + (origKey ? ' · ' + origKey : ''),
            presentCount,
            rows.length,
          ),
          body,
          [
            h(
              'button',
              {
                className: 'em-btn',
                type: 'button',
                onClick: function () {
                  setDialog(null);
                },
              },
              tt('profiles.cancel'),
            ),
            h(
              'button',
              {
                className: 'em-btn primary',
                type: 'button',
                onClick: function () {
                  commitSubgroup();
                },
              },
              tt('profiles.save'),
            ),
          ],
          'wide',
          dialogWaveEnabled,
        );
      }

      function renderSubgroupMoveDialog() {
        var sourceId = dialog.sourceProfileId;
        var origKey = dialog.origKey || '';
        var all = profilesList();
        var src = all.filter(function (x) {
          return String(x.id) === String(sourceId);
        })[0];
        var others = all.filter(function (x) {
          return String(x.id) !== String(sourceId);
        });
        var targetId = dialog.targetProfileId || (others[0] ? others[0].id : '');
        var targetGroupName = dialog.targetGroupName != null ? dialog.targetGroupName : origKey;
        var srcVars = ((profileDraft && String(profileDraft.id) === String(sourceId) ? profileDraft.vars : src && src.vars) || []).filter(
          function (v) {
            return (v.group || '') === origKey && String(v.name || '').trim();
          },
        );

        function doMove() {
          if (!src || !targetId || !srcVars.length) return;
          var targetProfile = others.filter(function (x) {
            return String(x.id) === String(targetId);
          })[0];
          if (!targetProfile) return;
          var nextGroup = String(targetGroupName || '').trim();
          var targetHave = {};
          (targetProfile.vars || []).forEach(function (v) {
            targetHave[String(v.name || '').toUpperCase()] = true;
          });
          var toAppend = [];
          var skipped = 0;
          srcVars.forEach(function (v) {
            var vn = String(v.name || '').trim();
            var up = vn.toUpperCase();
            if (!vn) return;
            if (targetHave[up]) {
              skipped += 1;
              return;
            }
            targetHave[up] = true;
            toAppend.push({
              name: vn,
              required: v.required === true,
              purpose: String(v.purpose || ''),
              group: nextGroup,
            });
          });
          var now = new Date().toISOString();
          var nextProfiles = all.map(function (item) {
            if (String(item.id) === String(sourceId)) {
              var remain = (item.vars || []).filter(function (v) {
                return (v.group || '') !== origKey;
              });
              return Object.assign({}, item, { vars: remain, updatedAt: now });
            }
            if (String(item.id) === String(targetId)) {
              return Object.assign({}, item, { vars: (item.vars || []).concat(toAppend), updatedAt: now });
            }
            return item;
          });
          var msg = skipped
            ? tt('profiles.moveSkipped', { count: toAppend.length, skipped: skipped })
            : tt('profiles.moved', { sg: origKey || tt('group.ungrouped'), target: targetProfile.name, count: toAppend.length });
          saveProfiles(nextProfiles, msg).then(function (ok) {
            if (!ok) return;
            var updatedSrc = nextProfiles.filter(function (x) {
              return String(x.id) === String(sourceId);
            })[0];
            if (updatedSrc && String(selectedProfileId) === String(sourceId)) {
              setProfileDraft(profileToDraft(updatedSrc));
            }
            setDialog(null);
          });
        }

        var body = [
          h(
            'div',
            { className: 'em-props' },
            h(
              'div',
              { className: 'em-prop' },
              h('span', { className: 'em-prop-label' }, tt('profiles.title')),
              h('span', { className: 'em-prop-val' }, src ? src.name : '—'),
            ),
            h(
              'div',
              { className: 'em-prop' },
              h('span', { className: 'em-prop-label' }, tt('profiles.subgroup')),
              h('span', { className: 'em-prop-val' }, origKey || tt('group.ungrouped')),
            ),
            h(
              'div',
              { className: 'em-prop' },
              h('span', { className: 'em-prop-label' }, tt('profiles.vars')),
              h('span', { className: 'em-prop-val num' }, tt('card.count', { count: srcVars.length })),
            ),
          ),
          others.length
            ? h(
                'div',
                { className: 'em-fields' },
                h(
                  'div',
                  { className: 'em-field' },
                  h('span', null, tt('profiles.moveTarget')),
                  h(
                    'select',
                    {
                      className: 'em-select',
                      value: targetId,
                      onChange: function (e) {
                        setDialog(Object.assign({}, dialog, { targetProfileId: e.target.value }));
                      },
                    },
                    others.map(function (o) {
                      return h('option', { key: o.id, value: o.id }, o.name);
                    }),
                  ),
                ),
                h(
                  'div',
                  { className: 'em-field' },
                  h('span', null, tt('profiles.moveTargetSg')),
                  h('input', {
                    className: 'em-input',
                    value: targetGroupName,
                    placeholder: tt('group.ungrouped'),
                    onChange: function (e) {
                      setDialog(Object.assign({}, dialog, { targetGroupName: e.target.value }));
                    },
                  }),
                ),
              )
            : h(EmptyState, {
                size: 'card',
                kind: 'first',
                picture: h(KubaiDuotone, { name: 'folder', size: 22 }),
                title: tt('empty.moveNoOtherTitle'),
                primaryAction: {
                  label: tt('profiles.new'),
                  icon: 'plus',
                  onClick: function () {
                    openProfileEditor(null);
                  },
                },
              }),
          !srcVars.length
            ? h(EmptyState, {
                size: 'row',
                kind: 'first',
                title: tt('profiles.emptyMoveSource'),
              })
            : null,
          h('div', { className: 'em-hint' }, tt('profiles.moveHint')),
        ];
        return overlay(tt('profiles.moveSubgroup'), body, [
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('profiles.cancel'),
          ),
          h(
            'button',
            {
              className: 'em-btn primary',
              type: 'button',
              disabled: !others.length || !srcVars.length,
              onClick: doMove,
            },
            Icon('move', 13),
            tt('profiles.moveConfirm'),
          ),
        ]);
      }

      function renderColumnDetail() {
        var col = dialog.col || { name: '', items: [] };
        var colItems = col.items || [];
        var sgKey = dialog.origKey || '';
        var p = profilesList().filter(function (x) {
          return String(x.id) === String(dialog.profileId);
        })[0];
        var varKeys = colItems.map(function (it) {
          return it.name;
        });
        var allShown = areAllVarsRevealed(varKeys);
        var presentCount = colItems.filter(function (it) {
          return !it.missing;
        }).length;
        var pct = colItems.length > 0 ? Math.round((presentCount / colItems.length) * 100) : 0;
        var titleNode = h(
          'div',
          { className: 'em-dlg-titlewrap' },
          h('span', { className: 'em-dlg-titleicon', 'aria-hidden': true }, Icon('folder', 14)),
          h('span', { className: 'em-dlg-titletext', title: col.name || tt('group.ungrouped') }, col.name || tt('group.ungrouped')),
          h(
            'span',
            { className: 'em-dlg-statpill' },
            h(
              'div',
              {
                className: 'em-track',
                style: { width: '36px', height: '5px' },
                role: 'progressbar',
                'aria-valuenow': pct,
                'aria-valuemin': 0,
                'aria-valuemax': 100,
              },
              h('div', { className: 'em-track-fill', style: { width: pct + '%' } }),
            ),
            tt('dialog.injectedStat', { present: presentCount, total: colItems.length }),
          ),
        );
        var body = [
          h(
            'div',
            { key: 'cd-bar', className: 'em-dlg-toolbar' },
            h('span', { className: 'em-card-count em-num' }, tt('card.count', { count: colItems.length })),
            h(
              'button',
              {
                className: 'em-btn' + (allShown ? ' primary' : ''),
                type: 'button',
                style: { marginInlineStart: 'auto' },
                'aria-pressed': allShown ? 'true' : 'false',
                onClick: function () {
                  toggleManyVarsReveal(varKeys, allShown);
                },
              },
              Icon(allShown ? 'eyeOff' : 'eye', 13),
              allShown ? tt('profiles.hideAllVals') : tt('profiles.showAllVals'),
            ),
          ),
          colItems.length
            ? h(
                'div',
                { key: 'cd-sheet', className: 'em-sgview-sheet', 'data-keep': '1' },
                h(
                  'div',
                  { className: 'em-sgv-head compact' },
                  h('span', null, ''),
                  h('span', null, tt('profiles.colName')),
                  h('span', null, tt('profiles.curVal')),
                  h('span', null, ''),
                  h('span', null, ''),
                ),
                colItems.map(function (it) {
                  var rev = isVarRevealed(it.name);
                  return h(
                    'div',
                    { key: it.name, className: 'em-sgv-row compact' },
                    h('span', { className: 'em-dot ' + (it.missing ? 'miss' : 'ok halo-ok') }),
                    h(
                      'button',
                      {
                        className: 'em-key-btn',
                        type: 'button',
                        title: it.name + ' · ' + tt('dialog.copyKeyHint'),
                        onClick: function () {
                          copyText(it.name).then(function (ok) {
                            showToast(ok ? tt('toast.copiedKey') : tt('toast.copyFailed'), !ok);
                          });
                        },
                      },
                      it.name,
                    ),
                    h(
                      'button',
                      {
                        className: 'em-val-chip',
                        type: 'button',
                        disabled: !!it.missing,
                        title: it.missing
                          ? tt('profiles.absent')
                          : rev
                            ? tt('row.copyKV') + ' · ' + valueTextOf(it.value)
                            : tt('toast.showFirst'),
                        onClick: function () {
                          if (!it.missing) copyOne(it, true);
                        },
                      },
                      h('span', null, it.missing ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value)),
                    ),
                    h(
                      'button',
                      {
                        className: 'em-icon-btn',
                        type: 'button',
                        disabled: !!it.missing,
                        title: rev ? tt('row.hide') : tt('row.reveal'),
                        'aria-label': rev ? tt('row.hide') : tt('row.reveal'),
                        onClick: function () {
                          if (!it.missing) toggleVarReveal(it.name);
                        },
                      },
                      Icon(rev ? 'eyeOff' : 'eye', 14),
                    ),
                    h(
                      'button',
                      {
                        className: 'em-icon-btn',
                        type: 'button',
                        disabled: !!it.missing,
                        title: tt('row.copyKV'),
                        'aria-label': tt('row.copyKV'),
                        onClick: function () {
                          if (!it.missing) copyOne(it, true);
                        },
                      },
                      Icon('copy', 13),
                    ),
                  );
                }),
              )
            : h(EmptyState, {
                key: 'cd-empty',
                size: 'page',
                compact: true,
                kind: 'first',
                picture: h(KubaiDuotone, { name: 'layers', size: 48 }),
                title: tt('dialog.emptySubgroup'),
                description: tt('dialog.emptySubgroupReadonlyHint'),
              }),
        ];
        return overlay(
          titleNode,
          body,
          [
            h(
              'button',
              {
                className: 'em-btn',
                type: 'button',
                onClick: function () {
                  setDialog(null);
                },
              },
              tt('common.close'),
            ),
            p
              ? h(
                  'button',
                  {
                    className: 'em-btn primary',
                    type: 'button',
                    onClick: function () {
                      copySubgroup(p, sgKey);
                    },
                  },
                  Icon('copy', 13),
                  tt('profiles.copyAgent'),
                )
              : null,
          ],
          'wide',
          dialogWaveEnabled,
        );
      }

      function renderGroupTagDeleteConfirm() {
        var kind = dialog.kind;
        var name = dialog.name || '';
        var id = dialog.id;
        return overlay(
          tt('gt.deleteTitle') + ' · ' + (kind === 'group' ? tt('filter.group') : tt('filter.tag')),
          [
            h(
              'div',
              { className: 'em-warnbox error' },
              Icon('alert', 14),
              h('span', null, kind === 'group' ? tt('gt.deleteGroupConfirm', { name: name }) : tt('gt.deleteTagConfirm', { name: name })),
            ),
          ],
          [
            h(
              'button',
              {
                className: 'em-btn',
                type: 'button',
                onClick: function () {
                  setDialog(null);
                },
              },
              tt('edit.cancel'),
            ),
            h(
              'button',
              {
                className: 'em-btn danger-solid',
                type: 'button',
                onClick: function () {
                  deleteGroupTag(kind, id);
                },
              },
              tt('common.delete'),
            ),
          ],
        );
      }

      function renderCoverPickerDialog() {
        var d = dialog;
        if (!d || !d.profile) return null;
        var p = d.profile;
        var pid = String(p.id);
        var entry = glassProfileCovers && glassProfileCovers[pid] ? glassProfileCovers[pid] : null;
        var activePreset = entry ? (entry.type === 'preset' ? entry.id : '__image__') : '__default__';
        var resolved = resolveGlassCover(p.id, p.name, glassDefaultCover, glassProfileCovers, waveIsLight);
        var pVars = (p.vars || []).slice(0, 4).map(function (v) {
          return { name: v.name, present: !!findItem(v.name) };
        });
        var presentCnt = 0;
        (p.vars || []).forEach(function (v) {
          if (findItem(v.name)) presentCnt += 1;
        });

        function handleFileChange(e) {
          var input = e && e.target;
          var file = input && input.files && input.files[0];
          if (input) input.value = '';
          if (!file) return;
          compressCoverImage(
            file,
            function (dataUrl) {
              setProfileGlassCover(pid, { type: 'image', dataUrl: dataUrl });
            },
            function (reason) {
              showToast(tt(reason === 'type' ? 'cover.uploadBadType' : 'cover.uploadFail'), true);
            },
          );
        }

        var body = h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
          h('div', { className: 'em-hint' }, tt('cover.pickerHint')),
          h(
            'div',
            { className: 'em-cover-picker-stage' },
            h(GlassFolderCard, {
              profile: p,
              cover: resolved,
              isLight: waveIsLight,
              totalVars: (p.vars || []).length,
              presentCount: presentCnt,
              previewVars: pVars,
              subLabels: [],
              previewOnly: true,
            }),
          ),
          h(
            'div',
            { className: 'em-cover-upload-row' },
            h(
              'label',
              { className: 'em-btn', style: { cursor: 'pointer' } },
              Icon('image', 13),
              tt('cover.upload'),
              h('input', {
                type: 'file',
                accept: 'image/png,image/jpeg,image/webp,image/gif',
                style: { display: 'none' },
                onChange: handleFileChange,
              }),
            ),
            entry && entry.type === 'image' && entry.dataUrl
              ? h('span', {
                  className: 'em-cover-preview-box',
                  style: { backgroundImage: 'url("' + String(entry.dataUrl).replace(/"/g, '%22') + '")' },
                })
              : null,
            entry
              ? h(
                  'button',
                  {
                    className: 'em-btn ghost',
                    type: 'button',
                    onClick: function () {
                      setProfileGlassCover(pid, null);
                    },
                  },
                  tt('cover.clearCustom'),
                )
              : null,
            h(
              'span',
              { className: 'em-hint', style: { flex: '1 1 180px' } },
              entry && entry.type === 'image' ? tt('cover.customActive') : tt('cover.uploadHint'),
            ),
          ),
          h(
            'div',
            { className: 'em-cover-grid', role: 'group', 'aria-label': tt('cover.presetLabel') },
            h(
              'button',
              {
                type: 'button',
                className: 'em-cover-swbtn' + (activePreset === '__default__' ? ' on' : ''),
                'aria-pressed': activePreset === '__default__' ? 'true' : 'false',
                onClick: function () {
                  setProfileGlassCover(pid, null);
                },
              },
              h('span', {
                className: 'em-cover-swchip',
                style: {
                  background:
                    glassDefaultCover === 'auto'
                      ? 'conic-gradient(from 180deg at 50% 50%,#3c6ee6,#ec4899,#f59e0b,#34d399,#38bdf8,#3c6ee6)'
                      : !waveIsLight && getGlassCoverById(glassDefaultCover).darkBg
                        ? getGlassCoverById(glassDefaultCover).darkBg
                        : getGlassCoverById(glassDefaultCover).bg,
                },
                'aria-hidden': true,
              }),
              h('span', { className: 'em-cover-swname' }, tt('cover.followDefault')),
            ),
            GLASS_COVERS.map(function (c) {
              var on = activePreset === c.id;
              return h(
                'button',
                {
                  key: c.id,
                  type: 'button',
                  className: 'em-cover-swbtn' + (on ? ' on' : ''),
                  'aria-pressed': on ? 'true' : 'false',
                  onClick: function () {
                    setProfileGlassCover(pid, { type: 'preset', id: c.id });
                  },
                },
                h('span', {
                  className: 'em-cover-swchip',
                  style: { background: !waveIsLight && c.darkBg ? c.darkBg : c.bg },
                  'aria-hidden': true,
                }),
                h('span', { className: 'em-cover-swname' }, tt(c.labelKey)),
              );
            }),
          ),
        );
        var foot = [
          h(
            'button',
            {
              className: 'em-btn primary',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('cover.done'),
          ),
        ];
        return overlay(tt('cover.pickerTitle', { name: p.name || '' }), body, foot);
      }

      function renderDialog(activeDialog) {
        var d = activeDialog || dialog;
        if (!d) return null;
        if (d.type === 'meta') return renderMetaDialog();
        if (d.type === 'value') return renderValueDialog();
        if (d.type === 'export') return renderExportDialog();
        if (d.type === 'importPick') return renderImportPick();
        if (d.type === 'import') return renderImportDialog();
        if (d.type === 'backups') return renderBackups();
        if (d.type === 'columnDetail') return renderColumnDetail();
        if (d.type === 'groupEdit' || d.type === 'tagEdit') return renderGroupTagEdit();
        if (d.type === 'gtDeleteConfirm') return renderGroupTagDeleteConfirm();
        if (d.type === 'manage') return renderManageDialog();
        if (d.type === 'copyConfirm') return renderCopyConfirmDialog();
        if (d.type === 'valueConfirm') return renderValueConfirm();
        if (d.type === 'deleteConfirm') return renderDeleteConfirm();
        if (d.type === 'profileEdit') return renderProfileEditor();
        if (d.type === 'profileInfo') return renderProfileInfoDialog();
        if (d.type === 'subgroupEdit') return renderSubgroupEditDialog();
        if (d.type === 'subgroupMove') return renderSubgroupMoveDialog();
        if (d.type === 'profileDeleteConfirm') return renderProfileDeleteConfirm();
        if (d.type === 'quickAdd') return renderQuickAdd();
        if (d.type === 'coverPicker') return renderCoverPickerDialog();
        return null;
      }

      function safeDialog() {
        var prev = dialog;
        var active = dialog || closingDialog;
        if (!active) return null;
        try {
          if (!prev && closingDialog) {
            dialog = closingDialog;
          }
          return renderDialog(active);
        } catch (error) {
          try {
            console.error('[envhub] dialog render failed:', error && (error.stack || error.message));
          } catch (ignored) {
            /* ignore */
          }
          return h(
            'div',
            { className: 'em-overlay' },
            h(
              'div',
              { className: 'em-dialog' },
              h(
                ScrollArea,
                { fill: true, className: 'em-dialog-body' },
                h(EmptyState, {
                  size: 'page',
                  compact: true,
                  kind: 'failed',
                  picture: h(KubaiDuotone, { name: 'triangle-alert', size: 48 }),
                  title: tt('dialog.errorTitle'),
                  description: tt('dialog.errorDesc'),
                  primaryAction: {
                    label: tt('common.close'),
                    onClick: function () {
                      setDialog(null);
                    },
                  },
                  details: String((error && error.message) || error),
                }),
              ),
            ),
          );
        } finally {
          dialog = prev;
        }
      }

      function overlay(title, body, foot, extraClass, useWave) {
        var isClosing = !dialogRef.current && !!closingDialog;
        var waveOn = !!useWave && !isClosing;
        var curDlg = dialogRef.current || closingDialog;
        var dlgKey = curDlg ? curDlg.type + ':' + (curDlg.origKey || '') + ':' + (curDlg.mode || '') : '';
        var headNode = h(
          'div',
          { key: 'dh', className: 'em-dialog-head' },
          title,
          h(
            'button',
            {
              className: 'em-icon-btn',
              type: 'button',
              title: tt('common.close'),
              'aria-label': tt('common.close'),
              onClick: function () {
                setDialog(null);
              },
            },
            Icon('close', 16),
          ),
        );
        var bodyNode = h(ScrollArea, { key: 'db', fill: true, className: 'em-dialog-body em-cq' }, body);
        var footNode = foot ? h('div', { key: 'df', className: 'em-dialog-foot' }, foot) : null;
        return h(
          'div',
          {
            ref: overlayElRef,
            className: 'em-overlay' + (useWave ? ' has-wave' + (waveIsLight ? ' is-light' : '') : ''),
            role: 'presentation',
            'aria-hidden': isClosing ? 'true' : undefined,
            style: isClosing ? { pointerEvents: 'none' } : undefined,
            onMouseDown: function (e) {
              if (e.target === e.currentTarget) setDialog(null);
            },
          },
          useWave
            ? h(WaveDialogStage, {
                active: waveOn,
                dialogElRef: dialogElRef,
                outCtrlRef: waveDlgCtrlRef,
                dialogKey: dlgKey,
                isLight: waveIsLight,
                paletteId: wavePalette,
                params: waveParams,
              })
            : null,
          h(
            'div',
            {
              ref: dialogElRef,
              className:
                'em-dialog' + (extraClass ? ' ' + extraClass : '') + (useWave ? ' em-dlg-wave' + (waveIsLight ? ' is-light' : '') : ''),
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': typeof title === 'string' ? title : undefined,
              onPointerEnter: useWave
                ? function (e) {
                    if (waveDlgCtrlRef.current) waveDlgCtrlRef.current.setHover('dialog', true, e.clientX, e.clientY);
                  }
                : undefined,
              onPointerMove: useWave
                ? function (e) {
                    if (waveDlgCtrlRef.current) waveDlgCtrlRef.current.setHover('dialog', true, e.clientX, e.clientY);
                  }
                : undefined,
              onPointerLeave: useWave
                ? function () {
                    if (waveDlgCtrlRef.current) waveDlgCtrlRef.current.setHover('dialog', false);
                  }
                : undefined,
            },
            useWave ? h('div', { className: 'em-dlg-wave-inner' }, headNode, bodyNode, footNode) : [headNode, bodyNode, footNode],
          ),
        );
      }

      function renderMetaDialog() {
        var d = dialog.draft;
        var groups = meta.groups || [];
        var tags = meta.tags || [];
        function setDraft(patch) {
          setDialog(Object.assign({}, dialog, { draft: Object.assign({}, d, patch) }));
        }
        var body = [
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('meta.group')),
            h(
              'select',
              {
                className: 'em-select',
                value: d.group || '',
                onChange: function (e) {
                  setDraft({ group: e.target.value || null });
                },
              },
              h('option', { value: '' }, groups.length ? tt('meta.noGroup') : tt('empty.groupOptNone')),
              groups.map(function (g) {
                return h('option', { key: g.id, value: g.id }, g.name || g.id);
              }),
            ),
            h(
              'div',
              { className: 'em-inline' },
              h('input', {
                className: 'em-input',
                placeholder: tt('meta.newGroup'),
                onKeyDown: function (e) {
                  if (e.key === 'Enter' && e.target.value.trim()) {
                    addGroup(e.target.value.trim());
                    e.target.value = '';
                  }
                },
              }),
              h('span', { className: 'em-hint' }, '⏎'),
            ),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('meta.tags')),
            h(
              'div',
              { className: 'em-chips' },
              tags.length
                ? tags.map(function (t) {
                    var on = d.tags.indexOf(t.id) !== -1;
                    return h(
                      'button',
                      {
                        key: t.id,
                        className: 'em-chip' + (on ? ' on' : ''),
                        onClick: function () {
                          setDraft({
                            tags: on
                              ? d.tags.filter(function (x) {
                                  return x !== t.id;
                                })
                              : d.tags.concat([t.id]),
                          });
                        },
                      },
                      t.name || t.id,
                    );
                  })
                : h(EmptyState, {
                    size: 'row',
                    kind: 'first',
                    title: tt('empty.tagsInlineHint'),
                  }),
            ),
            h(
              'div',
              { className: 'em-inline' },
              h('input', {
                className: 'em-input',
                placeholder: tt('meta.newTag'),
                onKeyDown: function (e) {
                  if (e.key === 'Enter' && e.target.value.trim()) {
                    addTag(e.target.value.trim());
                    e.target.value = '';
                  }
                },
              }),
              h('span', { className: 'em-hint' }, '⏎'),
            ),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('meta.note')),
            h('textarea', {
              className: 'em-textarea',
              value: d.note || '',
              onChange: function (e) {
                setDraft({ note: e.target.value });
              },
            }),
          ),
          h(Checkbox, {
            checked: d.pinned === true,
            label: tt('meta.pinned'),
            onChange: function (v) {
              setDraft({ pinned: v });
            },
          }),
        ];
        return overlay(dialog.item.name, body, [
          h(
            'button',
            {
              className: 'em-btn',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('meta.cancel'),
          ),
          h('button', { className: 'em-btn primary', onClick: applyMetaSave }, tt('meta.save')),
        ]);
      }

      function addGroup(name) {
        var id = 'g' + Date.now().toString(36);
        var next = JSON.parse(JSON.stringify(meta));
        next.groups = (next.groups || []).concat([{ id: id, name: name, color: null, order: (next.groups || []).length }]);
        saveMeta(next).then(function () {
          setDialog(function (cur) {
            return cur && cur.type === 'meta' ? Object.assign({}, cur, { draft: Object.assign({}, cur.draft, { group: id }) }) : cur;
          });
        });
      }

      function addTag(name) {
        var id = 't' + Date.now().toString(36);
        var next = JSON.parse(JSON.stringify(meta));
        next.tags = (next.tags || []).concat([{ id: id, name: name, color: null }]);
        saveMeta(next).then(function () {
          setDialog(function (cur) {
            return cur && cur.type === 'meta'
              ? Object.assign({}, cur, { draft: Object.assign({}, cur.draft, { tags: cur.draft.tags.concat([id]) }) })
              : cur;
          });
        });
      }

      function renderValueDialog() {
        var d = dialog.draft;
        function setDraft(patch) {
          setDialog(Object.assign({}, dialog, { draft: Object.assign({}, d, patch) }));
        }
        var body = [
          d.isNew
            ? h(
                'div',
                { className: 'em-field' },
                h('span', null, tt('edit.name')),
                h('input', {
                  className: 'em-input mono',
                  value: d.name,
                  onChange: function (e) {
                    setDraft({ name: e.target.value });
                  },
                }),
              )
            : null,
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('edit.value')),
            h('textarea', {
              className: 'em-textarea mono',
              value: d.value,
              onChange: function (e) {
                setDraft({ value: e.target.value });
              },
            }),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('edit.scope')),
            h(
              'select',
              {
                className: 'em-select',
                value: d.scope,
                onChange: function (e) {
                  setDraft({ scope: e.target.value });
                },
              },
              h('option', { value: 'user' }, tt('edit.scope.user')),
              h('option', { value: 'machine' }, tt('edit.scope.machine')),
            ),
          ),
          h('div', { className: 'em-warnbox' }, Icon('lock', 14), h('span', null, tt('edit.backupHint'))),
          h(
            'div',
            { className: 'em-slot-warn error' + (dialog.errMsg ? '' : ' empty'), role: dialog.errMsg ? 'alert' : undefined },
            Icon('alert', 14),
            h('span', null, dialog.errMsg || ''),
          ),
          !d.isNew && dialog.item && dialog.item.protected ? h('div', { className: 'em-warn' }, tt('edit.warnProtected')) : null,
        ];
        var foot = [];
        if (!d.isNew)
          foot.push(
            h(
              'button',
              {
                className: 'em-btn danger',
                type: 'button',
                style: { marginInlineEnd: 'auto' },
                onClick: function () {
                  deleteVar(dialog.item);
                },
              },
              Icon('trash', 14),
              tt('edit.delete'),
            ),
          );
        foot.push(
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('edit.cancel'),
          ),
        );
        foot.push(h('button', { className: 'em-btn primary', type: 'button', onClick: applyValueSave }, tt('edit.save')));
        return overlay(d.isNew ? tt('edit.title.new') : tt('edit.title.edit'), body, foot);
      }

      /* 覆盖已有变量的确认框：旧值 → 新值对比（旧值默认打码可展开），受保护变量红字告警，明示备份恢复。 */
      function renderValueConfirm() {
        var body = [
          h('div', { className: 'em-statline' }, h('span', { className: 'em-stat mono' }, dialog.name)),
          h(
            'div',
            { className: 'em-props cols-2' },
            renderMaskedValue(tt('edit.oldValue'), dialog.oldValue, dialog.reveal, function () {
              setDialog(Object.assign({}, dialog, { reveal: !dialog.reveal }));
            }),
            h(
              'div',
              { className: 'em-prop' },
              h('div', { className: 'em-prop-head' }, h('span', { className: 'em-prop-label' }, tt('edit.newValue'))),
              h('div', { className: 'em-readonly-val' }, valueTextOf(dialog.value)),
            ),
          ),
          dialog.protected ? h('div', { className: 'em-warn' }, tt('edit.warnProtected')) : null,
          h('div', { className: 'em-warnbox' }, Icon('lock', 14), h('span', null, tt('edit.alreadyBacked'))),
          h(
            'div',
            { className: 'em-slot-warn error' + (dialog.errMsg ? '' : ' empty'), role: dialog.errMsg ? 'alert' : undefined },
            Icon('alert', 14),
            h('span', null, dialog.errMsg || ''),
          ),
        ];
        return overlay(tt('edit.overwriteTitle'), body, [
          h(
            'button',
            {
              className: 'em-btn',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('edit.cancel'),
          ),
          h('button', { className: 'em-btn primary', onClick: commitValueSave }, tt('edit.confirmWrite')),
        ]);
      }

      /* 删除确认框：展示旧值预览（默认打码可展开），明示备份恢复。 */
      function renderDeleteConfirm() {
        var item = dialog.item || {};
        var body = [
          h('div', { className: 'em-statline' }, h('span', { className: 'em-stat mono' }, item.name || '')),
          renderMaskedValue(tt('edit.oldValue'), item.value, dialog.reveal, function () {
            setDialog(Object.assign({}, dialog, { reveal: !dialog.reveal }));
          }),
          item.protected ? h('div', { className: 'em-warn' }, tt('edit.warnProtected')) : null,
          h('div', { className: 'em-warnbox' }, Icon('lock', 14), h('span', null, tt('edit.alreadyBacked'))),
          h(
            'div',
            { className: 'em-slot-warn error' + (dialog.errMsg ? '' : ' empty'), role: dialog.errMsg ? 'alert' : undefined },
            Icon('alert', 14),
            h('span', null, dialog.errMsg || ''),
          ),
        ];
        return overlay(tt('edit.deleteTitle'), body, [
          h(
            'button',
            {
              className: 'em-btn',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('edit.cancel'),
          ),
          h(
            'button',
            {
              className: 'em-btn danger',
              onClick: commitDelete,
            },
            Icon('trash', 14),
            tt('edit.delete'),
          ),
        ]);
      }

      function renderExportDialog() {
        var scopeState = dialog.exportSelected === true;
        var withState = dialog.exportWithValues === true;
        var count = scopeState ? selectedCount() : filtered.length;
        var fmtLabels = {
          json: tt('format.json'),
          dotenv: tt('format.dotenv'),
          export: tt('format.export'),
          ps: 'PowerShell',
          kv: tt('format.kv'),
          colon: tt('format.colon'),
          name: tt('format.name'),
        };
        var body = [
          h(
            'div',
            { className: 'em-fields' },
            h(
              'div',
              { className: 'em-field' },
              h('span', null, tt('export.scope')),
              h(
                'select',
                {
                  className: 'em-select',
                  value: scopeState ? 'selected' : 'all',
                  onChange: function (e) {
                    setDialog(Object.assign({}, dialog, { exportSelected: e.target.value === 'selected' }));
                  },
                },
                h('option', { value: 'all' }, tt('export.scope.all') + ' (' + filtered.length + ')'),
                h(
                  'option',
                  { value: 'selected', disabled: selectedCount() === 0 },
                  tt('export.scope.selected', { count: selectedCount() }),
                ),
              ),
            ),
            h(
              'div',
              { className: 'em-field' },
              h('span', null, tt('format.label')),
              h(
                'select',
                {
                  className: 'em-select',
                  value: dialog.exportFormat || 'json',
                  onChange: function (e) {
                    setDialog(Object.assign({}, dialog, { exportFormat: e.target.value }));
                  },
                },
                ['json', 'dotenv', 'export', 'ps', 'kv', 'colon', 'name'].map(function (f) {
                  return h('option', { key: f, value: f }, fmtLabels[f]);
                }),
              ),
            ),
          ),
          h(
            'div',
            { className: 'em-baseline', style: { justifyContent: 'space-between' } },
            h(Checkbox, {
              checked: withState,
              label: tt('export.includeValues'),
              onChange: function (v) {
                setDialog(Object.assign({}, dialog, { exportWithValues: v }));
              },
            }),
            h('span', { className: 'em-hint em-num' }, tt('export.count', { count: count })),
          ),
          count === 0
            ? h(EmptyState, {
                size: 'row',
                kind: 'search',
                title: tt('empty.exportNone'),
              })
            : null,
          h(
            'div',
            { className: 'em-slot-warn' + (withState ? '' : ' empty'), role: withState ? 'alert' : undefined },
            Icon('lock', 14),
            h('span', null, tt('export.warnValues')),
          ),
        ];
        return overlay(tt('export.title'), body, [
          h(
            'button',
            {
              className: 'em-btn',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('export.cancel'),
          ),
          h(
            'button',
            {
              className: 'em-btn primary',
              disabled: count === 0,
              onClick: function () {
                doExport(scopeState, withState, dialog.exportFormat || 'json');
              },
            },
            Icon('download', 14),
            tt('export.confirm'),
          ),
        ]);
      }

      function renderImportPick() {
        var body = [
          h(
            'div',
            { className: 'em-upload' },
            h('div', { className: 'em-upload-icon' }, Icon('upload', 22)),
            h('div', { className: 'em-upload-title' }, tt('import.pick')),
            h('div', { className: 'em-hint' }, tt('import.draghint')),
            h(
              'label',
              { className: 'em-file' },
              h('input', { type: 'file', accept: '.json,application/json', onChange: onImportFile }),
              h('span', { className: 'em-btn primary' }, Icon('upload', 14), tt('import.choose')),
            ),
          ),
          h(
            'div',
            { className: 'em-slot-warn error' + (dialog.errMsg ? '' : ' empty'), role: dialog.errMsg ? 'alert' : undefined },
            Icon('alert', 14),
            h('span', null, dialog.errMsg || ''),
          ),
        ];
        return overlay(tt('import.title'), body, [
          h(
            'button',
            {
              className: 'em-btn',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('import.cancel'),
          ),
        ]);
      }

      function renderImportDialog() {
        var p = dialog.payload || {};
        var vars = Array.isArray(p.variables) ? p.variables : [];
        var g = p.meta && p.meta.groups ? p.meta.groups.length : 0;
        var tg = p.meta && p.meta.tags ? p.meta.tags.length : 0;
        var dry = dialog.dryResult;
        var dryRows = null;
        if (dry) {
          var c = dry.changes || {};
          dryRows = ['groups', 'tags', 'entries'].map(function (k) {
            var x = c[k] || {};
            return h(
              'div',
              { key: k, className: 'em-dry-row' },
              h('span', { className: 'em-hint' }, k),
              h('span', { style: { color: 'var(--dsw-alias-state-success-primary)' } }, '+' + (x.added || 0)),
              h('span', { style: { color: 'var(--dsw-alias-state-warn-primary)' } }, '~' + (x.updated || 0)),
              h('span', { style: { color: 'var(--dsw-alias-state-error-primary)' } }, '-' + (x.removed || 0)),
            );
          });
        }
        var body = [
          h(
            'div',
            { className: 'em-summary-grid' },
            h(
              'div',
              { className: 'em-summary-cell' },
              h('span', { className: 'em-summary-label' }, tt('view.vars')),
              h('span', { className: 'em-summary-val' }, String(vars.length)),
            ),
            h(
              'div',
              { className: 'em-summary-cell' },
              h('span', { className: 'em-summary-label' }, tt('view.groups')),
              h('span', { className: 'em-summary-val' }, String(g)),
            ),
            h(
              'div',
              { className: 'em-summary-cell' },
              h('span', { className: 'em-summary-label' }, tt('view.tags')),
              h('span', { className: 'em-summary-val' }, String(tg)),
            ),
          ),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('import.mergeMode')),
            h(
              'select',
              {
                className: 'em-select',
                value: dialog.mergeMode,
                onChange: function (e) {
                  setDialog(Object.assign({}, dialog, { mergeMode: e.target.value, dryResult: null }));
                },
              },
              h('option', { value: 'merge' }, tt('import.merge')),
              h('option', { value: 'replace' }, tt('import.replace')),
            ),
          ),
          h(Checkbox, {
            checked: dialog.writeValues === true,
            label: tt('import.writeValues'),
            onChange: function (v) {
              setDialog(Object.assign({}, dialog, { writeValues: v, dryResult: null }));
            },
          }),
          h(
            'div',
            {
              className: 'em-slot-warn' + (dialog.writeValues === true ? '' : ' empty'),
              role: dialog.writeValues === true ? 'alert' : undefined,
            },
            Icon('lock', 14),
            h('span', null, tt('import.writeWarn')),
          ),
          h(
            'div',
            { className: 'em-reveal' + (dry ? ' open' : ''), 'aria-live': 'polite' },
            h(
              'div',
              null,
              dry
                ? h(
                    'div',
                    { className: 'em-dry-box' },
                    h('span', { className: 'em-hint', style: { fontWeight: 600 } }, tt('import.dryTitle')),
                    dryRows,
                    dry.willWrite && dry.willWrite.length
                      ? h('span', { className: 'em-hint em-num' }, tt('import.dryWillWrite', { count: dry.willWrite.length }))
                      : null,
                  )
                : null,
            ),
          ),
          h(
            'div',
            { className: 'em-slot-warn error' + (dialog.errMsg ? '' : ' empty'), role: dialog.errMsg ? 'alert' : undefined },
            Icon('alert', 14),
            h('span', null, dialog.errMsg || ''),
          ),
        ];
        return overlay(tt('import.title'), body, [
          h(
            'button',
            {
              className: 'em-btn ghost',
              type: 'button',
              style: { marginInlineEnd: 'auto' },
              onClick: doImportPreview,
            },
            tt('import.previewBtn'),
          ),
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('import.cancel'),
          ),
          h('button', { className: 'em-btn primary', type: 'button', onClick: doImport }, Icon('check', 14), tt('import.confirm')),
        ]);
      }

      /* 批量「复制 Key 和 Value」含明文前的轻量确认框。 */
      function renderCopyConfirmDialog() {
        var list = dialog.list || [];
        var body = [
          h(
            'div',
            { className: 'em-warnbox' },
            Icon('lock', 14),
            h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
              h('strong', { className: 'em-num' }, tt('batch.selected', { count: list.length })),
              h('span', null, tt('export.warnValues')),
            ),
          ),
        ];
        return overlay(tt('batch.copyKV'), body, [
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('edit.cancel'),
          ),
          h(
            'button',
            {
              className: 'em-btn primary',
              type: 'button',
              onClick: function () {
                var l = list;
                setDialog(null);
                doCopy(l, true, true);
              },
            },
            tt('common.confirm'),
          ),
        ]);
      }

      function renderBackups() {
        var list = dialog.items;
        var bErr = dialog.error;
        var body;
        if (bErr) {
          body = [
            h(EmptyState, {
              size: 'page',
              compact: true,
              kind: bErr.kind === 'offline' ? 'offline' : 'failed',
              picture: h(KubaiDuotone, { name: bErr.kind === 'offline' ? 'wifi-off' : 'triangle-alert', size: 48 }),
              title: bErr.kind === 'offline' ? tt('empty.offlineTitle') : tt('empty.backupsFailedTitle'),
              description: bErr.kind === 'offline' ? tt('empty.offlineDesc') : tt('empty.backupsFailedDesc'),
              primaryAction: {
                label: tt('empty.tryAgain'),
                icon: 'refresh',
                onClick: function () {
                  openBackupsDialog();
                },
              },
              details: bErr.raw || null,
            }),
          ];
        } else if (list === null) {
          body = [
            h(
              'div',
              { 'aria-busy': 'true', 'aria-label': tt('loading'), style: { minHeight: '176px' } },
              [0, 1, 2, 3].map(function (idx) {
                return h(
                  'div',
                  { key: 'bsk:' + idx, className: 'em-backup-row' },
                  h('span', { className: 'em-skel', style: { height: '16px', width: '65%' } }),
                  h('span', { className: 'em-skel', style: { height: '14px', width: '124px' } }),
                  h('span', { className: 'em-skel', style: { height: '26px', width: '52px' } }),
                );
              }),
            ),
          ];
        } else if (!list.length) {
          body = [
            h(EmptyState, {
              size: 'page',
              compact: true,
              kind: 'done',
              picture: h(KubaiDuotone, { name: 'history', size: 48, neutral: true }),
              title: tt('backups.empty'),
              description: tt('empty.backupsEmptyDesc'),
            }),
          ];
        } else
          body = [
            h(
              'div',
              null,
              list.map(function (b) {
                var metaBits = [b.scope, b.kind, b.op, b.origin].filter(Boolean);
                return h(
                  'div',
                  { key: b.backupId, className: 'em-backup-row' },
                  h(
                    'div',
                    { className: 'em-backup-meta' },
                    h('span', { className: 'em-backup-name' }, (b.existed ? '↺ ' : '− ') + b.name),
                    metaBits.map(function (bit, idx) {
                      return h('span', { key: idx, className: 'em-tagplain' }, bit);
                    }),
                  ),
                  h('span', { className: 'em-backup-ts' }, b.ts ? String(b.ts).slice(0, 19).replace('T', ' ') : ''),
                  h(
                    'button',
                    {
                      className: 'em-btn',
                      type: 'button',
                      onClick: function () {
                        callApi('restoreBackup', { backupId: b.backupId })
                          .then(function (r) {
                            if (r && r.ok) {
                              showToast(tt('toast.saved'));
                              setDialog(null);
                              load();
                            } else showToast(formatWriteError(r), true);
                          })
                          .catch(function (e) {
                            showToast(formatWriteError(e), true);
                          });
                      },
                    },
                    tt('backups.restore'),
                  ),
                );
              }),
            ),
          ];
        return overlay(tt('backups.title'), body, [
          h(
            'button',
            {
              className: 'em-btn',
              type: 'button',
              onClick: function () {
                setDialog(null);
              },
            },
            tt('backups.close'),
          ),
        ]);
      }
    }

    /* ------------------------------------------------------------------ */
    /* 插件入口                                                            */
    /* ------------------------------------------------------------------ */
    function registerShortcut(ctx) {
      if (!ctx.shortcuts || typeof ctx.shortcuts.register !== 'function') return undefined;
      var binding = { code: 'KeyE', modifiers: ['primary', 'alt'] };
      var definition = {
        id: 'envhub.open',
        label: function () {
          return tt('shortcut.label');
        },
        aliases: ['环境变量', '环境变量管理器', 'env', 'environment variables', 'env manager'],
        defaults: { 'desktop:macos': binding, 'desktop:windows': binding, 'web:macos': binding, 'web:windows': binding },
        regions: ['page', 'editable', 'terminal'],
        modals: [],
        resolve: function () {
          return {
            status: 'handled',
            run: function () {
              try {
                var layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined;
                if (layout && typeof layout.selectPanel === 'function') {
                  layout.selectPanel(panelVisible ? null : 'envhub');
                }
              } catch (error) {
                try {
                  console.warn('[envhub] shortcut run failed:', error && error.message);
                } catch (ignored) {
                  /* ignore */
                }
              }
            },
          };
        },
      };
      return ctx.shortcuts.register(definition);
    }

    function ensureStyles() {
      try {
        if (typeof document === 'undefined' || !document.head) return undefined;
        if (document.getElementById('envhub-style')) return undefined;
        var style = document.createElement('style');
        style.id = 'envhub-style';
        style.textContent = CSS;
        document.head.appendChild(style);
        return function dispose() {
          try {
            if (style.parentNode) style.parentNode.removeChild(style);
          } catch (ignored) {
            /* ignore */
          }
        };
      } catch (ignored) {
        return undefined;
      }
    }

    /* ------------------------------------------------------------------ */
    /* 幂等注册守卫                                                        */
    /* ------------------------------------------------------------------ */
    // 说明：cordis-loader 在启动竞态下可能对同一个插件条目重复执行 apply
    // （实测会创建两个 fiber，甚至两次物化模块），若每处都去注册 locale / 侧栏座位 /
    // 快捷键，第二次必然与第一次冲突（locale already has、Duplicate shortcut、
    // slot already has an entry）。这里用两层防护：
    //   1) 模块级单例 + 引用计数：同一模块内多个 fiber 只安装一次；
    //   2) 每项注册幂等：跨模块实例时先查是否已存在，重复注册静默跳过。
    // 所有注册都持有 disposer，插件卸载 / 热重载时统一释放。
    // 注册状态挂在 window 上，使「同一模块被物化两次」产生的多个实例共享同一份状态：
    // 只有第一个实例真正安装，其余实例只增加引用计数；全部释放后再统一 dispose。
    var INSTALL_KEY = '__dshEnvhubRegistrationState';
    var Installs = (function () {
      try {
        var g = typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null;
        if (g) {
          if (!g[INSTALL_KEY]) g[INSTALL_KEY] = { count: 0, disposers: null };
          return g[INSTALL_KEY];
        }
      } catch (ignored) {
        /* ignore */
      }
      return { count: 0, disposers: null };
    })();

    function installAll(ctx) {
      var disposers = [];
      function push(d) {
        if (typeof d === 'function') disposers.push(d);
      }
      function msg(e) {
        return (e && e.message) || String(e || '');
      }
      function hasSeat(slots, slotName, match) {
        try {
          var list = typeof slots.entries === 'function' ? slots.entries(slotName) : null;
          if (!list) return false;
          for (var i = 0; i < list.length; i++) {
            var o = list[i] && list[i].options;
            if (o && match(o)) return true;
          }
        } catch (ignored) {
          /* ignore */
        }
        return false;
      }

      // 样式
      try {
        push(ensureStyles());
      } catch (error) {
        try {
          console.warn('[envhub] style injection failed:', msg(error));
        } catch (ignored) {
          /* ignore */
        }
      }

      // locale 文案 + 当前语言绑定（首次注册；重复注册视为已存在，静默跳过）
      try {
        var locale = ctx.locale;
        if (!locale || typeof locale.register !== 'function') throw new Error('locale service unavailable');
        try {
          push(locale.register(NS, { zh: ZH, en: EN }));
        } catch (error) {
          if (!/already has locale/i.test(msg(error))) {
            try {
              console.warn('[envhub] locale registration failed:', msg(error));
            } catch (ignored) {
              /* ignore */
            }
          }
        }
        if (typeof locale.bind === 'function') activeT = locale.bind(NS);
      } catch (error) {
        try {
          console.warn('[envhub] locale service unavailable:', msg(error));
        } catch (ignored) {
          /* ignore */
        }
      }

      // 座位：左侧栏图标（sidebar.panellist）+ 中央面板（main），随 slot 声明周期安装/卸载
      try {
        var slots = ctx.slots;
        if (!slots || typeof slots.inject !== 'function' || typeof slots.register !== 'function')
          throw new Error('slots service unavailable');
        push(
          slots.inject('sidebar.panellist', function () {
            if (
              hasSeat(slots, 'sidebar.panellist', function (o) {
                return o.id === 'envhub';
              })
            )
              return undefined;
            try {
              var d = slots.register(
                {
                  name: 'sidebar.panellist',
                  id: 'envhub',
                  order: 40,
                  locale: NS,
                  label: function () {
                    return tt('nav');
                  },
                },
                SidebarIcon,
              );
              try {
                console.log('[envhub] seat registered: sidebar.panellist');
              } catch (ignored) {
                /* ignore */
              }
              return d;
            } catch (error) {
              if (!/already has an entry/i.test(msg(error))) {
                try {
                  console.error('[envhub] seat "sidebar.panellist" failed:', error && (error.stack || msg(error)));
                } catch (ignored) {
                  /* ignore */
                }
              }
              return undefined;
            }
          }),
        );
        push(
          slots.inject('main', function () {
            if (
              hasSeat(slots, 'main', function (o) {
                return o.key === 'envhub';
              })
            )
              return undefined;
            try {
              var d = slots.register({ name: 'main', key: 'envhub' }, EnvManagerPanel);
              try {
                console.log('[envhub] seat registered: main');
              } catch (ignored) {
                /* ignore */
              }
              return d;
            } catch (error) {
              if (!/already has an entry/i.test(msg(error))) {
                try {
                  console.error('[envhub] seat "main" failed:', error && (error.stack || msg(error)));
                } catch (ignored) {
                  /* ignore */
                }
              }
              return undefined;
            }
          }),
        );
      } catch (error) {
        try {
          console.error('[envhub] seat registration failed:', msg(error));
        } catch (ignored) {
          /* ignore */
        }
      }

      // 快捷键 Ctrl+Alt+E（重复命令视为已存在，静默跳过）
      try {
        var shortcutDispose = registerShortcut(ctx);
        push(shortcutDispose);
        if (typeof shortcutDispose === 'function') {
          try {
            console.log('[envhub] shortcut registered: Ctrl+Alt+E (id=envhub.open)');
          } catch (ignored) {
            /* ignore */
          }
        }
      } catch (error) {
        if (!/Duplicate shortcut command/i.test(msg(error))) {
          try {
            console.warn('[envhub] shortcut registration failed:', msg(error));
          } catch (ignored) {
            /* ignore */
          }
        }
      }

      return disposers;
    }

    function uninstallAll() {
      var disposers = Installs.disposers || [];
      Installs.disposers = null;
      for (var i = disposers.length - 1; i >= 0; i--) {
        try {
          if (typeof disposers[i] === 'function') disposers[i]();
        } catch (ignored) {
          /* ignore */
        }
      }
    }

    function acquire(ctx) {
      Installs.count += 1;
      if (Installs.count === 1) Installs.disposers = installAll(ctx);
      var released = false;
      return function release() {
        if (released) return;
        released = true;
        Installs.count = Math.max(0, Installs.count - 1);
        if (Installs.count === 0) uninstallAll();
      };
    }

    return {
      // 硬依赖：slots / locale / shortcuts 都是内置核心服务，就绪后 apply 才执行。
      inject: ['slots', 'locale', 'shortcuts'],
      apply: function apply(ctx) {
        try {
          var release = acquire(ctx);
          // 注册体随本 fiber 卸载而释放；多 fiber 时引用计数保证只释放一次。
          if (typeof ctx.effect === 'function')
            ctx.effect(function () {
              return release;
            }, 'envhub: registrations');
        } catch (error) {
          try {
            console.error('[envhub] apply failed:', error && (error.stack || error.message));
          } catch (ignored) {
            /* ignore */
          }
        }
      },
    };
  }
})();
