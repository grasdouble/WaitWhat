---
sourceId: testing-ai-generated-code
title: Tester le code généré par IA
description: Combiner TDD, tests fondés sur les risques, mutation testing et pyramide des tests pour vérifier du code généré par IA.
created: 2026-12-10T15:35:02Z
updated: 2026-12-10T15:35:02Z
primaryTheme: testing-and-verification
secondaryThemes:
  - Code généré par IA
  - TDD
  - Mutation testing
sourceFingerprint: 8da65b5778ca425dc05b0ba27975ba316bd72b5f95a23e922a569cd9fc5dd12a
---

**Question.** Quand l’IA peut produire à la fois l’implémentation et les tests, comment vérifier que les tests font respecter le contrat plutôt qu’ils ne reproduisent la même erreur ? L’étude évalue une stratégie de validation du code livré, pas le comportement probabiliste d’une fonctionnalité qui appelle elle-même un modèle.

**Recommandation initiale.** Partir d’un contrat et des risques, observer un test pertinent échouer avant la correction, puis vérifier que les assertions détectent des défauts plausibles. Choisir le niveau le plus étroit capable de reproduire chaque risque. Monter en portée quand le risque dépend d’une frontière réelle, pas parce que le niveau inférieur est vert. C’est une synthèse proposée, pas un protocole dont l’efficacité combinée a été mesurée.

## Quatre pratiques, quatre décisions

| Pratique | Décision qu’elle éclaire | Ce qu’elle ne démontre pas |
| --- | --- | --- |
| Test-Driven Development (TDD) [1] | Quel comportement observable doit échouer avant la modification ? Suivre *Red → Green → Refactor*. | Un test rouge peut imposer une mauvaise règle ou échouer à cause du montage du test. Lire la cause de l’échec. |
| Tests fondés sur les risques (*risk-based testing*) [2] | Quels scénarios traiter en priorité, compte tenu de la vraisemblance et de l’impact d’un défaut ? | Une classe de risque n’est pas une preuve de couverture ; une incertitude sur le contrat reste à résoudre. |
| Mutation testing [3] | Les tests détectent-ils une faute injectée dans le code, par exemple `>` changé en `>=` ? | Un bon score ne prouve ni la justesse de l’oracle ni l’absence de défauts hors des mutations générées. |
| Pyramide des tests [2], [4] | Quel niveau observe réellement la défaillance : unité, intégration, contrat ou parcours de bout en bout ? | Ce n’est ni un ordre obligatoire d’exécution ni un quota. Un risque de déploiement ne devient pas testable en unité en ajoutant des mocks. |

Ici, « Mutating tests » est interprété comme *mutation testing* : l’outil modifie temporairement **le code de production**, puis réexécute les tests. Faire varier les entrées teste d’autres cas ; c’est complémentaire, mais ce n’est pas le même mécanisme. Un mutant survivant peut révéler une assertion trop faible, un cas absent ou une modification équivalente pour toutes les entrées valides. Examiner le comportement observable avant d’ajouter un test ou d’exclure le mutant. Lire aussi le détail des états : Stryker compte les timeouts comme détectés, ce qui ne veut pas dire qu’une assertion a échoué [3].

## L’oracle doit venir du contrat

L’**oracle** est ce qui permet de dire quelle réponse ou quel effet est attendu. Le prendre dans une exigence validée, des exemples métier calculés indépendamment, un contrat d’API ou un invariant. Ne pas dériver la valeur attendue de la fonction testée, ni accepter un snapshot uniquement parce qu’il correspond à la première sortie de l’agent. Un deuxième agent peut proposer des contre-exemples ; il ne rend pas l’oracle indépendant si les deux agents reprennent la même hypothèse non vérifiée. Le référentiel ISTQB distingue l’indépendance du test et la traçabilité à la base de test [2].

En pratique, faire produire ou relire les critères d’acceptation **avant** l’implémentation ; si le code existe déjà, rejouer le test sur la révision antérieure ou sur une version volontairement fautive. Attendre un échec lié au comportement, pas un import manquant. Une fois l’implémentation verte, toute modification d’une assertion d’acceptation doit s’expliquer par le contrat, pas par la sortie du nouveau code. La cause importe autant que la couleur : une assertion peut tuer un mutant pour une raison sans rapport avec le risque.

