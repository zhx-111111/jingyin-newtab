'use strict';

const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const panel = $('#panel');
const tabs = $('#tabs');
const editor = $('#editor');
const query = $('#query');
const menu = $('#engines');
const wallpaper = $('#wallpaper img');
const weatherEl = $('#weather');
const weatherIcon = $('#weather-icon');
const weatherTemp = $('#weather-temp');
const weatherDesc = $('#weather-desc');
const weatherCity = $('#weather-city-label');
const greetingTextInput = $('#greeting-text');
const weatherCityInput = $('#weather-city');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
// Preserve the original storage names for users updating an unpacked installation.
const storageKey = 'luma-v1';
let statusTimer;
let state;
try {
  state = JSON.parse(localStorage.getItem(storageKey));
} catch {
  // An unreadable preference must not leave the new tab blank.
  showStatus('未能读取本地设置，暂时使用默认设置');
}
state ??= defaultState();
let imageURL;
let dragId;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = art[name];
  return svg;
}

function label(button, text) {
  button.title = text;
  button.setAttribute('aria-label', text);
}

function buttonWithIcon(name, title, action, className = 'mini') {
  const button = element('button', className);
  button.type = 'button';
  label(button, title);
  button.append(icon(name));
  button.onclick = action;
  return button;
}

document.querySelectorAll('[data-icon]').forEach(button => button.prepend(icon(button.dataset.icon)));
document.querySelectorAll('.close, .cancel').forEach(button => {
  button.onclick = () => button.closest('dialog').close();
});
for (const dialog of [panel, editor]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

function showStatus(message) {
  const status = $('#status');
  status.textContent = message;
  status.hidden = false;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => status.hidden = true, 3000);
}

function writeLocal() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    showStatus('本地存储空间不足，未能保存更改');
  }
}

function save() {
  writeLocal();
  Sync.schedule(state);
}

window.addEventListener('storage', event => {
  if (event.key !== storageKey || !event.newValue) return;
  const previousImage = state.imageVersion;
  state = JSON.parse(event.newValue);
  render();
  if (state.imageVersion !== previousImage || (state.wallpaper === 'custom' && !imageURL)) restoreImage();
});

function renderTheme() {
  const dark = state.theme === 'auto' ? systemTheme.matches : state.theme === 'dark';
  root.classList.toggle('dark', dark);
  const toggle = $('#toggle-theme');
  toggle.replaceChildren(icon(dark ? 'sun' : 'moon'));
  label(toggle, dark ? '切换到浅色' : '切换到深色');
  document.querySelectorAll('[data-theme]').forEach(button => {
    button.setAttribute('aria-pressed', state.theme === button.dataset.theme);
  });
}

function changeTheme(theme) {
  state.theme = theme;
  renderTheme();
  save();
}

$('#toggle-theme').onclick = () => changeTheme(root.classList.contains('dark') ? 'light' : 'dark');
systemTheme.addEventListener('change', renderTheme);
document.querySelectorAll('[data-theme]').forEach(button => {
  button.onclick = () => changeTheme(button.dataset.theme);
});

const time = $('#time');
const date = $('#date');
const digits = $('#digits');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let clockTimer;

function drawTime(now, animate) {
  const hours = now.getHours();
  const fields = [state.hour24 ? hours : hours % 12 || 12, now.getMinutes()];
  if (state.seconds) fields.push(now.getSeconds());
  const value = fields.map(number => String(number).padStart(2, '0')).join(':');
  const period = state.hour24 ? '' : hours < 12 ? 'AM' : 'PM';

  time.dateTime = now.toISOString();
  time.setAttribute('aria-label', period ? value + ' ' + period : value);

  const suffix = time.querySelector('small');
  if (!period) suffix?.remove();
  else if (!suffix) time.append(element('small', '', period));
  else if (suffix.textContent !== period) suffix.textContent = period;

  if (!animate) {
    digits.querySelectorAll('.digit-out').forEach(node => node.remove());
    digits.querySelectorAll('.digit-in').forEach(node => node.classList.remove('digit-in'));
  }
  if (digits.childElementCount !== value.length) {
    digits.replaceChildren(...Array.from(value, char => {
      const slot = element('span', char === ':' ? 'separator' : 'digit');
      slot.append(element('span', '', char));
      return slot;
    }));
    return;
  }

  // Start at the least significant digit so carries follow in a short wave.
  let delay = 0;
  for (let i = value.length - 1; i >= 0; i--) {
    const slot = digits.children[i];
    const previous = slot.firstElementChild;
    if (previous.textContent === value[i]) continue;
    const next = element('span', '', value[i]);
    slot.replaceChildren(next);
    if (!animate || reducedMotion.matches || root.classList.contains('starting')) continue;
    slot.style.setProperty('--delay', delay + 'ms');
    previous.className = 'digit-out';
    next.className = 'digit-in';
    slot.append(previous);
    next.addEventListener('animationend', () => {
      previous.remove();
      next.classList.remove('digit-in');
    }, { once: true });
    delay += 24;
  }
}

