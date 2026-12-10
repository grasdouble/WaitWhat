---
sourceId: likec4
title: LikeC4
description: Évaluer LikeC4 pour documenter l’architecture d’un front-end, d’un back-end ou d’un système full-stack.
created: 2026-12-04T12:23:41Z
updated: 2026-12-04T12:23:41Z
primaryTheme: developer-tooling
secondaryThemes:
  - Architecture logicielle
  - Documentation as code
sourceFingerprint: 977aba56576492ca909a19d21ecbdd888634ad4568062502e9067c4fed3be458
---

**LikeC4 sert à maintenir une carte de l’architecture, pas à la découvrir automatiquement.** Il convient à un front-end, un back-end ou un système full-stack, quelle que soit la pile applicative. L’intérêt dépend moins des technologies utilisées que du nombre de frontières et de flux que l’équipe doit régulièrement expliquer.

**Décision à éclairer :** faut-il introduire un modèle d’architecture versionné, ou quelques diagrammes Markdown suffisent-ils ? Cette étude s’appuie sur la documentation officielle ; aucun essai local ni test de charge n’a été réalisé.

## À quoi sert LikeC4 ?

Dans des fichiers `.c4` ou `.likec4`, l’équipe déclare les éléments importants du système, leurs relations et les vues à afficher. Une vue sélectionne ce qu’il faut montrer du modèle : le contexte pour comprendre le périmètre, un zoom pour comprendre les responsabilités, un scénario dynamique pour raconter un enchaînement, ou une vue de déploiement pour situer les instances. Modifier une relation à sa source actualise les vues qui l’affichent. C’est la différence avec plusieurs dessins qu’il faut corriger séparément. [LikeC4 — Présentation][likec4] · [Vues][views] · [CLI][cli]

LikeC4 s’inspire du modèle C4 : **contexte, conteneurs, composants, code**. Il n’impose pas ces quatre niveaux. Commencer par le contexte et les conteneurs suffit souvent. Au sens C4, un conteneur est une application ou un espace de stockage, pas nécessairement un conteneur Docker. [C4 — Diagrammes][c4] · [Conteneurs][container] · [LikeC4 — Vues][views]

## Est-ce adapté à mon projet ?

Le modèle ne dépend pas du framework ou du langage métier. L’outillage de documentation a ses propres prérequis, notamment Node.js pour la CLI, mais ne requiert pas de convertir l’application en projet JavaScript. Les usages ci-dessous sont des recommandations, pas des résultats mesurés. [LikeC4 — CLI][cli] · [Validation en CI][ci]

| Périmètre | Ce qui vaut la peine de modéliser | Là où l’intérêt baisse |
| --- | --- | --- |
| Front-end seul | Application navigateur, API externes, fournisseur d’identité, services tiers ; distinguer ce qui s’exécute dans le navigateur de ce qui relève d’un service externe. | Une page statique ou une petite SPA avec une seule API : souvent un seul dessin suffit. Ni les écrans ni chaque composant React ne justifient un nœud. |
| Back-end seul | API, stockage, tâches asynchrones, services externes ; montrer qui écrit les données et où passent les échanges. | Un petit service sans intégrations ; pour les contrats HTTP détaillés, garder OpenAPI comme référence. |
| Full-stack | Parcourir une fonctionnalité du navigateur jusqu’au stockage ou à l’intégration ; faire apparaître les responsabilités entre équipes ou services. | Un monolithe n’a pas à être dessiné comme deux applications indépendantes. Ne séparer front et back dans la vue que si la séparation explique une vraie frontière d’exécution ou de responsabilité. |

```mermaid
flowchart LR
    Customer[Client]
    subgraph Shop[Boutique en ligne]
        Web[Application web]
        API[API de commande]
        Store[(Base des commandes)]
    end
    Payment[Prestataire de paiement]
    Customer -->|Utilise| Web
    Web -->|Envoie la commande| API
    API -->|Enregistre| Store
    API -->|Demande le paiement| Payment
```

*Exemple fictif, inspiré du [modèle de boutique de la documentation][diff] : vue des conteneurs d’un système full-stack. Une vue de contexte montrerait la boutique comme un seul bloc.*

