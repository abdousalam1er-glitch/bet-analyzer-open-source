# BET ANALYZER Engine

Moteur autonome d'analyse de marchés de football, extrait de BET ANALYZER 3.0.19.

Cette publication contient uniquement le moteur analytique et ses tests. Elle ne contient pas l'application complète BET ANALYZER, ses interfaces, ses connexions aux fournisseurs ou ses données privées.

## Prérequis

- Node.js 18 ou supérieur.
- npm.
- Git pour cloner le dépôt.

Aucune dépendance npm externe n'est nécessaire.

## Installation

Clone le dépôt et entre dans son dossier :

```bash
git clone https://github.com/abdousalam1er-glitch/bet-analyzer-open-source.git
cd bet-analyzer-open-source
```

Vérifie la version de Node.js :

```bash
node --version
npm --version
```

Lance les tests :

```bash
npm test
```

## Utilisation rapide

Les modules sont exportés en CommonJS :

```js
const analysis = require('./analysis.js');
const markets = require('./market-mapping.js');

const ev = analysis.calcEV(2.10, 0.52);
console.log('EV :', ev);

const marketType = markets.classifyMarketName('Match Winner');
console.log('Marché :', marketType);
```

Un exemple exécutable est disponible dans `examples/basic-usage.js` :

```bash
node examples/basic-usage.js
```

## Fonctions disponibles

Dans `analysis.js` :
- `calcEV` : calcule l'espérance de valeur.
- `kellyFraction` : calcule une fraction de mise Kelly.
- `stakeFromKelly` : applique les plafonds de mise et de budget.
- `shinProbabilities` : estime les probabilités corrigées de la marge.
- `normalizeProbabilities` : normalise un tableau de probabilités.
- `doubleChanceProbabilities` : dérive les probabilités Double Chance.
- `robustConsensus` : calcule un consensus robuste entre sources.
- `backtest` : calcule Brier, log-loss, calibration et ROI.
- `isQuoteFresh` : contrôle la fraîcheur d'une cote.
- `normalizeBookmakerName` et `bookmakerNameMatches` : normalisent et comparent les noms de bookmakers.
- `clvStats` : calcule les indicateurs CLV.

Dans `market-mapping.js` :
- `classifyMarketName` : classe les marchés reconnus.
- `marketMatchesType` : compare un marché à un type.
- `outcomeMatches` : valide une issue pour un marché donné.

Consulte [la référence complète de l'API](docs/API.md) pour les paramètres, les valeurs de retour et les règles de validation.

## Structure du dépôt

```text
.
├── analysis.js
├── market-mapping.js
├── package.json
├── README.md
├── LICENSE
├── docs/
│   └── API.md
├── examples/
│   └── basic-usage.js
├── tests/
│   └── analysis.test.js
└── .github/
    └── workflows/
        └── test.yml
```

## Tests automatisés

Le projet utilise le module natif `node:test`.

```bash
npm test
```

GitHub Actions exécute automatiquement cette commande sur Node.js 18 et 22 lors des push et pull requests vers `main`.

## Conventions de données

- Les cotes sont au format décimal.
- Les probabilités sont exprimées entre 0 et 1.
- Les montants de mise utilisent la même unité monétaire que le capital transmis.
- Les dates de cotes doivent être analysables par `Date.parse`.
- Les fonctions renvoient `null`, `false` ou `0` pour plusieurs entrées invalides, selon leur contrat.

## Limites

Ce dépôt fournit des fonctions de calcul et de classification. Il ne récupère pas les cotes et ne vérifie pas les données auprès des bookmakers. Il ne place aucun pari et ne garantit aucun résultat sportif.

Vérifie la qualité, la fraîcheur et la provenance des données avant toute utilisation. Les probabilités fournies au moteur restent des estimations externes.

## Licence

Le projet est distribué sous GNU Affero General Public License v3.0 uniquement. Consulte le fichier [LICENSE](LICENSE).

Les marques et noms de services cités appartiennent à leurs propriétaires respectifs.
