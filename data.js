// Demo data: ~1,000 synthetic brand-mention posts for a fictional brand, 1 Jun to 30 Nov 2026 (seeded, identical on every load).
(function(){
  function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const R = rng(2026), pick = a => a[Math.floor(R() * a.length)], normal = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
  const pickW = w => { const tot = Object.values(w).reduce((a, b) => a + b, 0); let r = R() * tot; for (const k in w){ r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; };
  const PHRASES = {
    product:  { pos: ["The new cold brew from @lumocoffee is so smooth, absolutely loving it", "Best flat white in town, the beans taste fresh and rich"], neu: ["Tried the single origin from @lumocoffee today, notes of chocolate and citrus", "Picked up the new house blend at @lumocoffee this morning"], neg: ["The latte at @lumocoffee was cold and bitter, really disappointed", "Stale beans in my last bag from @lumocoffee, not what I expected"] },
    service:  { pos: ["The staff at @lumocoffee were so friendly and helpful today", "Quick reply from @lumocoffee support and they fixed my issue, great service"], neu: ["Asked @lumocoffee support about the loyalty card, waiting for a reply", "Called the @lumocoffee help desk about my account"], neg: ["Rude staff at @lumocoffee and nobody apologised, terrible service", "@lumocoffee support ignored my message for three days, unacceptable"] },
    pricing:  { pos: ["The weekend offer at @lumocoffee is such a great deal, totally worth it", "Good quality for the price, @lumocoffee is worth every rupee"], neu: ["@lumocoffee updated their prices again this month", "Comparing the price of @lumocoffee subscriptions with other brands"], neg: ["@lumocoffee is overpriced now, a small cup costs way too much", "Another price hike from @lumocoffee, not worth it anymore"] },
    delivery: { pos: ["My @lumocoffee order arrived early and the packaging was perfect", "Fast delivery from @lumocoffee, fresh beans at my door"], neu: ["My @lumocoffee order has shipped, tracking says two days", "Ordered beans from @lumocoffee, delivery slot booked for Friday"], neg: ["My @lumocoffee order is delayed again and the courier is not responding, awful", "Package from @lumocoffee arrived damaged and late, very frustrating"] },
    campaign: { pos: ["Loving the #winterbrew campaign from @lumocoffee, such a cozy idea", "The @lumocoffee giveaway is amazing, I just entered"], neu: ["@lumocoffee launched a new limited edition cup today", "Saw the @lumocoffee ad during the match last night"], neg: ["That @lumocoffee ad is annoying, I keep seeing it everywhere", "The @lumocoffee contest rules are confusing, a waste of time"] }
  };
  const EMO = { pos: ["😍", "❤️", "🔥", "😊", "👍", "", ""], neg: ["😡", "👎", "😤", "😞", "", ""], neu: [""] };
  const TAGS = ["#coffee", "#coffeelover", "#lumocoffee", "#morningbrew", "#cafelife", "#specialtycoffee"];
  const PLAT = { Instagram: [.35, 4000, .055, .95], X: [.3, 6000, .018, .35], YouTube: [.15, 3000, .04, 1], LinkedIn: [.1, 1500, .03, .4], Facebook: [.1, 2500, .022, .6] };
  const posts = [], start = Date.UTC(2026, 5, 1);
  for (let d = 0; d < 183; d++){
    const dt = new Date(start + d * 864e5), date = dt.toISOString().slice(0, 10), dow = (dt.getUTCDay() + 6) % 7, nov = date >= "2026-11-15", spike = date >= "2026-10-12" && date <= "2026-10-14";
    const n = 3 + Math.floor(R() * 4) + (dow >= 5 ? 1 : 0) + (nov ? 1 : 0) + (spike ? 8 : 0);
    for (let k = 0; k < n; k++){
      const plat = pickW(Object.fromEntries(Object.entries(PLAT).map(([p, v]) => [p, v[0]])));
      const topic = spike && R() < 0.75 ? "delivery" : pickW({ product: .34, service: .16, pricing: .14, delivery: .14, campaign: nov ? .4 : .22 });
      let sw = { pos: .5, neu: .25, neg: .25 }; if (spike && topic === "delivery") sw = { pos: .04, neu: .06, neg: .9 }; else if (topic === "service") sw = { pos: .4, neu: .2, neg: .4 }; else if (topic === "campaign") sw = { pos: .6, neu: .25, neg: .15 };
      const sent = pickW(sw);
      const hour = plat === "LinkedIn" && dow < 5 ? 8 + Math.floor(R() * 3) : R() < 0.45 ? 19 + Math.floor(R() * 4) : R() < 0.3 ? 12 + Math.floor(R() * 2) : Math.floor(R() * 24);
      const tags = []; for (let h = Math.floor(R() * 4); h > 0; h--) tags.push(pick(TAGS));
      if (topic === "campaign" && (nov ? R() < 0.7 : R() < 0.05)) tags.push("#winterbrew");
      if (spike && sent === "neg" && R() < 0.5) tags.push("#deliveryfail"); if (topic === "pricing" && sent === "neg" && R() < 0.4) tags.push("#pricehike");
      const text = pick(PHRASES[topic][sent]) + (plat === "LinkedIn" ? "" : " " + pick(EMO[sent])) + (tags.length ? " " + [...new Set(tags)].join(" ") : "");
      const media = R() < PLAT[plat][3], nt = (text.match(/#\w+/g) || []).length;
      const mult = (media ? 1.35 : 0.85) * (hour >= 19 && hour <= 22 ? 1.2 : hour < 6 ? 0.8 : 1) * (dow >= 5 ? 1.1 : 1) * (sent === "pos" ? 1.15 : sent === "neg" ? 1.3 : 0.85) * (1 + 0.08 * Math.min(nt, 3)) * Math.exp(normal() * 0.5);
      const imp = Math.round(PLAT[plat][1] * Math.exp(normal() * 0.7)), eng = Math.max(1, Math.round(imp * PLAT[plat][2] * mult));
      const likes = Math.round(eng * 0.7), comments = Math.round(eng * 0.12), shares = Math.max(0, eng - likes - comments);
      posts.push({ date, hour, platform: plat, text: text.trim(), likes, comments, shares, impressions: imp, media });
    }
  }
  window.DEMO_POSTS = posts;
})();
