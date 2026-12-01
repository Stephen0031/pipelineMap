(function () {
  var G = window.GUIDES;
  var cacheKey = "sx_live_v1";
  var live = { updated: "", source: "Europe PMC", citations: {}, categories: {} };
  var current = "";
  var path = "";
  var tab = "guide";
  var refreshing = false;
  var repoCacheKey = "sx_repo_v1";
  var doneKey = "sx_done_v1";
  var notesKey = "sx_notes_v1";
  var feedsKey = "sx_feeds_v1";
  var aiKeyName = "sx_ai_key_v1";
  var doneMap = {};
  var notes = [];
  var feeds = { at: "", items: [] };
  var focusStep = "";
  var askDraft = "";
  var askAnswer = "";
  var askFor = "";
  var asking = false;
  var repoCache = {};
  var repoWait = {};
  try { repoCache = JSON.parse(localStorage.getItem(repoCacheKey) || "{}") || {}; } catch (e) { repoCache = {}; }
  try { doneMap = JSON.parse(localStorage.getItem(doneKey) || "{}") || {}; } catch (e) { doneMap = {}; }
  try { notes = JSON.parse(localStorage.getItem(notesKey) || "[]") || []; } catch (e) { notes = []; }
  if (!Array.isArray(notes)) notes = [];
  try {
    var rawFeeds = JSON.parse(localStorage.getItem(feedsKey) || "{}");
    if (rawFeeds && Array.isArray(rawFeeds.items)) feeds = rawFeeds;
  } catch (e) { feeds = { at: "", items: [] }; }
  if (!Array.isArray(feeds.items)) feeds = { at: "", items: [] };

  var titleEl = document.getElementById("title");
  var enEl = document.getElementById("en");
  var statusEl = document.getElementById("status");
  var viewEl = document.getElementById("view");
  var tabsEl = document.getElementById("tabs");
  var navEl = document.getElementById("nav");
  var jumpEl = document.getElementById("jump");
  var qEl = document.getElementById("q");
  var refreshBtn = document.getElementById("refreshBtn");

  function clean(s) {
    var el = document.createElement("textarea");
    el.innerHTML = String(s || "");
    return el.value.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  }

  function cites(n) {
    if (n === 0 || n) return "被引 " + Number(n).toLocaleString("zh-CN");
    return "";
  }

  function literatureNote() {
    var fileAt = (window.LIVE && LIVE.updated) || "";
    var when = live.updated;
    if (!when) return "文献尚未更新。点「立即更新文献」后，新结果只留在这台浏览器。";
    var stamp = new Date(when);
    var text = isNaN(stamp.getTime()) ? when : stamp.toLocaleString("zh-CN", { hour12: false });
    if (fileAt && when > fileAt) return "这台浏览器更新于 " + text + "。别人打开仍是页面自带的文献。";
    return "页面自带的文献，更新于 " + text + "。点按钮只更新这台浏览器。";
  }

  function ageHours(iso) {
    var t = Date.parse(iso || "");
    if (!t) return 1e9;
    return (Date.now() - t) / 36e5;
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(cacheKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function pickLive() {
    var fileLive = window.LIVE || { updated: "", citations: {}, categories: {} };
    var cached = readCache();
    if (cached && (cached.updated || "") > (fileLive.updated || "")) return cached;
    return fileLive;
  }

  function catById(id) {
    for (var i = 0; i < G.categories.length; i++) {
      if (G.categories[i].id === id) return G.categories[i];
    }
    return null;
  }

  function queryText() {
    return (qEl.value || "").trim().toLowerCase();
  }

  function hay(cat) {
    var parts = [cat.name, cat.en, cat.blurb, cat.summary];
    (cat.steps || []).forEach(function (s) {
      parts.push(s.title, s.body, (s.tools || []).join(" "));
    });
    (cat.pipelines || []).forEach(function (p) {
      parts.push(p.name, p.role, p.note || "");
    });
    var flows = (window.WORKFLOWS && WORKFLOWS[cat.id]) || [];
    flows.forEach(function (w) {
      parts.push(w.name, w.kind || "", w.role, w.note || "", w.command || "");
    });
    ((window.ROUTES && ROUTES[cat.id]) || []).forEach(function (r) {
      parts.push(r.name, r.methods || "");
    });
    return parts.join(" ").toLowerCase();
  }

  function routeList(cat) {
    return (window.ROUTES && cat && ROUTES[cat.id]) || [];
  }

  function activeRoute(cat) {
    var all = routeList(cat);
    if (all.length < 2) return null;
    for (var i = 0; i < all.length; i++) if (all[i].id === path) return all[i];
    return all[0];
  }

  function methodRoute(cat) {
    var all = routeList(cat);
    if (!all.length) return null;
    if (all.length < 2) return all[0];
    return activeRoute(cat);
  }

  function chipsFor(step, cat, route) {
    var names = step.tools || [];
    if (!route || !route.tools) return names;
    var known = {};
    (cat.pipelines || []).forEach(function (p) { known[p.name] = 1; });
    return names.filter(function (name) {
      if (route.tools.indexOf(name) >= 0) return true;
      return !known[name];
    });
  }

  function listed(route, key, value) {
    if (!route || !route[key]) return true;
    return route[key].indexOf(value) >= 0;
  }

  function parseHash() {
    var raw = "";
    try { raw = decodeURIComponent((location.hash || "").replace(/^#/, "")); }
    catch (e) { raw = (location.hash || "").replace(/^#/, ""); }
    var cut = raw.indexOf("/");
    var id = cut < 0 ? raw : raw.slice(0, cut);
    return { id: catById(id) ? id : "", path: cut < 0 ? "" : raw.slice(cut + 1) };
  }

  function hashNow() {
    try { return decodeURIComponent((location.hash || "").replace(/^#/, "")); }
    catch (e) { return (location.hash || "").replace(/^#/, ""); }
  }

  function visibleCats() {
    var q = queryText();
    if (!q) return G.categories.slice();
    return G.categories.filter(function (c) { return hay(c).indexOf(q) >= 0; });
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function link(href, text) {
    var a = document.createElement("a");
    a.href = href;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.textContent = text;
    return a;
  }

  function renderNav() {
    var cats = visibleCats();
    var show = {};
    cats.forEach(function (c) { show[c.id] = true; });
    navEl.innerHTML = "";
    var home = el("button", current ? "" : "on", "总览");
    home.type = "button";
    home.addEventListener("click", function () { open(""); });
    navEl.appendChild(home);
    G.groups.forEach(function (g) {
      var inGroup = G.categories.filter(function (c) { return c.group === g.gid && show[c.id]; });
      if (!inGroup.length) return;
      navEl.appendChild(el("div", "nav-group", g.name));
      inGroup.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        if (c.id === current) b.className = "on";
        b.appendChild(el("span", "", c.name));
        b.appendChild(el("small", "", c.en));
        b.addEventListener("click", function () {
          var q = queryText();
          if (q) {
            var hits = hitsFor(c, q);
            if (hits.length) { jumpTo(hits[0]); return; }
          }
          open(c.id);
        });
        navEl.appendChild(b);
      });
    });

    var prev = jumpEl.value;
    jumpEl.innerHTML = "";
    var opt0 = document.createElement("option");
    opt0.value = "";
    opt0.textContent = "总览";
    jumpEl.appendChild(opt0);
    G.groups.forEach(function (g) {
      var inGroup = G.categories.filter(function (c) { return c.group === g.gid && (show[c.id] || c.id === current); });
      if (!inGroup.length) return;
      var og = document.createElement("optgroup");
      og.label = g.name;
      inGroup.forEach(function (c) {
        var o = document.createElement("option");
        o.value = c.id;
        o.textContent = c.name;
        og.appendChild(o);
      });
      jumpEl.appendChild(og);
    });
    jumpEl.value = current && (show[current] || !queryText()) ? current : prev;
    if (jumpEl.value !== current && current && !show[current]) jumpEl.value = current;
  }

  function renderTabs() {
    if (!current) {
      tabsEl.hidden = true;
      tabsEl.innerHTML = "";
      return;
    }
    tabsEl.hidden = false;
    var items = [
      ["guide", "攻略"],
      ["cited", "高引用文献"],
      ["recent", "最新文献"]
    ];
    tabsEl.innerHTML = "";
    items.forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = pair[1];
      if (pair[0] === tab) b.className = "on";
      b.addEventListener("click", function () {
        tab = pair[0];
        render();
      });
      tabsEl.appendChild(b);
    });
  }

  function renderOverview() {
    titleEl.textContent = "流程册";
    enEl.textContent = "按方向整理的现行分析步骤";
    var cats = visibleCats();
    viewEl.innerHTML = "";
    var lead = el("p", "lead", "每一类先写现在实际在用的步骤。有分叉的方向先选数据类型，再展开对应步骤、工具和可复制的方法。文献按被引和发表日期更新，并另收综述，两边互不覆盖。");
    viewEl.appendChild(lead);
    var date = el("p", "caption", "攻略整理于 " + (G.reviewed || "") + "。文献来自 Europe PMC。标题下若写「页面自带」，别人看到的就是这一份；在这台浏览器里更新，不会改到别人打开的页面。");
    viewEl.appendChild(date);
    if (!cats.length) {
      viewEl.appendChild(el("p", "empty", "没有匹配的方向或工具。"));
      return;
    }
    var grid = el("div", "atlas");
    var lastGroup = "";
    var n = 0;
    cats.forEach(function (c) {
      if (c.group !== lastGroup) {
        var gname = "";
        G.groups.forEach(function (g) { if (g.gid === c.group) gname = g.name; });
        grid.appendChild(el("div", "group-label", gname));
        lastGroup = c.group;
      }
      n += 1;
      var card = document.createElement("button");
      card.type = "button";
      var num = n < 10 ? "0" + n : String(n);
      card.appendChild(el("span", "num", num));
      card.appendChild(el("strong", "", c.name));
      card.appendChild(el("em", "", c.en));
      card.appendChild(el("p", "", c.blurb));
      var hits = queryText() ? hitsFor(c, queryText()) : [];
      card.addEventListener("click", function () {
        if (hits.length) jumpTo(hits[0]);
        else open(c.id);
      });
      grid.appendChild(card);
      if (hits.length) {
        var row = el("div", "hits");
        hits.forEach(function (h) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "hit";
          b.textContent = h.label;
          b.addEventListener("click", function () { jumpTo(h); });
          row.appendChild(b);
        });
        grid.appendChild(row);
      }
    });
    viewEl.appendChild(grid);
    var how = document.createElement("details");
    how.className = "how";
    var sum = document.createElement("summary");
    sum.textContent = "每天自动更新怎么跑";
    how.appendChild(sum);
    how.appendChild(el("p", "", "打开本页时，如果文献超过 12 小时，会自动向 Europe PMC 要一次。也可以点「立即更新文献」。每完成一个方向就写入本机，中途关掉仍保留已经更新的部分。"));
    var p2 = el("p", "");
    p2.appendChild(document.createTextNode("要在不打开网页时每天更新，在本目录执行 "));
    var code = document.createElement("code");
    code.textContent = "powershell -NoProfile -ExecutionPolicy Bypass -File .\\update.ps1";
    p2.appendChild(code);
    p2.appendChild(document.createTextNode(" 。加上 -InstallTask 会注册每天 07:30 的任务计划。"));
    how.appendChild(p2);
    viewEl.appendChild(how);
  }

  function chipRow(tools) {
    var row = el("div", "chips");
    (tools || []).forEach(function (name) {
      row.appendChild(el("span", "", name));
    });
    return row;
  }

  function listedFlows(cat, route) {
    return ((window.WORKFLOWS && WORKFLOWS[cat.id]) || []).filter(function (w) {
      return listed(route, "flows", w.name);
    });
  }

  function routeInputs(cat, route) {
    var files = [];
    listedFlows(cat, route).forEach(function (w) {
      var cmd = w.command || "";
      var flagged = /--(?:input-path|input|fasta|gtf|database|databases)\s+(\S+)/g;
      var m;
      while ((m = flagged.exec(cmd))) files.push(m[1].replace(/[",]+$/g, ""));
      var named = /(?:^|[\s"])([A-Za-z0-9_./-]+\.(?:csv|tsv|fa|fasta|fastq\.gz|gtf|bam|gz|db))(?=[\s"]|$)/g;
      while ((m = named.exec(cmd))) files.push(m[1]);
    });
    var seen = {};
    var uniq = [];
    var sheets = [];
    files.forEach(function (f) {
      if (!f || seen[f]) return;
      seen[f] = 1;
      uniq.push(f);
      if (/samplesheet|ids\.csv|manifest\.tsv|databases\.csv/i.test(f)) sheets.push(f);
    });
    var fileText = uniq.join("、");
    if (!fileText && route && route.methods) {
      var cut = route.methods.indexOf("。");
      fileText = cut > 0 ? route.methods.slice(0, cut + 1) : route.methods;
    }
    if (!fileText) fileText = "按方法里写的程序准备输入。";
    return {
      data: route && route.name ? route.name : cat.name,
      files: fileText,
      sheet: sheets.length ? sheets.join("、") + "。列以该流程的 --help 为准。" : "这条路径的命令没有单独的样品表。"
    };
  }

  function routeMarks(cat) {
    var routes = routeList(cat);
    return routes.map(function (r) {
      var marks = [];
      function add(s) {
        s = String(s || "").trim().toLowerCase();
        if (s.length < 2 || marks.indexOf(s) >= 0) return;
        marks.push(s);
      }
      add(r.name);
      if (r.name.indexOf("仅") === 0) add(r.name.slice(1));
      r.name.split(/[与和、\s]+/).forEach(add);
      var others = routes.filter(function (o) { return o !== r; });
      (r.tools || []).forEach(function (t) {
        var shared = others.some(function (o) {
          return (o.tools || []).some(function (x) { return x.toLowerCase() === t.toLowerCase(); });
        });
        if (!shared) add(t);
      });
      var latin = (r.methods || "").match(/[A-Za-z][A-Za-z0-9.+'-]*/g) || [];
      latin.forEach(function (tok) {
        var caps = tok === tok.toUpperCase() && tok.length >= 3;
        var numbered = /[0-9]/.test(tok) && tok.length >= 2;
        if (tok.length < 4 && !caps && !numbered) return;
        var low = tok.toLowerCase();
        var shared = others.some(function (o) {
          if ((o.methods || "").toLowerCase().indexOf(low) >= 0) return true;
          return (o.tools || []).some(function (t) { return t.toLowerCase() === low; });
        });
        if (!shared) add(tok);
      });
      return marks;
    });
  }

  function hasMark(text, mark) {
    if (!mark) return false;
    if (/^[a-z0-9.+'-]+$/.test(mark)) {
      var re = new RegExp("(^|[^a-z0-9])" + mark.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&") + "([^a-z0-9]|$)");
      return re.test(text);
    }
    var from = 0;
    while (from < text.length) {
      var at = text.indexOf(mark, from);
      if (at < 0) return false;
      var prev = at > 0 ? text.charAt(at - 1) : "";
      if (prev && /[\u4e00-\u9fff]/.test(prev)) { from = at + mark.length; continue; }
      return true;
    }
    return false;
  }

  function stepText(cat, route, step) {
    var body = step.body || "";
    var routes = routeList(cat);
    if (!route || routes.length < 2) return body;
    var packs = routeMarks(cat);
    var mine = routes.indexOf(route);
    var parts = body.split("。");
    var kept = [];
    parts.forEach(function (part, i) {
      if (!part.trim()) return;
      var sentence = i < parts.length - 1 ? part + "。" : part;
      var low = sentence.toLowerCase();
      var hit = [];
      packs.forEach(function (marks, idx) {
        if (marks.some(function (m) { return hasMark(low, m); })) hit.push(idx);
      });
      if (!hit.length || hit.indexOf(mine) >= 0) kept.push(sentence);
    });
    var text = kept.join("").trim();
    return text || body;
  }

  function pathForTool(cat, name) {
    var routes = routeList(cat);
    var low = name.toLowerCase();
    for (var i = 0; i < routes.length; i++) {
      if ((routes[i].tools || []).some(function (t) { return t.toLowerCase() === low; })) return routes[i].id;
    }
    return routes[0] ? routes[0].id : "";
  }

  function pathForStep(cat, step, low) {
    var routes = routeList(cat).filter(function (r) {
      return !r.steps || r.steps.indexOf(step.title) >= 0;
    });
    for (var i = 0; i < routes.length; i++) {
      if ((routes[i].tools || []).some(function (t) {
        return low.indexOf(t.toLowerCase()) >= 0 || t.toLowerCase().indexOf(low) >= 0;
      })) return routes[i].id;
    }
    return routes[0] ? routes[0].id : "";
  }

  function hitsFor(cat, q) {
    var low = String(q || "").trim().toLowerCase();
    if (!low) return [];
    var hits = [];
    (cat.pipelines || []).forEach(function (p) {
      var name = p.name.toLowerCase();
      if (name !== low && (p.name + " " + (p.role || "")).toLowerCase().indexOf(low) < 0) return;
      var step = "";
      (cat.steps || []).some(function (s) {
        var inTools = (s.tools || []).some(function (t) { return t.toLowerCase() === name; });
        if (inTools || (s.body || "").toLowerCase().indexOf(name) >= 0) { step = s.title; return true; }
      });
      hits.push({ cat: cat.id, step: step, path: pathForTool(cat, p.name), rank: name === low ? 5 : 3, label: p.name });
    });
    (cat.steps || []).forEach(function (s) {
      var title = (s.title || "").toLowerCase();
      var blob = (s.title + " " + s.body + " " + (s.tools || []).join(" ")).toLowerCase();
      if (blob.indexOf(low) < 0) return;
      var rank = title.indexOf(low) >= 0 ? 2 : 1;
      (s.tools || []).forEach(function (t) { if (t.toLowerCase() === low) rank = 4; });
      hits.push({ cat: cat.id, step: s.title, path: pathForStep(cat, s, low), rank: rank, label: s.title });
    });
    hits.sort(function (a, b) { return b.rank - a.rank; });
    var seen = {};
    var out = [];
    hits.forEach(function (h) {
      var key = h.step + "/" + h.path;
      if (seen[key]) return;
      seen[key] = 1;
      out.push(h);
    });
    return out.slice(0, 3);
  }

  function jumpTo(hit) {
    focusStep = hit.step || "";
    open(hit.cat, hit.path || "");
  }

  function stepDoneId(cat, title) { return cat.id + "/" + title; }

  function renderInputs(cat, route) {
    var info = routeInputs(cat, route);
    var box = el("dl", "inputs");
    box.appendChild(el("dt", "", "数据类型"));
    box.appendChild(el("dd", "", info.data));
    box.appendChild(el("dt", "", "要准备的文件"));
    box.appendChild(el("dd", "", info.files));
    box.appendChild(el("dt", "", "样品表"));
    box.appendChild(el("dd", "", info.sheet));
    return box;
  }

  function saveNotes() {
    try { localStorage.setItem(notesKey, JSON.stringify(notes)); } catch (e) {}
  }

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = "0" + m;
    if (day.length < 2) day = "0" + day;
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function noteSource(url) {
    var host = "";
    try { host = new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch (e) { return "链接"; }
    if (host === "mp.weixin.qq.com") return "微信公众号";
    if (host.indexOf("zhihu.com") >= 0) return "知乎";
    if (host.indexOf("biostars.org") >= 0) return "BioStars";
    if (host.indexOf("github.com") >= 0) return "GitHub";
    if (host.indexOf("biotrainee.com") >= 0) return "生信人";
    return host;
  }

  function notesFor(cat, route, stepTitle) {
    var pathId = route && route.id ? route.id : "";
    return notes.filter(function (n) {
      if (!n || n.cat !== cat.id || (n.path || "") !== pathId) return false;
      if (stepTitle && n.step !== stepTitle) return false;
      return true;
    }).sort(function (a, b) {
      return String(b.date || b.added || "").localeCompare(String(a.date || a.added || ""));
    });
  }

  function splitByAge(list) {
    var cut = todayISO();
    var oldLine = new Date();
    oldLine.setDate(oldLine.getDate() - 180);
    var oldKey = oldLine.getFullYear() + "-" + ("0" + (oldLine.getMonth() + 1)).slice(-2) + "-" + ("0" + oldLine.getDate()).slice(-2);
    var fresh = [];
    var old = [];
    list.forEach(function (n) {
      var day = (n.date || n.added || cut).slice(0, 10);
      if (day < oldKey) old.push(n);
      else fresh.push(n);
    });
    return { fresh: fresh, old: old };
  }

  function saveFeeds() {
    try { localStorage.setItem(feedsKey, JSON.stringify({ at: feeds.at || "", items: feeds.items || [] })); } catch (e) {}
  }

  function isoDay(value) {
    var d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return "";
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = "0" + m;
    if (day.length < 2) day = "0" + day;
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function toolRepo(cat, name) {
    var pipes = (cat && cat.pipelines) || [];
    for (var i = 0; i < pipes.length; i++) {
      if (pipes[i].name === name && pipes[i].repo) return repoSlug(pipes[i].repo);
    }
    var flows = (window.WORKFLOWS && cat && WORKFLOWS[cat.id]) || [];
    for (var j = 0; j < flows.length; j++) {
      if (flows[j].name === name && flows[j].repo) return repoSlug(flows[j].repo);
    }
    return "";
  }

  function autoFor(cat, route, step) {
    var names = chipsFor(step, cat, route).filter(function (name) { return String(name || "").length >= 3; });
    var out = [];
    var seen = {};
    function add(item) {
      if (!item || !item.url || seen[item.url]) return;
      if (!/^https?:\/\//.test(item.url)) return;
      seen[item.url] = 1;
      out.push(item);
    }
    (feeds.items || []).forEach(function (item) {
      var title = String(item.title || "").toLowerCase();
      var hit = names.some(function (name) { return hasMark(title, String(name).toLowerCase()); });
      if (hit) add(item);
    });
    names.forEach(function (name) {
      var info = repoCache[toolRepo(cat, name)];
      if (!info || !info.releaseUrl) return;
      add({
        url: info.releaseUrl,
        title: name + (info.release ? " " + info.release : ""),
        source: "GitHub",
        date: String(info.releaseAt || "").slice(0, 10),
        auto: 1
      });
    });
    out.sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
    return out.slice(0, 4).map(function (item) {
      item.auto = 1;
      return item;
    });
  }

  function pullFeeds() {
    if (/selftest=1/.test(location.search)) return;
    if (feeds.at && ageHours(feeds.at) < 12) return;
    fetch("https://api.stackexchange.com/2.3/questions?order=desc&sort=activity&site=bioinformatics&pagesize=50").then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    }).then(function (data) {
      var items = [];
      var seen = {};
      ((data && data.items) || []).forEach(function (q) {
        var url = String(q.link || "");
        if (!/^https:\/\/([^/]+\.)?stackexchange\.com\//.test(url) || seen[url]) return;
        var title = clean(q.title || "").slice(0, 140);
        if (!title) return;
        seen[url] = 1;
        items.push({
          url: url,
          title: title,
          source: "Bioinformatics SE",
          date: isoDay(new Date((q.creation_date || 0) * 1000)),
          auto: 1
        });
      });
      if (!items.length) return;
      feeds = { at: new Date().toISOString(), items: items };
      saveFeeds();
      fillAutos();
    }).catch(function () {});
  }

  function noteItem(n) {
    var li = el("li", "note-item");
    var line = el("div", "note-line");
    line.appendChild(el("span", "tag", n.auto ? "新链接" : "社区补充"));
    var a = link(n.url, n.title || n.source || n.url);
    line.appendChild(a);
    li.appendChild(line);
    var meta = el("div", "note-meta", (n.source || "") + " · " + (n.date || "").slice(0, 10));
    if (!n.auto) {
      var drop = document.createElement("button");
      drop.type = "button";
      drop.className = "note-drop";
      drop.textContent = "移除";
      drop.addEventListener("click", function () {
        notes = notes.filter(function (item) { return item.id !== n.id; });
        saveNotes();
        render();
      });
      meta.appendChild(document.createTextNode(" · "));
      meta.appendChild(drop);
    }
    li.appendChild(meta);
    return li;
  }

  function noteList(list) {
    var ol = el("ol", "note-list");
    list.forEach(function (n) { ol.appendChild(noteItem(n)); });
    return ol;
  }

  function renderAged(list, oldLabel) {
    var wrap = document.createElement("div");
    var parts = splitByAge(list);
    if (parts.fresh.length) wrap.appendChild(noteList(parts.fresh));
    if (parts.old.length) {
      var fold = document.createElement("details");
      fold.className = "notes-old";
      var sum = document.createElement("summary");
      sum.textContent = oldLabel + " · " + parts.old.length;
      fold.appendChild(sum);
      fold.appendChild(noteList(parts.old));
      wrap.appendChild(fold);
    }
    return wrap;
  }

  function renderStepNotes(cat, route, stepTitle) {
    var list = notesFor(cat, route, stepTitle);
    var step = null;
    (cat.steps || []).forEach(function (s) { if (s.title === stepTitle) step = s; });
    var box = el("div", "step-notes");
    if (list.length) box.appendChild(renderAged(list, "更早的补充"));
    var slot = el("div", "auto-slot");
    slot.setAttribute("data-auto", stepTitle);
    var autos = step ? autoFor(cat, route, step) : [];
    if (autos.length) slot.appendChild(renderAged(autos, "更早的新链接"));
    box.appendChild(slot);
    return box;
  }

  function fillAutos() {
    if (!current || tab !== "guide") return;
    var cat = catById(current);
    if (!cat) return;
    var route = activeRoute(cat) || methodRoute(cat);
    viewEl.querySelectorAll("[data-auto]").forEach(function (slot) {
      var title = slot.getAttribute("data-auto");
      var step = null;
      (cat.steps || []).forEach(function (s) { if (s.title === title) step = s; });
      slot.innerHTML = "";
      if (!step) return;
      var autos = autoFor(cat, route, step);
      if (autos.length) slot.appendChild(renderAged(autos, "更早的新链接"));
    });
  }

  function renderNoteForm(cat, route, steps) {
    var box = document.createElement("details");
    box.className = "note-form";
    var sum = document.createElement("summary");
    sum.textContent = "贴一条链接";
    box.appendChild(sum);
    box.appendChild(el("p", "note", "公开列表里对得上这一步工具名的网址会自动出现在上面，点开是原文。微信文章可以贴在这里。贴上的链接只留在这台浏览器，不改步骤。"));
    var url = document.createElement("input");
    url.name = "url";
    url.type = "url";
    url.placeholder = "https://";
    url.autocomplete = "off";
    var title = document.createElement("input");
    title.name = "title";
    title.type = "text";
    title.placeholder = "标题，可以空着";
    title.maxLength = 120;
    var date = document.createElement("input");
    date.name = "date";
    date.type = "date";
    date.value = todayISO();
    var sel = document.createElement("select");
    sel.name = "step";
    steps.forEach(function (s) {
      var o = document.createElement("option");
      o.value = s.title;
      o.textContent = s.title;
      sel.appendChild(o);
    });
    function field(label, control) {
      var wrap = el("label", "");
      wrap.appendChild(document.createTextNode(label));
      wrap.appendChild(control);
      return wrap;
    }
    var grid = el("div", "note-fields");
    grid.appendChild(field("链接", url));
    grid.appendChild(field("标题", title));
    grid.appendChild(field("日期", date));
    grid.appendChild(field("挂在哪一步", sel));
    box.appendChild(grid);
    var row = el("div", "note-actions");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy";
    btn.textContent = "收进这一步";
    var err = el("p", "note-error", "");
    btn.addEventListener("click", function () {
      err.textContent = "";
      var raw = (url.value || "").trim();
      var parsed;
      try { parsed = new URL(raw); } catch (e) { parsed = null; }
      if (!parsed || (parsed.protocol !== "http:" && parsed.protocol !== "https:")) {
        err.textContent = "请贴一条 http 或 https 链接。";
        return;
      }
      var stepTitle = sel.value;
      var pathId = route && route.id ? route.id : "";
      var exists = notes.some(function (n) {
        return n.cat === cat.id && (n.path || "") === pathId && n.step === stepTitle && n.url === parsed.href;
      });
      if (exists) {
        err.textContent = "这条链接已经挂在这一步上。";
        return;
      }
      notes.push({
        id: String(Date.now()),
        url: parsed.href,
        title: (title.value || "").trim().slice(0, 120),
        source: noteSource(parsed.href),
        date: date.value || todayISO(),
        added: todayISO(),
        cat: cat.id,
        path: pathId,
        step: stepTitle
      });
      saveNotes();
      render();
    });
    row.appendChild(btn);
    box.appendChild(row);
    box.appendChild(err);
    return box;
  }

  function pathKey(cat, route) {
    return cat.id + "/" + ((route && route.id) || "");
  }

  function handbookBrief(cat, route) {
    var info = routeInputs(cat, route);
    var lines = [];
    lines.push("方向：" + cat.name);
    lines.push("路径：" + (route && route.name ? route.name : cat.name));
    var others = routeList(cat).filter(function (r) { return !route || r.id !== route.id; }).map(function (r) { return r.name; });
    if (others.length) lines.push("同一方向的其他路径，只有名字：" + others.join("、"));
    lines.push("数据类型：" + info.data);
    lines.push("要准备的文件：" + info.files);
    lines.push("样品表：" + info.sheet);
    if (cat.summary) lines.push("概述：" + cat.summary);
    if (cat.scope) lines.push("范围：" + cat.scope);
    var steps = (cat.steps || []).filter(function (s) { return listed(route, "steps", s.title); });
    lines.push("步骤：");
    steps.forEach(function (s, i) {
      lines.push((i + 1) + ". " + s.title);
      lines.push(stepText(cat, route, s));
      var tools = chipsFor(s, cat, route);
      if (tools.length) lines.push("工具：" + tools.join("、"));
    });
    if (route && route.methods) lines.push("方法：" + route.methods);
    var flows = listedFlows(cat, route);
    if (flows.length) {
      lines.push("命令：");
      flows.forEach(function (w) {
        lines.push(w.name);
        lines.push(w.command || "");
      });
    }
    return lines.join("\n");
  }

  function renderAsk(cat, route) {
    var box = el("section", "ask");
    box.appendChild(el("h3", "section-title", "按我的数据看这条路径"));
    box.appendChild(el("p", "note", "只根据这一页已经写好的步骤、方法和命令来答，不另编流程。密钥用你自己的 DeepSeek，只留在这台浏览器。"));
    var q = document.createElement("textarea");
    q.name = "question";
    q.rows = 3;
    q.placeholder = "例如：水稻，ONT 30×，另有 Illumina，没有参考基因组";
    q.value = askDraft;
    q.addEventListener("input", function () { askDraft = q.value; });
    box.appendChild(q);
    var keyFold = document.createElement("details");
    keyFold.className = "ask-key";
    var keySum = document.createElement("summary");
    keySum.textContent = "DeepSeek 密钥";
    keyFold.appendChild(keySum);
    var key = document.createElement("input");
    key.type = "password";
    key.name = "key";
    key.autocomplete = "off";
    key.placeholder = "sk-";
    try { key.value = localStorage.getItem(aiKeyName) || ""; } catch (e) { key.value = ""; }
    key.addEventListener("change", function () {
      try {
        if (key.value.trim()) localStorage.setItem(aiKeyName, key.value.trim());
        else localStorage.removeItem(aiKeyName);
      } catch (e2) {}
    });
    keyFold.appendChild(key);
    box.appendChild(keyFold);
    var row = el("div", "note-actions");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy";
    btn.textContent = asking ? "正在回答" : "按这条路径回答";
    btn.disabled = asking;
    var err = el("p", "ask-error", "");
    btn.addEventListener("click", function () {
      err.textContent = "";
      var question = (q.value || "").trim();
      var token = (key.value || "").trim();
      if (!token) {
        err.textContent = "先填写 DeepSeek 密钥。它只保存在这台浏览器。";
        keyFold.open = true;
        return;
      }
      if (!question) {
        err.textContent = "先写你的物种、读长和有没有参考基因组。";
        return;
      }
      try { localStorage.setItem(aiKeyName, token); } catch (e) {}
      var ticket = pathKey(cat, route);
      asking = true;
      btn.disabled = true;
      btn.textContent = "正在回答";
      fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          temperature: 0.2,
          max_tokens: 900,
          messages: [
            {
              role: "system",
              content: "你是流程册的导读。只能使用用户给出的材料回答，材料里没有的工具、步骤、参数和样品表的列都不要写。先用一两句说这条路径适不适合这份数据。若同一方向的另一条路径更合适，只指出那条路径的名字。若问题已经不是这个方向，直接说明并停止。用中文，按材料里的步骤顺序说要做什么，命令只引用材料中已有的命令。"
            },
            { role: "user", content: handbookBrief(cat, route) + "\n\n我的数据：\n" + question }
          ]
        })
      }).then(function (res) {
        return res.json().then(function (data) { return { ok: res.ok, status: res.status, data: data }; });
      }).then(function (pack) {
        asking = false;
        var nowCat = catById(current);
        var nowRoute = nowCat ? (activeRoute(nowCat) || methodRoute(nowCat)) : null;
        if (!nowCat || pathKey(nowCat, nowRoute) !== ticket) {
          render();
          return;
        }
        if (!pack.ok) {
          askAnswer = "";
          err.textContent = pack.status === 401 ? "密钥没有通过。" : pack.status === 402 ? "DeepSeek 余额不足。" : "这次没有连上 DeepSeek。";
          btn.disabled = false;
          btn.textContent = "按这条路径回答";
          return;
        }
        var text = pack.data && pack.data.choices && pack.data.choices[0] && pack.data.choices[0].message && pack.data.choices[0].message.content;
        askAnswer = String(text || "").trim();
        askFor = ticket;
        if (!askAnswer) err.textContent = "没有返回可用的回答。";
        render();
      }).catch(function () {
        asking = false;
        btn.disabled = false;
        btn.textContent = "按这条路径回答";
        err.textContent = "这台浏览器没有连上 DeepSeek。";
      });
    });
    row.appendChild(btn);
    box.appendChild(row);
    box.appendChild(err);
    if (askAnswer && askFor === pathKey(cat, route)) box.appendChild(el("div", "ask-out", askAnswer));
    return box;
  }

  function renderGuide(cat) {
    var route = activeRoute(cat);
    var prose = methodRoute(cat);
    viewEl.innerHTML = "";
    var sheet = el("div", "sheet");
    var head = el("div", "sheet-head");
    var routes = routeList(cat);
    if (routes.length > 1) {
      var bar = el("div", "paths");
      bar.setAttribute("role", "tablist");
      var shown = route ? route.id : routes[0].id;
      routes.forEach(function (r) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = r.name;
        b.setAttribute("data-path", r.id);
        if (r.flows) b.setAttribute("data-flows", String(r.flows.length));
        else b.setAttribute("data-flows", "all");
        if (r.id === shown) b.className = "on";
        b.addEventListener("click", function () { selectPath(r.id); });
        bar.appendChild(b);
      });
      head.appendChild(bar);
    } else if (prose) {
      head.appendChild(el("p", "path-name", prose.name));
    }
    sheet.appendChild(head);
    var body = el("div", "sheet-body");
    var main = el("div", "sheet-main");
    main.appendChild(el("p", "lead", cat.summary));
    if (cat.scope) main.appendChild(el("p", "scope", cat.scope));
    if (prose) main.appendChild(renderInputs(cat, prose));
    main.appendChild(renderAsk(cat, route || prose));
    var steps = (cat.steps || []).filter(function (s) { return listed(route, "steps", s.title); });
    var ol = el("ol", "steps");
    steps.forEach(function (s, i) {
      var li = document.createElement("li");
      li.setAttribute("data-step", s.title);
      var id = stepDoneId(cat, s.title);
      if (doneMap[id]) li.classList.add("done");
      var num = el("div", "step-n", i < 9 ? "0" + (i + 1) : String(i + 1));
      var stepBody = el("div");
      var tick = el("label", "tick");
      var box = document.createElement("input");
      box.type = "checkbox";
      box.checked = !!doneMap[id];
      box.addEventListener("change", function () {
        if (box.checked) doneMap[id] = 1;
        else delete doneMap[id];
        try { localStorage.setItem(doneKey, JSON.stringify(doneMap)); } catch (e) {}
        li.classList.toggle("done", box.checked);
      });
      tick.appendChild(box);
      tick.appendChild(el("h3", "", s.title));
      stepBody.appendChild(tick);
      stepBody.appendChild(el("p", "", stepText(cat, route || prose, s)));
      stepBody.appendChild(chipRow(chipsFor(s, cat, route)));
      stepBody.appendChild(renderStepNotes(cat, route || prose, s.title));
      li.appendChild(num);
      li.appendChild(stepBody);
      ol.appendChild(li);
    });
    if (steps.length) main.appendChild(ol);
    if (steps.length) main.appendChild(renderNoteForm(cat, route || prose, steps));
    var pipes = (cat.pipelines || []).filter(function (p) { return listed(route, "tools", p.name); });
    if (pipes.length) {
      main.appendChild(el("h3", "section-title", "放进方法里的工具"));
      var cards = el("div", "pipes");
      pipes.forEach(function (p) { cards.appendChild(pipeCard(p)); });
      main.appendChild(cards);
    }
    var side = el("aside", "sheet-side");
    if (prose && prose.methods) renderMethods(prose, side, cat);
    renderFlows(cat, route, side);
    body.appendChild(main);
    body.appendChild(side);
    sheet.appendChild(body);
    viewEl.appendChild(sheet);
    if (focusStep) {
      var found = null;
      viewEl.querySelectorAll("[data-step]").forEach(function (node) {
        if (node.getAttribute("data-step") === focusStep) found = node;
      });
      if (found) {
        found.classList.add("find");
        found.scrollIntoView({ block: "start" });
      }
      focusStep = "";
    }
    loadRepos(viewEl);
  }

  function renderMethods(route, parent, cat) {
    var box = el("section", "methods");
    var head = el("div", "methods-bar");
    head.appendChild(el("h3", "", "方法"));
    var actions = el("div", "method-actions");
    var copy = document.createElement("button");
    copy.type = "button";
    copy.className = "copy";
    copy.textContent = "复制方法";
    copy.addEventListener("click", function () { copyText(bundleMethods(route), copy); });
    var exp = document.createElement("button");
    exp.type = "button";
    exp.className = "copy export";
    exp.textContent = "导出一页";
    exp.addEventListener("click", function () {
      if (!exportSheet(cat, route)) exp.textContent = "请允许弹出窗口";
    });
    actions.appendChild(exp);
    actions.appendChild(copy);
    head.appendChild(actions);
    box.appendChild(head);
    box.appendChild(el("p", "", route.methods));
    parent.appendChild(box);
  }

  function pipeCard(p) {
    var card = el("article", "pipe");
    card.setAttribute("data-tool", p.name);
    var head = el("header");
    head.appendChild(el("h3", "", p.name));
    if (p.year) head.appendChild(el("span", "year", String(p.year)));
    var cited = live.citations && p.doi ? live.citations[p.doi] : null;
    if (cited || cited === 0) head.appendChild(el("span", "cites", cites(cited)));
    card.appendChild(head);
    card.appendChild(el("p", "role", p.role));
    if (p.note) card.appendChild(el("p", "note", p.note));
    var slug = repoSlug(p.repo);
    if (slug) card.appendChild(repoLine(slug));
    var links = el("p", "links");
    if (p.doi) links.appendChild(link("https://doi.org/" + p.doi, "论文"));
    if (p.repo) links.appendChild(link(p.repo, "代码"));
    if (links.childNodes.length) card.appendChild(links);
    return card;
  }

  function renderFlows(cat, route, parent) {
    var flows = listedFlows(cat, route);
    if (!flows.length) return;
    parent.appendChild(el("h3", "section-title", "命令"));
    parent.appendChild(el("p", "note", "命令里的样品表和参考序列换成自己的文件。必填参数以该流程的 --help 为准。复制方法时会带上卡片上的 release。"));
    var box = el("div", "pipes");
    flows.forEach(function (w) {
      var card = el("article", "pipe flow");
      var head = el("header");
      head.appendChild(el("h3", "", w.name));
      if (w.kind) head.appendChild(el("span", "year", w.kind));
      card.appendChild(head);
      card.appendChild(el("p", "role", w.role));
      if (w.note) card.appendChild(el("p", "note", w.note));
      var slug = repoSlug(w.repo);
      if (slug) card.appendChild(repoLine(slug));
      if (w.command) card.appendChild(commandBlock(w.name, w.command));
      var links = el("p", "links");
      if (w.repo) links.appendChild(link(w.repo, "代码"));
      if (w.home && w.home !== w.repo) links.appendChild(link(w.home, "文档"));
      if (links.childNodes.length) card.appendChild(links);
      box.appendChild(card);
    });
    parent.appendChild(box);
  }

  function exportSheet(cat, route) {
    var info = routeInputs(cat, route);
    var steps = (cat.steps || []).filter(function (s) { return listed(route, "steps", s.title); });
    var flows = listedFlows(cat, route);
    var page = window.open("", "_blank");
    if (!page) return false;
    function esc(s) {
      return String(s == null ? "" : s).replace(/[&<>]/g, function (c) {
        return c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;";
      });
    }
    var html = [];
    html.push("<h1>" + esc(cat.name) + " · " + esc(info.data) + "</h1>");
    if (cat.summary) html.push("<p>" + esc(cat.summary) + "</p>");
    html.push("<h2>要准备</h2><dl>");
    html.push("<dt>数据类型</dt><dd>" + esc(info.data) + "</dd>");
    html.push("<dt>要准备的文件</dt><dd>" + esc(info.files) + "</dd>");
    html.push("<dt>样品表</dt><dd>" + esc(info.sheet) + "</dd></dl>");
    if (route && route.methods) html.push("<h2>方法</h2><p>" + esc(route.methods) + "</p>");
    if (steps.length) {
      html.push("<h2>步骤</h2><ol>");
      steps.forEach(function (s) {
        var mark = doneMap[stepDoneId(cat, s.title)] ? "已完成。 " : "";
        html.push("<li><strong>" + esc(mark + s.title) + "</strong><p>" + esc(stepText(cat, route, s)) + "</p></li>");
      });
      html.push("</ol>");
    }
    var pipes = (cat.pipelines || []).filter(function (p) { return listed(route, "tools", p.name); });
    if (pipes.length) {
      html.push("<h2>工具和论文</h2><ul>");
      pipes.forEach(function (p) {
        html.push("<li><strong>" + esc(p.name) + "</strong>");
        if (p.year) html.push(" " + esc(String(p.year)));
        if (p.role) html.push("<br>" + esc(p.role));
        if (p.doi) html.push("<br>https://doi.org/" + esc(p.doi));
        html.push("</li>");
      });
      html.push("</ul>");
    }
    var extra = notesFor(cat, route || methodRoute(cat));
    if (extra.length) {
      html.push("<h2>社区补充</h2><ul>");
      extra.forEach(function (n) {
        html.push("<li>" + esc(n.step || "") + " · " + esc(n.source || "") + " · " + esc(n.date || ""));
        html.push("<br>" + esc(n.title || n.url));
        html.push("<br>" + esc(n.url) + "</li>");
      });
      html.push("</ul>");
    }
    var foundAuto = [];
    steps.forEach(function (s) {
      autoFor(cat, route, s).forEach(function (n) {
        foundAuto.push({ step: s.title, item: n });
      });
    });
    if (foundAuto.length) {
      html.push("<h2>新链接</h2><ul>");
      foundAuto.forEach(function (row) {
        html.push("<li>" + esc(row.step) + " · " + esc(row.item.source || "") + " · " + esc(row.item.date || ""));
        html.push("<br>" + esc(row.item.title || row.item.url));
        html.push("<br>" + esc(row.item.url) + "</li>");
      });
      html.push("</ul>");
    }
    if (flows.length) {
      html.push("<h2>命令</h2>");
      flows.forEach(function (f) {
        var card = null;
        viewEl.querySelectorAll("article.flow").forEach(function (node) {
          var h = node.querySelector("h3");
          if (h && h.textContent === f.name) card = node;
        });
        var status = card && card.querySelector(".repo-status");
        html.push("<h3>" + esc(f.name) + "</h3>");
        if (f.role) html.push("<p>" + esc(f.role) + "</p>");
        html.push("<pre>" + esc(pinCommand(f.command, status)) + "</pre>");
      });
    }
    page.document.open();
    page.document.write("<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"utf-8\"><title>" +
      esc(cat.name) + " · " + esc(info.data) + "</title><style>" +
      "body{font:16px/1.65 Palatino,'Songti SC',serif;color:#1c1915;max-width:720px;margin:28px auto;padding:0 16px}" +
      "h1{font-size:26px;font-weight:600;margin:0 0 8px}h2{font-size:18px;margin:22px 0 8px}" +
      "h3{font-size:15px;font-family:Consolas,monospace;margin:14px 0 4px}" +
      "dl{display:grid;grid-template-columns:6.5em 1fr;gap:6px 12px}dt{color:#5e584e}dd{margin:0}" +
      "pre{background:#241c16;color:#f3efe4;padding:10px 12px;white-space:pre-wrap;overflow-wrap:anywhere}" +
      "ol{padding-left:1.2em}li{margin:8px 0}@media print{body{margin:0}}" +
      "</style></head><body>" + html.join("") + "</body></html>");
    page.document.close();
    page.focus();
    setTimeout(function () { try { page.print(); } catch (e) {} }, 200);
    return true;
  }

  function repoLine(slug) {
    var node = el("p", "repo-status", "正在核对仓库");
    node.setAttribute("data-repo", slug);
    return node;
  }

  function commandBlock(name, command) {
    var pre = el("pre", "cmd");
    pre.setAttribute("data-name", name);
    var code = document.createElement("code");
    code.textContent = command;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy";
    btn.textContent = "复制";
    btn.addEventListener("click", function () {
      var status = pre.parentElement && pre.parentElement.querySelector(".repo-status");
      copyText(pinCommand(command, status), btn);
    });
    pre.appendChild(code);
    pre.appendChild(btn);
    return pre;
  }

  function paperList(papers, caption) {
    viewEl.innerHTML = "";
    viewEl.appendChild(el("p", "caption", caption));
    var seenTitle = {};
    papers = (papers || []).filter(function (p) {
      var key = (p.title || "").toLowerCase().replace(/[\s.]+$/g, "");
      if (!key || seenTitle[key]) return false;
      seenTitle[key] = true;
      return true;
    });
    if (!papers.length) {
      var empty = el("p", "empty", "这一栏还没有文献。点「立即更新文献」，或在本目录运行 update.ps1。");
      viewEl.appendChild(empty);
      return;
    }
    var ol = el("ol", "papers");
    papers.forEach(function (p) {
      var li = document.createElement("li");
      var head = el("p", "paper-title");
      if (p.kind === "review") head.appendChild(el("span", "tag", "综述"));
      var href = p.doi ? "https://doi.org/" + p.doi : (p.pmid ? "https://europepmc.org/article/MED/" + p.pmid : "");
      if (href) head.appendChild(link(href, p.title));
      else head.appendChild(el("span", "", p.title));
      li.appendChild(head);
      var bits = [];
      if (p.journal) bits.push(p.journal);
      if (p.year) bits.push(String(p.year));
      if (p.cited || p.cited === 0) bits.push(cites(p.cited));
      var who = shortAuthors(p.authors);
      if (who) bits.push(who);
      li.appendChild(el("p", "meta", bits.join(" · ")));
      ol.appendChild(li);
    });
    viewEl.appendChild(ol);
  }

  function render() {
    statusEl.textContent = literatureNote();
    renderNav();
    renderTabs();
    if (!current) {
      renderOverview();
      document.title = "流程册 · 生信分析攻略";
      showOrigin(null);
      return;
    }
    var cat = catById(current);
    if (!cat) {
      current = "";
      renderOverview();
      return;
    }
    titleEl.textContent = cat.name;
    enEl.textContent = cat.en;
    document.title = cat.name + " · 流程册";
    if (tab === "cited") {
      var cited = (live.categories[cat.id] || {}).cited || [];
      paperList(cited, "工具论文按 Europe PMC 被引排序。带「综述」的是另检的综述，不参与这条排序。现行步骤以攻略为准。");
    } else if (tab === "recent") {
      var recent = (live.categories[cat.id] || {}).recent || [];
      paperList(recent, "按发表日期排列。新论文要看代码是否还在维护、数据是否公开。");
    } else {
      renderGuide(cat);
    }
    showOrigin(cat);
  }

  function showOrigin(cat) {
    if (!window.Origin) return;
    var papers = [];
    var pipes = [];
    var heading = "全册工具";
    if (!cat) {
      G.categories.forEach(function (c) {
        if (c.pipelines && c.pipelines[0]) pipes.push(c.pipelines[0]);
      });
    } else if (tab === "guide") {
      var route = activeRoute(cat);
      heading = route && route.name ? cat.name + " · " + route.name : cat.name;
      pipes = (cat.pipelines || []).filter(function (p) { return listed(route, "tools", p.name); });
    } else {
      heading = cat.name;
      papers = ((live.categories || {})[cat.id] || {})[tab] || [];
    }
    Origin.refresh({
      heading: heading,
      pipelines: pipes,
      papers: papers,
      liveFetch: !/selftest=1/.test(location.search)
    });
  }

  function open(id, pathId) {
    current = id || "";
    path = pathId || "";
    tab = "guide";
    var next = current ? (path ? current + "/" + path : current) : "";
    if (hashNow() !== next) {
      if (next) location.hash = next;
      else if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    }
    render();
  }

  function selectPath(id) {
    path = id || "";
    var next = current ? (path ? current + "/" + path : current) : "";
    if (hashNow() !== next && next) location.hash = next;
    render();
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function normalize(x) {
    return {
      title: clean(x.title),
      year: x.pubYear || "",
      cited: Number(x.citedByCount || 0),
      doi: x.doi || "",
      pmid: x.pmid || "",
      journal: clean(x.journalTitle || ""),
      authors: clean(x.authorString || "")
    };
  }

  function dedupe(list) {
    var seen = {};
    var out = [];
    list.forEach(function (p) {
      if (!p.title) return;
      var key = (p.doi || p.pmid || p.title).toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(p);
    });
    return out;
  }

  function searchEpmc(query, sort, pageSize) {
    var u = new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");
    u.searchParams.set("query", query);
    u.searchParams.set("format", "json");
    u.searchParams.set("resultType", "lite");
    u.searchParams.set("pageSize", String(pageSize || 8));
    u.searchParams.set("sort", sort);
    return fetch(u.toString()).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    }).then(function (data) {
      var raw = data && data.resultList && data.resultList.result;
      var list = !raw ? [] : (Array.isArray(raw) ? raw : [raw]);
      return dedupe(list.map(normalize));
    });
  }

  function mergeReviews(cited, reviews) {
    var seen = {};
    (cited || []).forEach(function (p) {
      seen[(p.doi || p.pmid || p.title || "").toLowerCase()] = 1;
    });
    var extra = [];
    (reviews || []).forEach(function (p) {
      if (extra.length >= 2) return;
      var key = (p.doi || p.pmid || p.title || "").toLowerCase();
      if (!key || seen[key]) return;
      seen[key] = 1;
      extra.push({
        title: p.title,
        year: p.year,
        cited: p.cited,
        doi: p.doi,
        pmid: p.pmid,
        journal: p.journal,
        authors: p.authors,
        kind: "review"
      });
    });
    return extra.concat(cited || []);
  }

  function persistLive(next) {
    live = next;
    try { localStorage.setItem(cacheKey, JSON.stringify(live)); } catch (e) {}
  }

  function refreshLive() {
    if (refreshing) return Promise.resolve();
    refreshing = true;
    refreshBtn.disabled = true;
    var base = pickLive();
    var next = {
      updated: base.updated || "",
      source: "Europe PMC",
      citations: Object.assign({}, base.citations || {}),
      categories: Object.assign({}, base.categories || {})
    };
    var failures = 0;
    var successes = 0;
    var i = 0;
    function remember() {
      if (!successes) return;
      next.updated = new Date().toISOString();
      persistLive(next);
    }
    function stepCat() {
      if (i >= G.categories.length) return Promise.resolve();
      var cat = G.categories[i];
      i += 1;
      statusEl.textContent = "正在更新 " + i + "/" + G.categories.length + " · " + cat.name;
      var prev = next.categories[cat.id] || { cited: [], recent: [] };
      var cited = prev.cited || [];
      var recent = prev.recent || [];
      var citedOk = false;
      return searchEpmc(cat.queryCited, "CITED desc").then(function (rows) {
        cited = rows;
        citedOk = true;
      }).catch(function () {
        failures += 1;
      }).then(function () {
        return sleep(180);
      }).then(function () {
        return searchEpmc(cat.queryRecent, "P_PDATE_D desc").then(function (rows) {
          recent = rows;
        }).catch(function () { failures += 1; });
      }).then(function () {
        if (!cat.queryReview) return [];
        return sleep(180).then(function () {
          return searchEpmc(cat.queryReview, "CITED desc", 4).catch(function () { return []; });
        });
      }).then(function (reviews) {
        if (!citedOk) return;
        next.categories[cat.id] = { cited: mergeReviews(cited, reviews), recent: recent };
        successes += 1;
        remember();
      }).then(function () { return sleep(180).then(stepCat); });
    }
    return stepCat().then(function () {
      var dois = [];
      G.categories.forEach(function (c) {
        (c.pipelines || []).forEach(function (p) {
          if (p.doi && dois.indexOf(p.doi) < 0) dois.push(p.doi);
        });
      });
      var chunks = [];
      for (var k = 0; k < dois.length; k += 12) chunks.push(dois.slice(k, k + 12));
      var ci = 0;
      function stepCite() {
        if (ci >= chunks.length) return Promise.resolve();
        var chunk = chunks[ci];
        ci += 1;
        var q = chunk.map(function (d) { return "DOI:" + d; }).join(" OR ");
        return searchEpmc(q, "CITED desc", 25).then(function (rows) {
          rows.forEach(function (row) {
            if (!row.doi) return;
            var key = row.doi;
            chunk.forEach(function (d) {
              if (d.toLowerCase() === String(row.doi).toLowerCase()) key = d;
            });
            if (next.citations[key] == null || row.cited > next.citations[key]) next.citations[key] = row.cited;
          });
          remember();
        }).catch(function () { failures += 1; }).then(function () {
          return sleep(180).then(stepCite);
        });
      }
      return stepCite().then(function () {
        if (!successes && failures >= G.categories.length) throw new Error("network");
        remember();
        statusEl.textContent = literatureNote();
      });
    }).catch(function () {
      statusEl.textContent = "浏览器没有连上 Europe PMC。现有文献仍可用。在本目录运行 update.ps1 也可以更新。";
    }).then(function () {
      refreshing = false;
      refreshBtn.disabled = false;
      render();
    });
  }

  function shortAuthors(value) {
    var text = String(value || "").trim();
    if (!text) return "";
    if (text.length <= 80) return text;
    return text.slice(0, 78).replace(/,\s*[^,]*$/, "") + " 等";
  }

  function repoSlug(url) {
    var match = String(url || "").match(/^https:\/\/github\.com\/([^/]+)\/([^/#?\s]+)/i);
    if (!match) return "";
    return match[1] + "/" + match[2].replace(/\.git$/, "");
  }

  function saveRepoCache() {
    try { localStorage.setItem(repoCacheKey, JSON.stringify(repoCache)); } catch (e) {}
  }

  function repoFresh(hit) {
    if (!hit || Date.now() - hit.at >= 7 * 864e5) return false;
    if (hit.missing) return true;
    return Object.prototype.hasOwnProperty.call(hit, "releaseUrl");
  }

  function paintRepo(node, info) {
    if (!node || !info) return;
    var bits = [];
    if (info.missing) bits.push("仓库不存在");
    else if (info.archived) bits.push("已归档");
    if (info.release) bits.push(info.release);
    else if (!info.missing) bits.push("暂无 release");
    if (info.pushed) bits.push(String(info.pushed).slice(0, 10) + " 推送");
    node.textContent = bits.join(" · ");
    node.setAttribute("data-release", info.release || "");
    node.setAttribute("data-pushed", info.pushed ? String(info.pushed).slice(0, 10) : "");
  }

  function loadRepos(root) {
    if (/selftest=1/.test(location.search)) return;
    var nodes = root.querySelectorAll("[data-repo]");
    var pending = [];
    Array.prototype.forEach.call(nodes, function (node) {
      var slug = node.getAttribute("data-repo");
      var hit = repoCache[slug];
      if (hit && repoFresh(hit)) paintRepo(node, hit);
      else if (pending.indexOf(slug) < 0) pending.push(slug);
    });
    var index = 0;
    var stopped = false;
    function paintSlug(slug) {
      Array.prototype.forEach.call(root.querySelectorAll("[data-repo]"), function (node) {
        if (node.getAttribute("data-repo") === slug) paintRepo(node, repoCache[slug]);
      });
    }
    function markStopped() {
      Array.prototype.forEach.call(root.querySelectorAll("[data-repo]"), function (node) {
        if (node.textContent === "正在核对仓库") node.textContent = "这次没有查到仓库状态";
      });
    }
    function nextRepo() {
      if (stopped || index >= pending.length) return;
      var slug = pending[index];
      index += 1;
      fetch("https://api.github.com/repos/" + slug, { headers: { Accept: "application/vnd.github+json" } }).then(function (res) {
        if (res.status === 403 || res.status === 429) {
          stopped = true;
          markStopped();
          throw new Error("rate");
        }
        if (res.status === 404) return { missing: true };
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      }).then(function (repo) {
        if (!repo || repo.missing) return { at: Date.now(), missing: true, archived: false, pushed: "", release: "", releaseUrl: "", releaseAt: "" };
        return fetch("https://api.github.com/repos/" + slug + "/releases/latest", {
          headers: { Accept: "application/vnd.github+json" }
        }).then(function (res) {
          if (res.status === 403 || res.status === 429) { stopped = true; return null; }
          if (!res.ok) return null;
          return res.json();
        }).then(function (rel) {
          return {
            at: Date.now(),
            missing: false,
            archived: !!repo.archived,
            pushed: repo.pushed_at || "",
            release: rel && rel.tag_name ? rel.tag_name : "",
            releaseUrl: rel && rel.html_url ? rel.html_url : "",
            releaseAt: rel && rel.published_at ? String(rel.published_at) : ""
          };
        });
      }).then(function (info) {
        if (!info) {
          if (stopped) markStopped();
          return;
        }
        repoCache[slug] = info;
        saveRepoCache();
        paintSlug(slug);
        fillAutos();
      }).catch(function () {}).then(function () {
        if (!stopped) nextRepo();
      });
    }
    nextRepo();
  }

  function pinCommand(command, status) {
    var release = status && status.getAttribute("data-release");
    if (!release || command.indexOf("\n") >= 0 || /(^|\s)-r\s/.test(command)) return command;
    if (command.indexOf("nextflow run ") !== 0) return command;
    return command.replace(/^(nextflow run \S+)/, "$1 -r " + release);
  }

  function bundleMethods(route) {
    var lines = [];
    if (route && route.methods) lines.push(route.methods);
    var cards = viewEl.querySelectorAll("article.flow");
    var started = false;
    Array.prototype.forEach.call(cards, function (card) {
      var code = card.querySelector(".cmd code");
      if (!code) return;
      if (!started) {
        lines.push("");
        lines.push("命令：");
        started = true;
      }
      var status = card.querySelector(".repo-status");
      var name = card.querySelector("h3").textContent;
      var suffix = "";
      if (status && status.textContent && status.textContent !== "正在核对仓库" && status.textContent !== "这次没有查到仓库状态") {
        suffix = "（" + status.textContent + "）";
      }
      lines.push(name + suffix);
      lines.push(pinCommand(code.textContent, status));
    });
    return lines.join("\n");
  }

  function copyText(text, btn) {
    var previous = btn.textContent;
    function done() {
      btn.textContent = "已复制";
      setTimeout(function () { btn.textContent = previous; }, 1200);
    }
    function fallback() {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-999px";
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      area.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  function selfTest() {
    var issues = [];
    if (!G || !G.categories || G.categories.length < 18) issues.push("count");
    var ids = {};
    G.categories.forEach(function (c) {
      if (ids[c.id]) issues.push("dup " + c.id);
      ids[c.id] = 1;
      if (!c.steps || c.steps.length < 3) issues.push("steps " + c.id);
      if (!c.pipelines || c.pipelines.length < 2) issues.push("pipes " + c.id);
      if (!c.queryCited || !c.queryRecent || !c.queryReview) issues.push("query " + c.id);
      var routes = (window.ROUTES && ROUTES[c.id]) || [];
      if (!routes.length || !routes[0].methods) issues.push("methods " + c.id);
      routes.forEach(function (r) {
        (r.steps || []).forEach(function (title) {
          var found = (c.steps || []).some(function (s) { return s.title === title; });
          if (!found) issues.push("routestep " + c.id + " " + title);
        });
        (r.tools || []).forEach(function (name) {
          var found = (c.pipelines || []).some(function (p) { return p.name === name; });
          if (!found) issues.push("routetool " + c.id + " " + name);
        });
        (r.flows || []).forEach(function (name) {
          var found = ((window.WORKFLOWS && WORKFLOWS[c.id]) || []).some(function (w) { return w.name === name; });
          if (!found) issues.push("routeflow " + c.id + " " + name);
        });
      });
      (c.pipelines || []).forEach(function (p) {
        if (!p.name || !p.role) issues.push("pipe " + c.id);
        if (p.doi && !/^10\.\S+\/\S+$/.test(p.doi)) issues.push("doi " + p.doi);
      });
      var flows = (window.WORKFLOWS && WORKFLOWS[c.id]) || [];
      if (flows.length < 1) issues.push("flow " + c.id);
      flows.forEach(function (w) {
        if (!w.name || !w.role || !w.repo || !w.command) issues.push("flowitem " + c.id);
        if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(w.repo)) issues.push("repo " + w.name);
      });
      open(c.id);
      if (titleEl.textContent !== c.name) issues.push("title " + c.id);
      if (!viewEl.querySelector(".steps")) issues.push("dom " + c.id);
      if (!viewEl.querySelector(".pipe")) issues.push("card " + c.id);
      if (!viewEl.querySelector(".methods")) issues.push("methoddom " + c.id);
      var onPath = viewEl.querySelector(".paths button.on");
      if (!viewEl.querySelector(".flow")) {
        if (!onPath || onPath.getAttribute("data-flows") !== "0") issues.push("flowdom " + c.id);
      }
    });
    open("");
    if (viewEl.querySelectorAll(".atlas button").length !== G.categories.length) issues.push("atlas");
    qEl.value = "hifiasm";
    render();
    if (visibleCats().length < 1) issues.push("search");
    var hit = viewEl.querySelector(".hit");
    if (!hit) issues.push("hit");
    else hit.click();
    if (hashNow().indexOf("assembly/hifi") < 0) issues.push("hit path");
    var found = viewEl.querySelector(".steps li.find");
    if (!found || found.textContent.indexOf("hifiasm") < 0) issues.push("hit step");
    if (found && found.textContent.indexOf("短读长") >= 0) issues.push("hit trim");
    qEl.value = "";
    open("metagenome");
    tab = "cited";
    render();
    var note = "";
    if (live.updated) {
      var papers = ((live.categories || {}).metagenome || {}).cited || [];
      if (!papers.length) issues.push("no metagenome papers");
      else note = papers[0].title.slice(0, 70) + " c=" + papers[0].cited;
    } else note = "live=empty";
    var sw = document.documentElement.scrollWidth;
    var iw = window.innerWidth;
    if (sw > iw + 2) issues.push("overflow " + sw + ">" + iw);
    if (!window.Origin || Origin.landCount() < 30) issues.push("map " + (window.Origin ? Origin.landCount() : 0));
    if (!document.getElementById("originList")) issues.push("origin");
    open("assembly");
    if (!viewEl.querySelector(".paths")) issues.push("paths");
    if (!viewEl.querySelector(".cmd code")) issues.push("cmd");
    var ontBtn = null;
    viewEl.querySelectorAll(".paths button").forEach(function (b) {
      if (b.getAttribute("data-path") === "ont") ontBtn = b;
    });
    if (!ontBtn) issues.push("ont path");
    else ontBtn.click();
    var inputs = viewEl.querySelector(".inputs");
    if (!inputs || inputs.textContent.indexOf("ONT") < 0 || inputs.textContent.indexOf("ont.fastq.gz") < 0) issues.push("inputs");
    if (!viewEl.querySelector(".export")) issues.push("export");
    var stepTextNow = "";
    viewEl.querySelectorAll(".steps p").forEach(function (p) { stepTextNow += p.textContent; });
    if (stepTextNow.indexOf("hifiasm") >= 0 || stepTextNow.indexOf("达不到染色体") >= 0) issues.push("ont trim");
    if (stepTextNow.indexOf("Flye") < 0) issues.push("ont sentence");
    if (!viewEl.querySelector(".tick input")) issues.push("tick");
    if (!viewEl.querySelector(".note-form")) issues.push("noteform");
    else {
      var urlIn = viewEl.querySelector(".note-form input[name=url]");
      var titleIn = viewEl.querySelector(".note-form input[name=title]");
      var stepSel = viewEl.querySelector(".note-form select");
      urlIn.value = "https://mp.weixin.qq.com/s/selftest";
      titleIn.value = "selftest-note";
      if (stepSel.options.length) stepSel.value = stepSel.options[0].value;
      viewEl.querySelector(".note-form button").click();
      var hung = null;
      viewEl.querySelectorAll(".step-notes a").forEach(function (a) {
        if (a.textContent === "selftest-note") hung = a;
      });
      if (!hung) issues.push("note add");
      var body = "";
      viewEl.querySelectorAll(".steps > li > div > p").forEach(function (p) { body += p.textContent; });
      if (body.indexOf("selftest-note") >= 0) issues.push("note leak");
      if (hung) {
        var item = hung.parentElement;
        while (item && !item.classList.contains("note-item")) item = item.parentElement;
        var drop = item && item.querySelector(".note-drop");
        if (drop) drop.click();
      }
      var still = false;
      viewEl.querySelectorAll(".step-notes a").forEach(function (a) {
        if (a.textContent === "selftest-note") still = true;
      });
      if (still) issues.push("note remove");
      var keptFeeds = (feeds.items || []).slice();
      feeds.items = [{
        url: "https://bioinformatics.stackexchange.com/questions/1",
        title: "Flye selftest-feed",
        source: "Bioinformatics SE",
        date: todayISO(),
        auto: 1
      }];
      render();
      var feedLink = null;
      viewEl.querySelectorAll(".auto-slot a").forEach(function (a) {
        if (a.textContent === "Flye selftest-feed") feedLink = a;
      });
      if (!feedLink) issues.push("feed");
      else if (feedLink.href.indexOf("bioinformatics.stackexchange.com/questions/1") < 0) issues.push("feed url");
      var feedBody = "";
      viewEl.querySelectorAll(".steps > li > div > p").forEach(function (p) { feedBody += p.textContent; });
      if (feedBody.indexOf("selftest-feed") >= 0) issues.push("feed leak");
      var hifiBtn = null;
      viewEl.querySelectorAll(".paths button").forEach(function (b) {
        if (b.getAttribute("data-path") === "hifi") hifiBtn = b;
      });
      if (hifiBtn) hifiBtn.click();
      var onHifi = false;
      viewEl.querySelectorAll(".auto-slot a").forEach(function (a) {
        if (a.textContent === "Flye selftest-feed") onHifi = true;
      });
      if (onHifi) issues.push("feed path");
      feeds.items = keptFeeds;
      var backOnt = null;
      viewEl.querySelectorAll(".paths button").forEach(function (b) {
        if (b.getAttribute("data-path") === "ont") backOnt = b;
      });
      if (backOnt) backOnt.click();
      if (!viewEl.querySelector(".ask")) issues.push("ask");
      else {
        var askBefore = "";
        viewEl.querySelectorAll(".steps > li > div > p").forEach(function (p) { askBefore += p.textContent; });
        var keyIn = viewEl.querySelector(".ask input[name=key]");
        var qIn = viewEl.querySelector(".ask textarea");
        if (keyIn) keyIn.value = "";
        if (qIn) qIn.value = "ONT 植物";
        viewEl.querySelector(".ask button").click();
        var askErr = viewEl.querySelector(".ask-error");
        if (!askErr || askErr.textContent.indexOf("密钥") < 0) issues.push("ask key");
        var askAfter = "";
        viewEl.querySelectorAll(".steps > li > div > p").forEach(function (p) { askAfter += p.textContent; });
        if (askBefore !== askAfter) issues.push("ask leak");
      }
    }
    if (statusEl.textContent.indexOf("这台浏览器") < 0) issues.push("live note");
    if (viewEl.querySelector('[data-tool="hifiasm"]')) issues.push("hifi leak");
    if (!viewEl.querySelector('[data-tool="Flye"]')) issues.push("flye");
    if (hashNow().indexOf("assembly/ont") < 0) issues.push("hash path");
    open("qc");
    tab = "cited";
    render();
    var cited0 = (((live.categories || {}).qc || {}).cited || [])[0];
    var meta = viewEl.querySelector(".papers .meta");
    if (cited0 && cited0.authors && meta && meta.textContent.indexOf(cited0.authors.split(",")[0]) < 0) {
      issues.push("authors");
    }
    var box = document.getElementById("selftest");
    box.hidden = false;
    box.textContent = (issues.length ? "FAIL " + issues.join("; ") : "PASS " + G.categories.length) +
      " w=" + iw + " sw=" + sw + " " + note;
  }

  qEl.addEventListener("input", function () { render(); });
  qEl.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var q = queryText();
    if (!q) return;
    var best = null;
    visibleCats().forEach(function (c) {
      hitsFor(c, q).forEach(function (h) {
        if (!best || h.rank > best.rank) best = h;
      });
    });
    if (!best) return;
    e.preventDefault();
    jumpTo(best);
  });
  jumpEl.addEventListener("change", function () { open(jumpEl.value); });
  refreshBtn.addEventListener("click", function () { refreshLive(); });
  window.addEventListener("hashchange", function () {
    var parsed = parseHash();
    if (parsed.id !== current) {
      current = parsed.id;
      path = parsed.path;
      tab = "guide";
      render();
    } else if (parsed.path !== path) {
      path = parsed.path;
      render();
    }
  });

  var originFold = document.getElementById("originFold");
  if (originFold) {
    originFold.addEventListener("toggle", function () {
      if (originFold.open) showOrigin(current ? catById(current) : null);
    });
  }

  live = pickLive();
  var start = parseHash();
  current = start.id;
  path = start.path;
  render();
  if (ageHours(live.updated) > 12 && !/selftest=1/.test(location.search)) refreshLive();
  pullFeeds();
  if (/selftest=1/.test(location.search)) selfTest();
})();