## Promesses : ce qui est livré, ce qui ne l’est pas

| Promesse | Capacité documentée | Limite |
| --- | --- | --- |
| Une source pour plusieurs diagrammes | Des vues dérivées du même modèle ; le DSL se versionne dans Git et se relit en pull request. [Vues][views] · [Présentation][likec4] | Source de vérité **des diagrammes**, pas preuve de l’architecture effectivement déployée. |
| Partage et navigation | Prévisualisation locale, site statique, composants intégrables et exports, dont Mermaid et Draw.io. [CLI][cli] | Un export facilite la diffusion, mais ne remplace ni l’interactivité ni la maintenance du modèle source. L’hébergement du site et le contrôle de ses accès restent à organiser. |
| Validation et prévention de la dérive | `likec4 validate` contrôle la syntaxe, les erreurs sémantiques et les mises en page manuelles devenues obsolètes. Des tests d’équipe peuvent interroger le modèle. [Validation en CI][ci] | Une API peut écrire dans une base non déclarée et le modèle rester valide. Détecter cet écart demande une revue ou des contrôles branchés sur le code, la configuration ou le runtime. |
| Comparer l’existant à une cible | Un diff nommé permet de visualiser le modèle avant et après un changement proposé, sans modifier immédiatement le modèle de référence. [Diffs du modèle][diff] | On compare deux états **déclarés**, pas le modèle avec la production. |

## Avis critique

**Le meilleur argument pour LikeC4 est la réutilisation, pas la qualité du dessin.** Si l’on explique les mêmes briques en onboarding, en revue de conception et en discussion d’exploitation, réutiliser les éléments avec plusieurs cadrages évite de maintenir trois versions de la même carte. S’il n’y a qu’un schéma autonome à mettre dans un README, [Mermaid][mermaid] est le choix le plus léger : pas de modèle dédié ni de site supplémentaire à maintenir.

**Le coût principal est humain.** Le DSL doit rester compréhensible pour les personnes qui font évoluer le système. Sa souplesse est utile mais n’impose ni vocabulaire commun ni granularité : commencer par quelques types d’éléments et une règle de revue (« si une frontière ou une dépendance change, vérifier la carte »). La mise en page automatique avec Graphviz économise du travail, mais la documentation signale des chevauchements possibles sur les graphes denses ; mieux vaut découper les vues que chercher à tout faire tenir sur la même. [Vues][views] · [Mise en page][layout]

**Recommandation : faire un essai ciblé, pas cartographier le dépôt.** Prendre un flux réel qui traverse au moins une frontière importante. Faire une vue de contexte et une vue des conteneurs, puis modifier une dépendance dans le modèle lors d’une revue et lancer `likec4 validate`. Garder LikeC4 si les deux vues servent à des lecteurs distincts, si une seule modification suffit à les tenir cohérentes et si une autre personne sait relire et maintenir le modèle. Si une seule vue est utile ou si personne ne veut la maintenir, rester sur Mermaid.

## Sources

Documentation consultée le 4 décembre 2026.

- [LikeC4 — Présentation et promesses][likec4]
- [LikeC4 — Types de vues, sélection et réutilisation][views]
- [LikeC4 — CLI, prévisualisation, site et exports][cli]
- [LikeC4 — Validation et règles personnalisées en CI][ci]
- [LikeC4 — Diffs et comparaison avant/après][diff]
- [LikeC4 — Mise en page automatique et limites][layout]
- [C4 model — Niveaux de diagrammes][c4]
- [C4 model — Diagramme des conteneurs][container]
- [Mermaid — Diagrammes à partir de texte][mermaid]

[likec4]: https://likec4.dev/
[views]: https://likec4.dev/dsl/views/
[cli]: https://likec4.dev/tooling/cli/
[ci]: https://likec4.dev/guides/validate-your-model/
[diff]: https://likec4.dev/dsl/diff/
[layout]: https://likec4.dev/dsl/views/layout/
[c4]: https://c4model.com/diagrams
[container]: https://c4model.com/diagrams/container
[mermaid]: https://mermaid.js.org/intro/