**Élément empirique.** EvalPlus a enrichi HumanEval avec davantage de cas et a trouvé des solutions générées incorrectes qui passaient la suite d’origine. Ce résultat porte sur un benchmark de synthèse de fonctions, pas sur les changements réalisés dans un dépôt de production ; il illustre le risque d’une suite insuffisante, sans mesurer le bénéfice des quatre pratiques combinées [5].

## Faire monter un risque, pas un scénario

```mermaid
flowchart TD
    Risk["Risque produit et comportement attendu"] --> Level["Choisir le niveau qui reproduit la défaillance"]
    Level --> Proof["Vérifier que le test échoue pour la bonne raison"]
    Proof --> Residual{"Quel risque reste non démontré ?"}
    Residual -->|Cas ou assertion manquants| Same["Renforcer le test au même niveau"]
    Residual -->|Frontière réelle non exercée| Wider["Tester la frontière à un niveau plus large"]
    Residual -->|Non réductible par un test| Decision["Mitiger autrement ou consigner l’acceptation"]
    Residual -->|Aucun risque significatif identifié| Stop["Arrêter sans dupliquer les cas"]
    Same --> Proof
    Wider --> Proof
```

*Boucle de décision proposée à partir du contrôle des risques ISTQB et de la pyramide des tests [2], [4].*

### Exemple : prioriser les tests d’une réservation

**Exemple proposé : réservation de places avec une limite de capacité et rejeu d’une commande.** Le contrat autorise une réservation qui atteint exactement la capacité, refuse de la dépasser et ne crée qu’une réservation si la même commande est rejouée.

**Hypothèse de départ :** une livraison introduit des requêtes pouvant être rejouées après un timeout et touche au calcul de capacité. On classe les défauts selon leur impact métier et leur vraisemblance dans ce changement, sans inventer de probabilités [2, § 5.2].

| Priorité et risque | Impact et vraisemblance | Test retenu |
| --- | --- | --- |
| 1 — Une commande rejouée crée deux réservations. | Élevé : des places peuvent être bloquées en double. Plausible : la livraison introduit le rejeu, et deux requêtes peuvent se chevaucher. | Intégration API + base réelle pour la déduplication ; test du client pour vérifier qu’il réemploie la clé d’idempotence après un timeout. |
| 2 — La règle de capacité refuse la dernière place ou accepte un dépassement. | Élevé en cas de surréservation ; plus limité pour un refus erroné. Plausible : le calcul change. | Unitaire : avec 10 places et 8 prises, accepter une demande de 2 et refuser une demande de 3. L’exemple StrykerJS ci-dessous vérifie que le test à la borne détecte le mutant `>` → `>=`. |
| 3 — Le texte de confirmation est mal ponctué. | Faible : le résultat reste compréhensible et le libellé n’a pas changé. | Pas de nouveau test automatisé pour cette livraison ; accepter ce risque plutôt que retarder les tests des deux premiers. |

**Scénario prioritaire, proposé et non exécuté.** Partir d’un événement de 10 places dont 4 sont prises. Envoyer deux requêtes pour la même commande de 2 places avec la même clé d’idempotence, sur deux connexions. Dans le banc de test, synchroniser les tentatives avant l’écriture pour exercer la concurrence sans dépendre d’un `sleep`. Si le contrat de l’API prévoit que le rejeu restitue le résultat initial, vérifier que les deux réponses aboutissent au même identifiant de réservation, pas que la seconde échoue. Vérifier aussi dans la base qu’une seule réservation a été créée pour cette commande et que 4 places restent disponibles, non 2. Comme les deux demandes tiendraient dans la capacité, un refus pour manque de places ne peut pas masquer le défaut de déduplication.

