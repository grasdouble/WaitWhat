---
sourceId: fast-anything
title: Fast Anything
description: Profiler une commande et vérifier ses optimisations avec Fast Anything v3, dans le langage d’origine ou via un portage ciblé.
created: 2026-12-14T22:10:45Z
updated: 2026-12-14T22:16:27Z
primaryTheme: developer-tooling
secondaryThemes:
  - Profilage
  - Benchmarks
  - Agents de code
sourceFingerprint: be08dc035a2333b1e21477d86d7695c4f87f4d820ed8aa55bb54e5df0585fb0d
---

Fast Anything est un outil en ligne de commande pour accélérer un programme existant. On lui donne une commande représentative, par exemple `fast-anything scan -- node dist/report.js` pour analyser la génération d’un rapport. Le profilage indique où le programme passe son temps. Le benchmark répond à une autre question : après modification, le **rapport complet** sort-il plus vite, avec le même résultat observable et sans dépasser le budget mémoire ? Fast Anything réunit ces deux étapes et produit un patch à relire. Il ne rend pas le programme plus rapide simplement parce qu’on l’installe. [2][5]

La modification peut venir d’une réécriture intégrée, du développeur ou d’un agent de code. Par exemple, la démo TypeScript de facturation remplace les recherches répétées de comptes autorisés par un index et réutilise un formateur monétaire au lieu de le recréer. Le programme reste en TypeScript : l’intérêt est de faire moins de travail, pas nécessairement de changer de langage. L’agent est facultatif et la modification n’est appliquée qu’après décision explicite. [2][4][5]

## Question et décision

Fast Anything apporte-t-il assez de valeur par rapport à un profileur et à un benchmark maintenus séparément pour choisir et valider une optimisation ? Le cas étudié est une commande CPU mesurable et reproductible (rapport, traitement par lots ou transformation de données), pas un service en production.

**Avis initial :** essayer le CLI sur une commande Node.js ou Python et commencer par une optimisation dans le langage d’origine. Ne retenir un portage que si le gain supplémentaire de bout en bout justifie sa compilation, sa distribution et sa maintenance. L’analyse ci-dessous porte sur la documentation de `v3.0.0` ; aucun essai local n’a été exécuté.

## Ce que fait la v3

Les essais se déroulent sur des copies de travail. `--native` conserve le langage d’origine, `--port` classe les cibles de portage possibles et `--auto` considère les deux. La v3 est une réécriture : elle ne se limite plus au portage vers Rust et livre des patchs avec `apply` et `undo` au lieu du couple `enable` / `disable` de la v1. Le paquet npm nécessite Node.js 24.14 ou plus et Git ; des workers précompilés couvrent notamment macOS arm64 et Linux arm64 avec glibc. Le serveur MCP partage les sessions du CLI. [1][2]

```mermaid
flowchart TD
  Workload["Commande et données reproductibles"] --> Scan["scan : mesure initiale et profilage"]
  Scan --> Plan["plan : choisir une stratégie"]
  Plan --> Trial["go ou prepare : modifier une copie"]
  Trial --> Verify["verify : contrôler le résultat et mesurer le coût"]
  Verify -->|Essai qualifié| Review["diff : revue humaine"]
  Verify -->|Essai rejeté ou indéterminé| Report["Consulter le rapport sans appliquer"]
  Review -->|Patch accepté| Apply["apply : modifier le projet"]
```

Parcours documenté d’un essai : `go` peut enchaîner modification et vérification, mais l’application du patch reste explicite. [2]

## Quand utiliser Fast Anything ?

Le bon critère n’est pas « est-ce une application web ou un script ? », mais « puis-je rejouer le travail qui m’intéresse avec une commande qui se termine, des entrées représentatives et un résultat vérifiable ? ». Un fichier produit, une sortie stable ou un contrôle explicite de l’état peuvent servir de référence. [2][3][5]

| Situation | Verdict | Exemple ou alternative |
| --- | --- | --- |
| Rapport, import CSV, déduplication ou conversion de fichiers | **Adapté** si le lot est reproductible et le résultat vérifiable. | Rejouer le même lot de factures et comparer le fichier produit, la durée totale et la mémoire de pointe. [2][4] |
| Fonction coûteuse d’une bibliothèque appelée par une application web | **Adapté si le chemin lent peut être isolé.** | Écrire un script qui appelle le sérialiseur avec des données représentatives. Le résultat renseigne sur ce chemin de code, pas sur la latence du site complet. [2][5] |
| Commande dans un langage sans profileur compatible | **Utilisable avec `--whole`.** | Comparer deux versions d’un traitement qui génère un fichier stable. Sans collecteur adapté, l’outil ne localise pas automatiquement la fonction lente. [2][3] |
| Serveur HTTP, worker permanent ou watcher lancé directement | **Inadapté tel quel** : la commande doit se terminer. | Pour un scénario intégral, utiliser un test borné qui démarre le service, exécute des requêtes reproductibles puis l’arrête. Pour le débit, la latence p95 ou la saturation sous concurrence, préférer un test de charge dédié. [2][5] |
| Traitement dépendant d’une API changeante, d’une base de production ou d’effets externes non vérifiés | **Inadapté en l’état.** | Rejouer des réponses fixes ou utiliser une base jetable et contrôler son état final. Si l’effet à préserver ne peut pas être vérifié, le benchmark ne suffit pas à valider le patch. [2][3] |
| Commande trop courte ou gain noyé dans le bruit du démarrage, du build ou de la machine | **Mesure peu exploitable en l’état.** | Mesurer un lot représentatif plus grand ou sortir la compilation du chronométrage si elle ne fait pas partie du coût réel. Si le signal reste trop faible, ne pas conclure à un gain. [2][3][5] |

