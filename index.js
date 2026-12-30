/**
 * dsh-envhub — Host half.
 *
 * 真实环境变量（KV）由宿主机持有：进程内 process.env、Windows 用户级
 * (HKCU\Environment) 与系统级 (HKLM\...\Session Manager\Environment)。
 * 本插件的 Host 侧只做三件事：
 *   1) 只读汇总三来源（含注册表值类型，保留 REG_EXPAND_SZ 语义）；
 *   2) 承载插件自身的关系数据（分组 / 标签 / 备注 / 排序）到 profile 下的 JSON；
 *   3) 在用户明确操作下写回注册表（写前备份、写后广播刷新、失败给出明确原因）。
 *
 * 浏览器侧（client.js）负责全部 UI；两者通过一条同源路由 `/envhub/api`
 * 通信（沿用宿主既有约定：connection 信任栅栏、application/json、体积上限）。
 */

import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Plugin identity for loader rows. */
export const name = 'dsh-envhub';

/** 路由与信任栅栏只需要 webServer + connection（均为启动期常驻核心服务）；
 *  tools/systemPrompt 不放进 inject，通过 ctx.get 惰性获取，避免其就绪时机拖累插件激活。 */
export const inject = ['webServer', 'connection'];

const ROUTE = '/envhub/api';
const MAX_BODY_BYTES = 512 * 1024;

/* 变量名敏感标记：按分隔符切成词元做「精确词」匹配，另对足够长的关键词做子串匹配，
 * 避免 AUTH 误伤 AUTHOR/AUTHORITY、PWD 误伤任意含 PWD 的串。可用逗号分隔的
 * DSH_ENVHUB_SENSITIVE_WHITELIST 强制把某些变量名排除在敏感之外（仅影响默认显示策略，不影响读写）。 */
const SENSITIVE_WORDS = new Set([
  'KEY',
  'TOKEN',
  'SECRET',
  'PASSWORD',
  'PASSWD',
  'PWD',
  'CREDENTIAL',
  'CREDENTIALS',
  'PRIVATE',
  'AUTH',
  'COOKIE',
  'SESSION',
  'SALT',
  'PASSPHRASE',
  'BEARER',
]);
const SENSITIVE_SUBSTRINGS = [
  'PASSWORD',
  'PASSWD',
  'SECRET',
  'TOKEN',
  'CREDENTIAL',
  'APIKEY',
  'ACCESSKEY',
  'SECRETKEY',
  'PRIVATEKEY',
  'PASSPHRASE',
];
const SENSITIVE_WHITELIST = new Set(
  String(process.env.DSH_ENVHUB_SENSITIVE_WHITELIST || '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean),
);
function isSensitiveName(name) {
  const upper = String(name == null ? '' : name).toUpperCase();
  if (!upper) return false;
  if (SENSITIVE_WHITELIST.has(upper)) return false;
  if (SENSITIVE_SUBSTRINGS.some((s) => upper.includes(s))) return true;
  const tokens = upper.split(/[^A-Z0-9]+/).filter(Boolean);
  return tokens.some((t) => SENSITIVE_WORDS.has(t));
}

/* 删除这些变量会破坏系统或开发环境，需要前端高级确认。名称大写比较。 */
const PROTECTED = new Set([
  'PATH',
  'PATHEXT',
  'COMSPEC',
  'SYSTEMROOT',
  'SYSTEMDRIVE',
  'WINDIR',
  'TEMP',
  'TMP',
  'OS',
  'NUMBER_OF_PROCESSORS',
  'PROGRAMFILES',
  'PROGRAMFILES(X86)',
  'PROGRAMDATA',
  'PROGRAMW6432',
  'USERPROFILE',
  'APPDATA',
  'LOCALAPPDATA',
  'HOMEDRIVE',
  'HOMEPATH',
  'USERNAME',
  'USERDOMAIN',
  'COMPUTERNAME',
  'PSMODULEPATH',
  'NVM_HOME',
  'NVM_SYMLINK',
  'DOTNET_ROOT',
  'NODE_PATH',
  'JAVA_HOME',
  'MAVEN_HOME',
  'GRADLE_HOME',
  'GOPATH',
  'CARGO_HOME',
  'RUSTUP_HOME',
]);
const PROTECTED_PATTERNS = [/_HOME$/, /^PROGRAMFILES/, /^SYSTEM(ROOT|DRIVE)$/, /^WINDIR$/];
function isProtectedName(name) {
  const upper = String(name == null ? '' : name).toUpperCase();
  if (PROTECTED.has(upper)) return true;
  return PROTECTED_PATTERNS.some((re) => re.test(upper));
}

const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const MAX_BACKUPS = 200;

/* ------------------------------------------------------------------ */
/* 小工具                                                              */
/* ------------------------------------------------------------------ */

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      req.resume();
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size).toString('utf8');
}

function profileBase() {
  return process.env.DSH_PROFILE_DIR || path.join(os.homedir(), '.dsh');
}

function stateDir() {
  return path.join(profileBase(), 'dsh-envhub');
}

let migrated = false;
async function ensureMigrated() {
  if (migrated) return;
  migrated = true;
  try {
    const base = profileBase();
    const target = path.join(base, 'dsh-envhub');
    const legacy = path.join(base, 'env-manager');
    let hasTarget = false;
    let hasLegacy = false;
    try {
      await fs.stat(target);
      hasTarget = true;
    } catch (ignored) {
      /* absent */
    }
    try {
      await fs.stat(legacy);
      hasLegacy = true;
    } catch (ignored) {
      /* absent */
    }
    if (!hasTarget && hasLegacy) {
      await fs.rename(legacy, target);
      try {
        console.log('[dsh-envhub] migrated data directory: env-manager -> dsh-envhub');
      } catch (ignored) {
        /* ignore */
      }
    }
  } catch (ignored) {
    /* best effort */
  }
}

function stateFile() {
  return path.join(stateDir(), 'state.json');
}

function backupsDir() {
  return path.join(stateDir(), 'backups');
}

function emptyState() {
  return { version: 1, groups: [], tags: [], entries: {}, profiles: [], updatedAt: null };
}

function normalizeState(raw) {
  const out = emptyState();
  if (!raw || typeof raw !== 'object') return out;
  if (Array.isArray(raw.groups)) {
    out.groups = raw.groups
      .filter((g) => g && typeof g.id === 'string')
      .map((g) => ({
        id: String(g.id),
        name: typeof g.name === 'string' ? g.name : '',
        order: typeof g.order === 'number' ? g.order : 0,
        color: typeof g.color === 'string' ? g.color : null,
      }));
  }
  if (Array.isArray(raw.tags)) {
    out.tags = raw.tags
      .filter((t) => t && typeof t.id === 'string')
      .map((t) => ({
        id: String(t.id),
        name: typeof t.name === 'string' ? t.name : '',
        color: typeof t.color === 'string' ? t.color : null,
      }));
  }
  if (raw.entries && typeof raw.entries === 'object') {
    for (const [key, val] of Object.entries(raw.entries)) {
      if (!val || typeof val !== 'object') continue;
      out.entries[key] = {
        group: typeof val.group === 'string' ? val.group : null,
        tags: Array.isArray(val.tags) ? val.tags.map(String) : [],
        note: typeof val.note === 'string' ? val.note : '',
        pinned: val.pinned === true,
        order: typeof val.order === 'number' ? val.order : 0,
      };
    }
  }
  if (Array.isArray(raw.profiles)) {
    const seenProfileNames = new Set();
    raw.profiles.forEach((p, pi) => {
      if (!p || typeof p !== 'object') return;
      const name = typeof p.name === 'string' ? p.name.trim() : '';
      if (!name) return;
      const nameKey = name.toUpperCase();
      if (seenProfileNames.has(nameKey)) return;
      seenProfileNames.add(nameKey);
      const vars = [];
      const seenVars = new Set();
      if (Array.isArray(p.vars)) {
        for (const v of p.vars) {
          if (!v || typeof v.name !== 'string') continue;
          const vn = v.name.trim();
          if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(vn)) continue;
          const vk = vn.toUpperCase();
          if (seenVars.has(vk)) continue;
          seenVars.add(vk);
          vars.push({
            name: vn,
            required: v.required === true,
            purpose: typeof v.purpose === 'string' ? v.purpose : '',
            group: typeof v.group === 'string' ? v.group.trim().slice(0, 40) : '',
          });
        }
      }
      const tags = [];
      const seenTags = new Set();
      if (Array.isArray(p.tags)) {
        for (const t of p.tags) {
          const ts = String(t == null ? '' : t).trim();
          if (!ts || seenTags.has(ts)) continue;
          seenTags.add(ts);
          tags.push(ts);
        }
      }
      out.profiles.push({
        id: typeof p.id === 'string' && p.id ? p.id : 'p' + String(pi + 1),
        name,
        tags,
        purpose: typeof p.purpose === 'string' ? p.purpose : '',
        prompt: typeof p.prompt === 'string' ? p.prompt : '',
        vars,
        updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : null,
      });
    });
  }
  if (raw.uiPrefs && typeof raw.uiPrefs === 'object') {
    const up = raw.uiPrefs;
    const theme = up.profileCoverTheme === 'glass' ? 'glass' : up.profileCoverTheme === 'book' ? 'book' : undefined;
    const defCover = typeof up.glassDefaultCover === 'string' && up.glassDefaultCover ? up.glassDefaultCover.slice(0, 32) : undefined;
    let presets;
    if (up.glassProfilePresets && typeof up.glassProfilePresets === 'object') {
      presets = {};
      for (const [k, v] of Object.entries(up.glassProfilePresets)) {
        if (k && typeof v === 'string' && v.length <= 32) presets[String(k)] = v;
      }
    }
    if (theme !== undefined || defCover !== undefined || presets !== undefined) {
      out.uiPrefs = {};
      if (theme !== undefined) out.uiPrefs.profileCoverTheme = theme;
      if (defCover !== undefined) out.uiPrefs.glassDefaultCover = defCover;
      if (presets !== undefined) out.uiPrefs.glassProfilePresets = presets;
    }
  }
  out.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
  return out;
}