**Risque résiduel et décision de livraison.** Le test d’intégration ne dit pas si le client conserve sa clé. Dans le test du client, simuler une réponse perdue après l’envoi et vérifier que le rejeu utilise la même clé. Si ce comportement n’est observable que dans le navigateur, écrire un seul parcours de bout en bout ciblé. Dans cet exemple, on ne livre pas le rejeu tant que la déduplication et la réutilisation de la clé ne sont pas vérifiées ; le risque de ponctuation, lui, ne bloque pas la livraison.

Un test réduit le risque de **ne pas détecter** une régression dans les conditions exercées. La contrainte en base réduit le risque de double réservation en production. Si le risque tient plutôt à la configuration, à la charge ou à un comportement utilisateur mal spécifié, un test de déploiement, une mesure de charge ou une session exploratoire peut être plus utile qu’un E2E supplémentaire [2].

### Exemple : une pyramide de tests pour la dernière place

**Suite proposée, non exécutée.** Deux clients voient la dernière place disponible. Le premier la réserve ; le second soumet ensuite sa demande depuis une page qui affiche encore une place. Dans cet exemple, l’API signale un événement complet par `409` avec le code `SOLD_OUT`. Chaque niveau couvre une défaillance que le niveau inférieur ne peut pas démontrer [2, § 5.1.6], [4].

| Niveau | Cas à automatiser | Ce que le test établit |
| --- | --- | --- |
| **Base — tests unitaires** | Tester `canReserve` juste sous la capacité, exactement à la limite et au-delà, sans serveur ni base. | La règle arithmétique accepte l’égalité et refuse le dépassement. |
| **Milieu — intégration API + base réelle** | Avec une place restante, lancer deux demandes concurrentes de **clients distincts**, avec des clés d’idempotence différentes. Vérifier une acceptation, un `409 SOLD_OUT` et une seule réservation persistée. | Le contrôle de capacité reste correct quand les écritures se chevauchent. C’est distinct du rejeu d’une même commande : ici, les deux demandes ne doivent pas être dédupliquées. |
| **Sommet — un parcours de bout en bout** | Ouvrir la page avec une place restante, la réserver via l’API de test pour un autre client, puis soumettre depuis la page restée ouverte. Vérifier que l’interface affiche l’état « Complet » et aucune confirmation. | Le navigateur, l’API et l’interface traitent correctement un affichage périmé. Le scénario ne dépend pas d’une course entre deux navigateurs. |

On ne rejoue pas toutes les bornes dans le navigateur : elles sont déjà vérifiées sans serveur. Si le risque se limite à la traduction de `SOLD_OUT` en état « Complet » et qu’un test de composant peut l’observer, ce test plus étroit suffit. Le parcours de bout en bout se justifie ici si l’on veut aussi vérifier la soumission depuis une page périmée contre le serveur réel.

## Exemple exécutable : une réservation avec StrykerJS

Le contrat autorise d’atteindre la capacité, mais pas de la dépasser. Dans un dossier vide, avec Node.js 22.12+ sur la branche 22 ou une LTS plus récente, installer StrykerJS et son runner Vitest [6] :

```bash
npm init -y
npm install --save-dev vitest @stryker-mutator/core @stryker-mutator/vitest-runner
```

`reservation.mjs` — les arguments sont supposés valides ; l’exemple ne teste que la règle de capacité :

```js
export function canReserve(capacity, reserved, requested) {
  return !(reserved + requested > capacity);
}
```

`reservation.test.mjs` — deux cas, de part et d’autre de la limite, mais aucun exactement dessus :

```js
import { expect, test } from 'vitest';
import { canReserve } from './reservation.mjs';

test('accepts a reservation below capacity', () => {
  expect(canReserve(10, 8, 1)).toBe(true);
});

test('rejects a reservation above capacity', () => {
  expect(canReserve(10, 8, 3)).toBe(false);
});
```

`stryker.config.json` — seul le fichier de production est muté :

```json
{
  "mutate": ["reservation.mjs"],
  "testRunner": "vitest",
  "reporters": ["clear-text", "html"]
}
```

```bash
npx vitest run
npx stryker run
```

