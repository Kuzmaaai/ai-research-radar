
(function () {
  var KEY = 'radar-theme';
  var root = document.documentElement;
  var choices = Array.prototype.slice.call(document.querySelectorAll('[data-theme-choice]'));
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var readPref = function () {
    try {
      var v = localStorage.getItem(KEY);
      return ['light', 'dark', 'system'].indexOf(v) >= 0 ? v : 'system';
    } catch (e) { return 'system'; }
  };
  var resolve = function (p) { return p === 'system' ? (mq && mq.matches ? 'dark' : 'light') : p; };
  var applyTheme = function (p, persist) {
    if (['light', 'dark', 'system'].indexOf(p) < 0) p = 'system';
    root.dataset.themePreference = p;
    root.dataset.theme = resolve(p);
    if (persist) { try { localStorage.setItem(KEY, p); } catch (e) {} }
    choices.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-choice') === p));
    });
  };
  choices.forEach(function (b) {
    b.addEventListener('click', function () { applyTheme(b.getAttribute('data-theme-choice'), true); });
  });
  if (mq) {
    var onSystemChange = function () { if (readPref() === 'system') applyTheme('system', false); };
    if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }
  applyTheme(readPref(), false);

  var bar = document.getElementById('reading-progress');
  if (bar) {
    var update = function () {
      var max = root.scrollHeight - root.clientHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (root.scrollTop / max) * 100)) : 0;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  var scopes = document.querySelectorAll('[data-filter-scope]');
  scopes.forEach(function (scope) {
    var input = scope.querySelector('[data-filter-input]');
    var cards = Array.prototype.slice.call(scope.querySelectorAll('[data-filter-card]'));
    var chips = Array.prototype.slice.call(scope.querySelectorAll('[data-filter-chip]'));
    var countEl = scope.querySelector('[data-filter-count]');
    var emptyEl = scope.querySelector('[data-empty]');
    var clearEl = scope.querySelector('[data-filter-clear]');
    var embedBlocks = Array.prototype.slice.call(scope.querySelectorAll('[data-embed-block]'));
    var embedSection = scope.querySelector('[data-embed-section]');
    var active = 'all';
    var syncUrl = function () {
      try {
        if (!window.history || !history.replaceState) return;
        var url = new URL(location.href);
        if (active === 'all') url.searchParams.delete('dir');
        else url.searchParams.set('dir', active);
        history.replaceState(null, '', url.toString());
      } catch (e) {}
    };
    var setChips = function (value) {
      chips.forEach(function (other) {
        var on = (other.getAttribute('data-filter-chip') || 'all') === value;
        other.classList.toggle('is-active', on);
        other.setAttribute('aria-pressed', String(on));
      });
    };

    var apply = function () {
      var q = input ? input.value.trim().toLowerCase() : '';
      var shown = 0;
      cards.forEach(function (card) {
        var dirs = (card.getAttribute('data-directions') || '').split(/\s+/).filter(Boolean);
        var text = (card.getAttribute('data-search') || card.textContent || '').toLowerCase();
        var okQuery = !q || text.indexOf(q) !== -1;
        var okDir = active === 'all' || dirs.indexOf(active) !== -1;
        var visible = okQuery && okDir;
        card.hidden = !visible;
        if (visible) shown += 1;
      });
      embedBlocks.forEach(function (block) {
        var own = block.querySelectorAll('[data-filter-card]');
        var any = false;
        for (var i = 0; i < own.length; i++) {
          if (!own[i].hidden) { any = true; break; }
        }
        block.hidden = !any;
      });
      if (embedSection && embedBlocks.length) embedSection.hidden = !embedBlocks.some(function (block) { return !block.hidden; });
      if (countEl) countEl.textContent = String(shown);
      if (emptyEl) emptyEl.hidden = shown > 0;
      if (clearEl) clearEl.hidden = !q;
    };

    if (input) input.addEventListener('input', apply);
    if (clearEl) clearEl.addEventListener('click', function () {
      if (input) { input.value = ''; input.focus(); }
      active = 'all';
      setChips('all');
      syncUrl();
      apply();
    });
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        active = chip.getAttribute('data-filter-chip') || 'all';
        setChips(active);
        syncUrl();
        apply();
      });
    });
    try {
      var initialDir = new URLSearchParams(location.search).get('dir');
      if (initialDir && chips.some(function (c) { return (c.getAttribute('data-filter-chip') || '') === initialDir; })) {
        active = initialDir;
        setChips(initialDir);
      }
    } catch (e) {}
    apply();
  });

  var topicLinks = Array.prototype.slice.call(document.querySelectorAll('[data-topic-filter]'));
  var topicBar = document.querySelector('[data-topic-bar]');
  var topicNameEl = topicBar ? topicBar.querySelector('[data-topic-name]') : null;
  var topicCountEl = topicBar ? topicBar.querySelector('[data-topic-count]') : null;
  var topicSingle = topicBar ? topicBar.querySelector('[data-topic-single]') : null;
  var topicRadar = topicBar ? topicBar.querySelector('[data-topic-radar]') : null;
  var topicLibrary = topicBar ? topicBar.querySelector('[data-topic-library]') : null;
  var topicClear = topicBar ? topicBar.querySelector('[data-topic-clear]') : null;

  var siteScopes = document.querySelectorAll('[data-site-search]');
  siteScopes.forEach(function (scope) {
    var input = scope.querySelector('[data-site-input]');
    var clear = scope.querySelector('[data-site-clear]');
    var items = Array.prototype.slice.call(scope.querySelectorAll('[data-search-item]'));
    var sections = Array.prototype.slice.call(scope.querySelectorAll('[data-search-section]'));
    var topicSections = Array.prototype.slice.call(scope.querySelectorAll('[data-topic-hide]'));
    var status = scope.querySelector('[data-site-status]');
    var empty = scope.querySelector('[data-site-empty]');
    var baseStatus = status ? (status.getAttribute('data-default-text') || status.textContent) : '';
    var activeTopic = '';

    var apply = function () {
      var raw = input ? input.value.trim() : '';
      var q = raw.toLowerCase();
      var shown = 0;
      var topicMatched = 0;
      items.forEach(function (item) {
        var text = (item.getAttribute('data-search') || item.textContent || '').toLowerCase();
        var dirs = (item.getAttribute('data-directions') || '').split(/\s+/).filter(Boolean);
        var okQuery = !q || text.indexOf(q) !== -1;
        var okTopic = !activeTopic || dirs.length === 0 || dirs.indexOf(activeTopic) !== -1;
        var ok = okQuery && okTopic;
        item.hidden = !ok;
        if (ok) {
          shown += 1;
          if (dirs.length > 0) topicMatched += 1;
        }
      });
      sections.forEach(function (section) {
        var own = Array.prototype.slice.call(section.querySelectorAll('[data-search-item]'));
        var any = own.length === 0;
        for (var i = 0; i < own.length; i++) {
          if (!own[i].hidden) { any = true; break; }
        }
        section.hidden = !any;
        if (any && (q || activeTopic) && section.tagName === 'DETAILS') section.open = true;
      });
      topicSections.forEach(function (section) {
        if (activeTopic) section.hidden = true;
      });
      if (clear) clear.hidden = !q;
      var noTopicMatch = Boolean(activeTopic) && topicMatched === 0;
      if (empty) {
        empty.hidden = !(noTopicMatch || (!activeTopic && q && shown === 0));
        if (!empty.hidden) {
          if (activeTopic && !q) empty.textContent = '本期首页还没有归入该方向的内容；可以点击上方「该方向各期雷达」或「该方向单篇精读」查看往期整理。';
          else if (activeTopic) empty.textContent = '当前方向内没有找到与“' + raw + '”相关的内容，试试更短的关键词，或点击“查看全部”恢复全部方向。';
          else empty.textContent = '没有找到相关内容，试试更短的关键词，或点击搜索框右侧的“清除”恢复全部内容。';
        }
      }
      if (topicCountEl) {
        topicCountEl.textContent = activeTopic
          ? (q ? '命中 ' + topicMatched + ' 条' : '共 ' + topicMatched + ' 条内容')
          : '';
      }
      if (status) {
        if (activeTopic) {
          status.textContent = q
            ? (topicMatched > 0 ? '在当前方向内找到 ' + topicMatched + ' 条与“' + raw + '”相关的内容' : '当前方向内没有找到相关内容。')
            : baseStatus;
        } else {
          status.textContent = q
            ? (shown > 0 ? '找到 ' + shown + ' 条与“' + raw + '”相关的内容' : '没有找到相关内容，试试更短的关键词。')
            : baseStatus;
        }
      }
    };

    var setTopic = function (id, opts) {
      var valid = false;
      topicLinks.forEach(function (link) {
        var on = Boolean(id) && link.getAttribute('data-topic-filter') === id;
        link.classList.toggle('is-active', on);
        if (on) {
          valid = true;
          if (topicNameEl) topicNameEl.textContent = link.getAttribute('data-topic-name') || '';
        }
      });
      activeTopic = valid ? id : '';
      if (topicNameEl && !activeTopic) topicNameEl.textContent = '';
      if (topicBar) topicBar.hidden = !activeTopic;
      if (activeTopic) {
        if (topicSingle) topicSingle.href = './single/?dir=' + encodeURIComponent(activeTopic);
        if (topicRadar) topicRadar.href = './radar/#dir-' + encodeURIComponent(activeTopic);
      }
      if (topicLibrary) {
        var libTopics = (topicLibrary.getAttribute('data-library-topics') || '').split(/\s+/).filter(Boolean);
        var hasLib = Boolean(activeTopic) && libTopics.indexOf(activeTopic) !== -1;
        topicLibrary.hidden = !hasLib;
        if (hasLib) topicLibrary.href = './library/' + encodeURIComponent(activeTopic) + '/';
      }
      try {
        var url = new URL(location.href);
        if (activeTopic) url.searchParams.set('topic', activeTopic);
        else url.searchParams.delete('topic');
        if (history.replaceState) history.replaceState(null, '', url.toString());
      } catch (e) {}
      apply();
      if (activeTopic && opts && opts.scroll && topicBar) {
        var y = topicBar.getBoundingClientRect().top + (window.pageYOffset || 0) - 84;
        window.scrollTo({ top: y > 0 ? y : 0, behavior: 'smooth' });
      }
    };

    topicLinks.forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        var id = link.getAttribute('data-topic-filter');
        setTopic(activeTopic === id ? '' : id, { scroll: activeTopic !== id });
      });
    });
    if (topicClear) {
      topicClear.addEventListener('click', function () { setTopic('', { scroll: false }); });
    }
    if (input) input.addEventListener('input', apply);
    if (clear) clear.addEventListener('click', function () {
      if (input) { input.value = ''; input.focus(); }
      apply();
    });
    try {
      var initialTopic = new URLSearchParams(location.search).get('topic');
      if (initialTopic) setTopic(initialTopic, { scroll: false });
    } catch (e) {}
    apply();
  });

  /* ---------- 学习资料库：可信度透镜 / 专注阅读 / 已读 / 灯箱 / 回到顶部 ---------- */
  var toArray = function (list) { return Array.prototype.slice.call(list || []); };

  // 可信度透镜：只切换展示，不改原文
  toArray(document.querySelectorAll('[data-cred-scope]')).forEach(function (scope) {
    var buttons = toArray(scope.querySelectorAll('button[data-cred-lens]'));
    var applyLens = function (lens) {
      if (['all', 'dim', 'verified'].indexOf(lens) < 0) lens = 'all';
      scope.setAttribute('data-cred-lens', lens);
      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-cred-lens') === lens ? 'true' : 'false');
      });
    };
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { applyLens(btn.getAttribute('data-cred-lens')); });
    });
    applyLens(scope.getAttribute('data-cred-lens') || 'all');
  });

  // 专注阅读：隐藏侧栏与目录列
  var focusBtns = toArray(document.querySelectorAll('[data-focus-toggle]'));
  var setFocus = function (on) {
    document.body.classList.toggle('focus-mode', !!on);
    focusBtns.forEach(function (btn) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  };
  focusBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { setFocus(!document.body.classList.contains('focus-mode')); });
  });

  // 已读记录：localStorage 持久化，作用于卡片、侧栏导航项与「标记已读」按钮
  var READ_KEY = 'radar-library-read';
  var readMap = {};
  try { readMap = JSON.parse(localStorage.getItem(READ_KEY) || '{}') || {}; } catch (e) { readMap = {}; }
  var saveRead = function () { try { localStorage.setItem(READ_KEY, JSON.stringify(readMap)); } catch (e) {} };
  var paintRead = function () {
    toArray(document.querySelectorAll('[data-read-key]')).forEach(function (node) {
      var key = node.getAttribute('data-read-key');
      var isRead = !!readMap[key];
      node.classList.toggle('is-read', isRead);
      if (node.hasAttribute('data-read-toggle')) {
        node.setAttribute('aria-pressed', isRead ? 'true' : 'false');
        node.textContent = isRead ? '已读 ✓（点击取消）' : '标记已读';
      }
    });
  };
  toArray(document.querySelectorAll('[data-read-toggle][data-read-key]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-read-key');
      if (readMap[key]) delete readMap[key];
      else readMap[key] = Date.now();
      saveRead();
      paintRead();
    });
  });
  paintRead();

  // 图片灯箱
  var lightbox = document.querySelector('[data-lightbox]');
  if (lightbox) {
    var lbImg = lightbox.querySelector('img');
    var lbCap = lightbox.querySelector('.md-lightbox-caption');
    var closeLightbox = function () {
      lightbox.hidden = true;
      if (lbImg) lbImg.removeAttribute('src');
    };
    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var img = target.closest('.md-img');
      if (img) {
        if (lbImg) {
          lbImg.src = img.currentSrc || img.src;
          lbImg.alt = img.alt || '';
        }
        if (lbCap) lbCap.textContent = img.alt || '';
        lightbox.hidden = false;
        return;
      }
      if (target.closest('[data-lightbox-close]') || target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', function (event) {
      if ((event.key === 'Escape' || event.key === 'Esc') && !lightbox.hidden) closeLightbox();
    });
  }

  // 回到页首
  var backTops = toArray(document.querySelectorAll('[data-back-top]'));
  if (backTops.length) {
    var topBtn = document.querySelector('.to-top[data-back-top]');
    var onScrollTop = function () {
      if (!topBtn) return;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      topBtn.hidden = y < 600;
    };
    window.addEventListener('scroll', onScrollTop, { passive: true });
    onScrollTop();
    backTops.forEach(function (btn) {
      btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    });
  }
})();
/* 资料库 Mermaid 图示运行期：分层布局 + DOM 测量 + SVG 连线 + 缩放适配。
 * 由构建期拼进 assets/site.js（theme.mjs 的 SITE_JS 末尾）；源码保持 ES5 兼容。
 * 无 document 环境（Node 测试）下只暴露分层布局函数 __MMD_RUNTIME__.layoutLayers。 */