function syncClock(animate = false) {
  clearTimeout(clockTimer);
  time.hidden = !state.clock;
  date.hidden = !state.date;
  if ((time.hidden && date.hidden) || document.hidden) return;
  const now = new Date();
  if (!date.hidden) {
    const text = (now.getMonth() + 1) + '月' + now.getDate() + '日   星期' + '日一二三四五六'[now.getDay()];
    if (date.textContent !== text) date.textContent = text;
  }
  if (!time.hidden) drawTime(now, animate);
  // Anchor each update to wall time so a delayed frame never accumulates drift.
  const interval = state.clock && state.seconds ? 1000 : 60000;
  clockTimer = setTimeout(() => syncClock(true), interval - now.getTime() % interval);
}

document.addEventListener('visibilitychange', () => {
  syncClock();
  if (!document.hidden) loadWeather();
});
window.addEventListener('pageshow', () => syncClock());
reducedMotion.addEventListener('change', () => syncClock());

document.querySelectorAll('[data-key]').forEach(input => {
  input.onchange = () => {
    state[input.dataset.key] = input.checked;
    save();
    render();
    if (input.dataset.key === 'weather') loadWeather();
  };
});

// 问候语与天气城市设置
greetingTextInput.onchange = () => {
  state.greetingText = greetingTextInput.value.trim() || '欢迎回来';
  save();
  render();
};

weatherCityInput.onchange = async () => {
  const name = weatherCityInput.value.trim();
  if (!name) {
    state.weatherCity = '';
    state.weatherLat = null;
    state.weatherLon = null;
    save();
    render();
    loadWeather();
    return;
  }
  try {
    const hit = await geocodeCity(name);
    if (!hit) { showStatus('未找到该城市，可更换名称'); return; }
    state.weatherCity = hit.name;
    state.weatherLat = hit.lat;
    state.weatherLon = hit.lon;
    save();
    render();
    loadWeather();
  } catch { showStatus('天气城市定位失败，请稍后再试'); }
};

function logo(item) {
  const mark = element('span', 'mark');
  mark.setAttribute('aria-hidden', 'true');
  const host = new URL(item.url).hostname;
  const brand = Object.keys(brands).find(domain => host === domain || host.endsWith('.' + domain));
  const file = item.logo || brands[brand];
  if (file) {
    const img = element('img');
    img.alt = '';
    img.src = 'assets/icons/' + file + '.svg';
    mark.dataset.logo = file;
    mark.append(img);
  } else {
    const hue = [...host].reduce((value, ch) => (value * 31 + ch.codePointAt(0)) % 360, 0);
    mark.style.background = 'hsl(' + hue + ' 53% 45%)';
    mark.textContent = [...item.name][0].toUpperCase();
  }
  return mark;
}

function providers() {
  return [...builtins, ...state.engines];
}

function currentProvider() {
  return providers().find(item => item.id === state.engine) || builtins[0];
}

function selectEngine(id) {
  state.engine = id;
  save();
  renderEngines();
}

function showMenu(open) {
  menu.hidden = !open;
  $('#picker').setAttribute('aria-expanded', open);
}

function renderEngines() {
  const current = currentProvider();
  $('#picker').replaceChildren(logo(current), icon('chevron'));
  $('#picker').title = current.name + ' · 切换搜索引擎';
  menu.replaceChildren();
  $('#providers').replaceChildren();
  for (const engine of providers()) {
    const choice = element('button', 'provider');
    choice.type = 'button';
    choice.append(logo(engine), element('span', 'ellipsis', engine.name));
    choice.setAttribute('aria-pressed', engine.id === current.id);
    if (engine.id === current.id) choice.append(icon('check'));
    const settingsChoice = choice.cloneNode(true);
    settingsChoice.onclick = () => selectEngine(engine.id);
    choice.onclick = () => {
      selectEngine(engine.id);
      showMenu(false);
      query.focus();
    };
    menu.append(choice);
    const row = element('div', 'row');
    row.append(settingsChoice);
    if (!engine.logo) {
      row.append(buttonWithIcon('edit', '编辑' + engine.name, () => edit('engine', engine)));
    }
    $('#providers').append(row);
  }
  const manage = buttonWithIcon('settings', '管理搜索引擎', () => {
    showMenu(false);
    openPanel('searching');
  }, '');
  manage.append('管理搜索引擎');
  menu.append(manage);
}

$('#picker').onclick = () => showMenu(menu.hidden);
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('#picker, #engines')) showMenu(false);
});
$('#search').addEventListener('focusout', event => {
  if (event.relatedTarget && !event.relatedTarget.closest('#picker, #engines')) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (editor.open || panel.open || event.isComposing) return;
  if (event.key === 'Escape' && !menu.hidden) {
    showMenu(false);
    $('#picker').focus();
  }
  if (event.key === '/' && event.target !== query && !event.metaKey && !event.ctrlKey) {
    event.preventDefault();
    query.focus();
  }
  if (event.key === 'ArrowDown' && event.target === $('#picker')) {
    event.preventDefault();
    showMenu(true);
    menu.querySelector('button').focus();
  }
});

