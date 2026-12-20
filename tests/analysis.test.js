'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../analysis.js');
const M = require('../market-mapping.js');
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

test('EV : cote x probabilité - 1', () => {
  close(A.calcEV(2.0, 0.55), 0.10);
  close(A.calcEV(2.0, 0.50), 0);
  assert.equal(A.calcEV(1.0, 0.5), null);
  assert.equal(A.calcEV(2.0, 1.2), null);
  assert.equal(A.calcEV('abc', 0.5), null);
});

test('Kelly : formule edge/(cote-1) x fraction, jamais négatif', () => {
  // p=0.55, cote 2.0 => edge 0.10, kelly plein 0.10, quart = 0.025
  close(A.kellyFraction(0.55, 2.0, 0.25), 0.025);
  assert.equal(A.kellyFraction(0.45, 2.0, 0.25), 0);
  assert.equal(A.kellyFraction(0, 2.0), 0);
  assert.equal(A.kellyFraction(1, 2.0), 0);
});

test('Shin : somme à 1, ordre conservé, marge retirée', () => {
  const odds = [2.10, 3.40, 3.60];
  const p = A.shinProbabilities(odds);
  close(p.reduce((a, b) => a + b, 0), 1, 1e-9);
  assert.ok(p[0] > p[1] && p[1] > p[2] - 0.2);
  p.forEach((x, i) => assert.ok(x < 1 / odds[i], 'proba corrigée < proba implicite brute'));
  assert.equal(A.shinProbabilities([2.0]), null);
  assert.equal(A.shinProbabilities([1.0, 3.0]), null);
  assert.equal(A.shinProbabilities([2.0, 2.0, 2.0].map(() => 3.5)), null, 'marge négative refusée');
});

test('Shin : marché à deux issues', () => {
  const p = A.shinProbabilities([1.90, 1.95]);
  close(p[0] + p[1], 1, 1e-9);
  assert.ok(p[0] > p[1]);
});

test('Consensus robuste : médiane et rejet des valeurs aberrantes (>=5 sources)', () => {
  const rows = [0.50, 0.51, 0.49, 0.50, 0.52, 0.80].map((p, i) => ({ name: 'B' + i, p }));
  const c = A.robustConsensus(rows);
  assert.ok(c.excluded.includes('B5'), 'la source aberrante est écartée');
  assert.ok(Math.abs(c.probability - 0.50) < 0.02);
  assert.equal(c.rawSourceCount, 6);
  assert.equal(c.sourceCount, 5);
});

test('Consensus robuste : pas de filtre sous 5 sources, entrées invalides ignorées', () => {
  const c = A.robustConsensus([{ name: 'a', p: 0.4 }, { name: 'b', p: 0.6 }, { name: 'c', p: 1.5 }, { name: 'd', p: NaN }]);
  assert.equal(c.rawSourceCount, 2);
  close(c.probability, 0.5);
  assert.equal(A.robustConsensus([]), null);
});

test('Normalisation des probabilités', () => {
  const n = A.normalizeProbabilities([0.5, 0.3, 0.3]);
  close(n.reduce((a, b) => a + b, 0), 1);
  assert.equal(A.normalizeProbabilities([0.5, 0, 0.5]), null);
  assert.equal(A.normalizeProbabilities([]), null);
});

test('Double Chance dérivée du 1X2 complet', () => {
  const dc = A.doubleChanceProbabilities([0.5, 0.3, 0.2]);
  close(dc['1X'], 0.8); close(dc['X2'], 0.5); close(dc['12'], 0.7);
  assert.equal(A.doubleChanceProbabilities([0.5, 0.3, 0.3]), null, 'somme != 1 refusée');
  assert.equal(A.doubleChanceProbabilities([0.5, 0.5]), null);
});