Dans le rapport Stryker, chercher `reserved + requested >= capacity`, une mutation de borne documentée [7]. Les tests d’origine passent sur le code intact comme sur ce mutant : `9` reste accepté et `11` reste refusé. Ce mutant est donc **Survived**, bien que la ligne ait été exécutée. Ajouter ce test à `reservation.test.mjs` :

```js
test('accepts a reservation that exactly fills capacity', () => {
  expect(canReserve(10, 8, 2)).toBe(true);
});
```

Relancer les deux commandes. Vitest doit rester vert sur le code intact. Avec le mutant actif, `10 >= 10` devient vrai, donc `canReserve` renvoie `false` alors que le contrat exige `true` : Stryker marque ce mutant **Killed** [3]. Suivre ce mutant précis dans le rapport plutôt que le seul score global : Stryker peut générer d’autres mutations dans la même fonction.

## Exemple exécutable : corriger la borne en TDD

Reprendre, dans un dossier de travail à part, les deux tests initiaux de l’exemple StrykerJS et installer Vitest. Cette fois, la version de départ a le défaut suivant : `canReserve` refuse aussi une réservation qui atteint exactement la capacité.

```js
export function canReserve(capacity, reserved, requested) {
  return !(reserved + requested >= capacity);
}
```

1. **Red — ajouter le test avant la correction.** Exécuter `npx vitest run` avec les deux tests initiaux : ils passent malgré le défaut. Ajouter ensuite le test `accepts a reservation that exactly fills capacity` de l’exemple précédent, où `canReserve(10, 8, 2)` doit renvoyer `true` d’après le contrat. Relancer `npx vitest run` : seul ce nouveau test doit échouer, avec `false` reçu au lieu de `true`. Un échec d’import ou de configuration ne valide pas cette étape.
2. **Green — corriger la règle, pas l’assertion.** Dans `reservation.mjs`, remplacer `>=` par `>`. Relancer `npx vitest run` : les trois tests doivent passer. Cela accepte l’égalité sans affaiblir le refus du dépassement.
3. **Refactor — clarifier la règle sans la changer.** Pour des nombres de places valides, exprimer directement la condition d’acceptation, puis relancer les mêmes tests, inchangés :

   ```js
   export function canReserve(capacity, reserved, requested) {
     const total = reserved + requested;
     return total <= capacity;
   }
   ```

Avec un agent de code, lui faire montrer l’échec **Red** avant de modifier `reservation.mjs`. Le TDD se sert du test pour diriger la correction [1] ; le mutation testing part ensuite d’une suite verte pour vérifier si elle repère une faute injectée [3]. Ici, le même cas limite sert aux deux démarches, mais à des moments différents.

## Exemple combiné : rejouer la réservation de la dernière place

**Scénario proposé, non exécuté.** Un événement compte 10 places, dont 9 sont prises. Le serveur enregistre la réservation de la dernière place, mais la réponse se perd. Le client renvoie la demande avec la même clé d’idempotence. Le contrat, validé avant de demander le correctif à l’agent, impose deux résultats : le rejeu retourne la réservation déjà créée, tandis qu’une **nouvelle** commande reçoit `409 SOLD_OUT`.

