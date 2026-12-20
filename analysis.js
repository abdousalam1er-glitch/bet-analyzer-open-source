'use strict';
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BAAnalysis = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function calcEV(odds, probability) {
    const o = Number(odds), p = Number(probability);
    if (!Number.isFinite(o) || !Number.isFinite(p) || o <= 1 || p < 0 || p > 1) return null;
    return o * p - 1;
  }

  function kellyFraction(probability, odds, multiplier = 0.25) {
    const p = Number(probability), o = Number(odds), k = Number(multiplier);
    if (!Number.isFinite(p) || p <= 0 || p >= 1 || !Number.isFinite(o) || o <= 1 || !Number.isFinite(k) || k <= 0) return 0;
    const edge = calcEV(o, p);
    if (edge === null || edge <= 0) return 0;
    return Math.max(0, (edge / (o - 1)) * k);
  }

  // Shin de-vig: solve z so the adjusted probabilities sum to 1.
  function shinProbabilities(decimalOdds) {
    if (!Array.isArray(decimalOdds) || decimalOdds.length < 2) return null;
    const odds = decimalOdds.map(Number);
    if (odds.some(o => !Number.isFinite(o) || o <= 1)) return null;
    const q = odds.map(o => 1 / o);
    const sum = q.reduce((a, b) => a + b, 0);
    if (!(sum > 1)) return null;
    const probabilitiesAt = z => q.map(x => (Math.sqrt(z * z + 4 * (1 - z) * x * x / sum) - z) / (2 * (1 - z)));
    let low = 0, high = 0.999999;
    for (let i = 0; i < 90; i++) {
      const mid = (low + high) / 2;
      const total = probabilitiesAt(mid).reduce((a, b) => a + b, 0);
      if (total > 1) low = mid;
      else high = mid;
    }
    const probs = probabilitiesAt((low + high) / 2);
    const total = probs.reduce((a, b) => a + b, 0);
    if (!Number.isFinite(total) || total <= 0) return null;
    return probs.map(p => p / total);
  }

  function median(values) {
    const a = values.map(Number).filter(Number.isFinite).sort((x,y)=>x-y);
    if (!a.length) return null;
    const m = Math.floor(a.length/2);
    return a.length%2 ? a[m] : (a[m-1]+a[m])/2;
  }

  // Consensus robuste : médiane, puis retrait des valeurs aberrantes par MAD.
  function robustConsensus(values) {
    const rows = (values||[]).filter(x=>x && Number.isFinite(Number(x.p)) && Number(x.p)>0 && Number(x.p)<1);
    if (!rows.length) return null;
    const raw = rows.map(x=>({name:String(x.name||'Source'),p:Number(x.p)}));
    const center = median(raw.map(x=>x.p));
    const mad = median(raw.map(x=>Math.abs(x.p-center))) || 0;
    const threshold = mad > 0 ? 3.5 * 1.4826 * mad : 0;
    const kept = raw.filter(x=>raw.length<5 || (mad===0 ? x.p===center : Math.abs(x.p-center)<=threshold));
    const finalRows = kept.length >= 2 ? kept : raw;
    const probs = finalRows.map(x=>x.p);
    const probability = median(probs);
    const spreadPp = (Math.max(...probs)-Math.min(...probs))*100;
    const rawSpreadPp = (Math.max(...raw.map(x=>x.p))-Math.min(...raw.map(x=>x.p)))*100;
    return { probability, sources:finalRows.map(x=>x.name), sourceCount:finalRows.length, rawSourceCount:raw.length, spreadPp, rawSpreadPp, excluded:raw.filter(x=>!finalRows.includes(x)).map(x=>x.name) };
  }

  function backtest(entries) {
    const settled=(entries||[]).filter(e=>e && (e.status==='Gagné'||e.status==='Perdu') && Number(e.trueProb)>0 && Number(e.trueProb)<1);
    if(!settled.length) return {count:0,brier:null,logLoss:null,meanPredicted:null,observedRate:null,calibrationGap:null,roi:null};
    let brier=0,logLoss=0,stake=0,pnl=0,observed=0,predicted=0;
    for(const e of settled){const p=Math.min(.999999,Math.max(.000001,Number(e.trueProb)));const y=e.status==='Gagné'?1:0;brier+=(p-y)**2;logLoss-=y*Math.log(p)+(1-y)*Math.log(1-p);predicted+=p;observed+=y;const s=Number(e.stake)||0;stake+=s;pnl+=y?s*(Number(e.odds)-1):-s;}
    const n=settled.length,meanPredicted=predicted/n,observedRate=observed/n;
    return {count:n,brier:brier/n,logLoss:logLoss/n,meanPredicted,observedRate,calibrationGap:Math.abs(meanPredicted-observedRate),roi:stake?pnl/stake:null};
  }

  function isQuoteFresh(timestamp, now = Date.now(), maxAgeMs = 3 * 60 * 60 * 1000) {
    if (!timestamp) return false;
    const time = Date.parse(timestamp);
    return Number.isFinite(time) && time <= now + 5 * 60 * 1000 && now - time <= maxAgeMs;
  }

  function normalizeBookmakerName(name) {
    return String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function bookmakerNameMatches(actual, expected) {
    const a = normalizeBookmakerName(actual), e = normalizeBookmakerName(expected);
    return Boolean(a && e && a === e);
  }

  function normalizeProbabilities(values) {
    if (!Array.isArray(values) || !values.length) return null;
    const nums = values.map(Number);
    if (nums.some(p => !Number.isFinite(p) || p <= 0 || p > 1)) return null;
    const total = nums.reduce((a, b) => a + b, 0);
    if (!(total > 0)) return null;
    return nums.map(p => p / total);
  }

  function doubleChanceProbabilities(oneXtwo) {
    if (!Array.isArray(oneXtwo) || oneXtwo.length !== 3) return null;
    const [home, draw, away] = oneXtwo.map(Number);
    if ([home, draw, away].some(p => !Number.isFinite(p) || p < 0 || p > 1) || Math.abs(home + draw + away - 1) > 1e-6) return null;
    return { '1X': home + draw, 'X2': draw + away, '12': home + away };
  }

  // Mise Kelly plafonnée. Si elle est inférieure à la mise minimale du bookmaker, la mise minimale
  // est utilisée seulement si elle reste raisonnable (<= plafond par pari, capital, budget du jour
  // et minStakeMaxPct % du capital). Sinon : 0 (pas de pari).
  function stakeFromKelly({ bankroll, probability, odds, multiplier = 0.25, maxPerBet = 50, maxExposurePct = 3, cashAvailable = bankroll, dailyRemaining = bankroll, step = 10, minStake = 0, minStakeMaxPct = 5 }) {
    const cap = Math.min(Number(maxPerBet), Number(bankroll) * Number(maxExposurePct) / 100);
    const raw = Math.min(Number(bankroll) * kellyFraction(probability, odds, multiplier), cap, Number(cashAvailable), Number(dailyRemaining));
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    const kellyStake = Math.floor(raw / step) * step;
    const min = Number(minStake) || 0;
    if (kellyStake >= min && kellyStake > 0) return kellyStake;
    if (min <= 0) return 0;
    const ok = min <= Number(maxPerBet) && min <= Number(cashAvailable) && min <= Number(dailyRemaining) && min <= Number(bankroll) * Number(minStakeMaxPct) / 100;
    return ok ? min : 0;
  }

  // Valeur de clôture (CLV) : cote prise / cote de clôture - 1. Positif = meilleure cote que le marché final.
  function clvStats(entries) {
    const rows = (entries || []).filter(e => e && e.status !== 'Annulé' && Number(e.closingOdds) > 1 && Number(e.odds) > 1)
      .map(e => ({ type: e.marketType || 'AUTRE', clv: Number(e.odds) / Number(e.closingOdds) - 1 }));
    if (!rows.length) return { count: 0, avg: null, beatRate: null, byMarket: {} };
    const avg = rows.reduce((a, r) => a + r.clv, 0) / rows.length;
    const beatRate = rows.filter(r => r.clv > 0).length / rows.length;
    const byMarket = {};
    for (const r of rows) { const m = byMarket[r.type] || (byMarket[r.type] = { count: 0, sum: 0, beat: 0 }); m.count++; m.sum += r.clv; if (r.clv > 0) m.beat++; }
    for (const m of Object.values(byMarket)) { m.avg = m.sum / m.count; m.beatRate = m.beat / m.count; delete m.sum; delete m.beat; }
    return { count: rows.length, avg, beatRate, byMarket };
  }

  return Object.freeze({ calcEV, kellyFraction, shinProbabilities, normalizeProbabilities, doubleChanceProbabilities, stakeFromKelly, clvStats, isQuoteFresh, normalizeBookmakerName, bookmakerNameMatches, robustConsensus, backtest });
});