(function (global) {
  'use strict';

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  /**
   * 简化分层布局（Sugiyama-lite）：
   *  - 最长路径分层（松弛 n 轮，容忍环）；
   *  - 重心法（barycenter）排序减少交叉；
   *  - 主轴按层排布，交叉轴按邻居重心对齐并去重叠。
   * entities: [{ id, w, h }]；edges: [{ from, to }]；dir: 'LR' | 'TD'
   * 返回 { pos: { id: { x, y, w, h } }, width, height, layers }
   */
  function layoutLayers(entities, edges, dir, gapMain, gapCross) {
    var horizontal = dir === 'LR';
    var n = entities.length;
    var gapM = gapMain > 0 ? gapMain : 44;
    var gapC = gapCross > 0 ? gapCross : 18;
    if (!n) return { pos: {}, width: 0, height: 0, layers: [] };

    var index = {};
    var i;
    for (i = 0; i < n; i++) index[entities[i].id] = i;

    var succ = [];
    var pred = [];
    for (i = 0; i < n; i++) {
      succ.push([]);
      pred.push([]);
    }
    var seen = {};
    var list = edges || [];
    for (var e = 0; e < list.length; e++) {
      var a = index[list[e].from];
      var b = index[list[e].to];
      if (a === undefined || b === undefined || a === b) continue;
      var key = a + '>' + b;
      if (seen[key]) continue;
      seen[key] = 1;
      succ[a].push(b);
      pred[b].push(a);
    }

    // 1) 分层：最长路径（有环时松弛上限 n 轮）
    var rank = [];
    for (i = 0; i < n; i++) rank.push(0);
    for (var iter = 0; iter < n; iter++) {
      var changed = false;
      for (i = 0; i < n; i++) {
        for (var s = 0; s < succ[i].length; s++) {
          var to = succ[i][s];
          if (rank[to] < rank[i] + 1) {
            rank[to] = rank[i] + 1;
            changed = true;
          }
        }
      }
      if (!changed) break;
    }
    var maxRank = 0;
    for (i = 0; i < n; i++) if (rank[i] > maxRank) maxRank = rank[i];
    var layers = [];
    for (i = 0; i <= maxRank; i++) layers.push([]);
    for (i = 0; i < n; i++) layers[rank[i]].push(i);

    // 2) 层内排序：重心法往返扫描
    function orderMap(layer) {
      var map = {};
      for (var j = 0; j < layers[layer].length; j++) map[layers[layer][j]] = j;
      return map;
    }
    function sortLayer(layerIdx, neighbors, refLayer) {
      var arr = layers[layerIdx];
      if (arr.length < 2) return;
      var ref = orderMap(refLayer);
      var meta = {};
      for (var j = 0; j < arr.length; j++) {
        var id = arr[j];
        var ns = neighbors[id] || [];
        var sum = 0;
        var cnt = 0;
        for (var k = 0; k < ns.length; k++) {
          if (ref[ns[k]] !== undefined) {
            sum += ref[ns[k]];
            cnt += 1;
          }
        }
        meta[id] = cnt ? sum / cnt : j;
      }
      arr.sort(function (x, y) {
        return meta[x] - meta[y] || x - y;
      });
    }
    for (var sweep = 0; sweep < 3; sweep++) {
      var k;
      for (k = 1; k <= maxRank; k++) sortLayer(k, pred, k - 1);
      for (k = maxRank - 1; k >= 0; k--) sortLayer(k, succ, k + 1);
    }

    function mainSize(idx) {
      return horizontal ? entities[idx].w : entities[idx].h;
    }
    function crossSize(idx) {
      return horizontal ? entities[idx].h : entities[idx].w;
    }

    // 3) 主轴：每层一个槽位，层内居中
    var layerMain = [];
    for (k = 0; k <= maxRank; k++) {
      var mMax = 0;
      for (var j = 0; j < layers[k].length; j++) mMax = Math.max(mMax, mainSize(layers[k][j]));
      layerMain.push(mMax);
    }
    var layerStart = [];
    var cur = 0;
    for (k = 0; k <= maxRank; k++) {
      layerStart.push(cur);
      cur += layerMain[k] + gapM;
    }
    var mainPos = [];
    for (i = 0; i < n; i++) mainPos.push(0);
    for (k = 0; k <= maxRank; k++) {
      for (j = 0; j < layers[k].length; j++) {
        var idx = layers[k][j];
        mainPos[idx] = layerStart[k] + (layerMain[k] - mainSize(idx)) / 2;
      }
    }

    // 4) 交叉轴：每层内部按顺序排布，再向邻居重心对齐
    var maxCross = 0;
    for (k = 0; k <= maxRank; k++) {
      var total = 0;
      for (j = 0; j < layers[k].length; j++) total += crossSize(layers[k][j]);
      total += gapC * Math.max(0, layers[k].length - 1);
      if (total > maxCross) maxCross = total;
    }
    var crossPos = [];
    for (i = 0; i < n; i++) crossPos.push(0);

    function placeLayer(layerIdx, desired, center) {
      var arr = layers[layerIdx];
      if (!arr.length) return;
      var cursor = 0;
      var positions = [];
      var j;
      for (j = 0; j < arr.length; j++) {
        var id = arr[j];
        var sz = crossSize(id);
        var want = desired && desired[id] !== undefined ? desired[id] - sz / 2 : 0;
        var p = Math.max(cursor, want);
        positions.push(p);
        cursor = p + sz + gapC;
      }
      var minP = Infinity;
      var maxP = -Infinity;
      for (j = 0; j < arr.length; j++) {
        var end = positions[j] + crossSize(arr[j]);
        if (positions[j] < minP) minP = positions[j];
        if (end > maxP) maxP = end;
      }
      var shift = 0;
      if (center) {
        shift = (maxCross - (maxP - minP)) / 2 - minP;
      } else {
        if (maxP > maxCross) shift = maxCross - maxP;
        if (minP + shift < 0) shift = -minP;
      }
      for (j = 0; j < arr.length; j++) crossPos[arr[j]] = positions[j] + shift;
    }

    for (k = 0; k <= maxRank; k++) placeLayer(k, null, true);
    for (var pass = 0; pass < 3; pass++) {
      var forward = pass % 2 === 0;
      for (var step = 0; step <= maxRank; step++) {
        k = forward ? step : maxRank - step;
        var arr = layers[k];
        if (!arr.length) continue;
        var desired = {};
        var any = false;
        for (j = 0; j < arr.length; j++) {
          var id = arr[j];
          var ns = [];
          if (k > 0) ns = ns.concat(pred[id]);
          if (k < maxRank) ns = ns.concat(succ[id]);
          var sum = 0;
          var cnt = 0;
          for (var q = 0; q < ns.length; q++) {
            sum += crossPos[ns[q]] + crossSize(ns[q]) / 2;
            cnt += 1;
          }
          if (cnt) {
            desired[id] = sum / cnt;
            any = true;
          }
        }
        if (any) placeLayer(k, desired, false);
      }
    }

    // 5) 输出坐标
    var pos = {};
    var width = 0;
    var height = 0;
    for (i = 0; i < n; i++) {
      var x = horizontal ? mainPos[i] : crossPos[i];
      var y = horizontal ? crossPos[i] : mainPos[i];
      pos[entities[i].id] = { x: x, y: y, w: entities[i].w, h: entities[i].h };
      if (x + entities[i].w > width) width = x + entities[i].w;
      if (y + entities[i].h > height) height = y + entities[i].h;
    }
    return { pos: pos, width: width, height: height, layers: layers.map(function (arr) { return arr.map(function (idx) { return entities[idx].id; }); }) };
  }

  /* --------------------------------- 运行期 DOM 布局 --------------------------------- */

  var NS = 'http://www.w3.org/2000/svg';
  var PAD = 16;
  var uidSeq = 0;
  var figures = [];

  function round(v) {
    return Math.round(v * 10) / 10;
  }

  function measure(el) {
    var rect = el.getBoundingClientRect();
    return { w: Math.max(48, Math.ceil(rect.width)), h: Math.max(22, Math.ceil(rect.height)) };
  }

  function svgEl(name, attrs) {
    var node = document.createElementNS(NS, name);
    if (attrs) {
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key)) node.setAttribute(key, attrs[key]);
      }
    }
    return node;
  }

  function edgePath(from, to, selfLoop) {
    if (selfLoop) {
      var sx = from.x + from.w;
      var sy = from.y + from.h / 2;
      var r = 26;
      var d = 'M' + round(sx) + ',' + round(sy - 6) + ' C' + round(sx + r) + ',' + round(sy - 26) + ' ' + round(sx + r) + ',' + round(sy + 26) + ' ' + round(sx) + ',' + round(sy + 8);
      return { d: d, labelX: sx + r - 2, labelY: sy - 14, x1: sx, y1: sy, x2: sx, y2: sy + 8 };
    }
    var c1x = from.x + from.w / 2;
    var c1y = from.y + from.h / 2;
    var c2x = to.x + to.w / 2;
    var c2y = to.y + to.h / 2;
    var dx = c2x - c1x;
    var dy = c2y - c1y;
    if (!dx && !dy) {
      dx = 0.01;
      dy = 0.01;
    }
    function borderPoint(rect, cx, cy, ddx, ddy, gap) {
      var ax = Math.abs(ddx);
      var ay = Math.abs(ddy);
      var sxRatio = ax > 0 ? (rect.w / 2 + gap) / ax : Infinity;
      var syRatio = ay > 0 ? (rect.h / 2 + gap) / ay : Infinity;
      var t = Math.min(sxRatio, syRatio);
      return { x: cx + ddx * t, y: cy + ddy * t };
    }
    var p1 = borderPoint(from, c1x, c1y, dx, dy, 3);
    var p2 = borderPoint(to, c2x, c2y, -dx, -dy, 5);
    var horizontal = Math.abs(p2.x - p1.x) >= Math.abs(p2.y - p1.y);
    var span = horizontal ? Math.abs(p2.x - p1.x) : Math.abs(p2.y - p1.y);
    var bend = Math.max(18, span * 0.42);
    var b1x = p1.x;
    var b1y = p1.y;
    var b2x = p2.x;
    var b2y = p2.y;
    if (horizontal) {
      b1x = p1.x + (p2.x >= p1.x ? bend : -bend);
      b2x = p2.x - (p2.x >= p1.x ? bend : -bend);
    } else {
      b1y = p1.y + (p2.y >= p1.y ? bend : -bend);
      b2y = p2.y - (p2.y >= p1.y ? bend : -bend);
    }
    var d = 'M' + round(p1.x) + ',' + round(p1.y) + ' C' + round(b1x) + ',' + round(b1y) + ' ' + round(b2x) + ',' + round(b2y) + ' ' + round(p2.x) + ',' + round(p2.y);
    var labelX = 0.125 * p1.x + 0.375 * b1x + 0.375 * b2x + 0.125 * p2.x;
    var labelY = 0.125 * p1.y + 0.375 * b1y + 0.375 * b2y + 0.125 * p2.y;
    return { d: d, labelX: labelX, labelY: labelY, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
  }

  function initFigure(fig) {
    if (fig.getAttribute('data-mmd-ready') === '1') return;
    var stage = fig.querySelector('[data-mmd-canvas]');
    var viewport = fig.querySelector('.mmd-viewport');
    var sizer = fig.querySelector('.mmd-sizer');
    if (!stage || !viewport || !sizer) return;

    // 构建期已烘焙好坐标与 SVG 连线（data-mmd-static="1"）：只需接管缩放 / 按钮 / 横向滚动提示
    if (fig.getAttribute('data-mmd-static') === '1') {
      var staticW = parseFloat(fig.getAttribute('data-mmd-w')) || 0;
      var staticH = parseFloat(fig.getAttribute('data-mmd-h')) || 0;
      if (!staticW || !staticH) return;
      setupScaling(fig, viewport, sizer, stage, staticW, staticH);
      return;
    }

    var dataEl = fig.querySelector('script.mmd-data');
    if (!dataEl) return;
    var model;
    try {
      model = JSON.parse(dataEl.textContent || '{}');
    } catch (err) {
      return;
    }
    if (!model || !model.edges) return;

    var dir = model.dir === 'LR' ? 'LR' : 'TD';
    var children = Array.prototype.slice.call(stage.children);
    var groupEls = {};
    var nodeEls = {};
    children.forEach(function (el) {
      if (el.hasAttribute('data-group')) groupEls[el.getAttribute('data-group')] = el;
      else if (el.hasAttribute('data-node')) nodeEls[el.getAttribute('data-node')] = el;
    });
    Array.prototype.forEach.call(stage.querySelectorAll('[data-node]'), function (el) {
      var id = el.getAttribute('data-node');
      if (!nodeEls[id]) nodeEls[id] = el;
    });

    // 1) 测量原始节点尺寸（仍在流式降级布局中）
    var nodeSize = {};
    Object.keys(nodeEls).forEach(function (id) {
      nodeSize[id] = measure(nodeEls[id]);
    });

    // 2) 分组内部布局
    var innerInfo = {};
    var groupSize = {};
    var nodeGroup = {};
    (model.groups || []).forEach(function (group) {
      var groupEl = groupEls[group.id];
      if (!groupEl) return;
      var members = (group.nodes || []).filter(function (id) {
        return nodeEls[id];
      });
      members.forEach(function (id) {
        nodeGroup[id] = group.id;
      });
      var memberSet = {};
      members.forEach(function (id) { memberSet[id] = 1; });
      var entities = members.map(function (id) {
        return { id: id, w: nodeSize[id].w, h: nodeSize[id].h };
      });
      var innerEdges = [];
      model.edges.forEach(function (edge) {
        if (memberSet[edge[0]] && memberSet[edge[1]] && edge[0] !== edge[1]) innerEdges.push({ from: edge[0], to: edge[1] });
      });
      var innerDir = groupEl.getAttribute('data-dir') === 'LR' ? 'LR' : groupEl.getAttribute('data-dir') === 'TD' ? 'TD' : dir;
      var res = layoutLayers(entities, innerEdges, innerDir, 30, 14);
      var titleEl = groupEl.querySelector('.mmd-group-title');
      var titleSpan = titleEl ? titleEl.querySelector('span') : null;
      var titleW = titleSpan ? Math.ceil(titleSpan.getBoundingClientRect().width) : 0;
      var padL = 14;
      var padR = 14;
      var padB = 16;
      var padT = 34;
      var contentW = res.width + padL + padR;
      var gw = Math.max(contentW, titleW + 26, 140);
      var gh = padT + res.height + padB;
      var offsetX = padL + Math.max(0, (gw - contentW) / 2);
      innerInfo[group.id] = { pos: res.pos, offsetX: offsetX, offsetY: padT };
      groupSize[group.id] = { w: Math.ceil(gw), h: Math.ceil(gh) };
    });

    // 3) 顶层实体布局（节点 + 分组框）
    var outerEntities = [];
    var outerEdges = [];
    var entityOf = {};
    var groupIds = Object.keys(groupEls);
    groupIds.forEach(function (id) {
      if (!groupSize[id]) return;
      outerEntities.push({ id: id, w: groupSize[id].w, h: groupSize[id].h });
      entityOf[id] = id;
    });
    Object.keys(nodeEls).forEach(function (id) {
      entityOf[id] = nodeGroup[id] || id;
      if (!nodeGroup[id] && !groupEls[id]) {
        outerEntities.push({ id: id, w: nodeSize[id].w, h: nodeSize[id].h });
      }
    });
    model.edges.forEach(function (edge) {
      var a = entityOf[edge[0]];
      var b = entityOf[edge[1]];
      if (a && b && a !== b) outerEdges.push({ from: a, to: b });
    });
    var outer = layoutLayers(outerEntities, outerEdges, dir, dir === 'LR' ? 48 : 34, dir === 'LR' ? 24 : 26);
    var canvasW = Math.ceil(outer.width + PAD * 2);
    var canvasH = Math.ceil(outer.height + PAD * 2);

    // 4) 绝对定位
    stage.style.position = 'relative';
    stage.style.display = 'block';
    stage.style.width = canvasW + 'px';
    stage.style.height = canvasH + 'px';
    stage.style.padding = '0';
    stage.style.gap = '0';
    var rects = {};
    children.forEach(function (el) {
      if (el.hasAttribute('data-group')) {
        var gid = el.getAttribute('data-group');
        var rect = outer.pos[gid];
        if (!rect || !groupSize[gid]) return;
        var gx = round(rect.x + PAD);
        var gy = round(rect.y + PAD);
        el.style.position = 'absolute';
        el.style.left = gx + 'px';
        el.style.top = gy + 'px';
        el.style.width = groupSize[gid].w + 'px';
        el.style.height = groupSize[gid].h + 'px';
        el.style.margin = '0';
        rects[gid] = { x: gx, y: gy, w: groupSize[gid].w, h: groupSize[gid].h };
        var info = innerInfo[gid];
        var group = (model.groups || []).filter(function (g) { return g.id === gid; })[0];
        if (!info || !group) return;
        (group.nodes || []).forEach(function (mid) {
          var p = info.pos[mid];
          var nel = nodeEls[mid];
          if (!p || !nel) return;
          var nx = round(gx + info.offsetX + p.x);
          var ny = round(gy + info.offsetY + p.y);
          nel.style.position = 'absolute';
          nel.style.left = round(info.offsetX + p.x) + 'px';
          nel.style.top = round(info.offsetY + p.y) + 'px';
          nel.style.width = nodeSize[mid].w + 'px';
          nel.style.height = nodeSize[mid].h + 'px';
          nel.style.margin = '0';
          rects[mid] = { x: nx, y: ny, w: nodeSize[mid].w, h: nodeSize[mid].h };
        });
      } else if (el.hasAttribute('data-node')) {
        var nid = el.getAttribute('data-node');
        var nRect = outer.pos[nid];
        if (!nRect) return;
        var x = round(nRect.x + PAD);
        var y = round(nRect.y + PAD);
        el.style.position = 'absolute';
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        el.style.width = nodeSize[nid].w + 'px';
        el.style.height = nodeSize[nid].h + 'px';
        el.style.margin = '0';
        rects[nid] = { x: x, y: y, w: nodeSize[nid].w, h: nodeSize[nid].h };
      }
    });

    // 5) SVG 连线
    uidSeq += 1;
    var uid = 'mmd' + uidSeq;
    var svg = svgEl('svg', {
      class: 'mmd-edges',
      width: canvasW,
      height: canvasH,
      viewBox: '0 0 ' + canvasW + ' ' + canvasH,
      'aria-hidden': 'true',
    });
    var defs = svgEl('defs');
    function marker(id, inner, extra) {
      var mk = svgEl('marker', {
        id: id,
        viewBox: '0 0 10 10',
        refX: extra && extra.refX !== undefined ? extra.refX : 9,
        refY: 5,
        markerWidth: 8,
        markerHeight: 8,
        orient: 'auto-start-reverse',
        markerUnits: 'userSpaceOnUse',
      });
      mk.innerHTML = inner;
      return mk;
    }
    defs.appendChild(marker(uid + '-arrow', '<path d="M0.5,1 L9,5 L0.5,9 z" class="mmd-mk-fill"></path>'));
    defs.appendChild(marker(uid + '-cross', '<path d="M1,1 L9,9 M9,1 L1,9" fill="none" stroke-width="1.8" class="mmd-mk-stroke"></path>', { refX: 5 }));
    defs.appendChild(marker(uid + '-circle', '<circle cx="5" cy="5" r="3.4" fill="none" stroke-width="1.8" class="mmd-mk-stroke"></circle>', { refX: 5 }));
    svg.appendChild(defs);

    var placedLabels = [];
    model.edges.forEach(function (edge) {
      if (edge[6] === 1) return;
      var from = rects[edge[0]];
      var to = rects[edge[1]];
      if (!from || !to) return;
      var path = svgEl('path', { class: 'mmd-edge' });
      var selfLoop = edge[0] === edge[1];
      var geo = edgePath(from, to, selfLoop);
      var kind = edge[3];
      if (kind === 1) path.setAttribute('class', 'mmd-edge is-dotted');
      else if (kind === 2) path.setAttribute('class', 'mmd-edge is-thick');
      if (edge[4] === 1) path.setAttribute('marker-start', 'url(#' + uid + '-arrow)');
      else if (edge[4] === 2) path.setAttribute('marker-start', 'url(#' + uid + '-cross)');
      else if (edge[4] === 3) path.setAttribute('marker-start', 'url(#' + uid + '-circle)');
      if (edge[5] === 1) path.setAttribute('marker-end', 'url(#' + uid + '-arrow)');
      else if (edge[5] === 2) path.setAttribute('marker-end', 'url(#' + uid + '-cross)');
      else if (edge[5] === 3) path.setAttribute('marker-end', 'url(#' + uid + '-circle)');
      path.setAttribute('d', geo.d);
      var tip = document.createElementNS(NS, 'title');
      tip.textContent = edge[0] + ' → ' + edge[1] + (edge[2] ? '：' + edge[2] : '');
      path.appendChild(tip);
      svg.appendChild(path);

      var labelText = edge[2];
      if (!labelText) return;
      var lx = geo.labelX;
      var ly = geo.labelY;
      for (var attempt = 0; attempt < 6; attempt++) {
        var hit = false;
        for (var pi = 0; pi < placedLabels.length; pi++) {
          var pl = placedLabels[pi];
          if (Math.abs(pl.x - lx) < 54 && Math.abs(pl.y - ly) < 20) {
            ly += attempt % 2 === 0 ? 22 : -44;
            hit = true;
            break;
          }
        }
        if (!hit) break;
      }
      placedLabels.push({ x: lx, y: ly });
      var label = document.createElement('span');
      label.className = 'mmd-edge-label';
      label.style.left = round(lx) + 'px';
      label.style.top = round(ly) + 'px';
      label.textContent = labelText;
      stage.appendChild(label);
    });
    stage.insertBefore(svg, stage.firstChild);

    // 6) 缩放 / 适应宽度
    setupScaling(fig, viewport, sizer, stage, canvasW, canvasH);
  }

  /* 缩放 / 适应宽度 / 缩放按钮：静态图示与运行期布局共用 */
  function setupScaling(fig, viewport, sizer, stage, canvasW, canvasH) {
    var zoom = 1;
    var hintEl = fig.querySelector('[data-mmd-hint]');
    function applyScale() {
      var avail = viewport.clientWidth - 32;
      var base = avail > 0 ? Math.min(1, avail / canvasW) : 1;
      // 宽图不再无限缩小以保证可读性：最低 0.78，超出部分横向滚动，可手动再缩小
      if (base < 0.78) base = 0.78;
      var scale = base * zoom;
      sizer.style.width = Math.round(canvasW * scale) + 'px';
      sizer.style.height = Math.round(canvasH * scale) + 'px';
      stage.style.position = 'absolute';
      stage.style.left = '0';
      stage.style.top = '0';
      stage.style.transformOrigin = '0 0';
      stage.style.transform = 'scale(' + round(scale * 1000) / 1000 + ')';
      fig.setAttribute('data-mmd-scale', (Math.round(scale * 100) / 100).toString());
      if (hintEl) hintEl.hidden = canvasW * scale <= viewport.clientWidth + 1;
    }
    Array.prototype.forEach.call(fig.querySelectorAll('[data-mmd-zoom]'), function (btn) {
      btn.addEventListener('click', function () {
        var action = btn.getAttribute('data-mmd-zoom');
        if (action === 'in') zoom = clamp(zoom * 1.14, 0.5, 2.4);
        else if (action === 'out') zoom = clamp(zoom / 1.14, 0.5, 2.4);
        else zoom = 1;
        applyScale();
      });
    });
    fig.setAttribute('data-mmd-ready', '1');
    sizer.style.position = 'relative';
    applyScale();
    figures.push({ fig: fig, applyScale: applyScale });
  }

  function initAll() {
    Array.prototype.forEach.call(document.querySelectorAll('figure.mmd[data-mmd-kind="flow"]'), function (fig) {
      try {
        initFigure(fig);
      } catch (err) {
        /* 单张图失败不影响其他图 */
      }
    });
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(function () {
        for (var i = 0; i < figures.length; i++) figures[i].applyScale();
      });
    }
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        for (var i = 0; i < figures.length; i++) figures[i].applyScale();
      }, 160);
    });
  }

  if (typeof document === 'undefined') {
    global.__MMD_RUNTIME__ = { layoutLayers: layoutLayers, edgePath: edgePath };
    return;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
  global.__MMD_RUNTIME__ = { layoutLayers: layoutLayers, edgePath: edgePath };
})(typeof window !== 'undefined' ? window : globalThis);

