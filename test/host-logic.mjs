/**
 * Host 侧自测：验证合并规则、状态归一化、名称校验，以及真实注册表
 * 读取 → 写入 → 回读 → 删除 → 备份 的完整链路。
 *
 * 只写入一个明显的临时变量（ZZ_EM_SELFTEST_*），并在 finally 中删除。
 */
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { __test__ as t } from '../index.js';

let failures = 0;
function ok(name) {
  console.log('  ✓', name);
}
function fail(name, err) {
  failures += 1;
  console.error('  ✗', name, '->', err && (err.message || err));
}

/* 1) normalizeState */
try {
  assert.deepStrictEqual(t.normalizeState(null), { version: 1, groups: [], tags: [], entries: {}, profiles: [], updatedAt: null });
  const np = t.normalizeState({
    profiles: [
      {
        id: 'p1',
        name: '开发',
        tags: ['后端', '后端'],
        vars: [{ name: 'API_KEY', required: true, purpose: '密钥', group: 'OSS' }, { name: '1BAD' }, { name: 'api_key' }],
      },
      { name: '开发' },
    ],
  });
  assert.strictEqual(np.profiles.length, 1);
  assert.strictEqual(np.profiles[0].vars.length, 1);
  assert.deepStrictEqual(np.profiles[0].tags, ['后端']);
  assert.strictEqual(np.profiles[0].vars[0].group, 'OSS');
  const agentText = t.buildProfileAgentText(np.profiles[0], [
    { name: 'API_KEY', required: true, purpose: '密钥', group: 'OSS', present: true, sensitive: true },
  ]);
  assert.ok(agentText.includes('【配置单：开发】'));
  assert.ok(agentText.includes('子组「OSS」'));
  assert.ok(agentText.includes('API_KEY'));
  assert.ok(!agentText.includes('sk-'));
  const n = t.normalizeState({
    groups: [{ id: 'g1', name: 'A' }, { bad: 1 }],
    tags: [{ id: 't1' }],
    entries: { K: { tags: ['t1'], group: 'g1' } },
  });
  assert.strictEqual(n.groups.length, 1);
  assert.strictEqual(n.tags.length, 1);
  assert.deepStrictEqual(n.entries.K.tags, ['t1']);
  ok('normalizeState 过滤非法项并补齐字段（含 profiles）');
} catch (e) {
  fail('normalizeState', e);
}

/* 2) buildItems 合并优先级 */
try {
  const reg = {
    machine: { PATH: { value: 'machine-path', kind: 'ExpandString' }, ZZ_X: { value: 'vm', kind: 'String' } },
    user: { ZZ_X: { value: 'vu', kind: 'ExpandString' }, ZZ_Y: { value: 'uy', kind: 'String' } },
  };
  const items = t.buildItems(reg);
  const byName = {};
  items.forEach((i) => {
    byName[i.name.toUpperCase()] = i;
  });
  assert.deepStrictEqual(byName.ZZ_X.sources, ['machine', 'user']);
  assert.strictEqual(byName.ZZ_X.value, 'vu');
  assert.strictEqual(byName.ZZ_X.kind, 'ExpandString');
  assert.deepStrictEqual(byName.ZZ_Y.sources, ['user']);
  assert.ok(byName.PATH.sources.includes('process'), 'PATH 应包含 process 来源');
  assert.strictEqual(byName.PATH.value, 'machine-path', '注册表存在的键以注册表值为准，进程快照不覆盖');
  assert.strictEqual(byName.ZZ_X.sensitive, false);
  // 仅存在于 process.env、注册表没有的键：仍以进程值展示。
  assert.strictEqual(t.buildItems(reg).find((i) => i.name.toUpperCase() === 'TEMP').value, process.env.TEMP, '仅进程存在的键应取进程值');
  assert.strictEqual(
    t.buildItems({ user: { AGENT_X_API_KEY: { value: 'v', kind: 'String' } } }).find((i) => i.name === 'AGENT_X_API_KEY').sensitive,
    true,
  );
  ok('buildItems 多来源合并 / 值优先级 / 敏感标记');
} catch (e) {
  fail('buildItems', e);
}

