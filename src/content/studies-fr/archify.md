---
sourceId: archify
title: Archify
description: Évaluer Archify pour cartographier un dépôt, expliquer une architecture et préparer une revue de code.
created: 2026-12-13T01:30:32Z
updated: 2026-12-13T01:30:32Z
primaryTheme: developer-tooling
secondaryThemes:
  - Visualisation d’architecture
  - Skills d’agents IA
sourceFingerprint: 8fdb99cd84ae2c0aeef9ca8c7e63b982a519b0661ca48b8e64a2d833f8b6506d
---

**Décision à éclairer :** Archify permet-il de comprendre un dépôt et de relire une évolution d’architecture plus vite qu’avec le code et un diagramme Markdown, sans introduire de relations trompeuses ?

**Avis initial :** essayer Archify pour produire une carte d’onboarding ou un rapport de revue à partir d’un périmètre bien défini. Garder le code, la configuration et les traces comme références du comportement réel ; ne pas faire du HTML généré un modèle d’architecture de référence. L’étude repose sur la documentation et le manifeste upstream, sans installation ni exécution locale d’Archify. La version étudiée est [v3.3.5][release], publiée le 6 décembre 2026 ; le manifeste déclare Apache-2.0 et Node.js ≥ 18. [Manifeste][manifest]

## Deux façons de lire un dépôt

Le Skill guide un agent de code dans la création de dix types de diagrammes, dont Architecture, Sequence, ERD et Dataflow. Pour une carte du code, l’agent choisit la granularité et écrit une représentation intermédiaire (IR) en JSON. Les références du diagramme visent une révision Git précise ; `finalize` vérifie les références déclarées et enchaîne validation, génération, vérification de l’artefact et contrôle dans un navigateur. Un passage au vert ne démontre ni que les extraits cités justifient chaque flèche, ni que le diagramme se lit bien. [Skill][skill] · [Repository-backed authoring][authoring]

**Code Analysis** est un chemin distinct. Il peut générer un rapport sans diagramme rédigé par l’agent : un adaptateur extrait le graphe statique, puis les règles signalent notamment cycles, couplage, complexité et violations de couches configurées. Le rapport Atlas donne accès aux constats et à leurs extraits de code. On choisit un adaptateur par exécution : JS/TS, Python, Java, Go, Rust, C ou C++. Les prérequis varient ; C/C++ demandent notamment `compile_commands.json` et libclang. [Code Analysis][analysis]

```mermaid
flowchart LR
    Repo["Dépôt Git"] -->|Code à la révision citée| Agent["Agent : lecture et sélection des relations"]
    Prompt["Question ou besoin de visualisation"] --> Agent
    Agent --> IR["IR JSON avec références de source"]
    IR --> Finalize["finalize : validation et contrôles"]
    Finalize --> Diagram["Diagramme HTML interactif"]
    Repo -->|Working tree ou commits épinglés| Adapter["Code Analysis : adaptateur et règles"]
    Adapter --> Atlas["Rapport HTML Atlas et extraits"]
```

*Chemins documentés de v3.3.5 : un diagramme explique des relations sélectionnées ; un rapport expose des constats statiques sur le périmètre analysé.* [Skill][skill] · [Code Analysis][analysis]

## Usages et limites

| Besoin | Apport documenté | Limite pour la décision |
| --- | --- | --- |
| Onboarding sur un flux | Diagramme HTML autonome avec navigation, focus et exploration des chemins ; les composants peuvent pointer vers du code à une révision précise. [README][readme] · [Repository-backed authoring][authoring] | Un lien Git vérifié rend la revue possible, mais ne valide pas l’interprétation de l’agent. Relire le chemin principal dans le code avant diffusion. |
| Revue d’une dépendance | `code-analysis drift` compare des dépendances statiques JS/TS entre deux commits locaux avec le même IR et le même mapping. [Code Analysis][analysis] | La comparaison exclut notamment les références conditionnelles et différées ; un import non résolu ou un module non attribué ne justifie pas une conclusion d’absence. Un import n’est pas un appel runtime. |
| Revue d’une pull request | Code Analysis compare le merge-base au head épinglé, sans modifier le checkout ni exécuter les scripts du dépôt cible. Les sources et limites de couverture restent consultables. [Code Analysis][analysis] | L’analyse d’impact est bornée et statique : un constat présent au head n’est pas forcément introduit par la PR. Le rapport ne remplace ni les tests ni la revue. |