// Never navigate to script, data or browser-internal URLs from user input.
function webAddress(input) {
  if (!input || /[\r\n\t\\]/.test(input)) return null;
  const absolute = /^https?:\/\//i.test(input);
  if (!absolute && /^[a-z][\w+.-]*:/i.test(input) && !/^[\w.-]+:\d+(?:[/?#]|$)/.test(input)) return null;
  try {
    const url = new URL(absolute ? input : 'https://' + input);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

$('#search').onsubmit = event => {
  event.preventDefault();
  const text = query.value.trim();
  if (!text) return query.focus();
  const looksLikeURL = /^(?:https?:\/\/|localhost(?:[:/?#]|$)|\[[:\da-f]+\]|[^\s/?#]+\.[^\s/?#]+)/i.test(text);
  const address = looksLikeURL && !/\s/.test(text) && webAddress(text);
  const provider = currentProvider();
  if (!address && webAddress(provider.url)?.protocol !== 'https:') {
    showStatus('请切换搜索引擎，或将搜索网址改为 HTTPS');
    return;
  }
  const destination = address ? address.href : provider.url.replaceAll('%s', encodeURIComponent(text));
  if (state.newTab) window.open(destination, '_blank', 'noopener,noreferrer');
  else location.assign(destination);
};

function linkTo(item, className) {
  const link = element('a', className);
  link.href = item.url;
  link.title = item.name + ' · ' + item.url;
  link.rel = 'noopener noreferrer';
  if (state.newTab) link.target = '_blank';
  link.append(logo(item), element('span', className === 'tile' ? 'caption' : 'ellipsis', item.name));
  return link;
}

function moveItem(items, from, to) {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length) return;
  const [item] = items.splice(from, 1);
  items.splice(to, 0, item);
  save();
  renderLinks();
  renderGroups();
  renderCollection();
}

const favorites = $('#favorites');
const fold = $('#fold');
const expand = $('#expand');
const categoryBar = $('#category-bar');
const categories = $('#categories');

function updateDrawer() {
  const collapsed = Boolean(state.collapsed);
  const focused = document.activeElement;
  favorites.hidden = !state.shortcuts;
  favorites.classList.toggle('collapsed', collapsed);
  categoryBar.inert = collapsed;
  expand.inert = !collapsed;
  $('#link-drawer').inert = collapsed;
  if (focused === fold && collapsed) expand.focus({ preventScroll: true });
  if (focused === expand && !collapsed) fold.focus({ preventScroll: true });
}

fold.onclick = expand.onclick = () => {
  state.collapsed = !state.collapsed;
  updateDrawer();
  save();
};

// Use the scroller's own coordinates so the glass stays attached during horizontal scrolling.
function positionSelection(nav, animate = false) {
  const selected = nav.querySelector('[aria-pressed=true]');
  if (!selected || !nav.clientWidth) return;
  const slide = animate && !reducedMotion.matches;
  const left = selected.offsetLeft;
  const width = selected.offsetWidth;
  nav.classList.toggle('sliding', slide);
  nav.style.setProperty('--selection-left', left + 'px');
  nav.style.setProperty('--selection-width', width + 'px');
  if (slide) {
    nav.animate([
      { scale: '1' },
      { scale: '1.12 .94', offset: .32 },
      { scale: '1' }
    ], { pseudoElement: '::before', duration: 380, easing: 'ease-out' });
  }
  if (nav === categories && nav.scrollWidth > nav.clientWidth) {
    nav.scrollTo({ left: left - (nav.clientWidth - width) / 2, behavior: slide ? 'smooth' : 'instant' });
  }
}

const selectionObserver = new ResizeObserver(entries => {
  for (const entry of entries) positionSelection(entry.target);
});
selectionObserver.observe(categories);
selectionObserver.observe(tabs);

categories.addEventListener('wheel', event => {
  const bar = event.currentTarget;
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && bar.scrollWidth > bar.clientWidth) {
    event.preventDefault();
    bar.scrollLeft += event.deltaY;
  }
}, { passive: false });

function renderLinks() {
  categories.replaceChildren();
  for (const group of state.groups) {
    const button = element('button', '', group.name);
    button.setAttribute('aria-pressed', state.group === group.id);
    button.title = group.name + ' · 右键编辑分类';
    button.onclick = () => {
      if (state.group === group.id) return;
      state.group = group.id;
      categories.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      positionSelection(categories, true);
      renderTiles();
      save();
    };
    button.oncontextmenu = event => {
      event.preventDefault();
      edit('group', group);
    };
    categories.append(button);
  }
  positionSelection(categories);
  renderTiles();
}

function renderTiles() {
  const links = $('#links');
  links.replaceChildren();
  for (const item of state.links.filter(link => link.group === state.group)) {
    const wrapper = element('div', 'shortcut');
    const link = linkTo(item, 'tile');
    wrapper.append(link, buttonWithIcon('edit', '编辑' + item.name, () => edit('link', item), 'quick-edit'));
    wrapper.oncontextmenu = event => {
      event.preventDefault();
      edit('link', item);
    };
    link.ondragstart = event => {
      dragId = item.id;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', item.url);
    };
    link.ondragend = () => {
      dragId = null;
      wrapper.classList.remove('drop-target');
    };
    wrapper.ondragover = event => {
      if (!dragId || dragId === item.id) return;
      event.preventDefault();
      wrapper.classList.add('drop-target');
    };
    wrapper.ondragleave = () => wrapper.classList.remove('drop-target');
    wrapper.ondrop = event => {
      event.preventDefault();
      const from = state.links.findIndex(link => link.id === dragId);
      dragId = null;
      moveItem(state.links, from, state.links.indexOf(item));
    };
    links.append(wrapper);
  }
  const add = element('button', 'tile');
  const plus = element('span', 'mark add-tile');
  plus.append(icon('plus'));
  label(add, '添加快捷方式');
  add.append(plus, element('span', 'caption', '添加'));
  add.onclick = () => edit('link');
  const wrapper = element('div', 'shortcut');
  wrapper.append(add);
  links.append(wrapper);
}

function renderCollection() {
  const filter = $('#filter').value.trim().toLowerCase();
  const collection = $('#collection');
  collection.replaceChildren();
  for (const group of state.groups) {
    const matches = state.links.filter(item => item.group === group.id &&
      [item.name, item.url, group.name].some(text => text.toLowerCase().includes(filter)));
    if (!matches.length) continue;
    const list = element('div', 'surface');
    for (const item of matches) {
      const row = element('div', 'row');
      row.append(linkTo(item, ''), buttonWithIcon('edit', '编辑' + item.name, () => edit('link', item)));
      list.append(row);
    }
    collection.append(element('h2', '', group.name), list);
  }
  if (!collection.children.length) {
    collection.append(element('p', '', filter ? '没有匹配的快捷方式' : '还没有快捷方式'));
  }
}

function renderGroups() {
  const list = $('#group-list');
  list.replaceChildren();
  state.groups.forEach((group, index) => {
    const row = element('div', 'row');
    const count = state.links.filter(item => item.group === group.id).length;
    const up = buttonWithIcon('up', '上移' + group.name, () => moveItem(state.groups, index, index - 1));
    const down = buttonWithIcon('down', '下移' + group.name, () => moveItem(state.groups, index, index + 1));
    up.disabled = index === 0;
    down.disabled = index === state.groups.length - 1;
    row.append(element('span', 'ellipsis', group.name), element('span', 'count', count + ' 个'),
      up, down, buttonWithIcon('edit', '编辑' + group.name, () => edit('group', group)));
    list.append(row);
  });
}

function edit(type, original) {
  const form = $('#edit-form');
  const fields = form.elements;
  const isGroup = type === 'group';
  const isEngine = type === 'engine';
  const noun = isGroup ? '分类' : isEngine ? '搜索引擎' : '快捷方式';
  const error = $('#editor .error');
  const remove = $('#delete');
  error.textContent = '';
  $('#editor-title').textContent = (original ? '编辑' : '添加') + noun;
  fields.name.maxLength = isGroup ? 12 : 40;
  fields.name.value = original?.name || '';
  fields.name.placeholder = isGroup ? '分类名称' : isEngine ? '搜索引擎名称' : '网站名称';
  $('#address').hidden = isGroup;
  $('#address span').textContent = isEngine ? '搜索网址模板' : '网址';
  fields.url.required = !isGroup;
  fields.url.value = original?.url || '';
  fields.url.placeholder = isEngine ? 'https://example.com/search?q=%s' : 'https://example.com';
  $('#template-hint').hidden = !isEngine;
  $('#destination').hidden = type !== 'link';
  fields.group.replaceChildren(...state.groups.map(group => new Option(group.name, group.id)));
  fields.group.value = original?.group || state.group;
  remove.hidden = !original || (isGroup && state.groups.length === 1);
  const listKey = isGroup ? 'groups' : isEngine ? 'engines' : 'links';

  form.onsubmit = event => {
    event.preventDefault();
    const item = { id: original?.id || crypto.randomUUID(), name: fields.name.value.trim() };
    const list = state[listKey];
    const index = list.findIndex(entry => entry.id === item.id);
    if (original && index < 0) {
      error.textContent = '其他标签页已删除此项，请关闭后重试。';
      return;
    }
    if (!item.name) {
      error.textContent = '请填写名称';
      return;
    }
    const existing = isEngine ? providers() : list;
    if (type !== 'link' && existing.some(entry => entry.id !== item.id && entry.name.toLowerCase() === item.name.toLowerCase())) {
      error.textContent = '已有同名' + noun;
      return;
    }
    if (!isGroup) {
      const input = fields.url.value.trim();
      const url = webAddress(input);
      if (!url || (!url.hostname.includes('.') && !url.hostname.includes(':') && url.hostname !== 'localhost' && !/^https?:\/\//i.test(input))) {
        error.textContent = '请输入有效的 HTTP 或 HTTPS 网址';
        return;
      }
      if (isEngine && url.protocol !== 'https:') {
        error.textContent = '搜索网址必须使用 HTTPS';
        return;
      }
      if (isEngine && !(url.pathname + url.search + url.hash).includes('%s')) {
        error.textContent = '请在网址路径或参数中加入 %s 代表搜索词';
        return;
      }
      item.url = url.href;
    }
    if (type === 'link') {
      item.group = fields.group.value;
      if (!state.groups.some(group => group.id === item.group)) {
        error.textContent = '分类已变更，请关闭后重试。';
        return;
      }
      state.group = item.group;
    }
    if (isEngine) state.engine = item.id;
    if (isGroup && !original) state.group = item.id;
    if (original) list[index] = item;
    else list.push(item);
    save();
    editor.close();
    render();
  };

  remove.onclick = () => {
    const confirm = $('#confirm');
    const fallback = state.groups.find(group => group.id !== original.id);
    if (isGroup && !fallback) return;
    $('#confirm-title').textContent = '删除“' + original.name + '”？';
    $('#confirm p').textContent = isGroup
      ? '该分类中的快捷方式将移到“' + fallback.name + '”。'
      : '删除后无法撤销。';
    confirm.returnValue = '';
    confirm.onclose = () => {
      if (confirm.returnValue !== 'delete') return;
      if (isGroup) {
        if (!state.groups.some(group => group.id === fallback.id)) return;
        for (const item of state.links) {
          if (item.group === original.id) item.group = fallback.id;
        }
        if (state.group === original.id) state.group = fallback.id;
      }
      if (isEngine && state.engine === original.id) state.engine = builtins[0].id;
      state[listKey] = state[listKey].filter(entry => entry.id !== original.id);
      save();
      editor.close();
      render();
    };
    confirm.showModal();
  };
  editor.showModal();
  fields.name.focus();
}

// Store only the most recent uploaded image, separate from small synchronous preferences.
function imageStore(file) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('luma-images', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('wallpapers');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction('wallpapers', file ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('wallpapers');
      const action = file ? store.put(file, 'custom') : store.get('custom');
      transaction.oncomplete = () => {
        db.close();
        resolve(action.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

async function restoreImage() {
  try {
    const file = await imageStore();
    if (!file && !imageURL) return;
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = file ? URL.createObjectURL(file) : null;
    renderWallpaper();
  } catch {
    showStatus('未能读取本地壁纸');
  }
}

function wallpaperSource(id) {
  if (id === 'custom') return imageURL;
  if (Object.hasOwn(wallpapers, id)) return 'assets/wallpapers/' + id + '.webp';
}

function selectWallpaper(id) {
  state.wallpaper = id;
  $('#background .error').textContent = '';
  save();
  renderWallpaper();
}

function renderFilters() {
  root.style.setProperty('--dim', state.dim + '%');
  root.style.setProperty('--blur', state.blur + 'px');
  for (const key of ['dim', 'blur']) {
    const input = $('#' + key);
    input.value = state[key];
    input.nextElementSibling.value = state[key] + (key === 'dim' ? '%' : ' px');
  }
}

function renderWallpaper() {
  const src = wallpaperSource(state.wallpaper);
  if (!src) wallpaper.removeAttribute('src');
  else if (wallpaper.getAttribute('src') !== src) wallpaper.src = src;
  $('#wallpaper').style.backgroundColor = state.color;
  wallpaper.style.objectPosition = state.wallpaper === 'dusk' ? 'center 30%' : 'center';
  $('#color').value = state.color;
  $('#use-color').setAttribute('aria-pressed', state.wallpaper === 'solid');
  renderFilters();
  if ($('#background').hidden) return;
  const gallery = $('#gallery');
  gallery.replaceChildren();
  const choices = { ...wallpapers };
  if (imageURL) choices.custom = '上传的图片';
  for (const [id, name] of Object.entries(choices)) {
    const option = element('button');
    label(option, name);
    option.style.backgroundImage = 'url("' + wallpaperSource(id) + '")';
    option.setAttribute('aria-pressed', id === state.wallpaper);
    if (id === state.wallpaper) option.append(icon('check'));
    option.onclick = () => selectWallpaper(id);
    gallery.append(option);
  }
}

for (const key of ['dim', 'blur']) {
  const input = $('#' + key);
  input.oninput = () => {
    state[key] = input.valueAsNumber;
    renderFilters();
  };
  input.onchange = save;
}
$('#color').oninput = event => {
  state.color = event.target.value;
  selectWallpaper('solid');
};
$('#use-color').onclick = () => selectWallpaper('solid');
$('#upload').onclick = () => $('#file').click();
$('#file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const error = $('#background .error');
  if (file.size > 30 * 1024 * 1024) {
    error.textContent = '请使用不超过 30 MB 的图片';
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    $('#upload').disabled = true;
    if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) throw new Error('Unsupported image');
    const image = new Image();
    image.src = url;
    await image.decode();
    await imageStore(file);
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = url;
    state.imageVersion = Date.now();
    selectWallpaper('custom');
  } catch {
    URL.revokeObjectURL(url);
    error.textContent = '无法保存图片，请检查文件格式或本机存储空间。';
  } finally {
    $('#upload').disabled = false;
  }
};

function openPanel(tab) {
  const library = tab === 'all-links';
  const switching = panel.open && tabs.querySelector('[aria-pressed=true]')?.dataset.tab !== tab;
  $('#panel-title').textContent = library ? '全部快捷方式' : '设置';
  tabs.hidden = library;
  document.querySelectorAll('[data-tab]').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.tab === tab);
  });
  document.querySelectorAll('#panel-content section').forEach(section => section.hidden = section.id !== tab);
  if (library) {
    $('#filter').value = '';
    renderCollection();
  }
  if (tab === 'background') {
    renderWallpaper();
    if (!imageURL && state.imageVersion) restoreImage();
  }
  if (!panel.open) panel.showModal();
  if (!library) positionSelection(tabs, switching);
  $('#panel-content').scrollTop = 0;
  if (library) $('#filter').focus();
}

$('#preferences').onclick = () => openPanel('appearance');
$('#library').onclick = () => openPanel('all-links');
$('#filter').oninput = renderCollection;
$('#new-engine').onclick = () => edit('engine');
$('#new-category').onclick = $('#add-group').onclick = () => edit('group');
$('#add-link').onclick = () => edit('link');
document.querySelectorAll('[data-tab]').forEach(button => {
  button.onclick = () => openPanel(button.dataset.tab);
});

/* ===== 天气（Open-Meteo 公共接口，无需密钥） ===== */
const WEATHER_CODES = {
  0: ['☀️', '晴'], 1: ['🌤️', '少云'], 2: ['⛅', '多云'], 3: ['☁️', '阴'],
  45: ['🌫️', '雾'], 48: ['🌫️', '冻雾'],
  51: ['🌦️', '毛毛雨'], 53: ['🌦️', '毛毛雨'], 55: ['🌦️', '浓毛毛雨'],
  56: ['🌧️', '冻雨'], 57: ['🌧️', '冻雨'],
  61: ['🌧️', '小雨'], 63: ['🌧️', '中雨'], 65: ['🌧️', '大雨'],
  66: ['🌧️', '冻雨'], 67: ['🌧️', '强冻雨'],
  71: ['🌨️', '小雪'], 73: ['🌨️', '中雪'], 75: ['🌨️', '大雪'], 77: ['🌨️', '雪粒'],
  80: ['🌦️', '阵雨'], 81: ['🌧️', '强阵雨'], 82: ['⛈️', '暴雨'],
  85: ['🌨️', '阵雪'], 86: ['🌨️', '强阵雪'],
  95: ['⛈️', '雷暴'], 96: ['⛈️', '雷暴伴雹'], 99: ['⛈️', '强雷暴伴雹']
};
let weatherTimer;

function weatherMeta(code) {
  return WEATHER_CODES[code] || ['🌡️', ''];
}

async function geocodeCity(name) {
  const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' +
    encodeURIComponent(name) + '&count=1&language=zh&format=json';
  const res = await fetch(url);
  if (!res.ok) throw new Error('geocode failed');
  const data = await res.json();
  const hit = data.results?.[0];
  if (!hit) return null;
  return { name: hit.name, lat: hit.latitude, lon: hit.longitude };
}

async function fetchWeather(lat, lon) {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
    '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto';
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather failed');
  const data = await res.json();
  return data.current;
}

function renderWeatherDisplay(cur) {
  if (!cur) return;
  const [icon, desc] = weatherMeta(cur.weather_code);
  weatherIcon.textContent = icon;
  weatherTemp.textContent = Math.round(cur.temperature_2m) + '°';
  weatherDesc.textContent = desc;
  weatherCity.textContent = state.weatherCity || '';
  weatherEl.hidden = false;
}

async function loadWeather() {
  clearTimeout(weatherTimer);
  if (!state.weather) { weatherEl.hidden = true; return; }
  try {
    if (state.weatherLat != null && state.weatherLon != null) {
      renderWeatherDisplay(await fetchWeather(state.weatherLat, state.weatherLon));
    } else if (state.weatherCity && state.weatherCity.trim()) {
      const hit = await geocodeCity(state.weatherCity.trim());
      if (hit) {
        state.weatherCity = hit.name;
        state.weatherLat = hit.lat;
        state.weatherLon = hit.lon;
        writeLocal();
        renderWeatherDisplay(await fetchWeather(hit.lat, hit.lon));
      } else { showStatus('未找到该城市，可在设置中更换'); }
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async pos => {
        state.weatherLat = pos.coords.latitude;
        state.weatherLon = pos.coords.longitude;
        writeLocal();
        renderWeatherDisplay(await fetchWeather(state.weatherLat, state.weatherLon));
      }, () => { weatherEl.hidden = true; }, { timeout: 8000, maximumAge: 600000 });
    }
  } catch {
    weatherEl.hidden = true;
  }
  weatherTimer = setTimeout(loadWeather, 20 * 60 * 1000);
}

function renderGreeting() {
  greetingTag.textContent = state.greetingText || '欢迎回来';
}

function render() {
  // Older profiles used a single switch for both time and date.
  state.date ??= state.clock;
  state.greetingText = state.greetingText ?? '欢迎回来';
  state.weather = state.weather !== false;
  renderTheme();
  renderWallpaper();
  syncClock();
  updateDrawer();
  document.querySelectorAll('[data-key]').forEach(input => {
    input.checked = Boolean(state[input.dataset.key]);
  });
  $('[data-key="hour24"]').disabled = !state.clock;
  $('[data-key="seconds"]').disabled = !state.clock;
  greetingTextInput.value = state.greetingText;
  weatherCityInput.value = state.weatherCity || '';
  weatherEl.hidden = !state.weather;
  renderGreeting();
  renderEngines();
  renderLinks();
  renderGroups();
  if (!$('#all-links').hidden) renderCollection();
}

async function start() {
  const customImage = state.wallpaper === 'custom' ? restoreImage() : null;
  render();
  const ready = [];
  if (state.clock) ready.push(document.fonts.ready);
  for (const img of document.querySelectorAll('#picker img, #favorites:not([hidden], .collapsed) img')) {
    ready.push(img.decode());
  }
  // Decode the exact element being painted, including images restored from IndexedDB.
  if (customImage) await customImage;
  if (wallpaper.src) ready.push(wallpaper.decode());
  // A missing image should fall back to the saved color without blocking the page.
  await Promise.allSettled(ready);
}

// ---- 跨设备同步（Edge 账号云通道，不发起网络请求） ----
const syncSwitch = $('#sync-enabled');
const syncState = $('#sync-state');
const syncPull = $('#sync-pull');
let pullConfirmTimer;

function renderSyncStatus(text, level = '') {
  syncState.textContent = text;
  syncState.dataset.level = level;
  syncSwitch.checked = Sync.enabled();
  $('#sync-device').textContent = '本机标识 ' + Sync.deviceId.slice(0, 8);
}

function applyRemoteState(snap) {
  const previousImage = state.imageVersion;
  state = snap;
  writeLocal();
  render();
  if (state.imageVersion !== previousImage || (state.wallpaper === 'custom' && !imageURL)) {
    restoreImage().then(() => {
      if (state.wallpaper === 'custom' && !imageURL) {
        showStatus('自定义壁纸不参与同步，已回退为背景色');
      }
    });
  }
}

syncSwitch.onchange = () => Sync.toggle(syncSwitch.checked)
  .then(() => renderSyncStatus(Sync.status(), Sync.level()));
$('#sync-now').onclick = () => Sync.syncNow()
  .then(() => renderSyncStatus(Sync.status(), Sync.level()));
syncPull.onclick = () => {
  if (syncPull.dataset.confirm === '1') {
    clearTimeout(pullConfirmTimer);
    syncPull.dataset.confirm = '';
    syncPull.textContent = '从云端覆盖本机';
    Sync.pullNow().then(() => renderSyncStatus(Sync.status(), Sync.level()));
  } else {
    syncPull.dataset.confirm = '1';
    syncPull.textContent = '再次点击确认覆盖';
    pullConfirmTimer = setTimeout(() => {
      syncPull.dataset.confirm = '';
      syncPull.textContent = '从云端覆盖本机';
    }, 4000);
  }
};

/* ===== hello · 玻璃书写开屏动画 ===== */
const greetingTag = $('#greeting');
const greetingStage = $('#greeting-stage');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function greetingPath(svgNS, d, cls) {
  const p = document.createElementNS(svgNS, 'path');
  p.setAttribute('d', d);
  p.setAttribute('class', `gz-path ${cls}`);
  return p;
}

async function playGreeting() {
  // 减少动效、或缺少路径数据时，直接显示常驻问候标签。
  if (reducedMotion.matches || !window.JINGYIN_HELLO) {
    greetingTag.hidden = false;
    requestAnimationFrame(() => greetingTag.classList.add('show'));
    return;
  }

  const SVGNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'gz-word');
  svg.setAttribute('viewBox', '150 180 700 570');

  // 玻璃遮罩：与书写同步的中心线笔画，作为背景折射层的开窗。
  const defs = document.createElementNS(SVGNS, 'defs');
  const mask = document.createElementNS(SVGNS, 'mask');
  mask.setAttribute('id', 'gz-glass-mask');
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  mask.setAttribute('x', '150'); mask.setAttribute('y', '180');
  mask.setAttribute('width', '700'); mask.setAttribute('height', '570');
  const maskPath = greetingPath(SVGNS, window.JINGYIN_HELLO, 'gz-maskpath');
  mask.append(maskPath);
  defs.append(mask);

  // 亮边（rim）在玻璃体下方，露出约 2px 的高光轮廓。
  const rim = greetingPath(SVGNS, window.JINGYIN_HELLO, 'gz-rim');

  // 折射体：与页面壁纸对齐的背景副本，经模糊/扭曲/增亮后透过笔画遮罩显示。
  const refract = document.createElementNS(SVGNS, 'filter');
  refract.setAttribute('id', 'gz-refract');
  refract.innerHTML =
    '<feGaussianBlur stdDeviation="2.5" result="b"/>' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="7" result="n"/>' +
    '<feDisplacementMap in="b" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
    '<feColorMatrix in="d" type="saturate" values="1.6" result="s"/>' +
    '<feComponentTransfer in="s">' +
    '<feFuncR type="linear" slope="1.16" intercept="0.02"/>' +
    '<feFuncG type="linear" slope="1.16" intercept="0.02"/>' +
    '<feFuncB type="linear" slope="1.16" intercept="0.02"/>' +
    '</feComponentTransfer>';
  defs.append(refract);

  const glassGroup = document.createElementNS(SVGNS, 'g');
  glassGroup.setAttribute('mask', 'url(#gz-glass-mask)');

  // 微弱白纱，给玻璃一点体积感。
  const tint = greetingPath(SVGNS, window.JINGYIN_HELLO, 'gz-tint');

  svg.append(defs, rim, glassGroup, tint);
  greetingStage.append(svg);

  // 等布局稳定后，按 cover 规则把壁纸副本对位到 SVG 坐标系。
  await sleep(30);
  const src = wallpaper.currentSrc || wallpaper.src;
  const iw = wallpaper.naturalWidth, ih = wallpaper.naturalHeight;
  if (src && iw && ih) {
    const vw = innerWidth, vh = innerHeight;
    const k = Math.max(vw / iw, vh / ih);
    const ox = (vw - iw * k) / 2, oy = (vh - ih * k) / 2;
    const r = svg.getBoundingClientRect();
    const s = r.width / 700;
    const align = document.createElementNS(SVGNS, 'g');
    align.setAttribute('transform', `translate(${150 - r.left / s} ${180 - r.top / s}) scale(${1 / s})`);
    const img = document.createElementNS(SVGNS, 'image');
    img.setAttribute('href', src);
    img.setAttribute('x', ox); img.setAttribute('y', oy);
    img.setAttribute('width', iw * k); img.setAttribute('height', ih * k);
    img.setAttribute('preserveAspectRatio', 'none');
    img.setAttribute('filter', 'url(#gz-refract)');
    align.append(img);
    glassGroup.append(align);
  }

  const layers = [maskPath, rim, tint];
  await sleep(30); // 等 SVG 入树渲染后再测量路径长度
  const len = rim.getTotalLength();
  layers.forEach(el => {
    el.style.transition = 'none'; // 初始隐藏必须瞬时完成，不参与过渡
    el.style.strokeDasharray = len;
    el.style.strokeDashoffset = len;
  });
  svg.getBoundingClientRect(); // 强制样式落盘

  greetingStage.classList.add('playing');
  await sleep(150);

  const DRAW_MS = 5200; // 放慢的 Apple 式 ease-in-out 单笔书写
  requestAnimationFrame(() => {
    layers.forEach(el => {
      el.style.transition = '';
      el.style.strokeDashoffset = 0;
    });
  });
  await sleep(DRAW_MS);

  // 写完：常驻标签淡入承接，舞台缩小上移淡出。
  await sleep(700);
  greetingTag.hidden = false;
  requestAnimationFrame(() => greetingTag.classList.add('show'));
  greetingStage.classList.add('settled');
  await sleep(650);
  greetingStage.classList.remove('playing', 'settled');
  greetingStage.replaceChildren();
}

start().finally(() => {
  root.classList.remove('starting');
  renderSyncStatus(Sync.status() || '准备同步…');
  Sync.init({
    getState: () => state,
    applyState: applyRemoteState,
    onStatus: renderSyncStatus
  });
  loadWeather();
  playGreeting();
});