/* 2b) macOS 配置文件 / env -0 / launchctl 解析 */
try {
  const text = [
    '# comment',
    'export FOO=bar',
    'export QUOTED="hello world"',
    "export SINGLE='single value'",
    'LOCAL_ONLY=1',
    'export WITH_COMMENT=value # trailing comment',
    'export HASH_IN_VALUE=a#b',
    'export EMPTY=',
    'not an assignment line',
  ].join('\n');
  assert.deepStrictEqual(t.parseEnvText(text), {
    FOO: 'bar',
    QUOTED: 'hello world',
    SINGLE: 'single value',
    LOCAL_ONLY: '1',
    WITH_COMMENT: 'value',
    HASH_IN_VALUE: 'a#b',
    EMPTY: '',
  });
  const nul = t.parseNulEnv('A=1\0B=x=y\0BAD\0C=');
  assert.deepStrictEqual(nul, { A: '1', B: 'x=y', C: '' });
  // 哨兵隔离：登录 shell 的欢迎语 / 插件输出不得污染第一条变量。
  const noisy = t.parseNulEnv('Welcome to zsh!\n__ENVHUB_ENV_BEGIN__\0HOME=/Users/x\0A=1');
  assert.deepStrictEqual(noisy, { HOME: '/Users/x', A: '1' });
  const launchctl = t.parseLaunchctlEnv(
    [
      'gui/501 = {',
      '\tenvironment = {',
      '\t\t"FOO" => "bar"',
      '\t\t"PATH" => "/opt/homebrew/bin:/usr/bin"',
      '\t\t"QUOTED" => "a\\"b"',
      '\t}',
      '}',
    ].join('\n'),
  );
  assert.deepStrictEqual(launchctl, { FOO: 'bar', PATH: '/opt/homebrew/bin:/usr/bin', QUOTED: 'a"b' });
  ok('parseEnvText / parseNulEnv / parseLaunchctlEnv');
} catch (e) {
  fail('macOS 解析', e);
}

/* 2c) macOS shellEnv 合并：新值优先、删除不残留、launchctl 补缺 */
try {
  const items = t.buildItems({
    user: { FOO: { value: 'old-config', kind: 'String' }, BAR: { value: 'b', kind: 'String' } },
    machine: { BAZ: { value: 'm', kind: 'String' } },
    shellEnv: { FOO: 'new-shell', PATH: '/opt/homebrew/bin:/usr/bin' },
    launchctl: { FOO: 'from-launchctl', LC: 'lc-value' },
    authoritative: true,
  });
  const byName = {};
  items.forEach((i) => {
    byName[i.name.toUpperCase()] = i;
  });
  assert.strictEqual(byName.FOO.value, 'new-shell', '同名时以登录 shell 实际值为准');
  assert.ok(byName.FOO.sources.includes('process'), 'shellEnv 应标记 process 来源');
  assert.ok(byName.FOO.sources.includes('user'), '静态配置同名键应补 user 来源');
  assert.ok(!byName.BAR, 'shell 未生效的静态键不应补回展示');
  assert.ok(!byName.BAZ, 'shell 未生效的 machine 静态键不应补回展示');
  assert.strictEqual(byName.LC.value, 'lc-value', 'launchctl 独有键应展示');
  assert.strictEqual(byName.PATH.value, '/opt/homebrew/bin:/usr/bin', 'PATH 应取登录 shell 实际值');
  assert.ok(!byName.TEMP, '有 shellEnv 时不得合并 DSH process.env 启动快照');
  const deleted = t.buildItems({ user: {}, machine: {}, shellEnv: { HOME: '/Users/x' }, authoritative: true });
  assert.ok(!deleted.some((i) => i.name.toUpperCase() === 'TEMP'), '从配置删除的变量不应因进程快照残留');
  ok('buildItems shellEnv 合并 / 删除 / launchctl 补缺');
} catch (e) {
  fail('buildItems shellEnv', e);
}

/* 2d) 权威存储优先：配置文件 / 注册表值覆盖 process 快照（Windows 与 macOS 统一口径） */
try {
  const auth = t.buildItems({ user: { PATH: { value: '/config/path', kind: 'String' } }, authoritative: true });
  const path = auth.find((i) => i.name.toUpperCase() === 'PATH');
  assert.strictEqual(path.value, '/config/path', 'authoritative 时 process 快照不得覆盖配置值');
  assert.ok(path.sources.includes('process'), 'PATH 仍应保留 process 来源标记');
  const legacy = t.buildItems({ user: { PATH: { value: '/config/path', kind: 'String' } } });
  assert.strictEqual(
    legacy.find((i) => i.name.toUpperCase() === 'PATH').value,
    '/config/path',
    'Windows 无 authoritative 时配置值同样优先',
  );
  ok('buildItems 权威存储优先（Windows / macOS 统一）');
} catch (e) {
  fail('buildItems authoritative', e);
}

