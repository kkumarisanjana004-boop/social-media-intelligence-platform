// Text analysis: lexicon sentiment (negation, intensifiers, emoji), topic detection, hashtags, keywords.
(function(){
  const mk = s => Object.fromEntries(s.split(" ").map(x => { const [w, v] = x.split(":"); return [w, +v]; }));
  const POS = mk("love:2.5 loving:2.5 loved:2.5 great:2.2 amazing:2.8 smooth:1.8 delicious:2.5 fresh:1.5 best:2.5 awesome:2.6 perfect:2.5 fast:1.5 friendly:2 helpful:2 worth:1.5 recommend:2 favourite:2 favorite:2 excellent:2.7 happy:2 fantastic:2.7 wonderful:2.6 enjoy:2 enjoyed:2 impressed:2 cozy:1.8 rich:1.2 quality:1.2 good:1.6 nice:1.5 thanks:1.5 thank:1.5 brilliant:2.5 early:1 quick:1.5 deal:1 fixed:1.5 solved:1.8 beautiful:2 cool:1.2 fun:1.6 super:1.5");
  const NEG = mk("late:1.8 delayed:2.2 cold:1.5 stale:2.2 rude:2.6 worst:3 terrible:2.8 awful:2.8 overpriced:2.4 expensive:1.5 slow:1.6 disappointed:2.4 disappointing:2.4 broken:2.2 wrong:1.6 missing:1.8 refund:1.2 angry:2.5 waste:2.2 bad:2 poor:2 unacceptable:2.8 horrible:2.8 disgusting:3 scam:3 ignored:2.4 ignore:1.8 useless:2.6 damaged:2.4 burnt:2 bitter:1.6 annoying:2.2 frustrating:2.4 confusing:1.6 nightmare:2.8 hike:1.5 never:0.8 complaint:2 hate:2.8 sad:1.8 mess:1.8 problem:1.5 issue:1");
  const NEGATE = new Set("not no never hardly isnt wasnt dont didnt cant couldnt won't isn't wasn't don't didn't can't couldn't".split(" ")), BOOST = new Set("very so really extremely absolutely totally super".split(" ")), DIM = new Set("slightly bit somewhat kinda".split(" "));
  const EMO = { "😍": 2, "❤️": 2, "🔥": 1.5, "😊": 1.5, "👍": 1.5, "😡": -2.5, "👎": -2, "😤": -2, "😞": -2, "💔": -2.5 };
  const TOPICS = { "Product quality": "coffee brew flavour flavor taste beans smooth bitter fresh latte espresso roast cup blend", "Customer service": "support service staff rude helpful refund reply response manager ignored apologised complaint", "Pricing": "price prices expensive cheap cost worth discount offer overpriced deal hike rupee", "Delivery": "delivery delivered shipping shipped courier late arrived delayed package order tracking packaging", "Campaign": "campaign winter launch giveaway contest ad advert collab limited festival new edition" };
  const TOPIC_SETS = Object.fromEntries(Object.entries(TOPICS).map(([k, v]) => [k, new Set(v.split(" "))]));
  const STOP = new Set("the and for with that this was have has had are you your from they them their there what when where which will would could should about just into over than then also been being were more most some such only very really again still much many even like this its our out not but all can get got one two three today last night this morning absolutely worth every anymore keep never just totally".split(" "));

  function sentiment(text){
    const words = (text.toLowerCase().match(/[a-z']+/g) || []), hits = []; let sum = 0;
    words.forEach((w, i) => {
      let v = POS[w] || -(NEG[w] || 0); if (!v) return;
      const prev = words.slice(Math.max(0, i - 3), i);
      if (prev.some(p => NEGATE.has(p))) v *= -0.7;
      if (i > 0 && BOOST.has(words[i - 1])) v *= 1.4; else if (i > 0 && DIM.has(words[i - 1])) v *= 0.6;
      sum += v; hits.push({ word: w, v });
    });
    for (const e in EMO) if (text.includes(e)){ sum += EMO[e]; hits.push({ word: e, v: EMO[e] }); }
    const ex = Math.min((text.match(/!/g) || []).length, 3) * 0.3; if (sum) sum += Math.sign(sum) * ex;
    const score = sum / Math.sqrt(sum * sum + 10);
    return { score, label: score >= 0.2 ? "positive" : score <= -0.2 ? "negative" : "neutral", hits };
  }
  function topic(text){
    const w = (text.toLowerCase().match(/[a-z]+/g) || []); let best = "General", top = 0;
    for (const t in TOPIC_SETS){ const n = w.filter(x => TOPIC_SETS[t].has(x)).length; if (n > top){ top = n; best = t; } }
    return best;
  }
  const hashtags = text => (text.toLowerCase().match(/#\w+/g) || []);
  const keywords = text => (text.toLowerCase().replace(/#\w+/g, " ").match(/[a-z]{4,}/g) || []).filter(w => !STOP.has(w) && w !== "lumocoffee").concat(hashtags(text));
  window.NLP = { sentiment, topic, hashtags, keywords, TOPIC_NAMES: Object.keys(TOPICS).concat(["General"]) };
})();