## Ce que la vérification couvre

| Mode documenté | Ce qu’il permet | Limite déterminante |
| --- | --- | --- |
| `replay` | Pour Python et JavaScript/TypeScript sous Node.js avec des sondes compatibles : rejoue des appels enregistrés et des cas générés, compare les résultats et les écritures observées. | L’accord vaut pour les appels, entrées et effets observés, pas pour tous les comportements possibles. |
| `profile` | Localise des fonctions avec un profileur de langage ou un collecteur personnalisé, puis vérifie la commande entière. | Un hotspot nommé ne donne pas accès au replay ; le verdict dépend des tests et des résultats observables de la commande. |
| `workload` | `--whole` compare une commande sans profileur de fonctions, à partir de sa sortie stable, de fichiers déclarés ou de contrôles d’état. | Un simple code de sortie réussi ne suffit pas ; les effets externes arbitraires ne sont pas surveillés. |

Le niveau effectif dépend du runtime et du projet : vérifier `scan.level` et `scan.notes`, plutôt que déduire la couverture de la liste des langages. La génération intégrée reconnaît des motifs précis ; la plupart des portages et les optimisations hors de ces motifs exigent une intervention humaine ou un agent. [2][3]

Le protocole alterne l’original, le candidat et une seconde série de l’original pour estimer le bruit. La borne basse de l’intervalle à 95 % doit dépasser le seuil de bruit et le gain minimal configuré ; la mémoire de pointe est contrôlée séparément. Si la médiane semble prometteuse mais que la mesure manque de précision, le CLI peut prolonger l’essai de 7 à 21 mesures par série avec les réglages par défaut. Un résultat `inconclusive` n’autorise pas l’application. [1][2]

**Copie de travail ≠ sandbox.** La commande, les scripts de build, les tests et l’éditeur s’exécutent avec les permissions de l’utilisateur. Les sessions peuvent conserver des arguments, sorties et chemins sensibles. Utiliser des données jetables, sans identifiants réels ni accès aux services de production ; l’usage d’un agent configuré peut aussi transmettre du contexte à son fournisseur. [2]

## Résultats publiés et portée

Mesures de l’équipe amont, sous Windows x64 sur Intel Core i5-10500, avec Node.js 26.14.0 et une build `3.0.0-alpha.2`. Les durées incluent le lancement et la production du résultat, mais pas la compilation, le profilage ni les tests. Elles n’ont pas été reproduites pour cette étude. [4]

| Charge mesurée | Avant | Après | Accélération et intervalle à 95 % |
| --- | ---: | ---: | ---: |
| Zod, grands schémas d’enums numériques | 676,5 ms | 396,1 ms | 1,71× (1,68–1,74) |
| Vue, normalisation de classes et styles, patch manuel | 363,4 ms | 322,0 ms | 1,13× (1,11–1,15) |
| Rapport de factures TypeScript de démonstration | 1 299 ms | 277 ms | 4,69× (3,73–6,00) |

Zod illustre le bénéfice d’un changement algorithmique sans portage : un `Set` évite des recherches répétées. Vue illustre l’intérêt du verdict : une variante automatique est restée `inconclusive` malgré 57 tests amont réussis, alors qu’un patch manuel a franchi le seuil. Le rapport de démonstration a un bruit de contrôle de 35,5 % ; son ratio ne prédit pas celui d’une autre charge. Ces résultats ne comparent ni les langages entre eux ni le temps de travail économisé par l’outil. [4]

## Essai qui déciderait de l’adoption

1. Choisir une petite commande représentative, par exemple un rapport TypeScript qui transforme des données synthétiques en un fichier stable. Fixer la version de Node.js et déclarer la sortie ainsi que les tests pertinents. Séparer la compilation de l’exécution si le déploiement n’inclut pas la compilation dans le chemin mesuré.
2. Vérifier si `scan` et `context` identifient le même hotspot qu’un profil CPU Node.js. Soumettre une modification `--native` et une variante volontairement incorrecte qui change la sortie ; cette dernière doit être rejetée. Consigner le coût de préparation et le niveau de preuve réellement obtenu.
3. Comparer le patch valide à l’original avec Fast Anything puis avec le benchmark indépendant, sur le même lot et sur un second lot représentatif. Pour cet essai, exiger au moins 5 % de temps gagné, un gain supérieur au bruit et au plus 10 % de mémoire de pointe supplémentaire. Ne conserver l’outil que si son workflow réduit le travail de vérification ou apporte une preuve utile absente du benchmark existant.

Si le projet dispose déjà d’un profileur et d’un benchmark qui couvrent ces besoins, les conserver tant que l’essai ne montre pas de bénéfice supplémentaire.

## Sources

Sources amont consultées le 14 décembre 2026 :

1. [Notes de version v3.0.0 — réécriture, distribution et changements de commandes](https://github.com/EL4CTEO/fast-anything/releases/tag/v3.0.0)
2. [Guide CLI v3.0.0 — configuration, vérification, verdict et limites des copies](https://github.com/EL4CTEO/fast-anything/blob/v3.0.0/docs/cli.md)
3. [Matrice des langages v3.0.0 — niveaux `replay`, `profile` et `workload`](https://github.com/EL4CTEO/fast-anything/blob/v3.0.0/docs/languages.md)
4. [Benchmarks amont — protocole, mesures brutes et essais inconclusifs](https://github.com/EL4CTEO/fast-anything/blob/v3.0.0/docs/benchmarks.md)
5. [Guide TypeScript v3.0.0 — commandes représentatives et exemple de facturation](https://github.com/EL4CTEO/fast-anything/blob/v3.0.0/docs/typescript.md)