test('Mise : plafonds par pari, % du capital, cash, budget jour, pas de 10', () => {
  const base = { bankroll: 2000, probability: 0.60, odds: 2.5, multiplier: 0.25, maxPerBet: 50, maxExposurePct: 3 };
  const s = A.stakeFromKelly(base);
  assert.ok(s % 10 === 0 && s <= 50 && s > 0);
  assert.equal(A.stakeFromKelly({ ...base, dailyRemaining: 20 }), 20);
  assert.equal(A.stakeFromKelly({ ...base, dailyRemaining: 9 }), 0);
  assert.equal(A.stakeFromKelly({ ...base, cashAvailable: 0 }), 0);
  assert.equal(A.stakeFromKelly({ ...base, probability: 0.30 }), 0, 'EV négative => pas de mise');
  assert.ok(A.stakeFromKelly({ ...base, bankroll: 1000, maxPerBet: 500 }) <= 30, 'plafond 3 % du capital');
});

test('Fraîcheur des cotes', () => {
  const now = Date.parse('2026-12-12T12:00:00Z');
  assert.equal(A.isQuoteFresh('2026-12-12T11:00:00Z', now), true);
  assert.equal(A.isQuoteFresh('2026-12-12T08:00:00Z', now), false, 'plus de 3 h');
  assert.equal(A.isQuoteFresh('2026-12-12T11:40:00Z', now, 30 * 60 * 1000), true);
  assert.equal(A.isQuoteFresh('2026-12-12T11:00:00Z', now, 30 * 60 * 1000), false, 'saisie manuelle > 30 min');
  assert.equal(A.isQuoteFresh(null, now), false);
  assert.equal(A.isQuoteFresh('pas une date', now), false);
  assert.equal(A.isQuoteFresh('2026-12-12T13:00:00Z', now), false, 'horodatage dans le futur');
});

test('Identification stricte du bookmaker', () => {
  assert.equal(A.bookmakerNameMatches('1xBet', '1XBET'), true);
  assert.equal(A.bookmakerNameMatches('1x Bet', '1xBet'), true);
  assert.equal(A.bookmakerNameMatches('1xBet Lite', '1xBet'), false);
  assert.equal(A.bookmakerNameMatches('Bet365', '1xBet'), false);
  assert.equal(A.bookmakerNameMatches('', '1xBet'), false);
});

test('Backtest : Brier, log-loss, ROI sur cas calculables à la main', () => {
  const e = [
    { status: 'Gagné', trueProb: 0.8, stake: 100, odds: 2.0 },
    { status: 'Perdu', trueProb: 0.8, stake: 100, odds: 2.0 },
    { status: 'En attente', trueProb: 0.5, stake: 50, odds: 2 }
  ];
  const r = A.backtest(e);
  assert.equal(r.count, 2);
  close(r.brier, ((0.2 ** 2) + (0.8 ** 2)) / 2);
  close(r.logLoss, -(Math.log(0.8) + Math.log(0.2)) / 2);
  close(r.observedRate, 0.5); close(r.meanPredicted, 0.8); close(r.calibrationGap, 0.3);
  close(r.roi, 0); // +100 -100 sur 200 misés
  assert.equal(A.backtest([]).count, 0);
});

test('Marchés : corners, mi-temps, cartons, équipes rejetés', () => {
  for (const n of ['Corners Over Under', 'Home Team Goals Over/Under', 'First Half Winner', 'Cards Over/Under', 'Both Teams Score - First Half', 'Second Half Double Chance', 'Away Team Total Goals'])
    assert.equal(M.classifyMarketName(n), null, n);
});

test('Marchés : classification des marchés match complet', () => {
  assert.equal(M.classifyMarketName('Match Winner'), '1X2');
  assert.equal(M.classifyMarketName('Double Chance'), 'DC');
  assert.equal(M.classifyMarketName('Both Teams Score'), 'BTTS');
  assert.equal(M.classifyMarketName('Goals Over/Under'), 'OU25');
  assert.equal(M.classifyMarketName('Exact Score'), null);
});

