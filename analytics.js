// Aggregations, heatmap, alerts, trending terms and an engagement predictor (ridge-style linear regression).
(function(){
  const PLATFORMS = ["Instagram", "X", "YouTube", "LinkedIn", "Facebook"], DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayNum = d => Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5);
  const dow = d => (new Date(dayNum(d) * 864e5).getUTCDay() + 6) % 7;
  const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1), median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

  function enrich(posts){
    return posts.map(p => { const s = NLP.sentiment(p.text), eng = p.likes + p.comments + p.shares;
      return Object.assign({}, p, { eng, er: p.impressions > 0 ? eng / p.impressions : 0, sent: s.score, label: s.label, topic: NLP.topic(p.text), tags: NLP.hashtags(p.text), dow: dow(p.date), hasHour: p.hour != null }); });
  }
  function weekly(P){
    const map = {};
    P.forEach(p => { const dn = dayNum(p.date), wk = dn - ((new Date(dn * 864e5).getUTCDay() + 6) % 7), w = (map[wk] = map[wk] || { wk, eng: 0, imp: 0, n: 0, pos: 0, neg: 0 });
      w.eng += p.eng; w.imp += p.impressions; w.n++; if (p.label === "positive") w.pos++; if (p.label === "negative") w.neg++; });
    return Object.values(map).sort((a, b) => a.wk - b.wk).map(w => Object.assign(w, { date: iso(w.wk), posShare: w.pos / w.n, negShare: w.neg / w.n }));
  }
  function platforms(P){
    return PLATFORMS.concat([...new Set(P.map(p => p.platform))].filter(x => !PLATFORMS.includes(x))).map(name => { const g = P.filter(p => p.platform === name); if (!g.length) return null;
      return { name, n: g.length, eng: g.reduce((s, p) => s + p.eng, 0), er: g.reduce((s, p) => s + p.eng, 0) / (g.reduce((s, p) => s + p.impressions, 0) || 1), medianEr: median(g.map(p => p.er)), sent: mean(g.map(p => p.sent)) }; }).filter(Boolean);
  }
  function heatmap(P){
    const cells = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => ({ eng: 0, imp: 0, n: 0 })));
    P.forEach(p => { if (p.hour == null) return; const c = cells[p.dow][p.hour]; c.eng += p.eng; c.imp += p.impressions; c.n++; });
    cells.forEach(r => r.forEach(c => { c.er = c.n >= 2 && c.imp ? c.eng / c.imp : null; }));
    return cells;
  }
  function topicStats(P){
    return NLP.TOPIC_NAMES.map(t => { const g = P.filter(p => p.topic === t); return g.length ? { name: t, n: g.length, sent: mean(g.map(p => p.sent)), er: g.reduce((s, p) => s + p.eng, 0) / (g.reduce((s, p) => s + p.impressions, 0) || 1) } : null; }).filter(Boolean).sort((a, b) => b.n - a.n);
  }
  function hashtagStats(P){
    const m = {}; P.forEach(p => new Set(p.tags).forEach(t => { const h = (m[t] = m[t] || { tag: t, n: 0, eng: 0, imp: 0, s: 0 }); h.n++; h.eng += p.eng; h.imp += p.impressions; h.s += p.sent; }));
    return Object.values(m).map(h => ({ tag: h.tag, n: h.n, er: h.eng / (h.imp || 1), sent: h.s / h.n })).sort((a, b) => b.n - a.n).slice(0, 10);
  }
  function trending(P){
    const last = Math.max(...P.map(p => dayNum(p.date))), rec = {}, prev = {};
    P.forEach(p => { const age = last - dayNum(p.date); if (age >= 28) return; const tgt = age < 14 ? rec : prev; new Set(NLP.keywords(p.text)).forEach(w => tgt[w] = (tgt[w] || 0) + 1); });
    return Object.keys(rec).filter(w => rec[w] >= 8).map(w => ({ term: w, recent: rec[w], before: prev[w] || 0, growth: (rec[w] + 1) / ((prev[w] || 0) + 1) })).sort((a, b) => b.growth - a.growth).slice(0, 8);
  }
  function alerts(P){ // days with an unusually high share of negative posts
    const m = {}; P.forEach(p => { const d = (m[p.date] = m[p.date] || { date: p.date, n: 0, neg: 0, posts: [] }); d.n++; if (p.label === "negative"){ d.neg++; d.posts.push(p); } });
    const days = Object.values(m).filter(d => d.n >= 6), tn = days.reduce((a, d) => a + d.n, 0), mu = days.reduce((a, d) => a + d.neg, 0) / tn, out = [];
    days.forEach(d => { d.share = d.neg / d.n; const z = (d.neg - d.n * mu) / Math.sqrt(d.n * mu * (1 - mu)); // binomial z-score vs the usual negative share
      if (z >= 3 && d.share >= 0.5){ const c = {}; d.posts.forEach(p => c[p.topic] = (c[p.topic] || 0) + 1); out.push({ date: d.date, share: d.share, n: d.n, z, topic: Object.entries(c).sort((a, b) => b[1] - a[1])[0][0] }); } });
    return { list: out.sort((a, b) => a.date < b.date ? -1 : 1), baseline: mu };
  }

  // ---- engagement predictor: log(engagement rate) ~ platform, timing, media, hashtags, length, tone ----
  const FN = ["Instagram", "X", "YouTube", "LinkedIn", "Facebook", "Evening post (7 to 11 PM)", "Late-night post", "Weekend post", "Includes media", "Number of hashtags", "Text length", "Sentiment score", "Negative tone"];
  function feats(p){
    const h = p.hour == null ? 12 : p.hour, tags = (p.text.match(/#\w+/g) || []).length, s = p.sent != null ? p.sent : NLP.sentiment(p.text).score;
    return PLATFORMS.map(x => p.platform === x ? 1 : 0).concat([h >= 19 && h <= 22 ? 1 : 0, h < 6 ? 1 : 0, (p.dow != null ? p.dow : 0) >= 5 ? 1 : 0, p.media ? 1 : 0, Math.min(tags, 5), Math.min(p.text.length / 100, 3), s, s <= -0.2 ? 1 : 0]);
  }
  function trainModel(P){
    const rows = P.filter(p => p.er > 0), tr = rows.filter((_, i) => i % 10 >= 3), te = rows.filter((_, i) => i % 10 < 3), d = FN.length;
    const X = tr.map(feats), y = tr.map(p => Math.log(p.er)), mu = [], sd = [];
    for (let j = 0; j < d; j++){ const c = X.map(r => r[j]), m = mean(c); mu.push(m); sd.push(Math.sqrt(mean(c.map(v => (v - m) ** 2))) || 1); }
    const z = f => f.map((v, j) => (v - mu[j]) / sd[j]), Z = X.map(z), ym = mean(y); let w = Array(d).fill(0), b = ym;
    for (let e = 0; e < 600; e++){ const g = Array(d).fill(0); let gb = 0;
      Z.forEach((r, i) => { const err = r.reduce((s, v, j) => s + v * w[j], b) - y[i]; r.forEach((v, j) => g[j] += err * v); gb += err; });
      w = w.map((v, j) => v - 0.1 * (g[j] / Z.length + 0.01 * v)); b -= 0.1 * gb / Z.length; }
    const pred = p => z(feats(p)).reduce((s, v, j) => s + v * w[j], b), yt = te.map(p => Math.log(p.er)), ymt = mean(yt);
    const ssr = te.reduce((s, p, i) => s + (yt[i] - pred(p)) ** 2, 0), sst = yt.reduce((s, v) => s + (v - ymt) ** 2, 0);
    return { r2: 1 - ssr / sst, trainN: tr.length, testN: te.length,
      predict: p => { const zz = z(feats(p)), yhat = zz.reduce((s, v, j) => s + v * w[j], b); return { er: Math.exp(yhat), contrib: zz.map((v, j) => ({ i: j, c: v * w[j] })) }; } };
  }
  window.Analytics = { PLATFORMS, DAYS, enrich, weekly, platforms, heatmap, topicStats, hashtagStats, trending, alerts, trainModel, FN, median };
})();
