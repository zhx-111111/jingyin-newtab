'use strict';

// Cross-device sync over the browser's own account sync channel.
// chrome.storage.sync is an extension API, not a network request: preferences
// are stored by the browser account sync service, and no server of ours holds
// them. Weather data is fetched separately from the public Open-Meteo API.
const Sync = (() => {
  const META = 'sync.meta';
  const PREFIX = 'sync.chunk.';
  // chrome.storage.sync counts UTF-16 units and allows 8192 per item / 102400 total.
  const CHUNK = 6000;
  const MAX_CHUNKS = 16;
  const ENABLED_KEY = 'sync.enabled';
  const REV_KEY = 'sync.rev';
  const DEVICE_KEY = 'sync.device';

  const area = typeof chrome !== 'undefined' && chrome.storage?.sync;
  const deviceId = (() => {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  })();

  let hooks = null;
  let lastRev = Number(localStorage.getItem(REV_KEY)) || 0;
  let timer;
  let pending;
  let writing = false;
  let queued;
  let state = '';
  let kind = '';

  function enabled() {
    return localStorage.getItem(ENABLED_KEY) !== '0';
  }

  function setEnabled(value) {
    localStorage.setItem(ENABLED_KEY, value ? '1' : '0');
  }

  function report(text, level = '') {
    state = text;
    kind = level;
    hooks?.onStatus?.(text, level);
  }

  function timeText(rev) {
    return new Date(rev).toLocaleString('zh-CN', {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  }

  function getAll() {
    return new Promise((resolve, reject) => area.get(null, result => {
      const error = chrome.runtime?.lastError;
      if (error) reject(new Error(error.message));
      else resolve(result);
    }));
  }

  // A single set() call carries the meta and all chunks, which keeps us well
  // below MAX_WRITE_OPERATIONS_PER_MINUTE even when edits come in bursts.
  async function push(snap) {
    if (!area || !enabled()) return;
    if (writing) { queued = snap; return; }
    writing = true;
    try {
      // Another tab may have advanced the revision while this page was idle.
      lastRev = Math.max(lastRev, Number(localStorage.getItem(REV_KEY)) || 0);
      const json = JSON.stringify(snap);
      const chunks = [];
      for (let i = 0; i < json.length; i += CHUNK) chunks.push(json.slice(i, i + CHUNK));
      if (chunks.length > MAX_CHUNKS) {
        report('配置超出同步配额，请精简快捷方式或搜索引擎', 'error');
        return;
      }
      const rev = Math.max(Date.now(), lastRev + 1);
      const payload = { [META]: { rev, device: deviceId, count: chunks.length, schema: 1 } };
      chunks.forEach((chunk, i) => payload[PREFIX + i] = chunk);
      const existing = await getAll();
      for (const key of Object.keys(existing)) {
        if (key.startsWith(PREFIX) && Number(key.slice(PREFIX.length)) >= chunks.length) payload[key] = '';
      }
      await new Promise((resolve, reject) => area.set(payload, () => {
        const error = chrome.runtime?.lastError;
        if (error) reject(new Error(error.message));
        else resolve();
      }));
      lastRev = rev;
      localStorage.setItem(REV_KEY, String(rev));
      report('已同步 · ' + timeText(rev), 'ok');
    } catch (error) {
      report('同步失败：' + error.message, 'error');
    } finally {
      writing = false;
      if (queued) {
        const next = queued;
        queued = null;
        push(next);
      }
    }
  }

  async function pull() {
    if (!area) return null;
    const all = await getAll();
    const meta = all[META];
    if (!meta || !Number.isFinite(meta.rev) || !Number.isInteger(meta.count)) return null;
    const parts = [];
    for (let i = 0; i < meta.count; i++) parts.push(all[PREFIX + i]);
    if (parts.some(part => typeof part !== 'string')) return null;
    try {
      return { snap: JSON.parse(parts.join('')), meta };
    } catch {
      return null;
    }
  }

  async function acceptRemote(force = false) {
    const remote = await pull();
    if (!remote) return false;
    lastRev = Math.max(lastRev, Number(localStorage.getItem(REV_KEY)) || 0);
    if (!force && (remote.meta.device === deviceId || remote.meta.rev <= lastRev)) return false;
    lastRev = remote.meta.rev;
    localStorage.setItem(REV_KEY, String(lastRev));
    hooks?.applyState?.(remote.snap);
    report('已应用其他设备的配置 · ' + timeText(remote.meta.rev), 'ok');
    return true;
  }

  function schedule(snap) {
    if (!enabled()) return;
    pending = snap;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const next = pending;
      pending = null;
      push(next);
    }, 400);
  }

  async function init(options) {
    hooks = options;
    lastRev = Math.max(lastRev, Number(localStorage.getItem(REV_KEY)) || 0);
    if (!area) {
      report('当前环境不支持扩展存储同步', 'error');
      return;
    }
    if (!enabled()) {
      report('同步已关闭', 'off');
      return;
    }
    report('正在检查云端配置…');
    const remote = await pull();
    if (!remote) {
      await push(hooks.getState());
      if (!state.startsWith('同步失败') && !state.startsWith('配置超出')) report('已创建云端快照', 'ok');
      return;
    }
    if (remote.meta.rev > lastRev) {
      lastRev = remote.meta.rev;
      localStorage.setItem(REV_KEY, String(lastRev));
      hooks.applyState(remote.snap);
      report('已应用云端配置 · ' + timeText(remote.meta.rev), 'ok');
    } else {
      await push(hooks.getState());
    }
  }

  async function syncNow() {
    clearTimeout(timer);
    pending = null;
    if (!enabled()) { report('请先开启同步', 'off'); return; }
    await push(hooks?.getState?.());
  }

  async function pullNow() {
    if (!enabled()) { report('请先开启同步', 'off'); return; }
    report('正在从云端拉取…');
    const applied = await acceptRemote(true);
    if (!applied) report('云端暂无可用配置', 'error');
  }

  async function toggle(value) {
    clearTimeout(timer);
    pending = null;
    setEnabled(value);
    if (value) await init(hooks);
    else report('同步已关闭，配置仅保存在本机', 'off');
  }

  if (area && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'sync' || !enabled()) return;
      if (!Object.keys(changes).some(key => key === META || key.startsWith(PREFIX))) return;
      acceptRemote().catch(() => report('读取云端配置失败', 'error'));
    });
  }

  return {
    init, schedule, syncNow, pullNow, toggle, enabled, deviceId,
    status: () => state, level: () => kind
  };
})();