/* 2d-1) macOS 降级（authoritative 且无 shellEnv）：仅进程残留的键不展示；Windows 仍展示进程专有键 */
try {
  const macDegraded = t.buildItems({ user: {}, machine: {}, shellEnv: null, authoritative: true, degraded: true });
  assert.ok(!macDegraded.some((i) => i.name.toUpperCase() === 'TEMP'), 'macOS 降级时已从配置删除的变量不应因进程快照残留出现');
  const win = t.buildItems({ user: {}, machine: {} });
  assert.ok(
    win.some((i) => i.name.toUpperCase() === 'TEMP'),
    'Windows 无 authoritative 时仅存在于 process.env 的键仍应展示',
  );
  ok('macOS 降级不残留 / Windows 保留进程专有键');
} catch (e) {
  fail('buildItems 降级残留', e);
}

/* 2d-2) 回归：编辑 process.env 里已存在变量后，buildItems 应显示注册表新值而非启动快照旧值 */
try {
  const name = 'TEMP';
  const reg = { user: { [name]: { value: 'EDITED-NEW-VALUE', kind: 'String' } }, machine: {} };
  const hit = t.buildItems(reg).find((i) => i.name.toUpperCase() === name.toUpperCase());
  assert.ok(hit, '应能读到该变量');
  assert.strictEqual(hit.value, 'EDITED-NEW-VALUE', '编辑注册表值后不应被 process.env 启动快照覆盖');
  assert.ok(hit.sources.includes('process'), '仍应保留 process 来源标记');
  ok('编辑值回归：process.env 快照不覆盖注册表新值');
} catch (e) {
  fail('编辑值回归', e);
}

/* 2e) darwin 静态读取链路（模拟 platform + 临时 HOME；zsh/launchctl 在 Windows 上会失败并降级） */
try {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'envhub-mac-'));
  await fs.writeFile(path.join(tmp, '.zshenv'), 'export ZZ_MAC_ZSHEnv=zshenv\n');
  await fs.writeFile(path.join(tmp, '.zshrc'), 'export ZZ_MAC_ZSH=zshrc\nexport ZZ_MAC_SHARED=from-zshrc\n');
  await fs.writeFile(path.join(tmp, '.profile'), 'export ZZ_MAC_PROFILE=profile\nexport ZZ_MAC_SHARED=from-profile\n');
  const prevHome = process.env.HOME;
  const prevShell = process.env.SHELL;
  const prevPlatform = process.platform;
  process.env.HOME = tmp;
  process.env.SHELL = '/bin/zsh';
  Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true });
  try {
    const reg = await t.readUnixEnv();
    assert.strictEqual(reg.user.ZZ_MAC_ZSHEnv && reg.user.ZZ_MAC_ZSHEnv.value, 'zshenv');
    assert.strictEqual(reg.user.ZZ_MAC_PROFILE && reg.user.ZZ_MAC_PROFILE.value, 'profile');
    assert.strictEqual(reg.user.ZZ_MAC_SHARED && reg.user.ZZ_MAC_SHARED.value, 'from-zshrc', '.zshrc 后读应覆盖 .profile');
    assert.ok(
      reg.shellEnv === null || (reg.shellEnv && typeof reg.shellEnv === 'object'),
      'shellEnv 应为 null（降级）或实际 shell 环境对象',
    );
    assert.strictEqual(reg.degraded, reg.shellEnv === null, 'shellEnv 缺失时应标记 degraded');
    assert.strictEqual(reg.authoritative, true);
  } finally {
    Object.defineProperty(process, 'platform', { value: prevPlatform, configurable: true });
    if (prevHome === undefined) delete process.env.HOME;
    else process.env.HOME = prevHome;
    if (prevShell === undefined) delete process.env.SHELL;
    else process.env.SHELL = prevShell;
    await fs.rm(tmp, { recursive: true, force: true });
  }
  ok('readUnixEnv darwin 静态读取链路');
} catch (e) {
  fail('readUnixEnv darwin', e);
}

/* 3) mergeMeta */
try {
  const base = t.normalizeState({
    groups: [{ id: 'g1', name: 'A', order: 0 }],
    tags: [{ id: 't1', name: 'T1' }],
    entries: { K: { group: 'g1', tags: ['t1'], note: '' } },
  });
  const incoming = {
    groups: [
      { id: 'g1', name: 'A2' },
      { id: 'g2', name: 'B' },
    ],
    tags: [{ id: 't2', name: 'T2' }],
    entries: { K: { tags: ['t2'], note: 'hello' }, L: { group: 'g2' } },
  };
  const merged = t.mergeMeta(base, incoming, 'merge');
  assert.strictEqual(merged.groups.length, 2);
  assert.strictEqual(merged.groups.find((g) => g.id === 'g1').name, 'A2');
  assert.deepStrictEqual(merged.entries.K.tags.sort(), ['t1', 't2']);
  assert.strictEqual(merged.entries.K.note, 'hello');
  assert.ok(merged.entries.L);
  const replaced = t.mergeMeta(base, incoming, 'replace');
  assert.strictEqual(replaced.entries.K.note, 'hello');
  assert.strictEqual(replaced.groups.length, 2);
  ok('mergeMeta 合并与替换两种模式');
} catch (e) {
  fail('mergeMeta', e);
}

