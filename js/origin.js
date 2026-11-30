(function () {
  var svg = document.getElementById("world");
  var listEl = document.getElementById("originList");
  var titleEl = document.getElementById("originTitle");
  var noteEl = document.getElementById("originNote");
  var countEl = document.getElementById("originCount");
  var dotEl = document.getElementById("originDot");
  var tipEl = document.getElementById("originTip");
  if (!svg) return;

  var NS = "http://www.w3.org/2000/svg";
  var W = 1000;
  var H = 500;
  var minLat = -56;
  var maxLat = 84;
  var cacheKey = "sx_geo_v1";
  var cache = {};
  var job = 0;
  var lastKey = "";
  var pinById = {};

  try { cache = JSON.parse(localStorage.getItem(cacheKey) || "{}") || {}; } catch (e) { cache = {}; }

  var ZH = {
    US: "美国", CN: "中国", GB: "英国", DE: "德国", FR: "法国", JP: "日本", CA: "加拿大",
    AU: "澳大利亚", NL: "荷兰", CH: "瑞士", SE: "瑞典", DK: "丹麦", NO: "挪威", FI: "芬兰",
    IT: "意大利", ES: "西班牙", KR: "韩国", IN: "印度", SG: "新加坡", IL: "以色列",
    BR: "巴西", RU: "俄罗斯", BE: "比利时", AT: "奥地利", IE: "爱尔兰", NZ: "新西兰",
    TW: "台湾", HK: "中国香港", PT: "葡萄牙", PL: "波兰", CZ: "捷克", HU: "匈牙利",
    ZA: "南非", MX: "墨西哥", AR: "阿根廷", CL: "智利", TH: "泰国", MY: "马来西亚",
    SA: "沙特阿拉伯", AE: "阿联酋", EG: "埃及", TR: "土耳其", GR: "希腊", UA: "乌克兰",
    RO: "罗马尼亚", IS: "冰岛", LU: "卢森堡", EE: "爱沙尼亚", SI: "斯洛文尼亚",
    SK: "斯洛伐克", HR: "克罗地亚", RS: "塞尔维亚", BG: "保加利亚", LT: "立陶宛",
    LV: "拉脱维亚", ID: "印度尼西亚", PH: "菲律宾", VN: "越南", PK: "巴基斯坦",
    IR: "伊朗", QA: "卡塔尔", KW: "科威特", NG: "尼日利亚", KE: "肯尼亚", MA: "摩洛哥",
    CO: "哥伦比亚", PE: "秘鲁", UY: "乌拉圭", CR: "哥斯达黎加", CY: "塞浦路斯"
  };

  function proj(lon, lat) {
    var x = ((Number(lon) + 180) / 360) * W;
    var clamped = Math.max(minLat, Math.min(maxLat, Number(lat)));
    var y = ((maxLat - clamped) / (maxLat - minLat)) * H;
    return [x, y];
  }

  function el(name, attrs) {
    var node = document.createElementNS(NS, name);
    if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  function drawBase() {
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var grid = el("g", { "class": "graticule", fill: "none" });
    for (var lon = -180; lon <= 180; lon += 30) {
      var x = proj(lon, 0)[0];
      grid.appendChild(el("line", { x1: x, y1: 0, x2: x, y2: H }));
    }
    for (var lat = -30; lat <= 60; lat += 30) {
      var y = proj(0, lat)[1];
      grid.appendChild(el("line", { x1: 0, y1: y, x2: W, y2: y }));
    }
    svg.appendChild(grid);
    var lands = el("g", { "class": "lands", "fill-rule": "evenodd" });
    (window.WORLD || []).forEach(function (feature) {
      (feature[1] || []).forEach(function (poly) {
        var d = "";
        (poly || []).forEach(function (ring) {
          for (var i = 0; i < ring.length; i += 2) {
            var pt = proj(ring[i], ring[i + 1]);
            d += (i === 0 ? "M" : "L") + pt[0].toFixed(1) + " " + pt[1].toFixed(1);
          }
          d += "Z";
        });
        if (d) lands.appendChild(el("path", { "class": "land", d: d }));
      });
    });
    svg.appendChild(lands);
    svg.appendChild(el("g", { id: "pins" }));
  }

  function save() {
    try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch (e) {}
  }

  function normDoi(doi) {
    return String(doi || "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim().toLowerCase();
  }

  function shortTitle(text) {
    var s = String(text || "").replace(/\s+/g, " ").trim();
    if (s.length > 72) return s.slice(0, 71) + "…";
    return s;
  }

  function countryName(code, fallback) {
    if (ZH[code]) return ZH[code];
    return fallback || code || "";
  }

  function collect(opts) {
    var rows = [];
    var seen = {};
    function push(doi, title) {
      var id = normDoi(doi);
      if (!id || seen[id]) return;
      seen[id] = true;
      rows.push({ doi: id, title: shortTitle(title) });
    }
    (opts.pipelines || []).forEach(function (p) { push(p.doi, p.name); });
    (opts.papers || []).forEach(function (p) { push(p.doi, p.title); });
    return rows.slice(0, 24);
  }

  function getJson(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    });
  }

  function chunk(list, size) {
    var out = [];
    for (var i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
  }

  function instIdsOf(work) {
    var authors = work.authorships || [];
    var chosen = authors.filter(function (a) { return a.is_corresponding; });
    if (!chosen.length && authors[0]) chosen = [authors[0]];
    var ids = [];
    chosen.slice(0, 2).forEach(function (author) {
      (author.institutions || []).slice(0, 2).forEach(function (inst) {
        if (!inst || !inst.id) return;
        var id = String(inst.id).split("/").pop();
        if (id && ids.indexOf(id) < 0) ids.push(id);
      });
    });
    return ids.slice(0, 3);
  }

  function fetchMissing(dois) {
    var missing = dois.filter(function (d) { return !cache[d] || !cache[d].ready; });
    if (!missing.length) return Promise.resolve();
    return chunk(missing, 20).reduce(function (chain, part) {
      return chain.then(function () {
        var filter = "doi:" + part.join("|");
        var url = "https://api.openalex.org/works?filter=" + encodeURIComponent(filter) + "&select=ids,authorships,primary_location&per-page=50";
        return getJson(url).then(function (data) {
          var found = {};
          ((data && data.results) || []).forEach(function (work) {
            var doi = normDoi(work.ids && work.ids.doi);
            if (!doi) return;
            var source = work.primary_location && work.primary_location.source;
            found[doi] = {
              ready: true,
              journal: source && source.display_name ? source.display_name : "",
              inst: instIdsOf(work),
              places: []
            };
          });
          part.forEach(function (doi) {
            cache[doi] = found[doi] || { ready: true, journal: "", inst: [], places: [] };
          });
        });
      });
    }, Promise.resolve()).then(function () {
      var ids = [];
      missing.forEach(function (doi) {
        ((cache[doi] && cache[doi].inst) || []).forEach(function (id) {
          if (ids.indexOf(id) < 0) ids.push(id);
        });
      });
      if (!ids.length) { save(); return; }
      return chunk(ids, 40).reduce(function (chain, part) {
        return chain.then(function () {
          var url = "https://api.openalex.org/institutions?filter=" + encodeURIComponent("openalex:" + part.join("|")) + "&select=id,display_name,country_code,geo&per-page=50";
          return getJson(url).then(function (data) {
            var byId = {};
            ((data && data.results) || []).forEach(function (inst) {
              var id = String(inst.id || "").split("/").pop();
              var geo = inst.geo || {};
              byId[id] = {
                id: id,
                name: inst.display_name || "",
                code: inst.country_code || geo.country_code || "",
                country: countryName(inst.country_code || geo.country_code, geo.country),
                city: geo.city || "",
                lat: geo.latitude,
                lon: geo.longitude
              };
            });
            missing.forEach(function (doi) {
              var row = cache[doi];
              if (!row) return;
              row.places = (row.inst || []).map(function (id) { return byId[id]; }).filter(function (p) {
                return p && p.lat != null && p.lon != null;
              });
            });
          });
        });
      }, Promise.resolve()).then(save);
    });
  }

  function paint(rows) {
    var pins = document.getElementById("pins");
    pins.innerHTML = "";
    pinById = {};
    listEl.innerHTML = "";
    var groups = {};
    var located = 0;
    rows.forEach(function (row) {
      var info = cache[row.doi] || {};
      var place = (info.places || [])[0];
      var li = document.createElement("li");
      var name = document.createElement("strong");
      name.textContent = place ? place.name : (info.journal || row.title || "文献");
      li.appendChild(name);
      var where = document.createElement("span");
      if (place) {
        var bits = [];
        if (place.city) bits.push(place.city);
        if (place.country) bits.push(place.country);
        where.textContent = bits.join(" · ");
        located += 1;
      } else {
        where.textContent = info.ready ? "机构坐标未收录" : "正在定位";
      }
      li.appendChild(where);
      var via = document.createElement("em");
      via.textContent = (info.journal || "期刊未标注") + " · Europe PMC";
      li.appendChild(via);
      if (row.title && (!place || row.title !== place.name)) {
        var paper = document.createElement("b");
        paper.textContent = row.title;
        li.appendChild(paper);
      }
      if (place) {
        li.dataset.pin = place.id;
        li.addEventListener("mouseenter", function () { highlight(place.id); });
        li.addEventListener("mouseleave", function () { highlight(""); });
      }
      listEl.appendChild(li);
      if (!place) return;
      if (!groups[place.id]) groups[place.id] = { place: place, n: 0, titles: [] };
      groups[place.id].n += 1;
      groups[place.id].titles.push(row.title);
    });
    Object.keys(groups).forEach(function (id, index) {
      var g = groups[id];
      var pt = proj(g.place.lon, g.place.lat);
      var node = el("g", { "class": "pin", transform: "translate(" + pt[0].toFixed(1) + " " + pt[1].toFixed(1) + ")" });
      node.style.animationDelay = "0ms, " + ((index % 5) * 180) + "ms";
      var boxW = svg.getBoundingClientRect().width || W;
      var unit = W / boxW;
      var px = 4 + Math.min(1, Math.log(g.n + 1) * 0.45);
      var r = px * unit;
      node.appendChild(el("circle", { "class": "pulse", r: (r + 2.2 * unit).toFixed(1) }));
      node.appendChild(el("circle", { "class": "halo", r: (r + 1.8 * unit).toFixed(1) }));
      node.appendChild(el("circle", { "class": "dot", r: r.toFixed(1) }));
      node.addEventListener("mouseenter", function (ev) {
        highlight(id);
        tipEl.hidden = false;
        tipEl.textContent = g.place.name + " · " + [g.place.city, g.place.country].filter(Boolean).join(" · ") + " · " + g.n + " 篇";
        moveTip(ev);
      });
      node.addEventListener("mousemove", moveTip);
      node.addEventListener("mouseleave", function () {
        highlight("");
        tipEl.hidden = true;
      });
      pins.appendChild(node);
      pinById[id] = node;
    });
    var nPin = Object.keys(groups).length;
    countEl.textContent = rows.length ? (nPin + " 个机构 · " + rows.length + " 篇") : "还没有可定位的文献";
    return located;
  }

  function moveTip(ev) {
    var board = svg.parentNode.getBoundingClientRect();
    tipEl.style.left = (ev.clientX - board.left + 12) + "px";
    tipEl.style.top = (ev.clientY - board.top + 12) + "px";
  }

  function highlight(id) {
    Object.keys(pinById).forEach(function (key) {
      pinById[key].classList.toggle("on", key === id);
    });
    Array.prototype.forEach.call(listEl.children, function (li) {
      li.classList.toggle("on", !!id && li.dataset.pin === id);
    });
  }

  function setLive(on) {
    dotEl.classList.toggle("settled", !on);
  }

  function refresh(opts) {
    opts = opts || {};
    var rows = collect(opts);
    var key = (opts.heading || "") + "|" + rows.map(function (r) { return r.doi; }).join(",");
    titleEl.textContent = (opts.heading || "文献") + "的来源";
    if (!rows.length) {
      lastKey = key;
      noteEl.textContent = "这一栏还没有带 DOI 的文献。";
      countEl.textContent = "";
      paint([]);
      setLive(false);
      return;
    }
    if (key === lastKey) return;
    lastKey = key;
    noteEl.textContent = "文献来自 Europe PMC。点是第一作者或通讯作者的机构，位置来自 OpenAlex。";
    paint(rows);
    if (!opts.liveFetch) {
      setLive(false);
      return;
    }
    var my = ++job;
    setLive(true);
    countEl.textContent = "正在定位机构…";
    fetchMissing(rows.map(function (r) { return r.doi; })).then(function () {
      if (my !== job) return;
      paint(rows);
      setLive(false);
    }).catch(function () {
      if (my !== job) return;
      noteEl.textContent = "机构坐标暂时没有取到。文献条目仍来自 Europe PMC。";
      paint(rows);
      setLive(false);
    });
  }

  drawBase();
  window.Origin = {
    refresh: refresh,
    landCount: function () { return svg.querySelectorAll(".land").length; }
  };
})();