1. **Tests fondés sur les risques — choisir ce qui bloque la livraison.** Prioriser le risque d’une réservation confirmée en base mais présentée comme un échec au client : si l’API vérifie la capacité avant de rechercher la clé, elle répond « Complet » au rejeu. Vérifier aussi qu’une nouvelle commande ne peut pas dépasser la capacité. Aucun de ces risques n’est couvert par un test qui vérifie seulement que la première demande réussit [2].
2. **Pyramide des tests — placer chaque assertion au bon niveau.** Garder les bornes de `canReserve` en unité. Pour l’ordre entre déduplication et contrôle de capacité, utiliser l’API et une base réelle : réserver la dernière place avec la clé `K`, rejouer `K` et vérifier le **même identifiant**, puis envoyer une demande avec une autre clé et attendre `409 SOLD_OUT`. Vérifier qu’il n’y a qu’une nouvelle réservation en base. Ce test n’a besoin ni d’un navigateur ni d’une vraie perte réseau : il rejoue la requête après la première écriture [2], [4].
3. **TDD — faire échouer le test d’intégration avant le correctif.** Sur une version qui contrôle la capacité avant de rechercher la clé, l’assertion sur le rejeu échoue : `409` au lieu du résultat contenant l’identifiant initial. Demander à l’agent de corriger l’ordre des opérations pour reconnaître le rejeu, sans retirer le contrôle de capacité pour les nouvelles commandes. Rejouer les tests avant et après le refactor, sans modifier les assertions [1].
4. **Mutation testing — éprouver ce que la suite affirme.** Une fois la suite verte, cibler `canReserve` avec StrykerJS : le mutant `<=` → `<` sur la condition d’acceptation après refactor doit être tué par le cas qui remplit exactement l’événement. Pour le défaut d’ordre, ne pas supposer que Stryker génère une permutation de ces opérations : le **Red** du test d’intégration montre que ce test détecte le défaut précis, pas le score de mutation [3], [7].

**Décision sur le risque restant.** L’intégration prouve que le serveur traite correctement un rejeu **si la clé reste identique**. Ajouter un test du client avec un transport qui simule une réponse perdue : la seconde requête doit réutiliser `K` et le client doit afficher la confirmation renvoyée par le serveur. N’ajouter un parcours de bout en bout que si le mécanisme de rejeu dépend du navigateur et n’est pas observé dans ce test. Livrer quand ces preuves sont vertes, pas quand un score global atteint un seuil.

## Essai qui tranche

1. Choisir un changement réel et définir, avant de générer le code, deux ou trois risques et leurs oracles avec la personne qui connaît le contrat. Conserver la première suite proposée par l’agent comme point de comparaison, sans l’utiliser comme oracle.
2. Pour chaque risque, garder un test qui échoue sur l’ancien comportement ou sur une faute injectée et passe sur le correctif. Sur le module le plus critique, exécuter le mutation testing de façon ciblée. Faire préparer quelques fautes plausibles par une autre personne et les garder hors de la phase de rédaction des tests pour ne pas évaluer uniquement les mutations déjà vues.
3. Comparer les fautes pertinentes détectées, les raisons des échecs et le coût de revue et d’exécution. Consigner ce que la suite ne vérifie pas. Si le détour par le mutation testing ne révèle que du bruit, le réserver aux règles métier où une assertion trop faible a un coût réel. Ne pas fixer de score global à partir de ce premier essai.

Critère d’adoption : conserver les étapes qui mettent en évidence au moins une défaillance pertinente ignorée par la suite de départ, à un coût compatible avec le cycle de revue. Un test ajouté sans risque identifiable ni comportement observable à défendre n’améliore pas ce résultat.

## Sources

[1]: https://martinfowler.com/bliki/TestDrivenDevelopment.html
[2]: https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf
[3]: https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/
[4]: https://martinfowler.com/articles/practical-test-pyramid.html
[5]: https://proceedings.neurips.cc/paper_files/paper/2023/hash/43e9d647ccd3e4b7b5baab53f0368686-Abstract-Conference.html
[6]: https://stryker-mutator.io/docs/stryker-js/vitest-runner/
[7]: https://stryker-mutator.io/docs/mutation-testing-elements/supported-mutators/#equality-operator

Sources consultées le 10 décembre 2026.

1. [Martin Fowler, Test Driven Development : le cycle Red–Green–Refactor][1]
2. [ISTQB CTFL v4.0.1 : traçabilité, indépendance du test, pyramide et risques produit, §§ 1.4.4, 1.5.3, 5.1.6 et 5.2][2]
3. [Stryker Mutator : états des mutants et calcul du score][3]
4. [Ham Vocke, The Practical Test Pyramid : granularité des suites][4]
5. [Liu et al., EvalPlus, NeurIPS 2023 : limites des cas de test sur HumanEval][5]
6. [StrykerJS Vitest Runner : installation et configuration][6]
7. [Stryker Mutator : mutations des opérateurs de comparaison][7]