test('Issues : correspondance marché/issue', () => {
  assert.equal(M.outcomeMatches('Home', '1X2', '1'), true);
  assert.equal(M.outcomeMatches('Draw', '1X2', 'X'), true);
  assert.equal(M.outcomeMatches('Draw', '1X2', '1'), false);
  assert.equal(M.outcomeMatches('Over 2.5', 'OU25', 'O25'), true);
  assert.equal(M.outcomeMatches('Over 3.5', 'OU25', 'O25'), false);
  assert.equal(M.outcomeMatches('Yes', 'BTTS', 'BTTS_YES'), true);
  assert.equal(M.outcomeMatches('Home/Draw', 'DC', '1X'), true);
  assert.equal(M.outcomeMatches('Home/Away', 'DC', '1X'), false);
});

test('Mise minimale 1xBet : relevée à 90 seulement si la mise reste raisonnable', () => {
  const base = { bankroll: 2000, probability: 0.55, odds: 2.0, multiplier: 0.25, maxPerBet: 100, maxExposurePct: 3, minStake: 90 };
  // Kelly = 2000 x 0.025 = 50, plafond 3 % = 60 -> sous 90 : relevée à 90
  assert.equal(A.stakeFromKelly(base), 90);
  // budget du jour insuffisant : pas de pari
  assert.equal(A.stakeFromKelly({ ...base, dailyRemaining: 80 }), 0);
  assert.equal(A.stakeFromKelly({ ...base, dailyRemaining: 100 }), 90);
  // capital insuffisant
  assert.equal(A.stakeFromKelly({ ...base, cashAvailable: 50 }), 0);
  // plafond par pari inférieur à la mise minimale : refus
  assert.equal(A.stakeFromKelly({ ...base, maxPerBet: 50 }), 0);
  // 90 > 5 % du capital (1 500 FCFA) : refus
  assert.equal(A.stakeFromKelly({ ...base, bankroll: 1500, cashAvailable: 1500, dailyRemaining: 1500 }), 0);
  // EV négative : jamais de pari, même avec une mise minimale
  assert.equal(A.stakeFromKelly({ ...base, probability: 0.4 }), 0);
  // Kelly déjà au-dessus du minimum : on garde la mise Kelly (10 000 x 2,5 % = 250, plafond 300)
  assert.equal(A.stakeFromKelly({ bankroll: 10000, cashAvailable: 10000, dailyRemaining: 10000, probability: 0.55, odds: 2.0, multiplier: 0.25, maxPerBet: 300, maxExposurePct: 3, minStake: 90 }), 250);
  // sans mise minimale, comportement inchangé
  assert.equal(A.stakeFromKelly({ ...base, minStake: 0 }), 50);
});

test('CLV : cote prise / cote de clôture - 1', () => {
  const e = [
    { status: 'Gagné', marketType: '1X2', odds: 2.10, closingOdds: 2.00 },   // +5 %
    { status: 'Perdu', marketType: '1X2', odds: 3.00, closingOdds: 3.30 },   // -9,09 %
    { status: 'En attente', marketType: 'OU25', odds: 1.90, closingOdds: 1.80 }, // +5,56 %
    { status: 'Annulé', marketType: 'OU25', odds: 2.00, closingOdds: 1.00 },     // ignoré
    { status: 'Gagné', marketType: 'BTTS', odds: 1.80 }                          // sans clôture : ignoré
  ];
  const r = A.clvStats(e);
  assert.equal(r.count, 3);
  close(r.avg, (0.05 + (3 / 3.3 - 1) + (1.9 / 1.8 - 1)) / 3);
  close(r.beatRate, 2 / 3);
  assert.equal(r.byMarket['1X2'].count, 2);
  close(r.byMarket['OU25'].avg, 1.9 / 1.8 - 1);
  assert.equal(A.clvStats([]).count, 0);
});
