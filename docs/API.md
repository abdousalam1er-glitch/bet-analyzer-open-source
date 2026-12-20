# Référence de l'API

Cette documentation décrit les fonctions réellement exportées par `analysis.js` et `market-mapping.js`.

Toutes les probabilités utilisent une valeur comprise entre 0 et 1. Les cotes utilisent le format décimal. Une cote de 2.10 correspond donc à 2,10.

## 1. Module `analysis.js`

Import :

```js
const A = require('../analysis.js');
```

### `calcEV(odds, probability)`

Calcule l'espérance de valeur :

```text
EV = cote × probabilité - 1
```

Paramètres :
- `odds` : cote décimale strictement supérieure à 1.
- `probability` : probabilité comprise entre 0 et 1.

Retour :
- Un nombre. Une valeur positive indique une EV positive selon la probabilité fournie.
- `null` si les paramètres sont invalides.

Exemple :

```js
A.calcEV(2.10, 0.52); // 0.092
```

### `kellyFraction(probability, odds, multiplier = 0.25)`

Calcule la fraction de bankroll recommandée par Kelly fractionné.

Paramètres :
- `probability` : probabilité estimée, strictement entre 0 et 1.
- `odds` : cote décimale supérieure à 1.
- `multiplier` : fraction de Kelly, strictement positive. Par exemple 0.25 pour un quart de Kelly.

Retour :
- Une fraction de bankroll comprise entre 0 et 1.
- `0` si les paramètres sont invalides ou si l'EV n'est pas positive.

Cette fonction ne connaît pas le capital disponible ni le budget quotidien. Utilise `stakeFromKelly` pour appliquer des plafonds.

### `shinProbabilities(decimalOdds)`

Retire la marge d'un marché à plusieurs issues avec la méthode de Shin.

Paramètre :
- `decimalOdds` : tableau d'au moins deux cotes décimales.

Retour :
- Un tableau de probabilités normalisées, dans le même ordre que les cotes.
- `null` si les cotes sont invalides ou si la somme des probabilités implicites ne dépasse pas 1.

Exemple :

```js
const probabilities = A.shinProbabilities([2.10, 3.40, 3.60]);
```

### `normalizeProbabilities(values)`

Normalise un tableau de probabilités pour que sa somme soit égale à 1.

Paramètre :
- `values` : tableau non vide de nombres strictement positifs et inférieurs ou égaux à 1.

Retour :
- Un nouveau tableau normalisé.
- `null` si le tableau ou une valeur est invalide.

### `doubleChanceProbabilities(oneXtwo)`

Dérive les probabilités Double Chance depuis un marché 1X2 complet.

Paramètre :
- `oneXtwo` : tableau `[domicile, nul, extérieur]`. Les trois valeurs doivent être comprises entre 0 et 1 et leur somme doit être égale à 1, avec une tolérance de 0.000001.

Retour :
- Un objet contenant `1X`, `X2` et `12`.
- `null` si le tableau est invalide.

### `stakeFromKelly(options)`

Calcule une mise Kelly avec des plafonds de risque.

Paramètres de l'objet :
- `bankroll` : capital total.
- `probability` : probabilité estimée.
- `odds` : cote décimale.
- `multiplier` : fraction Kelly, défaut 0.25.
- `maxPerBet` : plafond monétaire par pari, défaut 50.
- `maxExposurePct` : exposition maximale en pourcentage du capital, défaut 3.
- `cashAvailable` : argent disponible, défaut égal à `bankroll`.
- `dailyRemaining` : budget quotidien restant, défaut égal à `bankroll`.
- `step` : pas d'arrondi de la mise, défaut 10.
- `minStake` : mise minimale du bookmaker, défaut 0.
- `minStakeMaxPct` : pourcentage maximal du capital autorisé pour relever la mise minimale, défaut 5.

Retour :
- Une mise arrondie vers le bas au multiple de `step`.
- `0` si aucune mise ne respecte les contrôles.

Point important : la mise Kelly est limitée par `maxPerBet`, `maxExposurePct`, `cashAvailable` et `dailyRemaining`. Si elle est inférieure à `minStake`, le moteur accepte la mise minimale uniquement si elle respecte `maxPerBet`, les fonds disponibles, le budget quotidien et `minStakeMaxPct`. Cette mise minimale peut donc dépasser le plafond en pourcentage `maxExposurePct`, mais jamais les autres contrôles cités.

Exemple :

```js
const stake = A.stakeFromKelly({
  bankroll: 2000,
  probability: 0.55,
  odds: 2.10,
  multiplier: 0.25,
  maxPerBet: 100,
  maxExposurePct: 3,
  cashAvailable: 500,
  dailyRemaining: 200,
  step: 10,
  minStake: 90
});
```

### `robustConsensus(values)`

Calcule un consensus à partir de probabilités fournies par plusieurs sources.

