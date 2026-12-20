'use strict';

// node test/sync.test.js
// A tiny in-memory stand-in for chrome.storage.sync + localStorage.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

function harness() {
  const local = new Map();
  const cloud = new Map();
  const listeners = [];
  let writes = 0;

  const storage = {
    sync: {
      get(keys, callback) {
        const cb = typeof keys === 'function' ? keys : callback;
        const all = Object.fromEntries(cloud);
        Promise.resolve().then(() => cb(all));
      },
      set(items, callback) {
        writes++;
        const changes = {};
        for (const [key, value] of Object.entries(items)) {
          changes[key] = { oldValue: cloud.get(key), newValue: value };
          cloud.set(key, value);
        }
        Promise.resolve().then(() => {
          callback?.();
          for (const fn of listeners) fn(changes, 'sync');
        });
      }
    },
    onChanged: { addListener: fn => listeners.push(fn) }
  };

  const sandbox = {
    chrome: { storage, runtime: {} },
    crypto: { randomUUID: () => 'device-' + Math.random().toString(36).slice(2) },
    localStorage: {
      getItem: key => local.has(key) ? local.get(key) : null,
      setItem: (key, value) => local.set(key, String(value))
    },
    setTimeout, clearTimeout, Date, JSON, Number, Math, Object, String, Promise, Error,
    console
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const source = fs.readFileSync(path.join(__dirname, '../extension/sync.js'), 'utf8');
  vm.runInContext(source + '\n;globalThis.Sync = Sync;', sandbox);
  return { sandbox, Sync: sandbox.Sync, cloud, local, listeners, writes: () => writes };
}

function remoteSnapshot(env, snap, rev, device = 'other-device') {
  const json = JSON.stringify(snap);
  const chunks = [];
  for (let i = 0; i < json.length; i += 6000) chunks.push(json.slice(i, i + 6000));
  env.cloud.set('sync.meta', { rev, device, count: chunks.length, schema: 1 });
  chunks.forEach((chunk, i) => env.cloud.set('sync.chunk.' + i, chunk));
}

const tick = () => new Promise(resolve => setTimeout(resolve, 30));

(async () => {
  // 1) First run with an empty cloud: a fresh snapshot is published.
  {
    const env = harness();
    const calls = [];
    const state = { theme: 'dark', links: [{ id: 'a', name: 'GitHub', url: 'https://github.com' }] };
    await env.Sync.init({ getState: () => state, applyState: snap => calls.push(snap), onStatus: () => {} });
    const meta = env.cloud.get('sync.meta');
    assert.ok(meta && meta.rev > 0, 'meta written');
    assert.equal(meta.count, 1, 'single chunk');
    assert.equal(JSON.parse(env.cloud.get('sync.chunk.0')).theme, 'dark');
    assert.equal(calls.length, 0, 'no remote apply on first publish');
    assert.match(env.Sync.status(), /已创建云端快照/);
  }

  // 2) Larger config is split and rejoined without loss, including Chinese text.
  {
    const env = harness();
    const state = { links: Array.from({ length: 400 }, (_, i) => ({
      id: 'id' + i, group: '常用', name: '站点' + i, url: 'https://example.com/' + i
    })) };
    await env.Sync.init({ getState: () => state, applyState: () => {}, onStatus: () => {} });
    const meta = env.cloud.get('sync.meta');
    assert.ok(meta.count > 1, 'multiple chunks');
    assert.ok(meta.count <= 16, 'within chunk cap');
    const joined = Array.from({ length: meta.count }, (_, i) => env.cloud.get('sync.chunk.' + i)).join('');
    assert.deepEqual(JSON.parse(joined), state, 'state round-trips exactly');
  }

  // 3) Oversized config is refused with a clear message instead of a partial write.
  {
    const env = harness();
    const state = { links: Array.from({ length: 6000 }, (_, i) => ({ id: 'x' + i, name: '站点编号' + i })) };
    const statuses = [];
    await env.Sync.init({ getState: () => state, applyState: () => {}, onStatus: (t, k) => statuses.push([t, k]) });
    assert.match(env.Sync.status(), /配置超出同步配额/);
    assert.equal(env.cloud.has('sync.meta'), false, 'nothing published');
  }

  // 4) Cloud wins on a fresh device; local wins when it is newer.
  {
    const env = harness();
    const remote = { theme: 'light', links: [] };
    remoteSnapshot(env, remote, Date.now() + 1000);
    const applied = [];
    await env.Sync.init({ getState: () => ({ theme: 'dark' }), applyState: s => applied.push(s), onStatus: () => {} });
    assert.deepEqual(applied, [remote], 'cloud config applied');
    assert.match(env.Sync.status(), /已应用云端配置/);
  }
  {
    const env = harness();
    const remote = { theme: 'light' };
    remoteSnapshot(env, remote, 1000);
    env.local.set('sync.rev', '5000');
    const applied = [];
    await env.Sync.init({ getState: () => ({ theme: 'dark' }), applyState: s => applied.push(s), onStatus: () => {} });
    assert.equal(applied.length, 0, 'local kept');
    assert.equal(JSON.parse(env.cloud.get('sync.chunk.0')).theme, 'dark', 'local pushed to cloud');
  }

  // 5) Edits are debounced; a remote change is applied but never echoed back.
  {
    const env = harness();
    const applied = [];
    await env.Sync.init({ getState: () => ({ v: 0 }), applyState: s => applied.push(s), onStatus: () => {} });
    await tick();
    const before = env.writes();
    for (let i = 1; i <= 10; i++) env.Sync.schedule({ v: i });
    await new Promise(resolve => setTimeout(resolve, 500));
    assert.equal(env.writes() - before, 1, 'ten edits coalesce into one write');

    const meta = env.cloud.get('sync.meta');
    const newer = { v: 99 };
    env.cloud.set('sync.meta', { rev: meta.rev + 2000, device: 'other-device', count: 1, schema: 1 });
    env.cloud.set('sync.chunk.0', JSON.stringify(newer));
    for (const fn of env.listeners) fn({
      'sync.meta': { newValue: env.cloud.get('sync.meta') },
      'sync.chunk.0': { newValue: JSON.stringify(newer) }
    }, 'sync');
    await tick();
    assert.deepEqual(applied, [newer], 'remote change applied');
    const writesAfterRemote = env.writes();
    await tick();
    assert.equal(env.writes(), writesAfterRemote, 'no echo back to cloud');
  }

  // 6) Own-device changes and stale revisions are ignored.
  {
    const env = harness();
    const applied = [];
    await env.Sync.init({ getState: () => ({ v: 1 }), applyState: s => applied.push(s), onStatus: () => {} });
    await tick();
    const meta = env.cloud.get('sync.meta');
    for (const fn of env.listeners) fn({
      'sync.meta': { newValue: { ...meta, rev: meta.rev + 5000 } }
    }, 'sync');
    await tick();
    assert.equal(applied.length, 0, 'own device ignored');
    for (const fn of env.listeners) fn({
      'sync.meta': { newValue: { ...meta, device: 'other', rev: meta.rev - 1 } }
    }, 'sync');
    await tick();
    assert.equal(applied.length, 0, 'stale revision ignored');
  }

  // 7) Disabling sync stops all writes; re-enabling re-checks the cloud.
  {
    const env = harness();
    await env.Sync.init({ getState: () => ({ v: 1 }), applyState: () => {}, onStatus: () => {} });
    await env.Sync.toggle(false);
    const before = env.writes();
    env.Sync.schedule({ v: 2 });
    await new Promise(resolve => setTimeout(resolve, 500));
    assert.equal(env.writes(), before, 'no writes while off');
    assert.equal(env.Sync.enabled(), false);
    await env.Sync.toggle(true);
    assert.equal(env.Sync.enabled(), true);
  }

  console.log('sync.test.js: 7 groups passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
