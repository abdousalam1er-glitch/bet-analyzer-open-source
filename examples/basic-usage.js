'use strict';

const A = require('../analysis.js');
const M = require('../market-mapping.js');

const odds = 2.10;
const estimatedProbability = 0.52;

console.log('EV :', A.calcEV(odds, estimatedProbability));

const stake = A.stakeFromKelly({
  bankroll: 2000,
  probability: estimatedProbability,
  odds,
  multiplier: 0.25,
  maxPerBet: 100,
  maxExposurePct: 3,
  cashAvailable: 500,
  dailyRemaining: 200,
  step: 10,
  minStake: 0
});

console.log('Mise proposée :', stake);
console.log('Marché reconnu :', M.classifyMarketName('Match Winner'));

const consensus = A.robustConsensus([
  { name: 'Source A', p: 0.51 },
  { name: 'Source B', p: 0.53 },
  { name: 'Source C', p: 0.52 }
]);

console.log('Consensus :', consensus);