Paramètre :
- `values` : tableau d'objets `{ name, p }`.
- `name` identifie la source. La valeur par défaut est `Source`.
- `p` doit être strictement comprise entre 0 et 1.

Traitement :
- Les entrées invalides sont ignorées.
- Le centre est la médiane.
- Le filtre MAD est appliqué à partir de cinq sources.
- Si le filtre conserve moins de deux sources, les valeurs initiales valides sont reprises.

Retour :
- `probability` : médiane finale.
- `sources` : noms des sources retenues.
- `sourceCount` : nombre de sources retenues.
- `rawSourceCount` : nombre de sources valides initialement.
- `spreadPp` : étendue des probabilités retenues, en points de pourcentage.
- `rawSpreadPp` : étendue avant filtrage, en points de pourcentage.
- `excluded` : noms des sources écartées.
- `null` si aucune entrée valide n'existe.

### `backtest(entries)`

Calcule des indicateurs sur les paris réglés.

Seules les entrées avec `status` égal à `Gagné` ou `Perdu` et `trueProb` strictement entre 0 et 1 sont prises en compte.

Champs utilisés :
- `status` : `Gagné` ou `Perdu`.
- `trueProb` : probabilité enregistrée.
- `stake` : mise.
- `odds` : cote décimale.

Retour :
- `count` : nombre d'entrées retenues.
- `brier` : score de Brier moyen.
- `logLoss` : log-loss moyen.
- `meanPredicted` : probabilité moyenne.
- `observedRate` : fréquence observée des gains.
- `calibrationGap` : écart absolu entre moyenne prédite et fréquence observée.
- `roi` : profit net divisé par les mises, ou `null` si aucune mise n'est comptabilisée.

Quand aucune entrée n'est exploitable, les indicateurs sont à `null` et `count` vaut 0.

### `isQuoteFresh(timestamp, now = Date.now(), maxAgeMs = 10800000)`

Vérifie la fraîcheur d'un horodatage.

Paramètres :
- `timestamp` : date comprise par `Date.parse`.
- `now` : date de référence en millisecondes, défaut `Date.now()`.
- `maxAgeMs` : âge maximal autorisé en millisecondes, défaut trois heures.

Retour :
- `true` si la date n'est pas plus vieille que la limite et ne dépasse pas `now` de plus de cinq minutes.
- `false` sinon.

### `normalizeBookmakerName(name)`

Normalise un nom de bookmaker : suppression des accents, passage en minuscules et retrait des caractères non alphanumériques.

Retourne une chaîne.

### `bookmakerNameMatches(actual, expected)`

Compare deux noms après normalisation.

La comparaison est exacte après normalisation. Elle ne gère pas les alias commerciaux.

Retourne un booléen.

### `clvStats(entries)`

Calcule les indicateurs de Closing Line Value.

Champs utilisés :
- `status` : les entrées `Annulé` sont ignorées.
- `marketType` : catégorie du marché, défaut `AUTRE`.
- `odds` : cote prise, supérieure à 1.
- `closingOdds` : cote de clôture, supérieure à 1.

Formule appliquée :

```text
CLV = cote prise / cote de clôture - 1
```

Retour :
- `count` : nombre de lignes retenues.
- `avg` : CLV moyen.
- `beatRate` : proportion de CLV positifs.
- `byMarket` : nombre de lignes, moyenne et taux positif par marché.
- Si aucune ligne n'est exploitable, `avg` et `beatRate` valent `null`.

## 2. Module `market-mapping.js`

Import :

```js
const M = require('../market-mapping.js');
```

### `classifyMarketName(name)`

Classe un nom de marché reconnu :
- `1X2` : résultat du match.
- `DC` : double chance.
- `BTTS` : les deux équipes marquent.
- `OU25` : total de buts over/under.

Les marchés liés aux corners, cartons, tirs, fautes, hors-jeu, équipes ou périodes sont rejetés. Un marché non reconnu retourne `null`.

### `marketMatchesType(name, type)`

Retourne `true` si `classifyMarketName(name)` correspond exactement à `type`.

### `outcomeMatches(value, type, key)`

Vérifie si un libellé d'issue correspond à une clé reconnue.

Clés gérées :
- `1X2` : `1`, `X`, `2`.
- `OU25` : `O25`, `U25`.
- `BTTS` : `BTTS_YES`, `BTTS_NO`.
- `DC` : `1X`, `X2`, `12`.

Retourne un booléen. Les libellés doivent correspondre aux valeurs reconnues par le module.

## 3. Environnement et tests

- Node.js 18 ou supérieur.
- Aucune dépendance npm externe.
- Les tests utilisent le module natif `node:test`.
- Lance tous les tests avec `npm test`.

Les tests couvrent les fonctions de calcul, les contrôles de mise, la fraîcheur des cotes, le consensus, le backtesting et le mapping des marchés.