let stateCache = { mtimeMs: null, value: null };
async function readState() {
  try {
    const st = await fs.stat(stateFile());
    if (stateCache.value && stateCache.mtimeMs === st.mtimeMs) return stateCache.value;
    const text = await fs.readFile(stateFile(), 'utf8');
    const value = normalizeState(JSON.parse(text));
    stateCache = { mtimeMs: st.mtimeMs, value };
    return value;
  } catch (error) {
    if (error && error.code !== 'ENOENT') {
      try {
        await fs.rename(stateFile(), stateFile() + '.corrupt-' + Date.now());
      } catch (ignored) {
        /* 保坏文件失败不阻塞 */
      }
    }
    stateCache = { mtimeMs: null, value: null };
    return emptyState();
  }
}

/* 串行化写操作，避免并发覆盖。 */
let writeChain = Promise.resolve();
function serialized(fn) {
  const next = writeChain.then(fn, fn);
  // 吞掉尾部异常，避免链条中毒；调用方仍拿到自己的 Promise。
  writeChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function writeJsonAtomic(file, obj) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp-' + process.pid + '-' + Date.now();
  await fs.writeFile(tmp, JSON.stringify(obj, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

async function saveState(state) {
  return serialized(async () => {
    const next = { ...state, version: 1, updatedAt: new Date().toISOString() };
    await writeJsonAtomic(stateFile(), next);
    try {
      const st = await fs.stat(stateFile());
      stateCache = { mtimeMs: st.mtimeMs, value: next };
    } catch (ignored) {
      stateCache = { mtimeMs: null, value: null };
    }
    return next;
  });
}

/* ------------------------------------------------------------------ */
/* PowerShell 桥：读取 / 写入 Windows 注册表                             */
/* ------------------------------------------------------------------ */

const READ_SCRIPT = `
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
try { $OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
function Read-EnvKey([string]$sub) {
  $res = @{}
  try {
    $rk = if ($sub -eq 'Machine') {
      [Microsoft.Win32.Registry]::LocalMachine.OpenSubKey('SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment')
    } else {
      [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment')
    }
    if ($rk) {
      foreach ($n in $rk.GetValueNames()) {
        if ([string]::IsNullOrEmpty($n)) { continue }
        try {
          $kind = [string]$rk.GetValueKind($n)
          $value = $rk.GetValue($n, $null, [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
          $res[$n] = @{ value = [string]$value; kind = $kind }
        } catch { }
      }
      $rk.Close()
    }
  } catch { }
  return $res
}
$out = @{ user = (Read-EnvKey 'User'); machine = (Read-EnvKey 'Machine') }
[Console]::Out.Write(($out | ConvertTo-Json -Compress -Depth 6))
`;

const WRITE_SCRIPT = `
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
try { $OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
function Broadcast-Change() {
  try {
    $sig = '[DllImport("user32.dll", SetLastError=true, CharSet=CharSet.Auto)] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, UIntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);'
    $t = Add-Type -MemberDefinition $sig -Name 'EnvMgrSMT' -Namespace 'EnvMgr' -PassThru
    $r = [UIntPtr]::Zero
    [void]$t::SendMessageTimeout([IntPtr]0xffff, 0x1A, [UIntPtr]::Zero, 'Environment', 2, 5000, [ref]$r)
    return $null
  } catch { return 'broadcast-failed' }
}
try {
  $p = $env:EM_PAYLOAD | ConvertFrom-Json
  $machine = ($p.scope -eq 'machine')
  $root = if ($machine) { [Microsoft.Win32.Registry]::LocalMachine } else { [Microsoft.Win32.Registry]::CurrentUser }
  $sub = if ($machine) { 'SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment' } else { 'Environment' }
  $rk = $root.OpenSubKey($sub, $true)
  if (-not $rk) { throw 'registry key unavailable' }
  if ($p.op -eq 'remove') {
    $rk.DeleteValue([string]$p.name, $false)
  } else {
    $kind = if ($p.kind -eq 'ExpandString') { [Microsoft.Win32.RegistryValueKind]::ExpandString } else { [Microsoft.Win32.RegistryValueKind]::String }
    $rk.SetValue([string]$p.name, [string]$p.value, $kind)
  }
  $rk.Close()
  $warn = Broadcast-Change
  [Console]::Out.Write((@{ ok = $true; warning = $warn } | ConvertTo-Json -Compress))
} catch {
  $msg = $_.Exception.Message
  $code = if ($msg -match 'UnauthorizedAccess|Access to the path|denied|拒绝|提升') { 'access-denied' } else { 'write-failed' }
  [Console]::Out.Write((@{ ok = $false; code = $code; message = $msg } | ConvertTo-Json -Compress))
}
`;

/* 批量写入：一次 PowerShell 进程处理多条 SetValue，最后只广播一次 WM_SETTINGCHANGE。 */
const BATCH_WRITE_SCRIPT = `
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
try { $OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
function Broadcast-Change() {
  try {
    $sig = '[DllImport("user32.dll", SetLastError=true, CharSet=CharSet.Auto)] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, UIntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);'
    $t = Add-Type -MemberDefinition $sig -Name 'EnvMgrSMTOps' -Namespace 'EnvMgr' -PassThru
    $r = [UIntPtr]::Zero
    [void]$t::SendMessageTimeout([IntPtr]0xffff, 0x1A, [UIntPtr]::Zero, 'Environment', 2, 5000, [ref]$r)
    return $null
  } catch { return 'broadcast-failed' }
}
try {
  $p = $env:EM_PAYLOAD | ConvertFrom-Json
  $results = @()
  $anyOk = $false
  foreach ($w in @($p.writes)) {
    try {
      $machine = ($w.scope -eq 'machine')
      $root = if ($machine) { [Microsoft.Win32.Registry]::LocalMachine } else { [Microsoft.Win32.Registry]::CurrentUser }
      $sub = if ($machine) { 'SYSTEM\\\\CurrentControlSet\\\\Control\\\\Session Manager\\\\Environment' } else { 'Environment' }
      $rk = $root.OpenSubKey($sub, $true)
      if (-not $rk) { throw 'registry key unavailable' }
      $kind = if ($w.kind -eq 'ExpandString') { [Microsoft.Win32.RegistryValueKind]::ExpandString } else { [Microsoft.Win32.RegistryValueKind]::String }
      $rk.SetValue([string]$w.name, [string]$w.value, $kind)
      $rk.Close()
      $anyOk = $true
      $results += @{ name = [string]$w.name; ok = $true }
    } catch {
      $msg = $_.Exception.Message
      $code = if ($msg -match 'UnauthorizedAccess|Access to the path|denied|拒绝|提升') { 'access-denied' } else { 'write-failed' }
      $results += @{ name = [string]$w.name; ok = $false; code = $code; message = $msg }
    }
  }
  $warn = $null
  if ($anyOk) { $warn = Broadcast-Change }
  [Console]::Out.Write((@{ ok = $true; results = @($results); warning = $warn } | ConvertTo-Json -Compress -Depth 6))
} catch {
  [Console]::Out.Write((@{ ok = $false; code = 'batch-failed'; message = $_.Exception.Message } | ConvertTo-Json -Compress))
}
`;

/* 记住上一次成功使用的 shell，避免在无 pwsh 的机器上每次都先 ENOENT 重试一次。 */
let preferredShell = null;
function pickShell() {
  const base = process.platform === 'win32' ? ['pwsh.exe', 'powershell.exe'] : [];
  if (preferredShell && base.indexOf(preferredShell) !== -1) {
    return [preferredShell, ...base.filter((s) => s !== preferredShell)];
  }
  return base;
}

function runPs(script, payload) {
  return new Promise((resolve) => {
    const candidates = pickShell();
    if (candidates.length === 0) {
      resolve({ ok: false, code: 'unsupported-platform', message: 'environment variable registry access requires Windows' });
      return;
    }
    const env = { ...process.env, EM_PAYLOAD: JSON.stringify(payload || {}) };
    let index = 0;
    const attempt = () => {
      if (index >= candidates.length) {
        resolve({ ok: false, code: 'shell-unavailable', message: 'neither pwsh nor powershell is available' });
        return;
      }
      const shell = candidates[index++];
      let done = false;
      const child = execFile(
        shell,
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
        { env, timeout: 8000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
        (error, stdout, stderr) => {
          if (done) return;
          done = true;
          if (error && error.code === 'ENOENT') {
            attempt();
            return;
          }
          preferredShell = shell;
          const text = String(stdout || '').trim();
          const start = text.indexOf('{');
          const end = text.lastIndexOf('}');
          if (start >= 0 && end > start) {
            try {
              resolve(JSON.parse(text.slice(start, end + 1)));
              return;
            } catch (ignored) {
              /* 落到下面 */
            }
          }
          resolve({
            ok: false,
            code: 'parse-failed',
            message: (error && error.message) || String(stderr || '').slice(0, 400) || 'empty shell output',
          });
        },
      );
      child.on('error', () => {
        if (done) return;
        done = true;
        attempt();
      });
    };
    attempt();
  });
}

let readCache = { at: 0, value: null };
let buildCache = { registry: null, items: null };
const REGISTRY_TTL = 10000;

/* 非 Windows 只读读取。
 *
 * macOS 默认 zsh：用户通常把 export 写在 ~/.zshenv / ~/.zprofile / ~/.zshrc，
 * 只解析 ~/.profile 会完全读不到；且 process.env 是 DSH 启动快照，不能反映
 * 启动之后的增删改。这里的口径是：
 *   1) 静态解析 shell / 系统配置文件，得到「配置里定义了什么」；
 *   2) macOS 额外执行一次干净登录 shell（env -i + zsh -ilc 'env -0'），
 *      得到「配置实际生效后的环境」——用于反映删除与动态展开值；
 *   3) macOS 额外读取 launchctl gui/<uid> 的 environment（GUI 会话变量）。
 * 写操作仍仅支持 Windows，unsupported 标记保留。
 */
const MAC_MACHINE_ENV_FILES = ['/etc/environment', '/etc/zshenv', '/etc/zprofile', '/etc/zshrc', '/etc/profile'];
// zsh 配置放在 bash 配置之后解析：降级时 zsh 值优先（macOS 默认 shell）。
const MAC_USER_ENV_FILES = ['.profile', '.bash_profile', '.bashrc', '.zshenv', '.zprofile', '.zshrc'];
const LINUX_MACHINE_ENV_FILES = ['/etc/environment', '/etc/profile'];
const LINUX_USER_ENV_FILES = ['.profile', '.bash_profile', '.bashrc'];

function runCommand(file, args, options) {
  return new Promise((resolve) => {
    const child = execFile(file, args, options, (error, stdout, stderr) => {
      resolve({ error, stdout: String(stdout || ''), stderr: String(stderr || '') });
    });
    // execFile 默认 stdin 是打开的 pipe；登录 shell 里的 read / 交互提示会一直等到超时。
    try {
      if (child.stdin) child.stdin.end();
    } catch (ignored) {
      /* ignore */
    }
  });
}

async function readTextFile(file) {
  try {
    return await fs.readFile(file, 'utf8');
  } catch (ignored) {
    /* 文件不存在或无权限，忽略 */
    return '';
  }
}

async function listShellProfileFiles(dir) {
  try {
    const names = (await fs.readdir(dir)).filter((n) => n.endsWith('.sh')).sort();
    return names.map((n) => path.join(dir, n));
  } catch (ignored) {
    return [];
  }
}

async function listDirFiles(dir) {
  try {
    return (await fs.readdir(dir))
      .filter((n) => !n.startsWith('.'))
      .sort()
      .map((n) => path.join(dir, n));
  } catch (ignored) {
    return [];
  }
}

/* 去掉未加引号的 ` # 注释`（引号内的 # 保留）。 */
function stripInlineComment(raw) {
  let quote = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote) {
      if (ch === '\\' && quote === '"') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(raw[i - 1]))) return raw.slice(0, i).trimEnd();
  }
  return raw;
}

/* 静态解析 shell 配置文件中的 `export KEY=value` / `KEY=value`。 */
function parseEnvText(text) {
  const out = {};
  for (const line of String(text || '').split(/\r?\n/)) {
    if (!line || /^\s*#/.test(line)) continue;
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m) continue;
    let value = stripInlineComment(m[2]).trim();
    if (value.length >= 2) {
      const quoted = (value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"));
      if (quoted) value = value.slice(1, -1);
    }
    out[m[1]] = value;
  }
  return out;
}

/* 解析 `env -0` 的 NUL 分隔输出。
 * 登录 shell 可能先输出欢迎语 / 插件提示，所以命令会在 env 输出前打一个哨兵；
 * 只解析最后一个哨兵之后的内容，避免 stdout 噪音污染第一条变量。 */
const ENV_BEGIN_MARKER = '__ENVHUB_ENV_BEGIN__';
function parseNulEnv(text) {
  const source = String(text || '');
  const markerAt = source.lastIndexOf(ENV_BEGIN_MARKER);
  const body = markerAt >= 0 ? source.slice(markerAt + ENV_BEGIN_MARKER.length) : source;
  const out = {};
  for (const entry of body.split('\0')) {
    const eq = entry.indexOf('=');
    if (eq <= 0) continue;
    const name = entry.slice(0, eq);
    if (!NAME_RE.test(name)) continue;
    out[name] = entry.slice(eq + 1);
  }
  return out;
}

/* 解析 `launchctl print gui/<uid>` 输出中的 environment 块。 */
function parseLaunchctlEnv(text) {
  const out = {};
  const source = String(text || '');
  const start = source.indexOf('environment = {');
  if (start < 0) return out;
  for (const line of source.slice(start).split('\n').slice(1)) {
    if (/^\s*}\s*$/.test(line)) break;
    const m = /^\s*"((?:[^"\\]|\\.)*)"\s*=>\s*"(.*)"\s*$/.exec(line);
    if (!m) continue;
    out[m[1]] = m[2].replace(/\\(["\\])/g, '$1');
  }
  return out;
}

function shellCandidates(userShell, envShell, preferZsh) {
  const list = [];
  const add = (p) => {
    if (typeof p === 'string' && p.startsWith('/') && list.indexOf(p) === -1) list.push(p);
  };
  // 用户记录里的登录 shell 最可靠；SHELL 可能被启动 DSH 的脚本 / IDE 改成 bash。
  add(userShell);
  if (preferZsh) add('/bin/zsh');
  add(envShell);
  add('/bin/zsh');
  add('/bin/bash');
  return list;
}

/* macOS 登录 shell 的初始 PATH：/etc/paths + /etc/paths.d/*，尽量贴近真实终端。 */
async function macBasePath() {
  const parts = [];
  const addFile = async (file) => {
    for (const line of String(await readTextFile(file)).split(/\r?\n/)) {
      const p = line.trim();
      if (!p || p.startsWith('#')) continue;
      if (parts.indexOf(p) === -1) parts.push(p);
    }
  };
  await addFile('/etc/paths');
  for (const file of await listDirFiles('/etc/paths.d')) await addFile(file);
  return parts.length > 0 ? parts.join(':') : '/usr/bin:/bin:/usr/sbin:/sbin';
}

/* macOS：用干净环境跑一次登录 shell，拿到「配置文件实际生效后」的环境。
 * 干净环境（不继承 process.env）是关键——否则 DSH 启动快照里的旧变量 / 已删除
 * 变量会随着子 shell 继承回来，刷新永远看不到删除。失败则返回 null 走静态降级。 */
async function readLoginShellEnv() {
  if (process.platform !== 'darwin') return null;
  const home = process.env.HOME || os.homedir();
  let username = '';
  let userShell = '';
  try {
    const info = os.userInfo();
    username = info.username;
    userShell = info.shell;
  } catch (ignored) {
    /* ignore */
  }
  const baseEnv = {
    HOME: home,
    USER: username,
    LOGNAME: username,
    SHELL: '',
    TERM: 'xterm-256color',
    PATH: await macBasePath(),
    LANG: process.env.LANG || 'en_US.UTF-8',
    TMPDIR: os.tmpdir(),
  };
  // 哨兵用于把 `.zshrc` 的欢迎语 / 插件输出与 env -0 数据隔开；
  // command + 绝对路径避免 alias / function 覆盖 env。
  const cmd = "command printf '\\0" + ENV_BEGIN_MARKER + "\\0'; command /usr/bin/env -0";
  for (const shell of shellCandidates(userShell, process.env.SHELL, true)) {
    baseEnv.SHELL = shell;
    const res = await runCommand(shell, ['-ilc', cmd], {
      timeout: 4000,
      maxBuffer: 4 * 1024 * 1024,
      cwd: home,
      env: baseEnv,
      windowsHide: true,
    });
    const parsed = parseNulEnv(res.stdout || '');
    if (Object.keys(parsed).length > 0) return parsed;
    if (res.error) {
      // 只有「shell 不存在」才换下一个候选；超时/配置报错直接降级，避免连续等 4s。
      if (res.error.code === 'ENOENT') continue;
      break;
    }
    if (!res.stdout) continue;
  }
  return null;
}

async function readLaunchctlEnv() {
  if (process.platform !== 'darwin' || typeof process.getuid !== 'function') return null;
  const res = await runCommand('/bin/launchctl', ['print', 'gui/' + process.getuid()], {
    timeout: 3000,
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
  if (res.error || !res.stdout) return null;
  const parsed = parseLaunchctlEnv(res.stdout);
  return Object.keys(parsed).length > 0 ? parsed : null;
}

/* 静态配置写入 bucket 时保持与注册表读取一致的 `{ value, kind }` 形状。 */
function mergeEnvText(bucket, text) {
  for (const [name, value] of Object.entries(parseEnvText(text))) {
    bucket[name] = { value, kind: 'String' };
  }
}

let unixReadInflight = null;

/* 并发刷新（用户连点）共享同一次 shell/文件读取，避免同时 spawn 多个 zsh。 */
async function readUnixEnv() {
  if (unixReadInflight) return unixReadInflight;
  unixReadInflight = readUnixEnvInner();
  try {
    return await unixReadInflight;
  } finally {
    unixReadInflight = null;
  }
}

async function readUnixEnvInner() {
  const isMac = process.platform === 'darwin';
  const user = {};
  const machine = {};
  const home = process.env.HOME || os.homedir();

  const machineFiles = isMac ? MAC_MACHINE_ENV_FILES : LINUX_MACHINE_ENV_FILES;
  const userFiles = home ? (isMac ? MAC_USER_ENV_FILES : LINUX_USER_ENV_FILES).map((name) => path.join(home, name)) : [];
  const [machineTexts, profileFiles, userTexts] = await Promise.all([
    Promise.all(machineFiles.map((file) => readTextFile(file))),
    listShellProfileFiles('/etc/profile.d'),
    Promise.all(userFiles.map((file) => readTextFile(file))),
  ]);
  for (const text of machineTexts) mergeEnvText(machine, text);
  const profileTexts = await Promise.all(profileFiles.map((file) => readTextFile(file)));
  for (const text of profileTexts) mergeEnvText(machine, text);
  for (const text of userTexts) mergeEnvText(user, text);

  let shellEnv = null;
  let launchctl = null;
  if (isMac) {
    [shellEnv, launchctl] = await Promise.all([readLoginShellEnv(), readLaunchctlEnv()]);
  }
  return { user, machine, shellEnv, launchctl, unsupported: true, authoritative: isMac, degraded: isMac && !shellEnv };
}

async function readRegistry(force) {
  if (!force && readCache.value && Date.now() - readCache.at < REGISTRY_TTL) {
    return readCache.value;
  }
  if (process.platform !== 'win32') {
    const unix = await readUnixEnv();
    readCache = { at: Date.now(), value: unix };
    buildCache = { registry: null, items: null };
    return unix;
  }
  const res = await runPs(READ_SCRIPT, {});
  if (res && res.user && res.machine) {
    readCache = { at: Date.now(), value: res };
    buildCache = { registry: null, items: null };
    return res;
  }
  if (res && res.code === 'unsupported-platform') {
    return { user: {}, machine: {}, unsupported: true };
  }
  throw new Error((res && res.message) || 'failed to read registry environment');
}

function invalidateRegistryCache() {
  readCache = { at: 0, value: null };
  buildCache = { registry: null, items: null };
}

/* 写成功后增量更新缓存，避免下一次 list 再整轮 spawn PowerShell。 */
function applyRegistryCacheSet(scope, name, value, kind) {
  if (!readCache.value) return;
  const bucket = scope === 'machine' ? readCache.value.machine : readCache.value.user;
  if (!bucket) return;
  for (const k of Object.keys(bucket)) {
    if (k.toUpperCase() === String(name).toUpperCase()) delete bucket[k];
  }
  bucket[name] = { value, kind };
  readCache.at = Date.now();
  buildCache = { registry: null, items: null };
}

function applyRegistryCacheRemove(scope, name) {
  if (!readCache.value) return;
  const bucket = scope === 'machine' ? readCache.value.machine : readCache.value.user;
  if (!bucket) return;
  for (const k of Object.keys(bucket)) {
    if (k.toUpperCase() === String(name).toUpperCase()) delete bucket[k];
  }
  readCache.at = Date.now();
  buildCache = { registry: null, items: null };
}

/* ------------------------------------------------------------------ */
/* 备份                                                                */
/* ------------------------------------------------------------------ */

function sanitize(name) {
  return String(name)
    .replace(/[^A-Za-z0-9_.-]/g, '_')
    .slice(0, 80);
}

async function backupEntry(name, scope, existed, value, kind, op, origin, skipPrune) {
  await fs.mkdir(backupsDir(), { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const backupId = ts + '-' + scope + '-' + sanitize(name);
  const file = path.join(backupsDir(), backupId + '.json');
  const payload = {
    backupId,
    name,
    scope,
    existed,
    value: value ?? null,
    kind: kind || null,
    op: op || null,
    origin: origin || null,
    ts: new Date().toISOString(),
  };
  await fs.writeFile(file, JSON.stringify(payload, null, 2), 'utf8');
  if (!skipPrune) await pruneBackups();
  return backupId;
}

async function pruneBackups() {
  try {
    const files = (await fs.readdir(backupsDir())).filter((f) => f.endsWith('.json'));
    if (files.length <= MAX_BACKUPS) return;
    files.sort();
    const remove = files.slice(0, files.length - MAX_BACKUPS);
    for (const f of remove) {
      try {
        await fs.unlink(path.join(backupsDir(), f));
      } catch (ignored) {
        /* ignore */
      }
    }
  } catch (ignored) {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* 环境变量清单                                                         */
/* ------------------------------------------------------------------ */

function buildItems(registry) {
  if (registry && registry === buildCache.registry && buildCache.items) return buildCache.items;
  const reg = registry || {};
  const byKey = new Map();
  const shellEnv = reg.shellEnv && typeof reg.shellEnv === 'object' ? reg.shellEnv : null;
  const launchctl = reg.launchctl && typeof reg.launchctl === 'object' ? reg.launchctl : null;
  // authoritative：配置文件 / 配置为准（macOS 降级路径为 true）。此时仅存在于
  // process.env 的键视为「已删除残留」，不新建、不展示（与 macOS 登录 shell 成功路径一致）。
  const authoritative = reg.authoritative === true;

  const ensure = (name) => {
    const key = name.toUpperCase();
    let item = byKey.get(key);
    if (!item) {
      item = { name, value: '', kind: null, sources: [] };
      byKey.set(key, item);
    }
    return item;
  };
  const addSource = (item, source) => {
    if (!item.sources.includes(source)) item.sources.push(source);
  };
  const applyValue = (item, value, kind) => {
    item.value = value == null ? '' : String(value);
    if (kind) item.kind = kind;
  };

  const add = (name, source, value, kind) => {
    if (!name) return;
    const item = ensure(name);
    addSource(item, source);
    // 值优先级（权威存储优先，进程快照只作补充）：
    //   - 注册表 / 配置里存在的键以它为准（面板编辑的就是这个存储值）；
    //   - process.env 是 DSH 启动快照，仅当注册表 / 配置里完全没有该键时用来补值。
    // 旧逻辑让 process 无条件覆盖，导致编辑注册表值后刷新仍显示启动旧值（Windows），
    // 以及 macOS 登录 shell 降级时从配置删除的变量被快照残留加回。
    if (source === 'process') {
      const fromConfig = item.sources.includes('user') || item.sources.includes('machine');
      if (!fromConfig) applyValue(item, value, 'Process');
    } else if (source === 'user' && !item.sources.includes('process')) {
      applyValue(item, value, kind || item.kind);
    } else if (source === 'machine' && item.sources.length === 1) {
      applyValue(item, value, kind || item.kind);
    }
  };

  if (shellEnv) {
    // macOS / 有干净登录 shell 环境：以它作为「进程（当前登录环境）」来源，
    // 不再合并 DSH 的 process.env 启动快照，否则已从配置删除的变量会一直残留。
    for (const [name, value] of Object.entries(shellEnv)) {
      const item = ensure(name);
      addSource(item, 'process');
      applyValue(item, value, 'Process');
    }
    // launchctl 只补 shellEnv 里没有的键；同名时以 shellEnv（配置文件实际值）为准。
    for (const [name, value] of Object.entries(launchctl || {})) {
      const item = ensure(name);
      if (!item.sources.includes('process')) applyValue(item, value, 'String');
      addSource(item, 'user');
    }
    // 静态配置只给「登录 shell 实际环境里已存在」的键补来源；
    // 不存在于 shellEnv 的静态键视为未生效（可能已被 unset），不补回展示，
    // 否则从配置删除 / unset 的变量会通过静态解析重新出现。
    for (const name of Object.keys(reg.machine || {})) {
      const item = byKey.get(name.toUpperCase());
      if (item) addSource(item, 'machine');
    }
    for (const name of Object.keys(reg.user || {})) {
      const item = byKey.get(name.toUpperCase());
      if (item) addSource(item, 'user');
    }
  } else {
    // machine 先、user 次、process 最后，保证更高优先级覆盖值
    for (const [n, v] of Object.entries(reg.machine || {})) add(n, 'machine', v && v.value, v && v.kind);
    for (const [n, v] of Object.entries(reg.user || {})) add(n, 'user', v && v.value, v && v.kind);
    // 登录 shell 执行失败时，launchctl 仍是可用的「用户级」来源。
    for (const [n, v] of Object.entries(launchctl || {})) add(n, 'user', v, 'String');
    // 仅存在于 process.env 的键：
    //   - authoritative（macOS 降级，配置文件为准）时视为已删除残留，只给已存在的键补来源，不新建；
    //   - 非 authoritative（Windows / Linux）时进程仍是有效来源，补全新键（很多变量只由启动脚本注入）。
    for (const [n, v] of Object.entries(process.env)) {
      if (authoritative) {
        const item = byKey.get(n.toUpperCase());
        if (item) addSource(item, 'process');
      } else {
        add(n, 'process', v, null);
      }
    }
  }

  const items = Array.from(byKey.values()).map((it) => ({
    name: it.name,
    value: it.value,
    kind: it.kind,
    sources: it.sources,
    sensitive: isSensitiveName(it.name),
    protected: isProtectedName(it.name),
  }));
  items.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  buildCache = { registry, items };
  return items;
}

/* ------------------------------------------------------------------ */
/* 写操作                                                              */
/* ------------------------------------------------------------------ */

function validateName(name) {
  return typeof name === 'string' && NAME_RE.test(name);
}

async function lookupCurrent(name, scope) {
  const registry = await readRegistry(true);
  const bucket = scope === 'machine' ? registry.machine : registry.user;
  for (const [n, v] of Object.entries(bucket || {})) {
    if (n.toUpperCase() === name.toUpperCase()) {
      return { existed: true, value: v && v.value != null ? String(v.value) : '', kind: (v && v.kind) || 'String', actualName: n };
    }
  }
  return { existed: false, value: null, kind: null, actualName: name };
}

async function doSetVar({ name, value, scope, kind, origin }) {
  if (!validateName(name)) return { ok: false, code: 'invalid-name', message: '变量名只能包含字母、数字与下划线，且不能以数字开头' };
  const sc = scope === 'machine' ? 'machine' : 'user';
  if (typeof value !== 'string') return { ok: false, code: 'invalid-value', message: 'value 必须是字符串' };
  const current = await lookupCurrent(name, sc);
  const backupId = await backupEntry(
    current.actualName || name,
    sc,
    current.existed,
    current.value,
    current.kind,
    'set',
    origin || 'panel',
  );
  const writeKind = kind === 'ExpandString' || current.kind === 'ExpandString' ? 'ExpandString' : 'String';
  const res = await runPs(WRITE_SCRIPT, { op: 'set', name, value, scope: sc, kind: writeKind });
  if (!res || !res.ok) {
    invalidateRegistryCache();
    return { ok: false, code: (res && res.code) || 'write-failed', message: (res && res.message) || '写入失败', backupId };
  }
  applyRegistryCacheSet(sc, current.actualName || name, value, writeKind);
  return { ok: true, backupId, warning: res.warning || null };
}

async function doUnsetVar({ name, scope, confirmProtected, origin }) {
  if (!validateName(name)) return { ok: false, code: 'invalid-name', message: '变量名非法' };
  if (isProtectedName(name) && confirmProtected !== true) {
    return { ok: false, code: 'protected', message: '该变量受保护，需要高级确认后才能删除' };
  }
  const sc = scope === 'machine' ? 'machine' : 'user';
  const current = await lookupCurrent(name, sc);
  if (!current.existed) return { ok: false, code: 'not-found', message: '该变量在所选来源中不存在' };
  const backupId = await backupEntry(current.actualName || name, sc, true, current.value, current.kind, 'remove', origin || 'panel');
  const res = await runPs(WRITE_SCRIPT, { op: 'remove', name: current.actualName || name, scope: sc });
  if (!res || !res.ok) {
    invalidateRegistryCache();
    return { ok: false, code: (res && res.code) || 'write-failed', message: (res && res.message) || '删除失败', backupId };
  }
  applyRegistryCacheRemove(sc, current.actualName || name);
  return { ok: true, backupId, warning: res.warning || null };
}

/* ------------------------------------------------------------------ */
/* 导入 / 导出                                                         */
/* ------------------------------------------------------------------ */

function mergeMeta(base, incoming, mode) {
  if (mode === 'replace') {
    return normalizeState({
      version: 1,
      groups: incoming.groups || [],
      tags: incoming.tags || [],
      entries: incoming.entries || {},
      profiles: incoming.profiles || [],
      uiPrefs: incoming.uiPrefs || base.uiPrefs,
    });
  }
  const out = normalizeState({
    version: 1,
    groups: base.groups || [],
    tags: base.tags || [],
    entries: { ...(base.entries || {}) },
    profiles: base.profiles || [],
    uiPrefs: base.uiPrefs,
  });
  const groupById = new Map(out.groups.map((g) => [g.id, g]));
  for (const g of incoming.groups || []) {
    if (!g || typeof g.id !== 'string') continue;
    if (groupById.has(g.id)) {
      const target = groupById.get(g.id);
      if (typeof g.name === 'string' && g.name) target.name = g.name;
      if (typeof g.order === 'number') target.order = g.order;
      if (typeof g.color === 'string') target.color = g.color;
    } else {
      const created = {
        id: String(g.id),
        name: typeof g.name === 'string' ? g.name : '',
        order: typeof g.order === 'number' ? g.order : out.groups.length,
        color: typeof g.color === 'string' ? g.color : null,
      };
      out.groups.push(created);
      groupById.set(created.id, created);
    }
  }
  const tagById = new Map(out.tags.map((t) => [t.id, t]));
  for (const t of incoming.tags || []) {
    if (!t || typeof t.id !== 'string') continue;
    if (tagById.has(t.id)) {
      const target = tagById.get(t.id);
      if (typeof t.name === 'string' && t.name) target.name = t.name;
      if (typeof t.color === 'string') target.color = t.color;
    } else {
      const created = {
        id: String(t.id),
        name: typeof t.name === 'string' ? t.name : '',
        color: typeof t.color === 'string' ? t.color : null,
      };
      out.tags.push(created);
      tagById.set(created.id, created);
    }
  }
  for (const [key, val] of Object.entries(incoming.entries || {})) {
    if (!val || typeof val !== 'object') continue;
    const existing = out.entries[key] || { group: null, tags: [], note: '', pinned: false, order: 0 };
    const tags = new Set(existing.tags || []);
    for (const t of val.tags || []) tags.add(String(t));
    out.entries[key] = {
      group: typeof val.group === 'string' && val.group ? val.group : existing.group,
      tags: Array.from(tags),
      note: typeof val.note === 'string' && val.note ? val.note : existing.note,
      pinned: val.pinned === true ? true : existing.pinned,
      order: typeof val.order === 'number' ? val.order : existing.order,
    };
  }
  /* 配置单合并：按 id 或名称匹配，标签/变量取并集，非空字段以导入方为准。 */
  const profileByKey = new Map();
  for (const p of out.profiles || []) {
    profileByKey.set(String(p.id), p);
    profileByKey.set(String(p.name).toUpperCase(), p);
  }
  for (const p of normalizeState({ profiles: incoming.profiles || [] }).profiles) {
    const hit = profileByKey.get(String(p.id)) || profileByKey.get(String(p.name).toUpperCase());
    if (!hit) {
      out.profiles.push(p);
      profileByKey.set(String(p.id), p);
      profileByKey.set(String(p.name).toUpperCase(), p);
      continue;
    }
    if (p.name) hit.name = p.name;
    if (p.purpose) hit.purpose = p.purpose;
    if (p.prompt) hit.prompt = p.prompt;
    hit.tags = Array.from(new Set([...(hit.tags || []), ...(p.tags || [])]));
    const varByKey = new Map((hit.vars || []).map((v) => [String(v.name).toUpperCase(), v]));
    for (const v of p.vars || []) {
      const vk = String(v.name).toUpperCase();
      const cur = varByKey.get(vk);
      if (!cur) {
        hit.vars.push(v);
        varByKey.set(vk, v);
      } else {
        cur.required = v.required === true;
        if (v.purpose) cur.purpose = v.purpose;
        if (v.group) cur.group = v.group;
      }
    }
    hit.updatedAt = p.updatedAt || hit.updatedAt;
  }
  return out;
}

function countDiff(beforeArr, afterArr) {
  const before = new Map(beforeArr.map((x) => [x.id, x]));
  let added = 0;
  let updated = 0;
  for (const a of afterArr) {
    const b = before.get(a.id);
    if (!b) added += 1;
    else if (JSON.stringify(b) !== JSON.stringify(a)) updated += 1;
  }
  const afterIds = new Set(afterArr.map((x) => x.id));
  const removed = beforeArr.filter((x) => !afterIds.has(x.id)).length;
  return { added, updated, removed };
}

function entryAsRows(entries) {
  return Object.entries(entries || {}).map(([id, e]) => ({ id, ...e }));
}

function diffMeta(base, merged) {
  return {
    groups: countDiff(base.groups || [], merged.groups || []),
    tags: countDiff(base.tags || [], merged.tags || []),
    entries: countDiff(entryAsRows(base.entries), entryAsRows(merged.entries)),
  };
}

async function doImportApply({ payload, mergeMode, writeValues, dryRun }) {
  if (!payload || payload.format !== 'dsh-envhub' || !payload.meta) {
    return { ok: false, code: 'invalid-payload', message: '导入文件不是本插件的导出格式' };
  }
  if (payload.version != null && payload.version !== 1) {
    return { ok: false, code: 'unsupported-version', message: '不支持的导入文件版本：' + String(payload.version) };
  }
  const mode = mergeMode === 'replace' ? 'replace' : 'merge';
  const base = await readState();
  const merged = mergeMeta(base, payload.meta, mode);
  const variables = Array.isArray(payload.variables) ? payload.variables : [];

  const registry = await readRegistry(false);
  const present = new Set(buildItems(registry).map((i) => i.name.toUpperCase()));
  const missing = [];
  for (const v of variables) {
    if (!v || typeof v.name !== 'string') continue;
    if (!present.has(v.name.toUpperCase())) missing.push(v.name);
  }

  const baseSummary = {
    groups: merged.groups.length,
    tags: merged.tags.length,
    entries: Object.keys(merged.entries).length,
    variables: variables.length,
    missing,
    mergeMode: mode,
    writeValues: writeValues === true,
  };

  /* 预演：只返回差异与将要执行的写入，不落盘、不改注册表。 */
  if (dryRun === true) {
    return {
      ok: true,
      dryRun: true,
      summary: {
        ...baseSummary,
        changes: diffMeta(base, merged),
        willWrite:
          writeValues === true
            ? variables.filter((v) => v && typeof v.name === 'string' && typeof v.value === 'string').map((v) => v.name)
            : [],
      },
    };
  }

  await saveState(merged);

  const written = [];
  const failed = [];
  if (writeValues === true) {
    const writes = [];
    for (const v of variables) {
      if (!v || typeof v.name !== 'string' || typeof v.value !== 'string') continue;
      const sc = v.scope === 'machine' ? 'machine' : 'user';
      const bucket = sc === 'machine' ? registry.machine : registry.user;
      let actual = v.name;
      let existed = false;
      let oldVal = null;
      let oldKind = null;
      for (const [n, val] of Object.entries(bucket || {})) {
        if (n.toUpperCase() === v.name.toUpperCase()) {
          actual = n;
          existed = true;
          oldVal = val && val.value;
          oldKind = val && val.kind;
          break;
        }
      }
      await backupEntry(actual, sc, existed, oldVal, oldKind, 'set', 'import', true);
      const writeKind = v.kind === 'ExpandString' || oldKind === 'ExpandString' ? 'ExpandString' : 'String';
      writes.push({ op: 'set', name: v.name, value: v.value, scope: sc, kind: writeKind });
    }
    if (writes.length) {
      const res = await runPs(BATCH_WRITE_SCRIPT, { writes });
      if (res && res.ok && Array.isArray(res.results)) {
        res.results.forEach((r, i) => {
          const nm = (writes[i] && writes[i].name) || r.name;
          if (r.ok) written.push(nm);
          else failed.push({ name: nm, code: r.code, message: r.message });
        });
      } else {
        for (const w of writes)
          failed.push({ name: w.name, code: (res && res.code) || 'write-failed', message: (res && res.message) || '批量写入失败' });
      }
      invalidateRegistryCache();
      await pruneBackups();
    }
  }

  return { ok: true, summary: { ...baseSummary, written, failed } };
}

async function listBackups() {
  try {
    const files = (await fs.readdir(backupsDir()))
      .filter((f) => f.endsWith('.json'))
      .sort()
      .reverse()
      .slice(0, 100);
    const items = [];
    const batchSize = 16;
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      const parsed = await Promise.all(
        batch.map(async (f) => {
          try {
            const raw = JSON.parse(await fs.readFile(path.join(backupsDir(), f), 'utf8'));
            return {
              backupId: raw.backupId || f.replace(/\.json$/, ''),
              name: raw.name,
              scope: raw.scope,
              existed: raw.existed === true,
              kind: raw.kind || null,
              op: raw.op || null,
              origin: raw.origin || null,
              ts: raw.ts || null,
            };
          } catch (ignored) {
            return null;
          }
        }),
      );
      for (const item of parsed) {
        if (item) items.push(item);
      }
    }
    items.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
    return { ok: true, items: items.slice(0, 100) };
  } catch (error) {
    if (error && error.code === 'ENOENT') return { ok: true, items: [] };
    return { ok: false, code: 'read-failed', message: error && error.message };
  }
}

async function restoreBackup({ backupId }) {
  if (typeof backupId !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(backupId)) {
    return { ok: false, code: 'invalid-backup', message: '备份 id 非法' };
  }
  let raw;
  try {
    raw = JSON.parse(await fs.readFile(path.join(backupsDir(), backupId + '.json'), 'utf8'));
  } catch (ignored) {
    return { ok: false, code: 'not-found', message: '找不到该备份' };
  }
  if (raw.existed === true) {
    return doSetVar({
      name: raw.name,
      value: raw.value == null ? '' : String(raw.value),
      scope: raw.scope,
      kind: raw.kind,
      origin: 'restore',
    });
  }
  return doUnsetVar({ name: raw.name, scope: raw.scope, confirmProtected: true, origin: 'restore' });
}

/* ------------------------------------------------------------------ */
/* 路由分发                                                            */
/* ------------------------------------------------------------------ */

async function dispatch(action, body) {
  await ensureMigrated();
  switch (action) {
    case 'list': {
      let registry;
      try {
        // force：用户主动刷新时绕过 10s 读取缓存，确保拿到最新配置。
        registry = await readRegistry(body && body.force === true);
      } catch (error) {
        return { ok: false, code: 'read-failed', message: error && error.message };
      }
      const meta = await readState();
      return {
        ok: true,
        items: buildItems(registry),
        meta,
        platform: process.platform,
        unsupported: registry.unsupported === true,
        degraded: registry.degraded === true,
      };
    }
    case 'saveMeta': {
      if (!body.meta || typeof body.meta !== 'object') return { ok: false, code: 'invalid-meta', message: 'meta 非法' };
      const saved = await saveState(normalizeState(body.meta));
      return { ok: true, meta: saved };
    }
    case 'setVar':
      return doSetVar(body);
    case 'unsetVar':
      return doUnsetVar(body);
    case 'importApply':
      return doImportApply(body);
    case 'listBackups':
      return listBackups();
    case 'restoreBackup':
      return restoreBackup(body);
    default:
      return { ok: false, code: 'unknown-action', message: 'unknown action: ' + String(action) };
  }
}

/* ------------------------------------------------------------------ */
/* Agent supply: read-only tools + prompt section                      */
/* ------------------------------------------------------------------ */

const PROMPT_SECTION_TEXT = [
  '## 环境变量（dsh-EnvHub）',
  '本机已安装 dsh-EnvHub，环境变量按「分组 / 标签」组织。变量值是机密，任何工具都不会返回值本身。',
  '- 查看有哪些分组/标签：调用 `envhub_catalog`（仅名称与数量）。',
  '- 按分组 / 标签 / 关键字查变量键名：调用 `envhub_keys`（返回 KEY、所属组、标签、来源、是否敏感，不含 value）。',
  '- 查单个 KEY 的组织信息（分组 / 标签 / 备注）：调用 `envhub_get_meta`（不含 value）。',
  '- 使用变量：拿到 KEY 后，在命令中通过环境变量引用（PowerShell `$env:KEY`、bash `$KEY`）。不要 echo / 打印 / 导出变量值，也不要用其它 shell 命令读取值。',
  '- 查看配置单清单（名称/标签/用途/变量名与每变量用途）：调用 `envhub_profiles`。',
  '- 取某份配置单的绑定提示词与清单全文：调用 `envhub_profile_prompt`（仅名称与用途说明，不含值）。用户说「用 X 这份配置」时先调它，再按清单引用环境变量。',
  '- 若确实需要值本身或需要修改环境变量，请让用户在 dsh-EnvHub 面板中操作。',
].join('\n');

const AGENT_TOOL_OUTPUT = {
  schema: { type: 'object', additionalProperties: true },
  render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
};

function catalogOf(meta, items) {
  var groups = (meta.groups || []).slice().sort(function (a, b) {
    return (a.order || 0) - (b.order || 0);
  });
  var tags = (meta.tags || []).slice().sort(function (a, b) {
    return (a.order || 0) - (b.order || 0);
  });
  var gc = {};
  var tc = {};
  items.forEach(function (it) {
    var e = (meta.entries || {})[it.name] || {};
    if (e.group) gc[e.group] = (gc[e.group] || 0) + 1;
    (e.tags || []).forEach(function (t) {
      tc[t] = (tc[t] || 0) + 1;
    });
  });
  return {
    totalKeys: items.length,
    groups: groups.map(function (g) {
      return { name: g.name || g.id, count: gc[g.id] || 0 };
    }),
    tags: tags.map(function (t) {
      return { name: t.name || t.id, count: tc[t.id] || 0 };
    }),
  };
}

function resolveGroup(meta, ref) {
  var groups = meta.groups || [];
  var key = String(ref).trim().toLowerCase();
  var byId = groups.filter(function (g) {
    return String(g.id).toLowerCase() === key;
  });
  if (byId.length === 1) return { id: byId[0].id, name: byId[0].name || byId[0].id };
  var byName = groups.filter(function (g) {
    return (
      String(g.name || g.id)
        .trim()
        .toLowerCase() === key
    );
  });
  if (byName.length === 1) return { id: byName[0].id, name: byName[0].name || byName[0].id };
  return {
    error: 'unknown-group',
    message: '未找到该分组',
    valid: groups.map(function (g) {
      return g.name || g.id;
    }),
  };
}

function resolveTags(meta, refs) {
  var tags = meta.tags || [];
  var ids = [];
  var unknown = [];
  refs.forEach(function (ref) {
    var key = String(ref).trim().toLowerCase();
    var hit = tags.filter(function (t) {
      return (
        String(t.id).toLowerCase() === key ||
        String(t.name || t.id)
          .trim()
          .toLowerCase() === key
      );
    });
    if (hit.length === 1) ids.push(hit[0].id);
    else unknown.push(String(ref));
  });
  if (unknown.length)
    return {
      error: 'unknown-tag',
      message: '未找到标签：' + unknown.join(', '),
      valid: tags.map(function (t) {
        return t.name || t.id;
      }),
    };
  return { ids: ids };
}

function projectKey(meta, it) {
  var e = (meta.entries || {})[it.name] || {};
  var gname = null;
  if (e.group) {
    var g = (meta.groups || []).filter(function (x) {
      return x.id === e.group;
    })[0];
    if (g) gname = g.name || g.id;
  }
  var tnames = (e.tags || [])
    .map(function (tid) {
      var t = (meta.tags || []).filter(function (x) {
        return x.id === tid;
      })[0];
      return t ? t.name || t.id : null;
    })
    .filter(Boolean);
  return { key: it.name, group: gname, tags: tnames, sources: (it.sources || []).slice(), sensitive: it.sensitive === true };
}

async function buildAgentSnapshot() {
  var registry;
  try {
    registry = await readRegistry(false);
  } catch (error) {
    return { error: 'read-failed', message: String((error && error.message) || error) };
  }
  var meta = await readState();
  return { meta: meta, items: buildItems(registry) };
}

async function toolCatalog() {
  var snap = await buildAgentSnapshot();
  if (snap.error) return snap;
  return catalogOf(snap.meta, snap.items);
}

async function toolKeys(args) {
  var snap = await buildAgentSnapshot();
  if (snap.error) return snap;
  var meta = snap.meta;
  var pool = snap.items;
  if (args.group) {
    var g = resolveGroup(meta, args.group);
    if (g.error) return g;
    pool = pool.filter(function (it) {
      var e = (meta.entries || {})[it.name] || {};
      return e.group === g.id;
    });
  }
  if (Array.isArray(args.tags) && args.tags.length) {
    var tr = resolveTags(meta, args.tags);
    if (tr.error) return tr;
    pool = pool.filter(function (it) {
      var e = (meta.entries || {})[it.name] || {};
      var ts = e.tags || [];
      return tr.ids.some(function (id) {
        return ts.indexOf(id) !== -1;
      });
    });
  }
  if (typeof args.search === 'string' && args.search.trim()) {
    var q = args.search.trim().toLowerCase();
    pool = pool.filter(function (it) {
      return it.name.toLowerCase().indexOf(q) !== -1;
    });
  }
  pool = pool.slice().sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });
  var total = pool.length;
  var limit = Number(args.limit);
  limit = Number.isFinite(limit) ? Math.max(1, Math.min(500, Math.floor(limit))) : 100;
  var offset = Number(args.offset);
  offset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
  var page = pool.slice(offset, offset + limit).map(function (it) {
    return projectKey(meta, it);
  });
  return { total: total, offset: offset, limit: limit, keys: page };
}

async function toolGetMeta(args) {
  var snap = await buildAgentSnapshot();
  if (snap.error) return snap;
  var meta = snap.meta;
  var name = typeof args.key === 'string' ? args.key.trim() : '';
  if (!name) return { error: 'missing-key', message: '请提供变量键名 key' };
  var it = snap.items.filter(function (x) {
    return x.name.toUpperCase() === name.toUpperCase();
  })[0];
  if (!it) return { error: 'not-found', message: '未找到该环境变量键名', key: name };
  var e = (meta.entries || {})[it.name] || {};
  var gname = null;
  if (e.group) {
    var g = (meta.groups || []).filter(function (x) {
      return x.id === e.group;
    })[0];
    if (g) gname = g.name || g.id;
  }
  var tnames = (e.tags || [])
    .map(function (tid) {
      var t = (meta.tags || []).filter(function (x) {
        return x.id === tid;
      })[0];
      return t ? t.name || t.id : null;
    })
    .filter(Boolean);
  return {
    key: it.name,
    group: gname,
    tags: tnames,
    note: e.note || '',
    pinned: e.pinned === true,
    sources: (it.sources || []).slice(),
    sensitive: it.sensitive === true,
  };
}

function defaultProfilePrompt(profile) {
  const lines = [
    '以下变量已注入本机环境变量，直接通过环境变量引用使用；禁止打印/回显值，缺失只报告变量名并提醒用户在面板注入或新开终端。不要把值写入代码、日志或提交。',
  ];
  if (profile.purpose) lines.push('用途：' + profile.purpose);
  return lines.join('\n');
}

function profileVarsView(profile, itemByUpper) {
  return (profile.vars || []).map((v) => {
    const it = itemByUpper.get(String(v.name).toUpperCase());
    return {
      name: v.name,
      required: v.required === true,
      purpose: v.purpose || '',
      group: v.group || '',
      present: !!it,
      sensitive: it ? it.sensitive === true : isSensitiveName(v.name),
    };
  });
}

function buildProfileAgentText(profile, varsView) {
  const head = [
    '【配置单：' + profile.name + '】' + (profile.tags && profile.tags.length ? ' 标签：' + profile.tags.join(', ') : ''),
    profile.purpose ? '用途：' + profile.purpose : '',
    (profile.prompt && profile.prompt.trim()) || defaultProfilePrompt(profile),
    '变量清单：',
  ].filter(Boolean);
  const groups = new Map();
  for (const v of varsView || []) {
    const g = (v.group && String(v.group).trim()) || '未分组';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(v);
  }
  const lines = [];
  for (const [g, rows] of groups) {
    lines.push('子组「' + g + '」：');
    for (const v of rows) {
      lines.push(
        '- ' + v.name + (v.required ? '（必填）' : '（可选）') + (v.purpose ? '：' + v.purpose : '') + (v.present ? '' : ' [本机未注入]'),
      );
    }
  }
  return head.concat(lines).join('\n');
}

async function toolProfiles(args) {
  const search = String((args && args.search) || '')
    .trim()
    .toLowerCase();
  const snap = await buildAgentSnapshot();
  const itemByUpper = new Map(snap.items.map((it) => [String(it.name).toUpperCase(), it]));
  const profiles = (snap.meta.profiles || [])
    .filter((p) => {
      if (!search) return true;
      const hay = [p.name, p.purpose, (p.tags || []).join(' '), (p.vars || []).map((v) => v.name + ' ' + (v.purpose || '')).join(' ')]
        .join('\n')
        .toLowerCase();
      return hay.indexOf(search) !== -1;
    })
    .map((p) => ({
      id: p.id,
      name: p.name,
      tags: p.tags || [],
      purpose: p.purpose || '',
      vars: profileVarsView(p, itemByUpper),
    }));
  return { ok: true, profiles, count: profiles.length };
}

async function toolProfilePrompt(args) {
  const ref = String((args && (args.name || args.id)) || '').trim();
  if (!ref) return { ok: false, code: 'missing-ref', message: '缺少配置单名称或 id' };
  const snap = await buildAgentSnapshot();
  const found = (snap.meta.profiles || []).find((p) => String(p.id) === ref || String(p.name).toUpperCase() === ref.toUpperCase());
  if (!found)
    return { ok: false, code: 'not-found', message: '找不到配置单：' + ref, valid: (snap.meta.profiles || []).map((p) => p.name) };
  const itemByUpper = new Map(snap.items.map((it) => [String(it.name).toUpperCase(), it]));
  const vars = profileVarsView(found, itemByUpper);
  return {
    ok: true,
    profile: { id: found.id, name: found.name, tags: found.tags || [], purpose: found.purpose || '' },
    vars,
    text: buildProfileAgentText(found, vars),
  };
}

const AGENT_TOOLS = [
  {
    name: 'envhub_catalog',
    description:
      '列出本机 dsh-EnvHub 管理的环境变量分组与标签及各自数量。只返回名称与数量，绝不返回变量值。用于在查询具体变量键名前了解目录结构。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: AGENT_TOOL_OUTPUT,
    execute: function () {
      return toolCatalog();
    },
  },
  {
    name: 'envhub_keys',
    description:
      '按分组/标签/关键字查询本机环境变量的键名（KEY）。只返回键名、所属组、标签、来源、是否敏感，绝不返回变量值。拿到 KEY 后请在命令中通过环境变量引用（PowerShell $env:KEY、bash $KEY），不要打印或回显变量的值。',
    parameters: {
      type: 'object',
      properties: {
        group: { type: 'string', description: '分组名称或 id（大小写不敏感）。' },
        tags: { type: 'array', items: { type: 'string' }, description: '一个或多个标签名称/id，命中任一即可（OR）。' },
        search: { type: 'string', description: '对变量键名做不区分大小写的子串匹配；不会匹配值。' },
        limit: { type: 'integer', minimum: 1, maximum: 500, description: '返回条数，默认 100，最大 500。' },
        offset: { type: 'integer', minimum: 0, description: '分页偏移，默认 0。' },
      },
      additionalProperties: false,
    },
    output: AGENT_TOOL_OUTPUT,
    execute: function (args) {
      return toolKeys(args || {});
    },
  },
  {
    name: 'envhub_get_meta',
    description: '查询单个环境变量键名的组织信息：所属分组、标签、备注、来源、是否敏感。绝不返回变量值。',
    parameters: {
      type: 'object',
      properties: {
        key: { type: 'string', description: '环境变量键名（大小写不敏感）。' },
      },
      required: ['key'],
      additionalProperties: false,
    },
    output: AGENT_TOOL_OUTPUT,
    execute: function (args) {
      return toolGetMeta(args || {});
    },
  },
  {
    name: 'envhub_profiles',
    description:
      '列出配置单（名称/标签/用途/变量清单：变量名、必填、每变量用途、本机是否已注入、是否敏感）。绝不返回变量值。用户提到某份配置或询问有哪些配置单时调用。',
    parameters: {
      type: 'object',
      properties: {
        search: { type: 'string', description: '对配置单名称/标签/用途/变量名做不区分大小写的子串匹配。' },
      },
      additionalProperties: false,
    },
    output: AGENT_TOOL_OUTPUT,
    execute: function (args) {
      return toolProfiles(args || {});
    },
  },
  {
    name: 'envhub_profile_prompt',
    description:
      '按名称或 id 取一份配置单的绑定提示词与变量清单全文（仅变量名与用途，不含值）。用户说「用某份配置」时调用，拿到清单后在命令中通过环境变量引用，不要打印值。',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '配置单名称（大小写不敏感）。' },
        id: { type: 'string', description: '配置单 id。' },
      },
      additionalProperties: false,
    },
    output: AGENT_TOOL_OUTPUT,
    execute: function (args) {
      return toolProfilePrompt(args || {});
    },
  },
];

function registerAgentFeatures(ctx) {
  try {
    var tools = ctx.tools || (typeof ctx.get === 'function' ? ctx.get('tools') : undefined);
    if (tools && typeof tools.register === 'function') {
      var disposers = [];
      var install = function () {
        AGENT_TOOLS.forEach(function (def) {
          disposers.push(tools.register(def));
        });
        return function () {
          disposers.forEach(function (d) {
            try {
              d();
            } catch (ignored) {
              /* ignore */
            }
          });
          disposers = [];
        };
      };
      if (typeof ctx.effect === 'function') ctx.effect(install, 'envhub: agent tools');
      else install();
      try {
        console.log(
          '[envhub] agent tools registered: envhub_catalog, envhub_keys, envhub_get_meta, envhub_profiles, envhub_profile_prompt',
        );
      } catch (ignored) {
        /* ignore */
      }
    } else {
      try {
        console.warn('[envhub] tools service unavailable; agent tools not registered');
      } catch (ignored) {
        /* ignore */
      }
    }
  } catch (error) {
    try {
      console.warn('[envhub] agent tools registration failed:', error && error.message);
    } catch (ignored) {
      /* ignore */
    }
  }
  try {
    var prompt = ctx.systemPrompt || (typeof ctx.get === 'function' ? ctx.get('systemPrompt') : undefined);
    if (prompt && typeof prompt.section === 'function') {
      var reg = function () {
        return prompt.section({ name: 'envhub', order: 1000, text: PROMPT_SECTION_TEXT });
      };
      if (typeof ctx.effect === 'function') ctx.effect(reg, 'envhub: prompt section');
      else reg();
      try {
        console.log('[envhub] prompt section registered');
      } catch (ignored) {
        /* ignore */
      }
    }
  } catch (error) {
    try {
      console.warn('[envhub] prompt section registration failed:', error && error.message);
    } catch (ignored) {
      /* ignore */
    }
  }
}

/** Host loader entry: one authenticated route for the plugin UI. */
export function apply(ctx) {
  try {
    registerAgentFeatures(ctx);
    const webServer = ctx.webServer || (typeof ctx.get === 'function' ? ctx.get('webServer') : undefined);
    const connection = ctx.connection || (typeof ctx.get === 'function' ? ctx.get('connection') : undefined);
    if (!webServer || typeof webServer.register !== 'function') {
      try {
        console.warn('[envhub] webServer service unavailable; API route not registered');
      } catch (ignored) {
        /* ignore */
      }
      return;
    }

    const handler = async (req, res) => {
      let rejection;
      try {
        rejection = connection && typeof connection.requestRejection === 'function' ? connection.requestRejection(req) : undefined;
      } catch (ignored) {
        rejection = 403;
      }
      if (rejection !== undefined) {
        res.statusCode = rejection;
        res.end();
        return;
      }
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('allow', 'POST');
        res.end();
        return;
      }
      const mediaType = String(req.headers['content-type'] || '')
        .split(';', 1)[0]
        .trim()
        .toLowerCase();
      if (mediaType !== 'application/json') {
        sendJson(res, 415, { ok: false, code: 'unsupported-media-type', message: 'content-type must be application/json' });
        return;
      }
      let text;
      try {
        text = await readBody(req);
      } catch (ignored) {
        sendJson(res, 400, { ok: false, code: 'bad-request', message: 'request body unreadable' });
        return;
      }
      if (text === null) {
        sendJson(res, 413, { ok: false, code: 'payload-too-large', message: 'request body is too large' });
        return;
      }
      let body;
      try {
        body = text ? JSON.parse(text) : {};
      } catch (ignored) {
        sendJson(res, 400, { ok: false, code: 'bad-request', message: 'body must be JSON' });
        return;
      }
      let result;
      try {
        result = await dispatch(body && body.action, body || {});
      } catch (error) {
        result = { ok: false, code: 'internal-error', message: error && error.message };
      }
      sendJson(res, 200, result);
    };

    const register = () => webServer.register({ kind: 'exact', path: ROUTE, handler });
    if (typeof ctx.effect === 'function') ctx.effect(register, 'envhub: api route');
    else register();
  } catch (error) {
    try {
      console.warn('[envhub] route registration failed:', error && error.message);
    } catch (ignored) {
      /* ignore */
    }
  }
}

/** 仅供本地自测：不参与运行时契约，不被路由或 UI 使用。 */
export const __test__ = {
  normalizeState,
  buildItems,
  mergeMeta,
  validateName,
  readRegistry,
  readUnixEnv,
  parseEnvText,
  stripInlineComment,
  parseNulEnv,
  parseLaunchctlEnv,
  doSetVar,
  doUnsetVar,
  doImportApply,
  diffMeta,
  listBackups,
  readState,
  saveState,
  toolCatalog,
  toolKeys,
  toolGetMeta,
  toolProfiles,
  toolProfilePrompt,
  buildProfileAgentText,
  isProtectedName,
  isSensitiveName,
};
