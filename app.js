(function(){
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const svg = (tag, a, text) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in a) n.setAttribute(k, a[k]); if (text !== undefined) n.textContent = text; return n; };
  const num = n => n >= 1e7 ? (n / 1e7).toFixed(2) + " Cr" : n >= 1e5 ? (n / 1e5).toFixed(2) + " L" : n >= 1e4 ? (n / 1e3).toFixed(0) + "K" : Math.round(n).toLocaleString("en-IN");
  const pct = (v, d) => (v * 100).toFixed(d === undefined ? 1 : d) + "%";
  const when = iso => { const d = new Date(iso + "T00:00:00Z"); return d.getUTCDate() + " " + d.toLocaleString("en", { month: "short", timeZone: "UTC" }); };
  const label = s => s >= 0.2 ? "positive" : s <= -0.2 ? "negative" : "neutral";
  const pill = s => el("span", "pill " + label(s), label(s));
  let P = [], plats = [], model = null;

  function kpi(l, v){ const c = el("div", "kpi"); c.appendChild(el("span", "", l)); c.appendChild(el("b", "", String(v))); return c; }
  function table(t, head, rows, numFrom){
    t.replaceChildren(); const h = el("thead"), hr = el("tr"); head.forEach((x, i) => hr.appendChild(el("th", i >= numFrom ? "n" : "", x))); h.appendChild(hr); t.appendChild(h);
    const b = el("tbody"); rows.forEach(r => { const tr = el("tr"); r.forEach((c, i) => { const td = el("td", i >= numFrom ? "n" : ""); if (c instanceof Node) td.appendChild(c); else td.textContent = c; tr.appendChild(td); }); b.appendChild(tr); }); t.appendChild(b);
  }
  function lines(box, labels, series, fmt){
    box.replaceChildren(); const W = 760, H = 270, L = 52, B = 26, T = 10, Rr = 10, max = Math.max(...series.flatMap(s => s.values), 1) * 1.1;
    const x = i => L + i * (W - L - Rr) / Math.max(1, labels.length - 1), y = v => T + (H - T - B) * (1 - v / max), s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Line chart" });
    for (let g = 0; g <= 4; g++){ const v = max * g / 4; s.appendChild(svg("line", { x1: L, x2: W - Rr, y1: y(v), y2: y(v), stroke: "#e0dcee" })); s.appendChild(svg("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end" }, fmt(v))); }
    const step = Math.ceil(labels.length / 8); labels.forEach((l, i) => { if (i % step === 0) s.appendChild(svg("text", { x: x(i), y: H - 8, "text-anchor": "middle" }, l)); });
    series.forEach(se => s.appendChild(svg("polyline", { points: se.values.map((v, i) => x(i) + "," + y(v)).join(" "), fill: "none", stroke: se.color, "stroke-width": 2.5, "stroke-linejoin": "round" })));
    box.appendChild(s);
  }

  // ---- overview ----
  function renderOverview(){
    const eng = P.reduce((s, p) => s + p.eng, 0), imp = P.reduce((s, p) => s + p.impressions, 0), cnt = l => P.filter(p => p.label === l).length, best = plats.slice().sort((a, b) => b.er - a.er)[0];
    const k = $("kpis"); k.replaceChildren();
    [["Posts analysed", P.length.toLocaleString("en-IN")], ["Total engagement", num(eng)], ["Engagement rate", pct(eng / (imp || 1))], ["Positive posts", pct(cnt("positive") / P.length, 0)], ["Negative posts", pct(cnt("negative") / P.length, 0)], ["Best platform", best ? best.name : "n/a"]].forEach(([l, v]) => k.appendChild(kpi(l, v)));
    const w = Analytics.weekly(P); lines($("weekly"), w.map(x => when(x.date)), [{ values: w.map(x => x.eng), color: "#a1226b" }], num);
    const box = $("plat"); box.replaceChildren(); const mx = Math.max(...plats.map(p => p.er), 0.0001);
    plats.slice().sort((a, b) => b.er - a.er).forEach(p => { const r = el("div", "row"); r.appendChild(el("span", "", p.name)); const m = el("div", "meter"), i = el("i"); i.style.width = (p.er / mx * 100) + "%"; m.appendChild(i); r.appendChild(m); r.appendChild(el("b", "", pct(p.er))); box.appendChild(r); });
    heat();
  }
  function heat(){
    const box = $("heat"), cells = Analytics.heatmap(P); box.replaceChildren(); $("best").textContent = "";
    const flat = cells.flatMap((r, d) => r.map((c, h) => ({ d, h, er: c.er, n: c.n }))).filter(c => c.er != null);
    if (!flat.length){ box.appendChild(el("p", "muted", "Add an hour column (0 to 23) or times in your dates to see posting-time patterns.")); return; }
    const W = 640, H = 230, L = 34, B = 20, cw = (W - L) / 24, ch = (H - B) / 7, mx = Math.max(...flat.map(c => c.er)), s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Engagement rate by weekday and hour" });
    Analytics.DAYS.forEach((d, i) => s.appendChild(svg("text", { x: L - 6, y: i * ch + ch / 2 + 4, "text-anchor": "end" }, d)));
    [0, 6, 12, 18, 23].forEach(h => s.appendChild(svg("text", { x: L + h * cw + cw / 2, y: H - 5, "text-anchor": "middle" }, String(h))));
    cells.forEach((r, d) => r.forEach((c, h) => { const rect = svg("rect", { x: L + h * cw + 1, y: d * ch + 1, width: cw - 2, height: ch - 2, rx: 3, fill: c.er == null ? "#efecf6" : "#a1226b", "fill-opacity": c.er == null ? 1 : 0.12 + 0.88 * c.er / mx });
      if (c.er != null) rect.appendChild(svg("title", {}, Analytics.DAYS[d] + " " + h + ":00, engagement rate " + pct(c.er) + " from " + c.n + " posts")); s.appendChild(rect); }));
    box.appendChild(s);
    const top = flat.filter(c => c.n >= 3).sort((a, b) => b.er - a.er).slice(0, 3); if (top.length) $("best").textContent = "Best slots: " + top.map(c => Analytics.DAYS[c.d] + " " + c.h + ":00 (" + pct(c.er) + ")").join(", ") + ". Darker means higher engagement rate; grey cells have fewer than 2 posts.";
  }

  // ---- sentiment & topics ----
  function renderSentiment(){
    const a = Analytics.alerts(P), box = $("alerts"); box.replaceChildren();
    if (!a.list.length) box.appendChild(el("p", "muted", "No unusual spikes in negative posts. Usual negative share: " + pct(a.baseline, 0) + "."));
    a.list.forEach(x => box.appendChild(el("div", "alert", when(x.date) + ": " + pct(x.share, 0) + " of " + x.n + " posts were negative (usual: " + pct(a.baseline, 0) + "). Most common topic: " + x.topic + ".")));
    const w = Analytics.weekly(P); lines($("sentchart"), w.map(x => when(x.date)), [{ values: w.map(x => x.posShare * 100), color: "#1d8456" }, { values: w.map(x => x.negShare * 100), color: "#c23a3a" }], v => Math.round(v) + "%");
    table($("topics"), ["Topic", "Posts", "Sentiment", "Eng. rate"], Analytics.topicStats(P).map(t => [t.name, String(t.n), pill(t.sent), pct(t.er)]), 1);
    const tr = Analytics.trending(P); table($("trend"), ["Term", "Last 14 days", "Before", "Growth"], tr.length ? tr.map(t => [t.term, String(t.recent), String(t.before), "×" + t.growth.toFixed(1)]) : [["No terms with enough volume", "", "", ""]], 1);
    table($("tags"), ["Hashtag", "Posts", "Eng. rate", "Sentiment"], Analytics.hashtagStats(P).map(h => [h.tag, String(h.n), pct(h.er), pill(h.sent)]), 1);
    table($("top"), ["Post", "Platform", "Engagement", "Tone"], P.slice().sort((a, b) => b.eng - a.eng).slice(0, 5).map(p => [p.text.length > 80 ? p.text.slice(0, 80) + "…" : p.text, p.platform, num(p.eng), pill(p.sent)]), 2);
  }

  // ---- analyze text ----
  const SAMPLE = ["Absolutely loving the new cold brew, so smooth and fresh! 😍 #coffeelover", "My order is delayed again and the courier is not responding, awful #deliveryfail", "The staff were friendly and the service was quick today", "Another price hike, not worth it anymore", "Tried the single origin, notes of chocolate and citrus", "Support ignored my message for three days, unacceptable 😡"].join("\n");
  function highlight(text, hits){
    const map = {}; hits.forEach(h => map[h.word] = h.v); const frag = document.createDocumentFragment();
    text.split(/([A-Za-z']+)/).forEach(tok => { const v = map[tok.toLowerCase()]; if (v){ const m = el("mark", v > 0 ? "pos" : "neg", tok); frag.appendChild(m); } else frag.appendChild(document.createTextNode(tok)); });
    return frag;
  }
  function analyze(){
    const lines = $("txt").value.split("\n").map(l => l.trim()).filter(Boolean).slice(0, 200), out = $("aout");
    if (!lines.length){ out.hidden = true; $("akpis").replaceChildren(); return; }
    const res = lines.map(t => ({ t, s: NLP.sentiment(t), topic: NLP.topic(t), tags: NLP.hashtags(t) })), cnt = l => res.filter(r => r.s.label === l).length, avg = res.reduce((s, r) => s + r.s.score, 0) / res.length;
    const k = $("akpis"); k.replaceChildren(); [["Posts", res.length], ["Positive", cnt("positive")], ["Neutral", cnt("neutral")], ["Negative", cnt("negative")], ["Average score", avg.toFixed(2)]].forEach(([l, v]) => k.appendChild(kpi(l, v)));
    out.hidden = false;
    table($("atable"), ["Post", "Sentiment", "Score", "Topic", "Hashtags"], res.map(r => [highlight(r.t, r.s.hits), el("span", "pill " + r.s.label, r.s.label), r.s.score.toFixed(2), r.topic, r.tags.join(" ") || "none"]), 2);
  }
  $("go").addEventListener("click", analyze); $("sample").addEventListener("click", () => { $("txt").value = SAMPLE; analyze(); });

  // ---- post optimizer ----
  Analytics.PLATFORMS.forEach(p => $("d-plat").appendChild(el("option", "", p))); Analytics.DAYS.forEach((d, i) => { const o = el("option", "", d); o.value = i; $("d-day").appendChild(o); });
  const phrase = (i, p, f) => [null, null, null, null, null, f[i] ? "Evening posting time" : "Not an evening post", f[i] ? "Late-night posting" : null, f[i] ? "Weekend posting" : "Weekday posting", f[i] ? "Includes media" : "No image or video",
    f[i] ? f[i] + " hashtag" + (f[i] === 1 ? "" : "s") : "No hashtags", "Text length", "Tone of the text", f[i] ? "Negative tone" : null][i];
  function predict(){
    const out = $("d-out"); out.replaceChildren(); const text = $("d-text").value.trim(), hour = parseInt($("d-hour").value, 10);
    if (!text || !(hour >= 0 && hour <= 23)){ out.appendChild(el("p", "muted", "Write a draft and enter an hour between 0 and 23.")); return; }
    const base = { text, platform: $("d-plat").value, media: $("d-media").checked, hour, dow: +$("d-day").value, sent: NLP.sentiment(text).score };
    const r = model.predict(base), typ = (plats.find(p => p.name === base.platform) || {}).medianEr, diff = typ ? r.er / typ - 1 : null;
    out.appendChild(el("div", "big", pct(r.er))); out.appendChild(el("p", "small", "predicted engagement rate" + (diff == null ? "" : ", " + (diff >= 0 ? Math.round(diff * 100) + "% above" : Math.round(-diff * 100) + "% below") + " the typical " + base.platform + " post (" + pct(typ) + ")")));
    const tone = el("p"); tone.appendChild(document.createTextNode("Draft tone: ")); tone.appendChild(pill(base.sent)); out.appendChild(tone);
    const feat = r.contrib.map(c => ({ i: c.i, c: c.c }));
    const vals = [0, 0, 0, 0, 0, hour >= 19 && hour <= 22 ? 1 : 0, hour < 6 ? 1 : 0, base.dow >= 5 ? 1 : 0, base.media ? 1 : 0, Math.min((text.match(/#\w+/g) || []).length, 5), 0, 0, base.sent <= -0.2 ? 1 : 0];
    const items = feat.filter(x => (x.i >= 5 || Analytics.PLATFORMS[x.i] === base.platform)).map(x => ({ c: x.c, t: x.i < 5 ? "Platform: " + base.platform : phrase(x.i, base, vals) })).filter(x => x.t && Math.abs(x.c) > 0.03);
    const help = items.filter(x => x.c > 0).sort((a, b) => b.c - a.c).slice(0, 3), hold = items.filter(x => x.c < 0).sort((a, b) => a.c - b.c).slice(0, 3);
    [["Helping", help], ["Holding it back", hold]].forEach(([h, list]) => { if (!list.length) return; out.appendChild(el("h2", "", h)); const ul = el("ul", "tips"); list.forEach(x => ul.appendChild(el("li", "", x.t))); out.appendChild(ul); });
    const slots = []; for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) slots.push({ d, h, er: model.predict(Object.assign({}, base, { dow: d, hour: h })).er });
    const top = slots.sort((a, b) => b.er - a.er).slice(0, 3); out.appendChild(el("h2", "", "Best times for this draft"));
    out.appendChild(el("p", "muted", top.map(s => Analytics.DAYS[s.d] + " " + s.h + ":00 (" + pct(s.er) + ")").join(", ")));
  }
  $("d-run").addEventListener("click", predict);

  // ---- data loading ----
  function csvRows(text){
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++){ const c = text[i];
      if (q){ if (c === '"'){ if (text[i + 1] === '"'){ cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(cur); cur = ""; } else if (c === "\n"){ row.push(cur); rows.push(row); row = []; cur = ""; } else if (c !== "\r") cur += c; }
    if (cur || row.length){ row.push(cur); rows.push(row); } return rows.filter(r => r.some(x => x.trim()));
  }
  function parseCsv(text){
    const rows = csvRows(text); if (rows.length < 2) throw new Error("The file has no data rows.");
    const head = rows[0].map(h => h.trim().toLowerCase().replace(/^\ufeff/, "")), ix = n => head.indexOf(n);
    const need = ["date", "platform", "text", "likes", "comments", "shares", "impressions"]; const miss = need.filter(n => ix(n) < 0); if (miss.length) throw new Error("Missing columns: " + miss.join(", ") + ".");
    const out = []; let skipped = 0;
    rows.slice(1).forEach(r => { const g = n => (r[ix(n)] || "").trim(), d = g("date"), imp = parseFloat(g("impressions")), likes = parseFloat(g("likes")) || 0, com = parseFloat(g("comments")) || 0, sh = parseFloat(g("shares")) || 0;
      if (!/^\d{4}-\d{2}-\d{2}/.test(d) || !g("text") || !(imp > 0)){ skipped++; return; }
      let hour = ix("hour") >= 0 && g("hour") !== "" ? parseInt(g("hour"), 10) : parseInt(d.slice(11, 13), 10); if (!(hour >= 0 && hour <= 23)) hour = null;
      const pf = g("platform"), plat = Analytics.PLATFORMS.find(x => x.toLowerCase() === pf.toLowerCase()) || pf;
      out.push({ date: d.slice(0, 10), hour, platform: plat, text: g("text"), likes, comments: com, shares: sh, impressions: imp, media: ix("media") >= 0 && /^(yes|true|1|y)$/i.test(g("media")) }); });
    if (out.length < 50) throw new Error("Need at least 50 valid rows to analyse (found " + out.length + ").");
    return { out, skipped };
  }
  function load(raw, demo){
    P = Analytics.enrich(raw); plats = Analytics.platforms(P); model = Analytics.trainModel(P);
    const dates = P.map(p => p.date).sort();
    $("datainfo").textContent = (demo ? "Demo data: " : "Your data: ") + P.length.toLocaleString("en-IN") + " posts, " + dates[0] + " to " + dates[dates.length - 1] + ".";
    $("modelinfo").textContent = "A linear regression trained on " + model.trainN + " posts predicts engagement rate. On " + model.testN + " unseen posts it explains " + Math.round(Math.max(0, model.r2) * 100) + "% of the variation (R²).";
    renderOverview(); renderSentiment(); predict();
  }
  $("file").addEventListener("change", e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => { try { const { out, skipped } = parseCsv(String(rd.result)); load(out, false); $("msg").textContent = "Loaded " + out.length + " rows" + (skipped ? ", skipped " + skipped + " invalid." : "."); } catch (err){ $("msg").textContent = err.message; } };
    rd.readAsText(f); e.target.value = ""; });
  $("demo").addEventListener("click", () => { load(window.DEMO_POSTS, true); $("msg").textContent = ""; });
  document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    document.querySelectorAll(".tab").forEach(t => t.hidden = t.id !== "tab-" + b.dataset.tab);
  }));
  $("txt").value = SAMPLE; analyze(); load(window.DEMO_POSTS, true);
})();