**Confidentialité.** Un rapport HTML peut embarquer des extraits de code, y compris non commités si l’analyse porte sur le *working tree*. Le traiter comme une copie des sources, pas comme une image de présentation. L’export Markdown de la revue de deux commits omet le texte source, mais conserve les chemins et coordonnées. « Consultable hors ligne » décrit l’artefact, pas l’ensemble du workflow : la livraison peut interroger le manifeste de mise à jour sur `archify.si`, et les accès de l’agent dépendent de sa configuration. [Code Analysis][analysis] · [Release v3.3.5][release] · [Update awareness][updates]

## Quand le préférer à Mermaid ou LikeC4 ?

- **Mermaid** si un schéma court et relisible dans le même diff suffit. Archify peut reprendre la topologie d’un brouillon Mermaid, mais réécrit un IR propre à ses renderers. [Skill][skill]
- **[LikeC4](/studies/likec4/)** si l’équipe veut maintenir plusieurs vues cohérentes d’un même modèle versionné. Archify répond mieux à une autre question : « que montre ce dépôt à cette révision, et où puis-je vérifier ? »
- **Archify** si le lecteur a besoin de parcourir des chemins, de remonter aux sources ou de comparer des constats statiques entre deux révisions. Conserver l’IR, les commits et le HTML ensemble pour que la carte reste révisable.

## Essai recommandé

Sur un petit dépôt TS public ou synthétique, choisir un flux qui traverse deux modules et deux commits qui introduisent une dépendance statique connue. Sans installation globale ni publication automatique, produire une carte avec références Git, puis un rapport `drift` sur les deux commits. Comparer à un schéma Mermaid court couvrant le même flux.

Demander à un lecteur qui ne connaît pas le dépôt d’identifier le point d’entrée et de retrouver dans le code la dépendance modifiée. Relever le temps de préparation, le temps de lecture, les flèches corrigées et les zones non couvertes. Retenir Archify pour la revue si les relations importantes sont justes et vérifiables, si le rapport retrouve la dépendance attendue et si le gain de lecture compense la génération et la relecture. Sinon, garder Mermaid pour le schéma et le diff pour la revue. Cet essai reste à exécuter.

## Sources

Sources consultées le 13 décembre 2026.

- [Release v3.3.5][release] — version, date et changements publiés.
- [Manifeste CLI à v3.3.5][manifest] — licence et prérequis Node.js.
- [README officiel][readme] — usages et fonctions du Viewer.
- [Définition du Skill à v3.3.5][skill] — IR, modes et contrôles de livraison.
- [Repository-backed authoring à v3.3.5][authoring] — révision Git, preuves et limites de la validation.
- [Guide Code Analysis à v3.3.5][analysis] — adaptateurs, couverture, rapports et comparaison Git.
- [Update awareness à v3.3.5][updates] — comportement des notifications et désactivation des vérifications.

[release]: https://github.com/tt-a1i/archify/releases/tag/v3.3.5
[manifest]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/package.json
[readme]: https://github.com/tt-a1i/archify/blob/main/README_EN.md
[skill]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/SKILL.md
[authoring]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/references/repository-authoring.md
[analysis]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/modules/code-analysis/docs/USAGE.md
[updates]: https://github.com/tt-a1i/archify/blob/v3.3.5/archify/references/update-awareness.md