/* 4) validateName */
try {
  assert.strictEqual(t.validateName('A_B1'), true);
  assert.strictEqual(t.validateName('_x9'), true);
  assert.strictEqual(t.validateName('1A'), false);
  assert.strictEqual(t.validateName('A-B'), false);
  assert.strictEqual(t.validateName('A B'), false);
  ok('validateName 规则');
} catch (e) {
  fail('validateName', e);
}

/* 4b) 敏感名 / 受保护名 词元匹配 */
try {
  assert.strictEqual(t.isSensitiveName('AGENT_X_API_KEY'), true, '含 KEY 词元应为敏感');
  assert.strictEqual(t.isSensitiveName('DB_PASSWORD'), true, '含 PASSWORD 应为敏感');
  assert.strictEqual(t.isSensitiveName('OPENAI_TOKEN'), true, '含 TOKEN 应为敏感');
  assert.strictEqual(t.isSensitiveName('AUTHOR'), false, 'AUTHOR 不应因 AUTH 误判');
  assert.strictEqual(t.isSensitiveName('AUTHORITY'), false, 'AUTHORITY 不应误判');
  assert.strictEqual(t.isSensitiveName('MONKEY'), false, 'MONKEY 不应因 KEY 子串误判');
  assert.strictEqual(t.isSensitiveName('HOME'), false, '普通变量不敏感');
  assert.strictEqual(t.isProtectedName('PATH'), true);
  assert.strictEqual(t.isProtectedName('JAVA_HOME'), true);
  assert.strictEqual(t.isProtectedName('SOME_HOME'), true, '*_HOME 规则');
  assert.strictEqual(t.isProtectedName('MY_CUSTOM_VAR'), false);
  ok('isSensitiveName / isProtectedName 词元规则');
} catch (e) {
  fail('sensitive/protected', e);
}

/* 5) 真实读取链路（Windows 注册表 / 非 Windows 配置文件 + 登录 shell） */
try {
  const reg = await t.readRegistry(true);
  assert.ok(reg.user && reg.machine, '应返回 user/machine');
  const total = Object.keys(reg.user).length + Object.keys(reg.machine).length;
  const shellCount = reg.shellEnv ? Object.keys(reg.shellEnv).length : 0;
  assert.ok(total > 0 || shellCount > 0, '应至少读到配置变量或登录 shell 环境');
  console.log(
    '    -> 读到 user=' + Object.keys(reg.user).length + ', machine=' + Object.keys(reg.machine).length + ', shellEnv=' + shellCount,
  );
  ok('readRegistry 真实读取');
} catch (e) {
  fail('readRegistry', e);
}

/* 6) 写入 → 回读 → 删除 → 备份链路（仅 Windows 注册表） */
const testName = 'ZZ_EM_SELFTEST_' + Date.now().toString(36).toUpperCase();
if (process.platform !== 'win32') {
  console.log('    -> 跳过写入链路（非 Windows 仅只读）');
} else {
  try {
    const setRes = await t.doSetVar({ name: testName, value: 'selftest-价值-42', scope: 'user' });
    assert.ok(setRes.ok, '写入应成功: ' + JSON.stringify(setRes));
    const after = await t.readRegistry(true);
    const hit = Object.entries(after.user).find(([k]) => k.toUpperCase() === testName);
    assert.ok(hit, '写入后应能读到该变量');
    assert.strictEqual(hit[1].value, 'selftest-价值-42');
    const backups = await t.listBackups();
    assert.ok(backups.ok && backups.items.some((b) => b.name === testName), '应存在该变量的备份');
    const delRes = await t.doUnsetVar({ name: testName, scope: 'user', confirmProtected: true });
    assert.ok(delRes.ok, '删除应成功: ' + JSON.stringify(delRes));
    const after2 = await t.readRegistry(true);
    assert.ok(!Object.entries(after2.user).some(([k]) => k.toUpperCase() === testName), '删除后不应再读到');
    ok('setVar → 回读 → listBackups → unsetVar 全链路');
  } catch (e) {
    fail('写链路', e);
    try {
      await t.doUnsetVar({ name: testName, scope: 'user', confirmProtected: true });
      console.log('    -> 已尝试清理残留测试变量');
    } catch (ignored) {
      /* ignore */
    }
  }
}

console.log(failures === 0 ? '\nALL PASS' : '\nFAILURES=' + failures);
process.exit(failures === 0 ? 0 : 1);
