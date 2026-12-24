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
      'profiles.empty': '还没有配置单。点「新建配置单」，或用一句话描述需要的配置生成草案。',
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
      'card.detail': '详情',
      'card.edit': '编辑',
      'card.flip': '翻面',
      'card.unflip': '翻回正面',
      'card.allVars': '全部变量',
      'card.moreVars': '还有 {count} 个…',
      'card.sensitiveCount': '疑似敏感 {count}',
      'card.emptyCount': '空值 {count}',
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
      'empty.body': '换个关键词，或切换「全部来源」再试。',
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
      'toast.written': '已写入系统环境变量（需重启 DSH 或新开终端才生效）',
      'toast.writeFailed': '写入失败：{msg}',
      'toast.deleted': '已删除变量',
      'toast.imported': '导入完成：合并 {entries} 条关系，缺失 {missing}，写入 {written}',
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
      'groups.empty': '还没有分组，点右上角「新建分组」。',
      'tags.empty': '还没有标签，点右上角「新建标签」。',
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
      'backups.empty': '暂无备份。',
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
      'profiles.empty': 'No profiles yet.',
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
      'card.detail': 'Details',
      'card.edit': 'Edit',
      'card.flip': 'Flip',
      'card.unflip': 'Flip back',
      'card.allVars': 'All variables',
      'card.moreVars': '{count} more…',
      'card.sensitiveCount': '{count} sensitive',
      'card.emptyCount': '{count} empty',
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
      'empty.body': 'Try another keyword, or switch to "All sources".',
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
      'toast.written': 'Written to system environment (restart DSH or open a new terminal to take effect)',
      'toast.writeFailed': 'Write failed: {msg}',
      'toast.deleted': 'Variable deleted',
      'toast.imported': 'Import done: {entries} relations merged, {missing} missing, {written} written',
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
      'groups.empty': 'No groups yet. Click "New group" at top right.',
      'tags.empty': 'No tags yet. Click "New tag" at top right.',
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
      'backups.empty': 'No backups yet.',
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
        if (!res.ok) throw new Error('HTTP ' + res.status);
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
    /* 图标                                                                */
    /* ------------------------------------------------------------------ */
    function svg(paths, size, extra) {
      var props = {
        width: size || 16,
        height: size || 16,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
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
      eye: ['M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
      eyeOff: [
        'M3 3l18 18',
        'M10.6 10.6a3 3 0 0 0 4.2 4.2',
        'M9.9 5.2A10.6 10.6 0 0 1 12 5c7 0 11 7 11 7a17 17 0 0 1-3.2 3.9',
        'M6.1 6.1A17 17 0 0 0 1 12s4 7 11 7a10.6 10.6 0 0 0 3.3-.5',
      ],
      copy: ['M9 9h10v10H9z', 'M5 15V5h10'],
      lock: ['M6 11h12v9H6z', 'M8 11V8a4 4 0 0 1 8 0v3'],
      plus: ['M12 5v14', 'M5 12h14'],
      refresh: ['M20 11a8 8 0 1 0-2.3 5.7', 'M20 5v6h-6'],
      download: ['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14'],
      upload: ['M12 20V9', 'M7 14l5-5 5 5', 'M5 4h14'],
      trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
      pencil: ['M4 20l4-1 11-11-3-3L5 16z', 'M14 5l3 3'],
      close: ['M6 6l12 12', 'M18 6L6 18'],
      check: ['M4 12l5 5L20 6'],
      chevron: ['M8 10l4 4 4-4'],
      up: ['M6 15l6-6 6 6'],
      down: ['M6 9l6 6 6-6'],
      folder: ['M4 6h6l2 2h8v10H4z'],
      move: ['M4 12h12', 'M12 7l5 5-5 5', 'M20 5v14'],
      tag: ['M3 12l8-8h9v9l-8 8z', 'M8 8h.01'],
      history: ['M12 8v5l3 2', 'M3 12a9 9 0 1 0 9-9 9 9 0 0 0-9 9z'],
      more: ['M6 12h.01', 'M12 12h.01', 'M18 12h.01'],
      layers: ['M12 3l9 5-9 5-9-5z', 'M3 13l9 5 9-5'],
    };

    function Icon(name, size, extra) {
      var paths = ICONS[name];
      if (!paths) return null;
      if (name === 'more') {
        return h(
          'svg',
          {
            width: size || 16,
            height: size || 16,
            viewBox: '0 0 24 24',
            fill: 'currentColor',
            'aria-hidden': true,
            style: { display: 'block', flex: 'none' },
          },
          [6, 12, 18].map(function (x) {
            return h('circle', { key: x, cx: x, cy: 12, r: 1.6 });
          }),
        );
      }
      return svg(paths, size, extra);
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
          'span',
          {
            className: 'em-name copyable',
            title: tt('row.copyKey') + ' · ' + it.name,
            onClick: function () {
              props.onCopy(it, false);
            },
          },
          it.name,
        ),
        props.changedAdded
          ? h(
              'span',
              {
                className: 'em-tag',
                style: { color: 'var(--dsw-alias-state-success-primary)', borderColor: 'var(--dsw-alias-state-success-primary)' },
              },
              tt('change.added'),
            )
          : null,
        props.changedUpdated
          ? h(
              'span',
              {
                className: 'em-tag',
                style: { color: 'var(--dsw-alias-state-warn-primary)', borderColor: 'var(--dsw-alias-state-warn-primary)' },
              },
              tt('change.updated'),
            )
          : null,
        it.sensitive
          ? h(
              'span',
              { title: tt('row.locked'), style: { color: 'var(--dsw-alias-state-error-primary)', lineHeight: 0, flex: 'none' } },
              Icon('lock', 13),
            )
          : null,
        h(
          'span',
          {
            className: 'em-val em-val-copy',
            title: props.showValues ? tt('row.copyKV') + ' · ' + it.value : tt('toast.showFirst'),
            onClick: function () {
              props.onCopy(it, true);
            },
          },
          valueText,
          h(
            'span',
            {
              className: 'em-val-copyicon',
              title: tt('row.copyKV'),
              onClick: function (e) {
                if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
                props.onCopy(it, true);
              },
            },
            Icon('copy', 12),
          ),
        ),
        props.note ? h('span', { className: 'em-note', title: props.note }, props.note) : null,
        h(
          'span',
          { className: 'em-badges' },
          (it.sources || []).map(function (s) {
            return h('span', { key: s, className: 'em-badge ' + s, title: s }, tt('src.' + s));
          }),
        ),
        tagNames.length
          ? h(
              'span',
              { className: 'em-badges' },
              tagNames.map(function (n, i) {
                return h('span', { key: i, className: 'em-tag' }, n);
              }),
            )
          : null,
        h(
          'span',
          { className: 'em-row-actions' },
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
              className: 'em-icon-btn',
              type: 'button',
              title: tt('row.more'),
              'aria-label': tt('row.more'),
              onClick: function () {
                props.onMenuToggle(it.name);
              },
            },
            Icon('more', 14),
          ),
        ),
      );
      if (!props.menuOpen) return h('div', { key: it.name }, row);
      var menu = h(
        'div',
        { className: 'em-rowmenu' },
        h(
          'button',
          {
            className: 'em-btn',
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
            className: 'em-btn',
            onClick: function () {
              props.onValue(it);
            },
          },
          Icon('pencil', 13),
          tt('row.editValue'),
        ),
      );
      return h('div', { key: it.name }, row, menu);
    });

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
    var SPARKLE_MASK = (function () {
      var seed = 4219;
      function rnd() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      var dots = '';
      for (var i = 0; i < 160; i++) {
        var cx = (rnd() * 160).toFixed(1);
        var cy = (rnd() * 160).toFixed(1);
        var r = (0.5 + Math.pow(rnd(), 2.2) * 1.4).toFixed(2);
        var a = (0.35 + rnd() * 0.65).toFixed(2);
        dots += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="white" fill-opacity="' + a + '"/>';
      }
      return (
        'url("data:image/svg+xml;utf8,' +
        encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">' + dots + '</svg>') +
        '")'
      );
    })();

    /* 全息分组卡：正面概要、背面全部变量；支持 6 套镭射预设（默认珍珠白 Pearl）。 */
    function HoloGroupCard(props) {
      var col = props.col || { name: '', items: [] };
      var items = col.items || [];
      var cardRef = useRef(null);
      var shadowRef = useRef(null);
      var wrapRef = useRef(null);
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
        };
      var reduced = useRef(
        typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      );
      function toggleFlip() {
        var p = phys.current;
        var next = p.flipTarget === 0 ? 180 : 0;
        p.flipTarget = next;
        if (reduced.current) p.turn = next;
        setFlipped(next === 180);
      }
      useEffect(function () {
        var p = phys.current;
        var reducedMotion = reduced.current;
        function tick(ts) {
          p.raf = requestAnimationFrame(tick);
          if (!p.visible || !cardRef.current) {
            p.last = ts;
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
            var tlx = p.fx * 100,
              tly = p.fy * 100;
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
          var rad = (p.turn * Math.PI) / 180;
          var edgeAmt = Math.abs(Math.sin(rad));
          cardRef.current.style.transform =
            'translateZ(' + edgeAmt * 40 + 'px) rotateX(' + p.rx + 'deg) rotateY(' + (p.turn + p.ry) + 'deg)';
          cardRef.current.style.setProperty('--lx', p.lx + '%');
          cardRef.current.style.setProperty('--ly', p.ly + '%');
          cardRef.current.style.setProperty('--em-on', String(p.on));
          if (wrapRef.current) wrapRef.current.style.setProperty('--em-on', String(p.on));
          cardRef.current.style.setProperty('--em-edge', edgeAmt > 0.02 ? '1' : '0');
          var sealDeg = ((Math.atan2(p.ly - 50, p.lx - 50) * 180) / Math.PI) * 1.5 + (p.ry + p.turn) * 6;
          cardRef.current.style.setProperty('--seal-a', sealDeg + 'deg');
          if (shadowRef.current)
            shadowRef.current.style.transform =
              'translateX(calc(-50% + ' +
              -p.ry * 1.8 +
              'px)) translateY(' +
              (p.rx * 1.2 + edgeAmt * 14) +
              'px) scaleX(' +
              (1 - edgeAmt * 0.45) +
              ')';
        }
        p.raf = requestAnimationFrame(tick);
        var io = null;
        if (typeof IntersectionObserver !== 'undefined' && wrapRef.current) {
          io = new IntersectionObserver(
            function (es) {
              p.visible = es[0].isIntersecting;
              p.last = 0;
            },
            { threshold: 0.01 },
          );
          io.observe(wrapRef.current);
        }
        return function () {
          cancelAnimationFrame(p.raf);
          if (io) io.disconnect();
        };
      }, []);
      function onMove(e) {
        var p = phys.current;
        var r = e.currentTarget.getBoundingClientRect();
        if (!r.width || !r.height) return;
        p.fx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        p.fy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        p.hover = true;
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
              className: 'em-holo-btn',
              type: 'button',
              onClick: act(function () {
                props.onDetail(col);
              }),
            },
            tt('card.detail'),
          ),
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
              'aria-pressed': backFace ? undefined : flipped,
              onClick: act(toggleFlip),
              title: backFace ? tt('card.unflip') : tt('card.flip'),
            },
            backFace ? tt('card.unflip') : tt('card.flip'),
          ),
        );
      }
      function iconRow() {
        var allShown = !!props.allShown;
        return h(
          'span',
          { style: { display: 'flex', gap: 4, marginInlineStart: 'auto', flex: 'none' } },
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
            Icon(allShown ? 'eyeOff' : 'eye', 12),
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
            Icon('copy', 12),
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
                Icon('move', 12),
              )
            : null,
        );
      }
      var fin = props.finish || 'pearl';
      var isLight = fin === 'pearl' || fin === 'chrome';
      var badgeStyle = isLight
        ? { background: 'rgba(23,21,46,.07)', color: 'inherit' }
        : { background: 'rgba(255,255,255,.16)', color: '#fff' };
      var frontPrint = h(
        'div',
        { className: 'em-holo-print' },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 6, transform: 'translateZ(8px)' } },
          col.color ? h('span', { className: 'em-dot', style: { background: col.color } }) : null,
          h('span', { style: { fontSize: 11, letterSpacing: '.08em', opacity: 0.72 } }, tt('profiles.subgroup')),
          sensitiveN ? h('span', { className: 'em-tag', style: badgeStyle }, tt('card.sensitiveCount', { count: sensitiveN })) : null,
          iconRow(),
        ),
        h(
          'div',
          { className: 'em-holo-window em-holo-d1', style: { marginTop: 14 } },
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
            { style: { marginTop: 6, fontSize: 12.5, opacity: 0.85, fontVariantNumeric: 'tabular-nums' } },
            tt('card.count', { count: items.length }),
          ),
        ),
        h('div', { className: 'em-holo-seal em-holo-d2', 'aria-hidden': true }),
        h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12, transform: 'translateZ(8px)' } },
          Object.keys(srcCount).map(function (s) {
            return h('span', { key: s, className: 'em-tagplain', style: badgeStyle, title: s }, tt('src.' + s) + ' ' + srcCount[s]);
          }),
          emptyN ? h('span', { className: 'em-tagplain', style: badgeStyle }, tt('card.emptyCount', { count: emptyN })) : null,
        ),
        h(
          'div',
          {
            style: {
              marginTop: 12,
              fontFamily: 'ui-monospace,Menlo,Consolas,monospace',
              fontSize: 11.5,
              lineHeight: 1.65,
              opacity: 0.86,
              transform: 'translateZ(6px)',
              wordBreak: 'break-all',
            },
          },
          items.slice(0, 4).map(function (it) {
            return h('div', { key: it.name, title: it.name }, it.name);
          }),
          items.length > 4 ? h('div', null, tt('card.moreVars', { count: items.length - 4 })) : null,
          !items.length ? h('div', { style: { fontFamily: 'inherit' } }, tt('empty.title')) : null,
        ),
        faceBtns(false),
      );
      var backPrint = h(
        'div',
        { className: 'em-holo-print' },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 6, transform: 'translateZ(8px)' } },
          h('span', { style: { fontSize: 11, letterSpacing: '.08em', opacity: 0.85 } }, tt('card.allVars')),
          h(
            'span',
            {
              title: col.name,
              style: { fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
            },
            col.name,
          ),
          h('span', { style: { opacity: 0.8, fontSize: 12, fontVariantNumeric: 'tabular-nums' } }, items.length),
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
            : h('div', { style: { opacity: 0.85, fontSize: 12 } }, tt('empty.title')),
        ),
        faceBtns(true),
      );
      function face(cls, print) {
        return h(
          'div',
          { className: 'em-holo-face ' + cls },
          h('div', { className: 'em-holo-foil', 'aria-hidden': true }),
          fin === 'sparkle' ? h('div', { className: 'em-holo-foil2', 'aria-hidden': true }) : null,
          print,
          h('div', { className: 'em-holo-glare', 'aria-hidden': true }),
          h('div', { className: 'em-holo-rim', 'aria-hidden': true }),
        );
      }
      var edges = [];
      for (var ei = 0; ei < 10; ei++)
        edges.push(h('div', { key: ei, className: 'em-holo-edge', style: { transform: 'translateZ(' + (-4.5 + ei) + 'px)' } }));
      return h(
        'div',
        {
          ref: wrapRef,
          className: 'em-holo-wrap',
          'data-finish': fin,
          role: 'group',
          'aria-label': col.name + ' · ' + items.length,
          style: fin === 'sparkle' ? { '--sparkle-mask': SPARKLE_MASK } : undefined,
          onPointerMove: onMove,
          onPointerLeave: function () {
            phys.current.hover = false;
            phys.current.fx = null;
            phys.current.fy = null;
          },
          onClick: function (e) {
            if (!(e.target && e.target.closest && e.target.closest('button'))) toggleFlip();
          },
        },
        h('div', { className: 'em-holo-glow', 'aria-hidden': true }),
        h('div', { ref: shadowRef, className: 'em-holo-shadow', 'aria-hidden': true }),
        h('div', { ref: cardRef, className: 'em-holo-card' }, edges, face('em-holo-front', frontPrint), face('em-holo-back', backPrint)),
      );
    }

    var CSS =
      '' +
      '.em-root{display:flex;flex-direction:column;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;}' +
      '.em-toolbar{display:flex;flex-direction:column;gap:10px;padding:12px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);flex:none;}' +
      '.em-title{font-size:15px;font-weight:600;margin:0;white-space:nowrap;}' +
      '.em-sub{color:var(--dsw-alias-label-secondary);font-size:12px;font-variant-numeric:tabular-nums;}' +
      '.em-baseline{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0;}' +
      '.em-num{font-variant-numeric:tabular-nums;}' +
      '.em-count{font-variant-numeric:tabular-nums;min-width:4.5ch;text-align:end;display:inline-block;}' +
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
      '.em-scroll{flex:1 1 0%;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;overflow-anchor:auto;padding:16px 16px 32px;}' +
      '.em-cq{container-type:inline-size;}' +
      '.em-profiles-wrap{display:flex;flex-direction:column;gap:20px;}' +
      '.em-nlbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
      '.em-card{border:0;border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden;}' +
      '.em-section{border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:16px;display:flex;flex-direction:column;gap:14px;}' +
      '.em-section-bare{display:flex;flex-direction:column;gap:12px;}' +
      '.em-pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(268px,1fr));gap:16px;align-items:stretch;}' +
      '.em-pcard{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;display:flex;flex-direction:column;cursor:pointer;background:var(--dsw-alias-bg-base);padding:14px;gap:10px;transition:border-color .15s ease-out,background .15s ease-out;}' +
      '.em-pcard:hover{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1);}' +
      '@supports (grid-template-rows: subgrid){.em-pcard{display:grid;grid-row:span 4;grid-template-rows:subgrid;row-gap:10px;}}' +
      '.em-pcard-top{display:flex;align-items:baseline;gap:8px;min-width:0;}' +
      '.em-pcard-name{font-weight:600;font-size:13.5px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.em-pcard-status{display:inline-flex;align-items:center;gap:6px;flex:none;}' +
      '.em-pcard-body{display:flex;flex-direction:column;gap:8px;min-width:0;}' +
      '.em-pcard-purpose{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.9em;}' +
      '.em-pcard-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px;flex-wrap:wrap;}' +
      '.em-pcard-foot{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-top:auto;padding-top:4px;}' +
      '.em-pcard-foot .em-btn.primary{margin-inline-end:auto;}' +
      '.em-skel{border-radius:6px;background:var(--dsw-alias-bg-layer-2);animation:em-pulse 1.4s ease-in-out infinite;}' +
      '.em-pane{display:flex;flex-direction:column;gap:24px;}' +
      '.em-detail-head{position:sticky;top:-16px;z-index:20;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 0 12px;background:var(--dsw-alias-bg-base);border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-detail-summary{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);}' +
      '.em-detail-purpose{font-size:12.5px;color:var(--dsw-alias-label-secondary);flex:1 1 220px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.em-sg-list{display:flex;flex-direction:column;gap:5px;min-width:0;}' +
      '.em-sg-row{display:grid;grid-template-columns:8px minmax(0,1fr) minmax(0,auto);gap:8px;align-items:center;min-width:0;font-size:12px;}' +
      '.em-sg-name{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}' +
      '.em-sg-val{max-width:120px;font-size:11.5px;text-align:end;}' +
      '.em-sgview-row{display:grid;grid-template-columns:8px minmax(140px,1.1fr) auto minmax(100px,1.1fr) minmax(140px,1.5fr) 28px 28px;gap:10px;align-items:center;padding:9px 0;border-block-start:1px solid var(--dsw-alias-border-l1);}' +
      '.em-sgview-row:first-of-type{border-block-start:0;}' +
      '.em-sgview-head{display:grid;grid-template-columns:8px minmax(140px,1.1fr) auto minmax(100px,1.1fr) minmax(140px,1.5fr) 28px 28px;gap:10px;font-size:11.5px;color:var(--dsw-alias-label-secondary);padding:0 0 6px;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-btn.back{font-weight:500;padding:5px 12px;border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);}' +
      '.em-btn.back:hover{background:var(--dsw-alias-bg-layer-2);}' +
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
      '.em-subprof-head{display:flex;align-items:center;gap:8px;border-block-end:1px solid var(--dsw-alias-border-l1);padding-bottom:8px;flex-wrap:wrap;}' +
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
      '.em-name{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:280px;}' +
      '.em-val{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:80px;}' +
      '.em-badges{display:flex;gap:4px;flex:none;}' +
      '.em-badge{font-size:10.5px;padding:1px 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);}' +
      '.em-badge.process{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);}' +
      '.em-badge.user{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);}' +
      '.em-badge.machine{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);}' +
      '.em-tag{font-size:10.5px;padding:2px 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:nowrap;}' +
      '.em-row-actions{display:flex;gap:2px;flex:none;opacity:.55;}' +
      '.em-row:hover .em-row-actions{opacity:1;}' +
      '.em-head-actions{display:flex;gap:6px;align-items:center;margin-inline-start:auto;flex-wrap:wrap;}' +
      '.em-rowmenu{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:var(--dsw-alias-bg-layer-1);border-block-start:1px solid var(--dsw-alias-border-l1);}' +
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
      '.em-slot-warn{min-height:38px;display:flex;align-items:flex-start;gap:8px;font-size:12px;color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);border-radius:8px;padding:8px 11px;line-height:1.45;box-sizing:border-box;transition:opacity .18s ease-out;}' +
      '.em-slot-warn.empty{opacity:0;visibility:hidden;pointer-events:none;}' +
      '.em-slot-msg{min-height:20px;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary);display:flex;align-items:center;}' +
      '.em-slot-msg.empty{visibility:hidden;}' +
      '.em-reveal{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .24s ease-out,opacity .2s ease-out;}' +
      '.em-reveal.open{grid-template-rows:1fr;opacity:1;}' +
      '.em-reveal > div{overflow:hidden;min-height:0;}' +
      '.em-statline{display:flex;flex-wrap:wrap;gap:8px;font-size:12px;align-items:baseline;}' +
      '.em-stat{padding:2px 10px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}' +
      '.em-stat b{color:var(--dsw-alias-label-primary);font-weight:600;}' +
      '.em-viewbar{display:flex;align-items:center;gap:8px;padding:8px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);}' +
      '.em-seg{display:inline-flex;background:var(--dsw-alias-bg-layer-1);border-radius:8px;padding:2px;gap:2px;}' +
      '.em-seg-btn{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;padding:4px 12px;border-radius:6px;cursor:pointer;white-space:nowrap;transition:background .15s ease-out,color .15s ease-out;}' +
      '.em-seg-btn.on{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(0,0,0,.08);}' +
      '.em-holo-board{display:flex;flex-wrap:wrap;gap:28px 22px;align-items:flex-start;padding:12px 2px 30px;}' +
      '.em-holo-presets{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:2px 0 4px;}' +
      '.em-holo-swbtn{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;white-space:nowrap;transition:border-color .15s ease-out,background .15s ease-out,color .15s ease-out;}' +
      '.em-holo-swbtn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}' +
      '.em-holo-swbtn.on{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-weight:600;}' +
      '.em-holo-swdot{width:12px;height:12px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14);}' +
      '.em-holo-wrap{position:relative;flex:0 0 268px;width:268px;perspective:1600px;}' +
      '.em-holo-glow{position:absolute;inset-inline-start:50%;top:46%;width:320px;height:320px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side,hsl(var(--glow-h,300) 80% 70%/.22),transparent);opacity:calc(.14 + var(--em-on,0)*.34);pointer-events:none;}' +
      '.em-holo-shadow{position:absolute;inset-inline-start:50%;bottom:-20px;width:84%;height:42px;border-radius:50%;background:rgba(0,0,0,.22);filter:blur(20px);pointer-events:none;}' +
      '.em-holo-card{position:relative;width:100%;height:348px;transform-style:preserve-3d;--lx:34%;--ly:22%;--em-on:0;--em-edge:0;--seal-a:0deg;}' +
      '.em-holo-edge{position:absolute;inset:0;border-radius:18px;background:var(--holo-edge,rgb(230 226 242));opacity:var(--em-edge);pointer-events:none;}' +
      '.em-holo-face{position:absolute;inset:0;border-radius:18px;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform-style:preserve-3d;color:var(--holo-ink,rgb(23 21 46));background:var(--holo-base);box-shadow:var(--holo-face-sh,inset 0 0 0 1px rgb(60 50 120/.12));}' +
      '.em-holo-front{transform:translateZ(5px);touch-action:none;}' +
      '.em-holo-back{transform:rotateY(180deg) translateZ(5px);}' +
      '.em-holo-foil{position:absolute;inset:0;border-radius:18px;overflow:hidden;pointer-events:none;}' +
      '.em-holo-foil2{position:absolute;inset:0;border-radius:18px;overflow:hidden;pointer-events:none;}' +
      '.em-holo-glare{position:absolute;inset:0;border-radius:18px;overflow:hidden;pointer-events:none;}' +
      '.em-holo-rim{position:absolute;inset:0;border-radius:18px;padding:1.5px;background:radial-gradient(at var(--lx) var(--ly),var(--rim-light,rgb(255 255 255/.95)),var(--rim-base,rgb(60 50 120/.06)) 42%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;opacity:calc(.6 + var(--em-on)*.4);pointer-events:none;}' +
      '.em-holo-print{position:absolute;inset:0;border-radius:18px;transform-style:preserve-3d;display:flex;flex-direction:column;padding:16px 18px;box-sizing:border-box;}' +
      '.em-holo-title{font-size:18px;font-weight:700;line-height:1.3;word-break:break-word;text-shadow:var(--holo-tsh,none);}' +
      '.em-holo-window{border-radius:14px;padding:12px 14px;background:var(--holo-win);box-shadow:var(--holo-win-sh,inset 0 0 0 1px rgb(60 50 120/.1));}' +
      '.em-holo-d1{transform:translateZ(10px);}' +
      '.em-holo-d2{transform:translateZ(18px);}' +
      '.em-holo-seal{position:absolute;inset-inline-end:18px;top:54px;width:44px;height:44px;border-radius:50%;background:conic-gradient(from var(--seal-a),rgb(255 154 200),rgb(255 224 138),rgb(164 255 207),rgb(143 220 255),rgb(183 155 255),rgb(255 154 200),rgb(255 224 138),rgb(164 255 207),rgb(143 220 255),rgb(183 155 255),rgb(255 154 200));box-shadow:inset 0 0 0 1px rgb(255 255 255/.65);pointer-events:none;}' +
      '.em-holo-seal::after{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle,rgb(255 255 255/.35) 0 1px,transparent 1px 3.5px);}' +
      '.em-holo-btns{display:flex;gap:8px;margin-top:auto;}' +
      '.em-holo-btn{flex:1;border:1px solid var(--hbtn-bd,rgb(255 255 255/.35));background:var(--hbtn-bg,rgb(255 255 255/.12));color:var(--hbtn-fg,#fff);border-radius:10px;padding:7px 8px;font-size:12.5px;cursor:pointer;white-space:nowrap;transition:background .15s ease-out;}' +
      '.em-holo-btn:hover{background:var(--hbtn-hv,rgb(255 255 255/.24));}' +
      '.em-holo-btn.primary{background:var(--hbtn-p-bg,rgb(255 255 255/.9));color:var(--hbtn-p-fg,rgb(13 35 168));border-color:transparent;font-weight:600;}' +
      '.em-holo-iconbtn{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--hbtn-bd,rgb(255 255 255/.3));background:var(--hbtn-bg,rgb(255 255 255/.1));color:var(--hbtn-fg,#fff);border-radius:8px;padding:4px 6px;cursor:pointer;line-height:0;}' +
      '.em-holo-iconbtn:disabled{opacity:.42;cursor:not-allowed;}' +
      '.em-holo-rowlist{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:5px;margin-top:10px;padding-inline-end:2px;}' +
      '.em-holo-kv{display:block;width:100%;text-align:start;border:1px solid var(--hkv-bd,rgb(255 255 255/.14));background:var(--hkv-bg,rgb(0 0 0/.18));border-radius:9px;padding:6px 9px;color:inherit;cursor:pointer;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.45;word-break:break-all;box-sizing:border-box;}' +
      '.em-holo-kv:hover{background:var(--hkv-hv,rgb(255 255 255/.12));}' +
      '.em-holo-kv b{color:var(--hkv-b,#fff);}' +
      '.em-holo-kv span{color:var(--hkv-s,rgb(244 244 246/.85));}' +
      '.em-holo-wrap[data-finish="pearl"]{--glow-h:300;--holo-edge:rgb(230 226 242);--holo-ink:rgb(23 21 46);--holo-base:linear-gradient(160deg,rgb(253 252 255),rgb(241 238 248));--holo-face-sh:inset 0 0 0 1px rgb(60 50 120/.10),0 10px 28px rgba(48,38,96,.10);--holo-win:rgba(255,255,255,.58);--holo-win-sh:inset 0 0 0 1px rgba(100,85,160,.12);--rim-base:rgb(60 50 120/.06);--rim-light:rgb(255 255 255/.95);--hbtn-bd:rgba(60,50,120,.16);--hbtn-bg:rgba(255,255,255,.68);--hbtn-hv:rgba(255,255,255,.95);--hbtn-fg:rgb(23 21 46);--hbtn-p-bg:rgb(23 21 46);--hbtn-p-fg:#fff;--hkv-bd:rgba(60,50,120,.12);--hkv-bg:rgba(255,255,255,.55);--hkv-hv:rgba(255,255,255,.9);--hkv-b:rgb(23 21 46);--hkv-s:rgba(46,42,78,.82);}' +
      '.em-holo-wrap[data-finish="pearl"] .em-holo-foil{background-image:linear-gradient(115deg,rgb(255 196 225) 0%,rgb(201 184 255) 12%,rgb(180 233 255) 24%,rgb(194 255 216) 36%,rgb(255 243 184) 48%,rgb(255 196 225) 60%,rgb(201 184 255) 72%,rgb(180 233 255) 84%,rgb(194 255 216) 100%);background-size:260% 260%;background-position:var(--lx) var(--ly);mix-blend-mode:multiply;opacity:calc(.55 + var(--em-on)*.32);-webkit-mask-image:radial-gradient(70% 60% at 50% 45%,rgb(0 0 0/.28) 30%,rgb(0 0 0) 100%);mask-image:radial-gradient(70% 60% at 50% 45%,rgb(0 0 0/.28) 30%,rgb(0 0 0) 100%);}' +
      '.em-holo-wrap[data-finish="pearl"] .em-holo-glare{background:radial-gradient(at var(--lx) var(--ly),rgb(255 255 255/.9),transparent 55%);mix-blend-mode:soft-light;opacity:calc(.5 + var(--em-on)*.5);}' +
      '.em-holo-wrap[data-finish="chrome"]{--glow-h:200;--holo-edge:rgb(180 184 194);--holo-ink:rgb(27 29 36);--holo-base:linear-gradient(125deg,rgb(228 230 234) 0%,rgb(141 147 158) 16%,rgb(246 247 249) 30%,rgb(124 130 141) 46%,rgb(217 220 225) 60%,rgb(148 154 165) 76%,rgb(241 242 244) 100%);--holo-face-sh:inset 0 0 0 1px rgb(255 255 255/.45),0 10px 28px rgba(0,0,0,.18);--holo-win:rgba(255,255,255,.38);--holo-win-sh:inset 0 0 0 1px rgba(255,255,255,.55);--holo-tsh:0 -1px 0 rgb(60 64 76/.35),0 1px 0 rgb(255 255 255/.9);--rim-base:rgb(255 255 255/.18);--rim-light:rgb(255 255 255/.95);--hbtn-bd:rgba(27 29 36/.22);--hbtn-bg:rgba(255,255,255,.45);--hbtn-hv:rgba(255,255,255,.78);--hbtn-fg:rgb(27 29 36);--hbtn-p-bg:rgb(27 29 36);--hbtn-p-fg:#fff;--hkv-bd:rgba(27 29 36/.15);--hkv-bg:rgba(255,255,255,.42);--hkv-hv:rgba(255,255,255,.76);--hkv-b:rgb(27 29 36);--hkv-s:rgba(36 40 50,.84);}' +
      '.em-holo-wrap[data-finish="chrome"] .em-holo-face{background-size:220% 220%;background-position:calc(100% - var(--lx)) calc(100% - var(--ly));}' +
      '.em-holo-wrap[data-finish="chrome"] .em-holo-foil{background-image:linear-gradient(115deg,rgb(255 143 199),rgb(255 226 143) 14%,rgb(149 255 208) 28%,rgb(143 214 255) 42%,rgb(192 155 255) 56%,rgb(255 143 199) 70%,rgb(255 226 143) 84%,rgb(149 255 208) 100%);background-size:240% 240%;background-position:var(--lx) var(--ly);mix-blend-mode:overlay;opacity:calc(.3 + var(--em-on)*.35);}' +
      '.em-holo-wrap[data-finish="chrome"] .em-holo-glare{background:radial-gradient(at var(--lx) var(--ly),rgb(255 255 255/.85),rgb(255 255 255/.1) 30%,rgb(0 0 0/.18) 95%);mix-blend-mode:soft-light;opacity:calc(.45 + var(--em-on)*.45);}' +
      '.em-holo-wrap[data-finish="prism"]{--glow-h:228;--holo-edge:rgb(26 42 138);--holo-ink:rgb(244 244 246);--holo-base:radial-gradient(60% 40% at 50% 0%,rgb(90 150 255/.55),transparent),linear-gradient(170deg,rgb(13 35 168),rgb(8 18 102) 55%,rgb(22 15 92));--holo-face-sh:inset 0 0 0 1px rgb(170 200 255/.18);--holo-win:radial-gradient(46% 50% at var(--lx) var(--ly),rgb(255 175 235/.55),rgb(255 175 235/.4) 18%,rgb(255 175 235/.22) 38%,rgb(255 175 235/.09) 60%,rgb(255 175 235/.02) 82%,transparent),radial-gradient(54% 56% at calc(100% - var(--lx)) 74%,rgb(125 225 255/.45),rgb(125 225 255/.32) 18%,rgb(125 225 255/.17) 38%,rgb(125 225 255/.07) 60%,rgb(125 225 255/.015) 82%,transparent),radial-gradient(70% 55% at 30% 100%,rgb(150 255 210/.3),transparent 75%),linear-gradient(170deg,rgb(59 98 230),rgb(42 63 191) 55%,rgb(58 47 168));--holo-win-sh:inset 0 0 0 1px rgb(170 200 255/.28);--holo-tsh:0 1px 8px rgba(0,0,0,.35);--rim-base:rgb(255 255 255/.05);--rim-light:rgb(170 220 255/.9);}' +
      '.em-holo-wrap[data-finish="prism"] .em-holo-shadow{background:rgba(0,0,0,.5);}' +
      '.em-holo-wrap[data-finish="prism"] .em-holo-foil{background-image:radial-gradient(circle at var(--lx) var(--ly),rgba(255,255,255,.5),transparent 42%),linear-gradient(115deg,rgba(255,110,199,.38) 0%,rgba(255,220,105,.32) 20%,rgba(110,255,205,.38) 40%,rgba(110,200,255,.45) 60%,rgba(186,120,255,.4) 80%,rgba(255,110,199,.38) 100%);background-size:100% 100%,240% 240%;background-position:50% 50%,var(--lx) var(--ly);mix-blend-mode:color-dodge;opacity:calc(.22 + var(--em-on)*.45);}' +
      '.em-holo-wrap[data-finish="prism"] .em-holo-glare{background:radial-gradient(at var(--lx) var(--ly),rgb(255 255 255/.6),rgb(255 255 255/.14) 28%,rgb(0 0 0/.3) 95%);mix-blend-mode:overlay;opacity:calc(.25 + var(--em-on)*.45);}' +
      '.em-holo-wrap[data-finish="rainbow"]{--glow-h:285;--holo-edge:rgb(42 44 53);--holo-ink:rgb(245 245 247);--holo-base:radial-gradient(130% 80% at 25% 0%,rgb(59 62 76),rgb(27 28 35) 62%);--holo-face-sh:inset 0 0 0 1px rgb(255 255 255/.12);--holo-win:rgba(255,255,255,.07);--holo-win-sh:inset 0 0 0 1px rgb(255 255 255/.14);--holo-tsh:0 1px 6px rgba(0,0,0,.45);--rim-base:rgb(255 255 255/.06);--rim-light:rgb(255 255 255/.6);--hbtn-p-fg:rgb(27 28 35);}' +
      '.em-holo-wrap[data-finish="rainbow"] .em-holo-shadow{background:rgba(0,0,0,.55);}' +
      '.em-holo-wrap[data-finish="rainbow"] .em-holo-foil{background-image:repeating-linear-gradient(125deg,transparent 0 2px,rgb(0 0 0/.3) 2px 3px),repeating-linear-gradient(115deg,rgb(255 95 126) 0%,rgb(255 184 107) 2.6%,rgb(244 255 107) 5.2%,rgb(107 255 181) 7.8%,rgb(95 210 255) 10.4%,rgb(139 123 255) 13%,rgb(255 107 214) 15.6%,rgb(255 95 126) 18%);background-size:100% 100%,200% 200%;background-position:0 0,var(--lx) var(--ly);mix-blend-mode:color-dodge;filter:brightness(.76) saturate(1.25);opacity:calc(.32 + var(--em-on)*.55);-webkit-mask-image:radial-gradient(farthest-corner at var(--lx) var(--ly),rgb(0 0 0) 5%,rgb(0 0 0/.16) 72%);mask-image:radial-gradient(farthest-corner at var(--lx) var(--ly),rgb(0 0 0) 5%,rgb(0 0 0/.16) 72%);}' +
      '.em-holo-wrap[data-finish="rainbow"] .em-holo-glare{background:radial-gradient(at var(--lx) var(--ly),rgb(255 255 255/.55),rgb(255 255 255/.12) 28%,rgb(0 0 0/.28) 95%);mix-blend-mode:overlay;opacity:calc(.3 + var(--em-on)*.5);}' +
      '.em-holo-wrap[data-finish="sparkle"]{--glow-h:235;--holo-edge:rgb(26 32 72);--holo-ink:rgb(238 240 255);--holo-base:radial-gradient(120% 80% at 75% 5%,rgb(40 51 106),rgb(16 20 43) 65%);--holo-face-sh:inset 0 0 0 1px rgb(170 190 255/.15);--holo-win:rgba(255,255,255,.06);--holo-win-sh:inset 0 0 0 1px rgb(170 190 255/.18);--holo-tsh:0 1px 6px rgba(0,0,0,.45);--rim-base:rgb(255 255 255/.06);--rim-light:rgb(210 225 255/.75);--hbtn-p-fg:rgb(16 20 43);}' +
      '.em-holo-wrap[data-finish="sparkle"] .em-holo-shadow{background:rgba(0,0,0,.55);}' +
      '.em-holo-wrap[data-finish="sparkle"] .em-holo-foil{background-image:repeating-linear-gradient(60deg,rgb(255 139 210) 0 3%,transparent 5% 8%,rgb(139 243 255) 10% 13%,transparent 15% 18%,rgb(255 243 139) 20% 23%,transparent 25% 28%);background-size:260% 260%;background-position:calc(var(--lx)*1.6) var(--ly);mix-blend-mode:screen;opacity:calc(.5 + var(--em-on)*.5);-webkit-mask-image:var(--sparkle-mask),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.35) 48%,rgb(0 0 0/.14));mask-image:var(--sparkle-mask),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.35) 48%,rgb(0 0 0/.14));-webkit-mask-size:160px 160px,100% 100%;mask-size:160px 160px,100% 100%;-webkit-mask-composite:source-in;mask-composite:intersect;}' +
      '.em-holo-wrap[data-finish="sparkle"] .em-holo-foil2{background-image:repeating-linear-gradient(-35deg,rgb(169 139 255) 0 3%,transparent 5% 9%,rgb(139 255 196) 11% 14%,transparent 16% 20%,rgb(255 255 255) 22% 24%,transparent 26% 30%);background-size:260% 260%;background-position:calc(100% - var(--lx)) calc(var(--ly)*1.4);mix-blend-mode:screen;opacity:calc(.45 + var(--em-on)*.5);-webkit-mask-image:var(--sparkle-mask),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.3) 48%,rgb(0 0 0/.12));mask-image:var(--sparkle-mask),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.3) 48%,rgb(0 0 0/.12));-webkit-mask-size:160px 160px,100% 100%;mask-size:160px 160px,100% 100%;-webkit-mask-position:80px 48px,0 0;mask-position:80px 48px,0 0;-webkit-mask-composite:source-in;mask-composite:intersect;}' +
      '.em-holo-wrap[data-finish="sparkle"] .em-holo-glare{background:radial-gradient(at var(--lx) var(--ly),rgb(255 255 255/.5),transparent 52%);mix-blend-mode:overlay;opacity:calc(.25 + var(--em-on)*.45);}' +
      '.em-holo-wrap[data-finish="etched"]{--glow-h:190;--holo-edge:rgb(27 27 30);--holo-ink:rgb(237 237 238);--holo-base:repeating-radial-gradient(circle at 50% 34%,rgb(255 255 255/.055) 0 1.2px,transparent 1.6px 7px),rgb(18 18 20);--holo-face-sh:inset 0 0 0 1px rgb(255 255 255/.08);--holo-win:radial-gradient(70% 60% at 50% 35%,rgb(29 29 33),rgb(15 15 17));--holo-win-sh:inset 0 0 0 1px rgb(255 255 255/.09);--rim-base:rgb(255 255 255/.05);--rim-light:rgb(255 255 255/.55);--hbtn-p-fg:rgb(18 18 20);}' +
      '.em-holo-wrap[data-finish="etched"] .em-holo-shadow{background:rgba(0,0,0,.58);}' +
      '.em-holo-wrap[data-finish="etched"] .em-holo-foil{background-image:linear-gradient(115deg,rgb(255 95 126),rgb(255 184 107) 10%,rgb(244 255 107) 20%,rgb(107 255 181) 30%,rgb(95 210 255) 40%,rgb(139 123 255) 50%,rgb(255 95 126) 60%,rgb(255 184 107) 70%,rgb(244 255 107) 80%,rgb(107 255 181) 90%,rgb(95 210 255) 100%);background-size:300% 300%;background-position:var(--lx) var(--ly);opacity:calc(.28 + var(--em-on)*.72);-webkit-mask-image:repeating-radial-gradient(circle at 50% 34%,#000 0 1.4px,transparent 1.8px 7px),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.5) 22%,transparent 48%);mask-image:repeating-radial-gradient(circle at 50% 34%,#000 0 1.4px,transparent 1.8px 7px),radial-gradient(at var(--lx) var(--ly),#000,rgb(0 0 0/.5) 22%,transparent 48%);-webkit-mask-composite:source-in;mask-composite:intersect;}' +
      '.em-holo-wrap[data-finish="etched"] .em-holo-glare{background:radial-gradient(at var(--lx) var(--ly),rgb(255 255 255/.5),transparent 52%);mix-blend-mode:overlay;opacity:calc(.2 + var(--em-on)*.4);}' +
      '@media (prefers-reduced-motion:reduce){.em-holo-foil,.em-holo-foil2,.em-holo-glare{opacity:.3;}}' +
      '.em-board{display:flex;gap:12px;align-items:flex-start;padding-bottom:8px;}' +
      '.em-book{position:relative;perspective:1100px;perspective-origin:30% 50%;transform-style:preserve-3d;display:flex;flex-direction:column;}' +
      '.em-book:hover,.em-book:focus-within,.em-book:active{z-index:2;}' +
      '.em-book-cover{position:relative;flex:1 1 auto;display:flex;flex-direction:column;cursor:pointer;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);padding:14px;gap:10px;transition:border-color .15s ease-out,background .15s ease-out,transform 420ms cubic-bezier(0.3,1.2,0.5,1);}' +
      '.em-book-cover:hover{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1);}' +
      '.em-book-layer{transform-origin:0 50%;backface-visibility:hidden;transform:translateZ(var(--em-z,0px)) rotateY(0deg);transition:transform 420ms cubic-bezier(0.3,1.2,0.5,1);transition-delay:var(--em-d-rest,0ms);}' +
      '.em-book:hover .em-book-layer,.em-book:focus-within .em-book-layer,.em-book:active .em-book-layer{transform:translateZ(var(--em-z,0px)) rotateY(var(--em-angle,0deg));transition-delay:var(--em-d-open,0ms);}' +
      '.em-book-back{position:absolute;inset:6px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);pointer-events:none;}' +
      '.em-book-page{position:absolute;inset-block:8px;inset-inline-start:4px;inset-inline-end:8px;border-radius:4px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);overflow:hidden;pointer-events:none;}' +
      '.em-book-pcontent{padding:12px 14px 12px 18px;}' +
      '.em-book-phead{height:9px;width:52%;border-radius:3px;background:var(--dsw-alias-label-secondary);opacity:.65;margin-bottom:14px;}' +
      '.em-book-pline{height:6px;border-radius:3px;background:var(--dsw-alias-border-l2);opacity:.55;margin-bottom:9px;}' +
      '.em-book-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.28),rgba(0,0,0,.06) 55%,transparent 85%);opacity:0;transition:opacity 420ms ease;transition-delay:var(--em-d-rest,0ms);}' +
      '.em-book:hover .em-book-shade,.em-book:focus-within .em-book-shade,.em-book:active .em-book-shade{opacity:var(--em-shade-open,0);transition-delay:var(--em-d-open,0ms);}' +
      '.em-book-shadow{position:absolute;border-radius:12px;background:#23272e;pointer-events:none;transform-origin:50% 0;transition:opacity 420ms ease,transform 420ms cubic-bezier(0.3,1.2,0.5,1);}' +
      '.em-book-sh-rc{inset-inline:4px;top:4px;bottom:0;filter:blur(4px);opacity:.09;transform:translateY(2px);}' +
      '.em-book-sh-ra{inset:0;filter:blur(14px);opacity:.05;transform:translateY(6px);}' +
      '.em-book-sh-oc{inset-inline:4px;top:4px;bottom:0;filter:blur(12px);opacity:0;transform:translateY(14px) scaleX(1.03);}' +
      '.em-book-sh-oa{inset:0;filter:blur(32px);opacity:0;transform:translateY(18px) scaleX(1.03);}' +
      '.em-book:hover .em-book-sh-rc,.em-book:focus-within .em-book-sh-rc,.em-book:active .em-book-sh-rc,.em-book:hover .em-book-sh-ra,.em-book:focus-within .em-book-sh-ra,.em-book:active .em-book-sh-ra{opacity:0;}' +
      '.em-book:hover .em-book-sh-oc,.em-book:focus-within .em-book-sh-oc,.em-book:active .em-book-sh-oc{opacity:.1;}' +
      '.em-book:hover .em-book-sh-oa,.em-book:focus-within .em-book-sh-oa,.em-book:active .em-book-sh-oa{opacity:.05;}' +
      '@media (prefers-reduced-motion:reduce){.em-book:hover .em-book-layer,.em-book:focus-within .em-book-layer,.em-book:active .em-book-layer{transform:translateZ(var(--em-z,0px)) rotateY(0deg) translateY(-2px);}.em-book:hover .em-book-shade,.em-book:focus-within .em-book-shade,.em-book:active .em-book-shade{opacity:0;}}' +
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
      '.em-select,.em-input,.em-textarea{width:100%;box-sizing:border-box;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;color:var(--dsw-alias-label-primary);padding:6px 9px;font-size:13px;outline:none;transition:border-color .15s ease-out;}' +
      '.em-select:focus-visible,.em-input:focus-visible,.em-textarea:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 25%,transparent);}' +
      '.em-textarea{resize:vertical;min-height:52px;font-family:inherit;}' +
      '.em-input.mono,.em-textarea.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;}' +
      '.em-overlay{position:fixed;inset:0;background:rgba(0,0,0,.42);display:flex;align-items:flex-start;justify-content:center;padding:min(10vh,72px) 16px 24px;box-sizing:border-box;z-index:9999;}' +
      '.em-dialog{width:min(620px,100%);max-height:calc(100vh - min(10vh,72px) - 24px);display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.35);}' +
      '.em-dialog.wide{width:min(900px,100%);}' +
      '.em-dialog-head{flex:none;display:flex;align-items:center;gap:8px;padding:12px 16px;border-block-end:1px solid var(--dsw-alias-border-l1);font-weight:600;font-size:14px;}' +
      '.em-dialog-head .em-icon-btn{margin-inline-start:auto;}' +
      '.em-dialog-body{flex:1 1 auto;min-height:0;overflow:auto;scrollbar-gutter:stable;overflow-anchor:auto;padding:16px;display:flex;flex-direction:column;gap:16px;}' +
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
      '.em-preview-box{min-height:48px;max-height:112px;overflow:auto;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);scrollbar-gutter:stable;}' +
      '.em-chip{font-size:12px;padding:3px 9px;border-radius:999px;border:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);cursor:pointer;}' +
      '.em-chip.on{background:var(--dsw-alias-brand-primary);color:#fff;}' +
      '.em-inline{display:flex;gap:6px;align-items:center;}' +
      '.em-notices{position:fixed;inset-block-end:16px;inset-inline-end:16px;z-index:9500;display:flex;flex-direction:column;gap:8px;max-width:min(420px,calc(100vw - 32px));}' +
      '.em-notice{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border-radius:10px;background:var(--dsw-alias-bg-overlay);box-shadow:0 8px 24px rgba(0,0,0,.22);border:1px solid var(--dsw-alias-border-l2);font-size:12px;line-height:1.45;color:var(--dsw-alias-label-primary);}' +
      '.em-notice.warn{color:var(--dsw-alias-state-warn-primary);}' +
      '.em-notice .em-icon-btn{margin-inline-start:auto;flex:none;padding:2px;min-width:22px;min-height:22px;}' +
      '.em-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);padding:9px 16px;border-radius:10px;font-size:12.5px;z-index:10000;box-shadow:0 8px 24px rgba(0,0,0,.3);max-width:80vw;}' +
      '.em-toast.error{color:var(--dsw-alias-state-error-primary);}' +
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
      '.em-scroll::-webkit-scrollbar,.em-dialog-body::-webkit-scrollbar,.em-preview-box::-webkit-scrollbar{width:8px;height:8px;}' +
      '.em-scroll::-webkit-scrollbar-thumb,.em-dialog-body::-webkit-scrollbar-thumb,.em-preview-box::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:8px;}' +
      '.em-toolbar-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}' +
      '.em-toolbar-head{display:flex;flex-direction:column;gap:2px;min-width:0;margin-inline-end:auto;}' +
      '.em-toolbar-row .em-search{flex:1 1 200px;min-width:160px;}' +
      '.em-toolbar-row2{justify-content:space-between;gap:8px;min-height:30px;}' +
      '.em-toolbar-end{display:flex;align-items:center;gap:6px;margin-inline-start:auto;flex:none;}' +
      '.em-toolbar-more{position:relative;display:inline-flex;}' +
      '.em-overflow-menu{position:absolute;top:calc(100% + 6px);inset-inline-end:0;z-index:9000;min-width:184px;display:flex;flex-direction:column;padding:4px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.28);}' +
      '.em-overflow-item{display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;color:var(--dsw-alias-label-primary);font-size:12.5px;text-align:start;padding:8px 10px;border-radius:6px;cursor:pointer;white-space:nowrap;}' +
      '.em-overflow-item:hover{background:var(--dsw-alias-bg-layer-2);}' +
      '.em-overflow-item svg,.em-overflow-item span{pointer-events:none;}' +
      '.em-overflow-sep{height:1px;background:var(--dsw-alias-border-l1);margin:4px 6px;}' +
      '@container (max-width:480px){.em-fields{grid-template-columns:1fr;}.em-summary-grid{grid-template-columns:repeat(2,minmax(0,1fr));}.em-backup-row{grid-template-columns:minmax(0,1fr) auto;}.em-backup-ts{grid-column:1;text-align:start;}.em-flat-row{grid-template-columns:10px minmax(0,1fr) auto 26px 26px;}.em-flat-row .em-flat-val,.em-flat-row .em-flat-purpose{grid-column:2 / -1;}}' +
      '@container (max-width:640px){.em-var-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 28px 28px;}.em-var-grid-edit{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 28px 28px;}.em-var-colhead,.em-sgview-head{display:none;}.em-sgview-row{grid-template-columns:8px minmax(0,1fr) auto 28px 28px;}}' +
      '@media (max-width:480px){.em-notices{inset-inline:12px;max-width:none;}}' +
      '@media (prefers-reduced-motion:reduce){.em-spin,.em-skel{animation:none !important;}.em-reveal,.em-slot-warn,.em-track-fill,.em-btn,.em-icon-btn,.em-seg-btn,.em-cb-box,.em-val-copyicon,.em-pcard,.em-select,.em-input,.em-textarea{transition:none !important;}}';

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
      var dialogState = useState(null);
      var dialog = dialogState[0];
      var setDialog = dialogState[1];
      var menuState = useState(null);
      var openMenu = menuState[0];
      var setOpenMenu = menuState[1];
      var ovState = useState(false);
      var openOverflow = ovState[0];
      var setOpenOverflow = ovState[1];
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
      var revState = useState({});
      var revealedVars = revState[0];
      var setRevealedVars = revState[1];
      var holoState = useState(true);
      var holoMode = holoState[0];
      var setHoloMode = holoState[1];
      var hfState2 = useState(loadHoloFinish);
      var holoFinish = hfState2[0];
      var setHoloFinishState = hfState2[1];

      function setHoloFinish(id) {
        setHoloFinishState(id);
        try {
          if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(HOLO_FINISH_KEY, id);
        } catch (ignored) {
          /* ignore */
        }
      }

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
      function showToast(msg, isError) {
        setToast({ msg: msg, error: !!isError });
        setTimeout(function () {
          setToast(function (cur) {
            return cur && cur.msg === msg ? null : cur;
          });
        }, 2600);
      }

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
                return !nextItems.some(function (it) {
                  return it.name === n;
                });
              });
              setChanges({ added: added, updated: updated, removed: removed });
            }
            var snap = {};
            nextItems.forEach(function (it) {
              snap[it.name] = it;
            });
            prevItemsRef.current = snap;
            setData({
              items: nextItems,
              meta: res.meta || { groups: [], tags: [], entries: {} },
              unsupported: res.unsupported === true,
              degraded: res.degraded === true,
            });
            setLoading(false);
          })
          .catch(function (e) {
            if (seq !== loadSeqRef.current) return;
            if (prevItemsRef.current) showToast(tt('error.load', { msg: String((e && e.message) || e) }), true);
            else setError(String((e && e.message) || e));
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
            setDebouncedQuery(query);
          }, 180);
          return function () {
            clearTimeout(t);
          };
        },
        [query],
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
            var valLc = String(it.value == null ? '' : it.value).toLowerCase();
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

      function toggleSelect(name) {
        setSelected(function (cur) {
          var next = Object.assign({}, cur);
          if (next[name]) delete next[name];
          else next[name] = true;
          return next;
        });
      }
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
          showToast(tt('toast.showFirst'), true);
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
        for (var i = 0; i < items.length; i++) {
          if (String(items[i].name).toUpperCase() === up) return items[i];
        }
        return null;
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
      function openProfileDetail(p) {
        setSelectedProfileId(p.id);
        setProfileDraft(profileToDraft(p));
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
          showToast(tt('toast.saveFailed', { msg: tt('profiles.name') }), true);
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
            showToast(tt('toast.saveFailed', { msg: vn }), true);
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
        saveProfiles(nextProfiles, tt('toast.saved')).then(function (ok) {
          if (!ok) return;
          setDialog(null);
          if (onSaved) onSaved(profile);
          if (toWrite.length) {
            sequentialSetVars(toWrite).then(function (r) {
              if (r.done) showToast(tt('profiles.injected', { count: r.done }));
              if (r.failed) showToast(tt('toast.writeFailed', { msg: r.failed + '' }), true);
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
          showToast(tt('profiles.missing', { count: (p.vars || []).length }), true);
          return;
        }
        sequentialSetVars(pairs).then(function (r) {
          if (r.done) showToast(tt('profiles.injected', { count: r.done }));
          if (r.failed) showToast(tt('toast.writeFailed', { msg: r.failed + '' }), true);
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
          showToast(tt('profiles.missing', { count: vars.length }), true);
          return;
        }
        sequentialSetVars(pairs).then(function (r) {
          if (r.done) showToast(tt('profiles.injected', { count: r.done }));
          if (r.failed) showToast(tt('toast.writeFailed', { msg: r.failed + '' }), true);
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
          showToast(tt('quickadd.empty'), true);
          return;
        }
        var pairs = parsed.rows.map(function (r) {
          return { name: r.name, value: r.value, scope: 'user' };
        });
        sequentialSetVars(pairs).then(function (r) {
          var finish = function () {
            setDialog(null);
            if (r.done) showToast(tt('quickadd.done', { count: r.done }));
            if (parsed.invalid) showToast(tt('quickadd.invalid', { count: parsed.invalid }), true);
            if (r.failed) showToast(tt('toast.writeFailed', { msg: r.failed + '' }), true);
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

      /* 真正执行值写入（确认框点“确认写入”后调用）。 */
      function commitValueSave() {
        if (!dialog || dialog.type !== 'valueConfirm') return;
        var c = dialog;
        callApi('setVar', { name: c.name, value: c.value, scope: c.scope })
          .then(function (res) {
            if (res && res.ok) {
              setDialog(null);
              showToast(tt('toast.written'));
              load();
            } else showToast(tt('toast.writeFailed', { msg: (res && res.message) || '' }), true);
          })
          .catch(function (e) {
            showToast(tt('toast.writeFailed', { msg: String((e && e.message) || e) }), true);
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
                showToast(tt('toast.written'));
                load();
              } else showToast(tt('toast.writeFailed', { msg: (res && res.message) || '' }), true);
            })
            .catch(function (e) {
              showToast(tt('toast.writeFailed', { msg: String((e && e.message) || e) }), true);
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
        var item = dialog.item;
        callApi('unsetVar', { name: item.name, scope: pickScope(item), confirmProtected: item.protected === true })
          .then(function (res) {
            if (res && res.ok) {
              setDialog(null);
              showToast(tt('toast.deleted'));
              load();
            } else showToast(tt('toast.writeFailed', { msg: (res && res.message) || '' }), true);
          })
          .catch(function (e) {
            showToast(tt('toast.writeFailed', { msg: String((e && e.message) || e) }), true);
          });
      }

      /* 打码替身：非空值统一显示圆点。 */
      function maskValue(v) {
        return v === '' || v == null ? '∅' : '••••••';
      }

      /* “旧值”预览块：默认打码，可点“显示/隐藏”切换明文。 */
      function renderMaskedValue(label, value, reveal, onToggle) {
        return h(
          'div',
          { className: 'em-field' },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            h('span', null, label),
            h(
              'button',
              {
                className: 'em-btn icon',
                type: 'button',
                title: reveal ? tt('edit.mask') : tt('edit.reveal'),
                'aria-label': reveal ? tt('edit.mask') : tt('edit.reveal'),
                onClick: onToggle,
              },
              Icon(reveal ? 'eyeOff' : 'eye', 13),
            ),
          ),
          h(
            'div',
            { className: 'em-input mono', style: { whiteSpace: 'pre-wrap', wordBreak: 'break-all' } },
            reveal ? valueTextOf(value) : maskValue(value),
          ),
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
            showToast(tt('toast.saveFailed', { msg: 'invalid file' }), true);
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
        callApi('importApply', { payload: dialog.payload, mergeMode: dialog.mergeMode, writeValues: dialog.writeValues })
          .then(function (res) {
            if (res && res.ok) {
              var s = res.summary || {};
              showToast(
                tt('toast.imported', { entries: s.entries || 0, missing: (s.missing || []).length, written: (s.written || []).length }),
              );
              setDialog(null);
              load();
            } else {
              showToast(tt('toast.saveFailed', { msg: (res && res.message) || '' }), true);
            }
          })
          .catch(function (e) {
            showToast(tt('toast.saveFailed', { msg: String((e && e.message) || e) }), true);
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
        return h(
          'div',
          { className: 'em-profiles-wrap', 'aria-busy': 'true', 'aria-label': tt('loading') },
          h(
            'div',
            { className: 'em-pgrid' },
            [0, 1, 2].map(function (idx) {
              return h(
                'div',
                { key: 'sk:' + idx, className: 'em-pcard', style: { cursor: 'default' } },
                h(
                  'div',
                  { className: 'em-pcard-top' },
                  h('span', { className: 'em-skel', style: { height: '16px', width: '55%' } }),
                  h('span', { className: 'em-skel', style: { height: '12px', width: '64px', marginInlineStart: 'auto' } }),
                ),
                h(
                  'div',
                  { className: 'em-pcard-body' },
                  h('div', { className: 'em-skel', style: { height: '18px', width: '70%' } }),
                  h('div', { className: 'em-skel', style: { height: '32px', width: '100%' } }),
                ),
                h('div', { className: 'em-pcard-meta' }, h('span', { className: 'em-skel', style: { height: '16px', width: '48%' } })),
                h(
                  'div',
                  { className: 'em-pcard-foot' },
                  h('span', { className: 'em-skel', style: { height: '28px', width: '88px', marginInlineEnd: 'auto' } }),
                  h('span', { className: 'em-skel', style: { height: '28px', width: '28px' } }),
                  h('span', { className: 'em-skel', style: { height: '28px', width: '28px' } }),
                ),
              );
            }),
          ),
        );
      }

      function renderVarsList() {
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
                  className: 'em-btn',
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
                { className: 'em-vars-list' },
                displayed.map(function (it) {
                  var e = entryOf(it.name);
                  var tagNames = ((e && e.tags) || []).map(function (tid) {
                    return tagNameById[tid] || tid;
                  });
                  return h(VarRowView, {
                    key: it.name,
                    item: it,
                    showValues: isVarRevealed(it.name),
                    onRevealToggle: toggleVarReveal,
                    selected: selected[it.name] === true,
                    onToggle: toggleSelect,
                    onCopy: copyOne,
                    tagNames: tagNames,
                    note: (e && e.note) || '',
                    changedAdded: !!(changes && changes.added && changes.added[it.name]),
                    changedUpdated: !!(changes && changes.updated && changes.updated[it.name]),
                    menuOpen: openMenu === it.name,
                    onMenuToggle: function (nm) {
                      setOpenMenu(function (cur) {
                        return cur === nm ? null : nm;
                      });
                    },
                    onMeta: function (target) {
                      setOpenMenu(null);
                      openMetaEditor(target);
                    },
                    onValue: function (target) {
                      setOpenMenu(null);
                      openValueEditor(target);
                    },
                  });
                }),
              )
            : h('div', { className: 'em-empty' }, h('b', null, tt('empty.title')), tt('empty.body')),
        );
      }

      function renderBody() {
        // 已有数据时刷新不清空列表；仅首次加载（items 为空）显示与卡片等高的骨架占位，避免加载完跳动。
        if (loading && items.length === 0) return renderLoadingSkeleton();
        if (error)
          return h(
            'div',
            { className: 'em-empty' },
            h('b', null, tt('error.load', { msg: error })),
            h(
              'button',
              {
                className: 'em-btn',
                onClick: function () {
                  load(true);
                },
              },
              tt('toolbar.refresh'),
            ),
          );
        if (viewKind === 'vars') return renderVarsList();
        if (viewKind === 'profiles') return renderProfiles();
        return h('div', { className: 'em-empty' }, tt('profiles.empty'));
      }

      var subtitle =
        viewKind === 'vars'
          ? tt('panel.subtitle', {
              count: items.length,
              groups: (meta.groups || []).length,
              tags: (meta.tags || []).length,
              profiles: (meta.profiles || []).length,
            })
          : tt('panel.profileSubtitle', {
              profiles: (meta.profiles || []).length,
            });

      var changeKey =
        changes && Object.keys(changes.added).length + Object.keys(changes.updated).length + changes.removed.length > 0
          ? Object.keys(changes.added).length + ':' + Object.keys(changes.updated).length + ':' + changes.removed.length
          : null;
      var activeNotices = [];
      if (data && data.unsupported && !dismissedNotices.unsupported) {
        activeNotices.push({ id: 'unsupported', text: tt('unsupported'), warn: true });
      }
      if (data && data.degraded && !dismissedNotices.degraded) {
        activeNotices.push({ id: 'degraded', text: tt('degraded'), warn: true });
      }
      if (changeKey && dismissedNotices.change !== changeKey) {
        activeNotices.push({
          id: 'change',
          key: changeKey,
          text: tt('change.banner', {
            added: Object.keys(changes.added).length,
            updated: Object.keys(changes.updated).length,
            removed: changes.removed.length,
          }),
          warn: false,
        });
      }

      return h(
        'div',
        { className: 'em-root' },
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
            h(
              'div',
              { className: 'em-seg', role: 'group', 'aria-label': tt('profiles.title') },
              h(
                'button',
                {
                  type: 'button',
                  className: 'em-seg-btn' + (viewKind === 'profiles' && !flatView ? ' on' : ''),
                  'aria-pressed': viewKind === 'profiles' && !flatView ? 'true' : 'false',
                  onClick: function () {
                    setViewKind('profiles');
                    setFlatView(false);
                  },
                },
                tt('profiles.board'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'em-seg-btn' + (viewKind === 'profiles' && flatView ? ' on' : ''),
                  'aria-pressed': viewKind === 'profiles' && flatView ? 'true' : 'false',
                  onClick: function () {
                    setViewKind('profiles');
                    setFlatView(true);
                  },
                },
                tt('profiles.flat'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'em-seg-btn' + (viewKind === 'vars' ? ' on' : ''),
                  'aria-pressed': viewKind === 'vars' ? 'true' : 'false',
                  onClick: function () {
                    setSelectedProfileId(null);
                    setViewKind('vars');
                  },
                },
                tt('view.vars'),
              ),
            ),
            h(
              'div',
              { className: 'em-toolbar-end' },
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
                openOverflow
                  ? h(
                      'div',
                      { className: 'em-overflow-menu', role: 'menu' },
                      h(
                        'button',
                        {
                          className: 'em-overflow-item',
                          role: 'menuitem',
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
                          onClick: function () {
                            setOpenOverflow(false);
                            setDialog({ type: 'backups', items: null });
                            callApi('listBackups').then(function (r) {
                              setDialog({ type: 'backups', items: (r && r.items) || [] });
                            });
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
          'div',
          { className: 'em-scroll', ref: scrollRef, style: scrollH ? { height: scrollH + 'px', maxHeight: scrollH + 'px' } : null },
          renderBody(),
        ),
        activeNotices.length
          ? h(
              'div',
              { className: 'em-notices', role: 'status', 'aria-live': 'polite' },
              activeNotices.map(function (n) {
                return h(
                  'div',
                  { key: n.id, className: 'em-notice' + (n.warn ? ' warn' : '') },
                  h('span', null, n.text),
                  h(
                    'button',
                    {
                      className: 'em-icon-btn',
                      type: 'button',
                      title: tt('common.close'),
                      'aria-label': tt('common.close'),
                      onClick: function () {
                        setDismissedNotices(function (cur) {
                          var patch = {};
                          patch[n.id] = n.key || true;
                          return Object.assign({}, cur, patch);
                        });
                      },
                    },
                    Icon('close', 13),
                  ),
                );
              }),
            )
          : null,
        dialog ? safeDialog() : null,
        toast ? h('div', { className: 'em-toast' + (toast.error ? ' error' : '') }, toast.msg) : null,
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
          showToast(tt('toast.saveFailed', { msg: tt('gt.name') }), true);
          return;
        }
        var next = JSON.parse(JSON.stringify(meta));
        var arr = kind === 'group' ? (next.groups = next.groups || []) : (next.tags = next.tags || []);
        var dup = arr.some(function (x) {
          return x.id !== d.id && (x.name || '').trim() === name;
        });
        if (dup) {
          showToast(tt('toast.saveFailed', { msg: name }), true);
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
        var body = [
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
        ];
        if (!list.length) body.push(h('div', { className: 'em-empty' }, kind === 'group' ? tt('groups.empty') : tt('tags.empty')));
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
                h('span', { className: 'em-hint' }, '  ' + f.count + ' 项'),
              ),
              h(
                'span',
                { className: 'em-inline' },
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
                      if (
                        window.confirm(
                          kind === 'group' ? tt('gt.deleteGroupConfirm', { name: f.name }) : tt('gt.deleteTagConfirm', { name: f.name }),
                        )
                      )
                        deleteGroupTag(kind, f.id);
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
              className: 'em-input',
              value: d.name || '',
              autoFocus: true,
              onChange: function (e) {
                setDraft({ name: e.target.value });
              },
              onKeyDown: function (e) {
                if (e.key === 'Enter') saveGroupTag(kind, d);
              },
            }),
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
        var foot = [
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
        ];
        if (!d.isNew)
          foot.push(
            h(
              'button',
              {
                className: 'em-btn danger',
                onClick: function () {
                  if (
                    window.confirm(
                      kind === 'group' ? tt('gt.deleteGroupConfirm', { name: d.name }) : tt('gt.deleteTagConfirm', { name: d.name }),
                    )
                  )
                    deleteGroupTag(kind, d.id);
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
              className: 'em-btn primary',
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
        var cards = list.map(function (p) {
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
          var bookPages = [];
          for (var bn = 1; bn <= 4; bn++) {
            var bAng = 24 * Math.pow(0.7, bn);
            var bGap = 24 * Math.pow(0.7, bn - 1) - bAng;
            var bWidths = bn === 1 ? [92, 78, 85, 64, 80] : [88, 95, 70, 90, 76, 84];
            var bLines = bWidths.map(function (w, idx) {
              return h('div', { key: idx, className: 'em-book-pline', style: { width: w + '%' } });
            });
            if (bn === 1) bLines.unshift(h('div', { key: 'hd', className: 'em-book-phead' }));
            bookPages.push(
              h(
                'div',
                {
                  key: 'bp' + bn,
                  'aria-hidden': true,
                  className: 'em-book-page em-book-layer',
                  style: {
                    '--em-angle': -bAng + 'deg',
                    '--em-z': (5 - bn) * 0.6 + 'px',
                    '--em-d-open': 28 * bn + 'ms',
                    '--em-d-rest': 28 * (4 - bn) + 'ms',
                    '--em-shade-open': String(Math.min(1, bGap / 6) * Math.max(0, 1 - bGap / 30)),
                  },
                },
                h('div', { className: 'em-book-pcontent' }, bLines),
                h('div', { className: 'em-book-shade' }),
              ),
            );
          }
          var bookLayers = [
            h('div', { key: 'sh-rc', 'aria-hidden': true, className: 'em-book-shadow em-book-sh-rc' }),
            h('div', { key: 'sh-ra', 'aria-hidden': true, className: 'em-book-shadow em-book-sh-ra' }),
            h('div', { key: 'sh-oc', 'aria-hidden': true, className: 'em-book-shadow em-book-sh-oc' }),
            h('div', { key: 'sh-oa', 'aria-hidden': true, className: 'em-book-shadow em-book-sh-oa' }),
            h('div', { key: 'back', 'aria-hidden': true, className: 'em-book-back' }),
          ].concat(bookPages);
          return h(
            'div',
            { key: p.id, className: 'em-book' },
            bookLayers,
            h(
              'div',
              {
                className: 'em-book-cover em-book-layer',
                role: 'button',
                tabIndex: 0,
                'aria-label': p.name + ' · ' + tt('profiles.open'),
                title: tt('profiles.open'),
                style: { '--em-angle': '-24deg', '--em-z': '3px', '--em-d-open': '0ms', '--em-d-rest': '112ms' },
                onClick: function () {
                  openProfileDetail(p);
                },
                onKeyDown: function (e) {
                  if (e && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    openProfileDetail(p);
                  }
                },
              },
              h(
                'div',
                { className: 'em-pcard-top' },
                h('span', { className: 'em-pcard-name', title: p.name }, p.name),
                h(
                  'span',
                  { className: 'em-pcard-status' },
                  h(
                    'div',
                    { className: 'em-track', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
                    h('div', {
                      className: 'em-track-fill',
                      style: { width: pct + '%' },
                    }),
                  ),
                  h('span', { className: 'em-hint em-count' }, presentCount + '/' + totalVars),
                ),
              ),
              h(
                'div',
                { className: 'em-pcard-body' },
                h('div', { className: 'em-chips' }, renderCollapsedChips(tagLabels, 3, 'ptag:' + p.id)),
                h('div', { className: 'em-pcard-purpose', title: p.purpose || '' }, p.purpose || ''),
              ),
              h(
                'div',
                { className: 'em-pcard-meta' },
                h('div', { className: 'em-chips' }, renderCollapsedChips(subLabels, 2, 'psub:' + p.id)),
                h(
                  'span',
                  { className: 'em-hint em-num', style: { visibility: missing ? 'visible' : 'hidden' } },
                  missing ? tt('profiles.missing', { count: missing }) : '0',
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
              : h('div', { className: 'em-pgrid' }, cards)
            : h('div', { className: 'em-empty' }, tt('profiles.empty')),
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
              blocks,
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
          if (!grouped.order.length) return h('div', { className: 'em-empty' }, tt('profiles.empty'));
          if (holoMode) {
            return h(
              'div',
              { className: 'em-holo-board' },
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
                return h(HoloGroupCard, {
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
                });
              }),
            );
          }
          return h(
            'div',
            { className: 'em-pgrid' },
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
                      title: tt('profiles.inject'),
                      'aria-label': tt('profiles.inject'),
                      onClick: function (e) {
                        e.stopPropagation();
                        injectSubgroup(p, sg);
                      },
                    },
                    Icon('layers', 14),
                  ),
                  h(
                    'button',
                    {
                      className: 'em-btn icon',
                      type: 'button',
                      title: tt('profiles.moveSubgroup'),
                      'aria-label': tt('profiles.moveSubgroup'),
                      onClick: function (e) {
                        e.stopPropagation();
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
                    Icon('move', 14),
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
            h('span', { className: 'em-hint' }, tt('profiles.subgroup')),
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
                h('span', null, tt('profiles.curVal') + ':'),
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

        return h(
          'div',
          { className: 'em-pane em-cq' },
          h(
            'div',
            { className: 'em-detail-head' },
            h(
              'button',
              {
                className: 'em-btn back',
                type: 'button',
                onClick: function () {
                  setSelectedProfileId(null);
                },
              },
              '‹ ' + tt('profiles.back'),
            ),
            h(
              'div',
              { className: 'em-baseline', style: { flex: '1 1 auto' } },
              h('span', { className: 'em-card-name' }, d.name || p.name),
              h(
                'div',
                { className: 'em-track', role: 'progressbar', 'aria-valuenow': profilePct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
                h('div', { className: 'em-track-fill', style: { width: profilePct + '%' } }),
              ),
              h('span', { className: 'em-card-count em-count' }, presentCount + '/' + totalVarsCount),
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
            { className: 'em-detail-summary' },
            profileTags.length ? h('div', { className: 'em-chips' }, renderCollapsedChips(profileTags, 5, 'dtag:' + p.id)) : null,
            h('span', { className: 'em-detail-purpose', title: d.purpose || '' }, d.purpose || '—'),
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
                        className: 'em-btn' + (holoMode ? ' primary' : ''),
                        type: 'button',
                        'aria-pressed': holoMode ? 'true' : 'false',
                        onClick: function () {
                          setHoloMode(function (v) {
                            return !v;
                          });
                        },
                      },
                      Icon('layers', 13),
                      tt('profiles.holoView'),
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
            !flatView && holoMode
              ? h(
                  'div',
                  { className: 'em-holo-presets', role: 'group', 'aria-label': tt('holo.finish') },
                  h('span', { className: 'em-hint', style: { marginInlineEnd: '2px' } }, tt('holo.finish')),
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
                        },
                      },
                      h('span', { className: 'em-holo-swdot', style: { background: f.swatch }, 'aria-hidden': true }),
                      tt(f.labelKey),
                    );
                  }),
                )
              : null,
            flatView ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } }, varRows) : renderSubgroupBoardCards(),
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
                className: 'em-input',
                value: d.name,
                onChange: function (e) {
                  setDraft({ name: e.target.value });
                },
              }),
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
              h('option', { value: '' }, tt('quickadd.none')),
              profilesList().map(function (p) {
                return h('option', { key: p.id, value: p.id }, p.name);
              }),
            ),
          ),
          h(
            'div',
            { className: 'em-preview-box' },
            parsedNames.length
              ? h('div', { className: 'em-chips' }, renderCollapsedChips(parsedNames, 8, 'qa'))
              : h('span', { className: 'em-hint' }, '—'),
          ),
          h(
            'div',
            { className: 'em-slot-msg em-num' + (parsed.invalid ? '' : ' empty'), 'aria-live': 'polite' },
            parsed.invalid ? tt('quickadd.invalid', { count: parsed.invalid }) : '0',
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

        var topBar = h(
          'div',
          { className: 'em-inline', style: { flexWrap: 'wrap', gap: '8px' } },
          !dialog.isNew
            ? h(
                'div',
                { className: 'em-seg', role: 'group', 'aria-label': tt('profiles.editSubgroup') },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'em-seg-btn' + (isView ? ' on' : ''),
                    'aria-pressed': isView ? 'true' : 'false',
                    onClick: function () {
                      updateDialog({ mode: 'view' });
                    },
                  },
                  tt('profiles.modeView'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'em-seg-btn' + (!isView ? ' on' : ''),
                    'aria-pressed': !isView ? 'true' : 'false',
                    onClick: function () {
                      updateDialog({ mode: 'edit' });
                    },
                  },
                  tt('profiles.modeEdit'),
                ),
              )
            : null,
          !isView
            ? h('input', {
                className: 'em-input',
                style: { width: '160px', flex: '0 1 180px' },
                value: sgName,
                placeholder: '未分组',
                'aria-label': tt('profiles.subgroup'),
                onChange: function (e) {
                  updateDialog({ name: e.target.value });
                },
              })
            : null,
          !isView
            ? h(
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
                  'button',
                  {
                    className: 'em-btn icon',
                    type: 'button',
                    title: tt('profiles.copyAgent'),
                    'aria-label': tt('profiles.copyAgent'),
                    onClick: function () {
                      copySubgroup(p, origKey);
                    },
                  },
                  Icon('copy', 14),
                )
              : null,
            p
              ? h(
                  'button',
                  {
                    className: 'em-btn icon',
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
                )
              : null,
            p
              ? h(
                  'button',
                  {
                    className: 'em-btn icon',
                    type: 'button',
                    title: tt('profiles.inject'),
                    'aria-label': tt('profiles.inject'),
                    onClick: function () {
                      injectSubgroup(p, origKey);
                    },
                  },
                  Icon('layers', 14),
                )
              : null,
          ),
        );

        var body;
        if (isView) {
          var viewHead = h(
            'div',
            { className: 'em-sgview-head' },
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
              { key: v.name || i, className: 'em-sgview-row' },
              h('span', { className: 'em-dot ' + (it ? 'ok' : 'miss') }),
              h('span', { className: 'em-sg-name', title: v.name || '' }, v.name || '—'),
              h('span', { className: 'em-tagplain' }, v.required ? tt('profiles.required') : tt('profiles.optional')),
              h(
                'span',
                {
                  className: 'em-hint',
                  style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
                  title: v.purpose || '',
                },
                v.purpose || '—',
              ),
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
          body = [topBar, h('div', null, viewHead, viewRows)];
          return overlay(
            tt('profiles.viewSubgroup') + (origKey ? ' · ' + origKey : ''),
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
          );
        }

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
        body = [
          topBar,
          h(
            'div',
            null,
            colHead,
            rows.map(function (v, i) {
              var it = v.name ? findItem(v.name) : null;
              var rev = isVarRevealed(v.name || '__sgd_' + i);
              var curText = !it ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value);
              return h(
                'div',
                { key: i, className: 'em-var-wrap' },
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
                  { className: 'em-var-cur' },
                  h('span', { className: 'em-dot ' + (it ? 'ok' : 'miss') }),
                  h('span', null, tt('profiles.curVal') + ':'),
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
                  updateDialog({ vars: rows.concat([{ name: '', required: true, purpose: '', group: sgName, value: '' }]) });
                },
              },
              Icon('plus', 13),
              tt('profiles.addVar'),
            ),
            h('span', { className: 'em-hint' }, tt('profiles.valueHint')),
          ),
        ];
        return overlay(
          (dialog.isNew ? tt('profiles.newSubgroup') : tt('profiles.editSubgroup')) + (origKey ? ' · ' + origKey : ''),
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
            { className: 'em-detail-summary' },
            h('span', { className: 'em-card-name' }, (src ? src.name + ' / ' : '') + (origKey || tt('group.ungrouped'))),
            h('span', { className: 'em-card-count em-count' }, tt('card.count', { count: srcVars.length })),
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
            : h('div', { className: 'em-warnbox' }, h('span', null, tt('profiles.moveNoTarget'))),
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
        var body = [
          h(
            'div',
            { className: 'em-inline', style: { flexWrap: 'wrap', gap: '8px' } },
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
                null,
                colItems.map(function (it) {
                  var rev = isVarRevealed(it.name);
                  return h(
                    'div',
                    {
                      key: it.name,
                      className: 'em-sgview-row',
                      style: { gridTemplateColumns: '8px minmax(140px,1.2fr) minmax(140px,1.6fr) 28px 28px' },
                    },
                    h('span', { className: 'em-dot ' + (it.missing ? 'miss' : 'ok') }),
                    h('span', { className: 'em-sg-name', title: it.name }, it.name),
                    h(
                      'button',
                      {
                        className: 'em-val-btn',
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
                      it.missing ? tt('profiles.absent') : rev ? valueTextOf(it.value) : maskValue(it.value),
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
            : h('div', { className: 'em-empty' }, tt('empty.title')),
        ];
        return overlay(
          col.name || tt('group.ungrouped'),
          body,
          [
            p
              ? h(
                  'button',
                  {
                    className: 'em-btn',
                    type: 'button',
                    style: { marginInlineEnd: 'auto' },
                    onClick: function () {
                      copySubgroup(p, sgKey);
                    },
                  },
                  Icon('copy', 13),
                  tt('profiles.copyAgent'),
                )
              : null,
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
          ],
          'wide',
        );
      }

      function renderDialog() {
        if (dialog.type === 'meta') return renderMetaDialog();
        if (dialog.type === 'value') return renderValueDialog();
        if (dialog.type === 'export') return renderExportDialog();
        if (dialog.type === 'importPick') return renderImportPick();
        if (dialog.type === 'import') return renderImportDialog();
        if (dialog.type === 'backups') return renderBackups();
        if (dialog.type === 'columnDetail') return renderColumnDetail();
        if (dialog.type === 'groupEdit' || dialog.type === 'tagEdit') return renderGroupTagEdit();
        if (dialog.type === 'manage') return renderManageDialog();
        if (dialog.type === 'copyConfirm') return renderCopyConfirmDialog();
        if (dialog.type === 'valueConfirm') return renderValueConfirm();
        if (dialog.type === 'deleteConfirm') return renderDeleteConfirm();
        if (dialog.type === 'profileEdit') return renderProfileEditor();
        if (dialog.type === 'profileInfo') return renderProfileInfoDialog();
        if (dialog.type === 'subgroupEdit') return renderSubgroupEditDialog();
        if (dialog.type === 'subgroupMove') return renderSubgroupMoveDialog();
        if (dialog.type === 'profileDeleteConfirm') return renderProfileDeleteConfirm();
        if (dialog.type === 'quickAdd') return renderQuickAdd();
        return null;
      }

      function safeDialog() {
        try {
          return renderDialog();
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
              h('div', { className: 'em-dialog-body' }, 'Dialog error: ' + String((error && error.message) || error)),
              h(
                'div',
                { className: 'em-dialog-foot' },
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
              ),
            ),
          );
        }
      }

      function overlay(title, body, foot, extraClass) {
        return h(
          'div',
          {
            className: 'em-overlay',
            role: 'presentation',
            onMouseDown: function (e) {
              if (e.target === e.currentTarget) setDialog(null);
            },
          },
          h(
            'div',
            {
              className: 'em-dialog' + (extraClass ? ' ' + extraClass : ''),
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': typeof title === 'string' ? title : undefined,
            },
            h(
              'div',
              { className: 'em-dialog-head' },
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
            ),
            h('div', { className: 'em-dialog-body em-cq' }, body),
            foot ? h('div', { className: 'em-dialog-foot' }, foot) : null,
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
              h('option', { value: '' }, tt('meta.noGroup')),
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
              tags.map(function (t) {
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
          !d.isNew && dialog.item && dialog.item.protected ? h('div', { className: 'em-warn' }, tt('edit.warnProtected')) : null,
        ];
        var foot = [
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
        ];
        if (!d.isNew)
          foot.push(
            h(
              'button',
              {
                className: 'em-btn danger',
                onClick: function () {
                  deleteVar(dialog.item);
                },
              },
              Icon('trash', 14),
              tt('edit.delete'),
            ),
          );
        foot.push(h('button', { className: 'em-btn primary', onClick: applyValueSave }, tt('edit.save')));
        return overlay(d.isNew ? tt('edit.title.new') : tt('edit.title.edit'), body, foot);
      }

      /* 覆盖已有变量的确认框：旧值 → 新值对比（旧值默认打码可展开），受保护变量红字告警，明示备份恢复。 */
      function renderValueConfirm() {
        var body = [
          h('div', { className: 'em-statline' }, h('span', { className: 'em-stat mono' }, dialog.name)),
          renderMaskedValue(tt('edit.oldValue'), dialog.oldValue, dialog.reveal, function () {
            setDialog(Object.assign({}, dialog, { reveal: !dialog.reveal }));
          }),
          h(
            'div',
            { className: 'em-field' },
            h('span', null, tt('edit.newValue')),
            h('div', { className: 'em-input mono', style: { whiteSpace: 'pre-wrap', wordBreak: 'break-all' } }, valueTextOf(dialog.value)),
          ),
          dialog.protected ? h('div', { className: 'em-warn' }, tt('edit.warnProtected')) : null,
          h('div', { className: 'em-warnbox' }, Icon('lock', 14), h('span', null, tt('edit.alreadyBacked'))),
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
        var body;
        if (list === null) {
          body = [
            h(
              'div',
              { 'aria-busy': 'true', 'aria-label': tt('loading') },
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
        } else if (!list.length) body = [h('div', { className: 'em-empty' }, tt('backups.empty'))];
        else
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
                        callApi('restoreBackup', { backupId: b.backupId }).then(function (r) {
                          if (r && r.ok) {
                            showToast(tt('toast.saved'));
                            setDialog(null);
                            load();
                          } else showToast(tt('toast.writeFailed', { msg: (r && r.message) || '' }), true);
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
