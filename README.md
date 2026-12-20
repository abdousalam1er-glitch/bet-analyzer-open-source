# BET ANALYZER Engine

Moteur autonome d'analyse de marchés de football, extrait de BET ANALYZER 3.0.19.

Cette publication contient uniquement le moteur analytique et ses tests. Elle ne contient pas l'application complète BET ANALYZER.

## Fonctions

- Calcul de l'espérance de valeur (EV).
- Calcul de mise selon Kelly fractionné et plafonds de risque.
- Estimation des probabilités avec la méthode de Shin.
- Consensus robuste entre plusieurs sources.
- Normalisation des probabilités et calcul des probabilités Double Chance.
- Contrôle de fraîcheur des cotes.
- Identification stricte des bookmakers.
- Backtesting, score de Brier, log-loss et CLV.
- Classification des marchés et validation des issues.

## Prérequis

- Node.js 18 ou supérieur.
- npm.

## Installation

Clone le dépôt puis exécute :

```bash
npm test
```

Le package n'a pas de dépendance externe à installer.

## Structure

- `analysis.js` : fonctions de calcul et d'analyse.
- `market-mapping.js` : classification des marchés et validation des issues.
- `tests/analysis.test.js` : tests automatisés avec le module natif `node:test`.

## Utilisation

Les fonctions sont exportées en CommonJS. Exemple :

```js
const analysis = require('./analysis.js');
const ev = analysis.calcEV(2.10, 0.52);
console.log(ev);
```

Le fichier `market-mapping.js` expose `classifyMarketName`, `marketMatchesType` et `outcomeMatches`.

## Limites

Ce projet fournit des outils de calcul. Il ne garantit aucun résultat sportif et ne place aucun pari. Vérifie la qualité, la fraîcheur et la provenance des données avant toute décision.

## Licence

Distribué sous GNU Affero General Public License v3.0 uniquement. Voir le fichier `LICENSE`.

Les marques et noms de services cités appartiennent à leurs propriétaires respectifs.
