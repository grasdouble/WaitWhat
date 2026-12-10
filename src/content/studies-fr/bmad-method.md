---
sourceId: bmad-method
title: BMad Method v7
description: Évaluer BMad Method v7.2.1, sa migration depuis la v6.12.4 et son intérêt par rapport à Superpowers.
created: 2026-12-10T22:32:32Z
updated: 2026-12-10T22:32:32Z
primaryTheme: ai-development-workflows
secondaryThemes:
  - Agent Skills
  - Spec-Driven Development
  - Traçabilité des exigences
sourceFingerprint: 9ad55eac187569e78e8fc5e1d589d8de62e44ef15a4ed6063a36fc9b8a542803
---

**Question.** Quand les agents se relaient entre produit, architecture et développement, BMad v7 rend-il les décisions et les preuves assez faciles à retrouver pour justifier ses artefacts supplémentaires ? Pour une équipe déjà en v6, le bénéfice attendu justifie-t-il de migrer les tickets, les personnalisations et les automatisations ?

**Recommandation.** Envisager la v7.2.1 pour une fonctionnalité qui traverse plusieurs sessions et dont les exigences sont faciles à perdre. Commencer avec `core-tools`, `method`, le stockage Git et des builds interactifs. Pour un projet v6 actif qui tire déjà parti de ses workflows, ne migrer qu’après avoir vérifié la continuité sur une copie d’un epic réel. Une petite correction bien cadrée ne justifie pas à elle seule le ticket tree.

**Périmètre.** La v7.2.1 est la dernière release indiquée par GitHub à la consultation ; la comparaison prend la v6.12.4 comme référence [1, 2, 11]. L’étude repose sur les notes de version et la documentation officielle, sans installation ni mesure de productivité.

## Ce que BMad v7 fournit

BMad est une méthode de développement assisté par IA, distribuée sous forme d’**Agent Skills** à charger dans un outil de développement. Elle ne fournit ni modèle ni environnement d’exécution autonome à elle seule. `core-tools` contient notamment le point d’entrée `bmad`, qui gère le setup et l’aide ; `method` fournit les agents et les workflows de livraison. Les documents et tickets portent le contexte d’une session à l’autre. Les modules optionnels, comme **Toolsmith** pour créer et évaluer des skills ou **Test Architect (TEA)** pour la stratégie de test, ne sont pas requis pour essayer la méthode [3, 6].

- **Changement borné.** `bmad-build` accepte une demande directe sans ticket. Après planification, il choisit un parcours `oneshot` ou `full` selon la complexité, sauf si ce choix est imposé. Pour une retouche triviale, la documentation conseille de s’en passer [3, 9].
- **Fonctionnalité avec plusieurs stories.** Les spécialistes produit, UX et architecture s’appuient sur le moteur commun `bmad-facilitate` pour leurs documents. Sofia (`bmad-agent-po`) transforme le périmètre en tickets ; Amelia (`bmad-agent-dev`) coordonne le build et la vérification. On démarre au niveau utile : un epic peut vivre seul, sans program ni initiative [3, 7, 8].
- **Projet sur plusieurs dépôts.** Le magasin peut être partagé depuis un workspace. La planification part de ce workspace ; le build part du dépôt qui porte la story, car c’est là que `bmad-build` exécute Git. Pour un tracker externe, le Markdown reste le support de travail des skills et les plans restent locaux ; la synchronisation du guide n’est pas déclenchée par webhook. Cela ajoute une frontière à vérifier avant de déléguer [4, 7, 8].

```mermaid
flowchart TD
    Intent["PRD, UX et architecture via bmad-facilitate"] --> Ticket["Sofia : epic et stories dans tickets/"]
    Ticket --> Plan["bmad-build : plan de la story"]
    Plan --> Build["Amelia : code, tests et revue intégrée"]
    Build --> Built["built : résultat à accepter"]
    Built --> Accept{"Acceptation humaine"}
    Accept -->|Correction nécessaire| Plan
    Accept -->|Accepté| Done["done via Sofia"]
    Done --> Learn["Fin d’epic : rétrospective"]
```

Parcours documenté d’une story planifiée, synthétisé d’après les guides de livraison et le ticket tree [3, 8, 9].

`built` signifie que le build a terminé ses vérifications et attend l’acceptation ; il peut déjà débloquer des stories dépendantes. Ce n’est donc **pas** une barrière d’approbation pour tous les travaux en aval. Le workflow documenté crée aussi un commit local : garder l’essai dans une branche isolée et vérifier les permissions et règles d’approbation de l’outil hôte avant de le lancer [8, 9].

## Ce que la v7 change par rapport à la v6

La v6.12 proposait déjà des agents spécialisés, des workflows dimensionnés au changement et des documents persistants. La v7 ne crée pas cette méthode : elle change sa distribution, le format des artefacts qui pilotent le travail et la façon de retrouver une exigence après le build [1, 3].

| Axe | v6.12.4 | v7.2.1 et conséquence pratique |
| --- | --- | --- |
| Installation et aide | Installateur npm historique ; `bmad-help` pour s’orienter. Le README v6 indique Node.js 20.12+. | Depuis v7.0, modules au format Agent Skills, installateur reconstruit ou plugins natifs. `bmad` remplace `bmad-help` et gère `setup`, `status` et l’aide. Prévoir Node.js 22+ pour le parcours npm et `uv` pour les scripts de setup [1, 3, 6]. |
| Planification et suivi | `epics.md`, `sprint-status.yaml` ou `stories.yaml` selon le workflow et l’installation. | Depuis v7.0, Sofia remplace plusieurs commandes de planification ; tickets Markdown hiérarchiques, index `tickets.toml`, plans par ticket. La chaîne programme → initiative → epic → story n’est pas obligatoire au complet. Rebrancher les intégrations qui lisaient les fichiers v6 [3, 7, 8]. |
| Documents produit, UX et architecture | Workflows dédiés comme `bmad-prd`, `bmad-ux` et `bmad-architecture`. | Depuis v7.0, les agents spécialistes passent par `bmad-facilitate` et des templates. Les anciens points d’entrée dédiés sont retirés ; adapter les scripts et les personnalisations qui les invoquent [3]. |
| Configuration et extensions | Configurations YAML du runtime v6, anciens noms et overrides de skills. | v7.0 passe aux couches TOML, aux records `bmod.toml` et à Jinja2 ; les clés d’override inconnues font échouer le rendu. **v7.1 retire `~/.bmad/`**, introduit l’héritage explicite en workspace/worktree et les règles partagées `rules.toml`. Ne pas reprendre telle quelle la configuration globale décrite dans les notes v7.0 [3, 4]. |
| Build et revue | Build et revue existent déjà ; les overrides historiques peuvent définir `review_layers` et `oneshot_review_layers`. | v7.0 les remplace par des profondeurs de revue configurables. `bmad-build` fait une revue `quick` par défaut ; `bmad-code-review` autonome est `thorough` par défaut et propose un mode `no-code` pour transmettre des correctifs sans patcher le code. Les alias de compatibilité v6 sont retirés [1, 3, 9, 10]. |
| Traçabilité des exigences | Les specs et critères peuvent guider le build, mais sans la chaîne d’IDs et l’audit livrés en v7.2. | **v7.2** propage les IDs `CAP`, `REQ`, `INV`, `OKR` de la planification aux plans, à la revue et à la rétrospective. Les templates techniques adoptent des formulations **EARS** et des règles de clarté inspirées d’**ASD-STE100** ; les anciens IDs v7.0/v7.1 et Given/When/Then restent pris en charge [5, 8]. |
| Modules historiques | BMad Builder, Creative Intelligence Suite et web bundles pour Gemini Gems ou ChatGPT Custom GPTs. | v7.0 remplace les deux premiers par Toolsmith et Creative, ajoute Founder et retire les web bundles. Vérifier les modules effectivement utilisés avant de décider de migrer : la doc d’installation signale Game Dev Studio encore en v6.12 [1, 3, 6]. |

**Le changement le plus utile en v7.2.** `tickets.py trace` vérifie de manière déterministe la couverture structurelle des exigences déclarées, invariants, OKRs et chemins `context:`, ainsi que l’alignement des plans. Par exemple, on peut repérer une exigence d’epic qui n’est couverte par aucune story avant de commencer à coder. `spec_lint.py` est un contrôle consultatif de formulation. Ni l’un ni l’autre ne prouve que la fonctionnalité respecte réellement les exigences : un lien vers une exigence n’est pas un test qui l’exerce [5, 8].

**Pourquoi viser v7.2.1 plutôt que v7.0.** La v7.2.1 corrige notamment des cas de perte de données lors du regroupement de specs v6, met à jour `_bmad/` sans remplacer tout le dossier pendant que des sessions sont actives et corrige la résolution des sources de connaissance. Elle sélectionne aussi l’unique conteneur de premier niveau si aucune initiative active n’est définie. Ce sont des correctifs documentés, pas une garantie pour un dépôt v6 personnalisé [11].

## Migrer sans perdre le fil

1. **Inventorier et sauvegarder.** Partir d’une copie ou d’une branche d’essai avec une sauvegarde indépendante de `_bmad/` et des artefacts, y compris ceux hors Git. Relever les IDs, les dépendances, les critères d’acceptation, les liens tracker, les overrides et les tâches CI qui lisent les anciens formats. Pour rester sur la ligne v6.12, le projet documente `npx bmad-method@6 install` ; la release de référence mentionne aussi un épinglage de TEA côté v6 [2, 3, 6].
2. **Installer la v7 sur le canal choisi, puis examiner `/bmad setup`.** Relever la version des modules avec `/bmad status`. Le guide décrit une détection des restes v6 et une demande d’approbation avant nettoyage ou migration. Demander `bmad migrate method` pour examiner le plan de déplacement des artefacts si nécessaire. Ne pas migrer et reconfigurer le tracker dans la même passe : il faut pouvoir attribuer chaque écart au bon changement [6, 7].
3. **Valider la reprise avant bascule.** Comparer un epic avec ses stories et leurs dépendances avant/après, rouvrir les sources UX/architecture, faire résoudre le prochain ticket par `tickets.py next`, auditer les liens avec `tickets.py trace` et reprendre une story en session neuve. Tester séparément les personnalisations et les intégrations qui utilisaient les anciens noms. Préserver l’état et les critères métier ; ne pas attendre que tous les chemins ou statuts internes restent identiques [3, 4, 7, 8, 11].

## Comparaison avec Superpowers

**BMad Method v7.2.1 organise la livraison d’un ensemble de stories ; Superpowers v7.0.2 structure l’exécution d’un changement.** Les deux peuvent partir d’une demande, produire un plan et faire relire le code. Le choix dépend de ce qui doit survivre à la session : un plan d’implémentation, ou un état de livraison partagé entre plusieurs changements et plusieurs personnes [7–10, 12–14]. Voir aussi l’[étude Superpowers](/studies/superpowers/).

| Critère | BMad Method v7.2.1 | Superpowers v7.0.2 |
| --- | --- | --- |
| Unité de travail | Story ou demande directe pour le build ; epic, initiative ou program pour coordonner plusieurs livraisons [7–9]. | Un changement découpé en tâches testables dans un plan Markdown lié à sa spec [12]. |
| Reprise et traçabilité | Tickets, dépendances, plans et statuts durables ; `tickets.py trace` audite les liens des exigences jusqu’aux plans [5, 8]. | La spec et le plan sont réutilisables ; le journal d’exécution local, ignoré par Git, aide à reprendre. Les skills examinés ne fournissent ni arbre de tickets partagé ni audit équivalent des IDs [12–14]. |
| Tests et revue | Tests et revue `quick` intégrée par défaut au build ; `bmad-code-review` permet une revue distincte, `thorough` par défaut [9, 10]. | Le plan prescrit le TDD par tâche. `executing-plans` prévoit une revue finale de branche ; `subagent-driven-development` ajoute un nouvel implémenteur et une revue de conformité et de qualité par tâche, sans paralléliser l’implémentation [12–14]. |
| Coût à surveiller | Temps passé à entretenir le ticket tree et ses liens, surtout si un tracker fait déjà office de référence [7, 8]. | Temps passé à détailler le plan et, en mode sous-agents, à recharger le contexte et à revoir chaque tâche [12–14]. |

**Règle de choix.** Si le tracker et les critères d’acceptation sont déjà en place, commencer par Superpowers en `executing-plans` pour améliorer le passage du design au code sans ajouter de suivi parallèle. Si le problème est de retrouver une exigence et ses dépendances entre plusieurs stories ou équipes, essayer BMad avec un epic et le stockage Git. Tester les workflows séparément avant de les combiner : maintenir deux plans pour la même story risque de créer deux références concurrentes.

**Comparatif proposé, non exécuté.** Rejouer le pilote ci-dessous avec Superpowers en `executing-plans` comme point de comparaison. Fixer le dépôt de départ, le modèle, l’outil hôte, les permissions et les tests d’acceptation. Mesurer en plus le temps nécessaire à une nouvelle personne pour retrouver l’exigence, sa preuve et l’état de la story suivante à partir des seuls artefacts conservés. Si BMad ne facilite pas cette reprise, son suivi supplémentaire n’est pas justifié pour ce scénario.

## Quand l’adopter

Le meilleur cas est un travail sur plusieurs sessions où une contrainte métier ou UX doit rester reconnaissable du PRD jusqu’au test. À l’inverse, des artefacts peu relus, un tracker déjà central et une équipe qui livre surtout de petites corrections peuvent faire du ticket tree un système parallèle coûteux à maintenir. Les skills exécutent aussi des scripts avec les droits de l’outil hôte : limiter les accès du pilote, vérifier les personnalisations chargées et ne pas présumer qu’une installation identique donne les mêmes capacités de revue sur deux outils. La revue multi-lens dépend notamment du support des sous-agents et de leur exécution parallèle [6, 7, 10].

**Pilote proposé.** Prendre un epic de deux stories avec une dépendance et un invariant observable. Dans une session neuve, faire reprendre une story à partir du ticket et des documents référencés, sans recopier la conversation de planification. Mesurer les clarifications humaines nécessaires, le temps de tenue des artefacts et le temps de reprise, puis comparer avec un changement de taille similaire traité selon le processus actuel. Vérifier qu’on peut suivre l’invariant jusqu’au test, que la story dépendante devient éligible au moment attendu et que le build ne marque pas la story `done` à la place du responsable. En migration, ajouter la comparaison avant/après sur le même epic. Continuer seulement si la reprise est plus simple et si aucun critère ni dépendance utile n’a été perdu. Ce pilote n’a pas été exécuté.

## Sources

1. [BMad Method — README au tag v6.12.4](https://github.com/bmad-code-org/BMAD-METHOD/blob/v6.12.4/README.md) : périmètre, prérequis et distribution v6.
2. [BMad Method — release v6.12.4](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v6.12.4) : épinglage TEA.
3. [BMad Method — release v7.0.0](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.0.0) : refonte Agent Skills, changements incompatibles et migration.
4. [BMad Method — release v7.1.0](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.1.0) : configuration locale, worktrees et workspaces.
5. [BMad Method — release v7.2.0](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.2.0) : EARS, lint et audit de traçabilité.
6. [BMad Method — How to Install BMad](https://docs.bmad-method.org/start/install-bmad/) : prérequis, modules, permissions, mise à jour et sauvegarde.
7. [BMad Method — Set Up the Ticket Tree](https://docs.bmad-method.org/plan/set-up-the-ticket-tree/) : magasin, migration et limites des trackers.
8. [BMad Method — The Ticket Tree](https://docs.bmad-method.org/reference/ticket-tree/) : structure, dépendances, statuts et commandes.
9. [BMad Method — Build and Verify](https://docs.bmad-method.org/build/build-and-verify/) : parcours de build, commit local et acceptation.
10. [BMad Method — Review a Change](https://docs.bmad-method.org/build/review-a-change/) : profondeurs, mode `no-code` et capacités de l’outil hôte.
11. [BMad Method — release v7.2.1](https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.2.1) : correctifs de setup et de migration.
12. [Superpowers v7.0.2 — `writing-plans`](https://github.com/obra/superpowers/blob/v7.0.2/skills/writing-plans/SKILL.md) : plan Markdown, spec de référence et étapes TDD.
13. [Superpowers v7.0.2 — `executing-plans`](https://github.com/obra/superpowers/blob/v7.0.2/skills/executing-plans/SKILL.md) : exécution inline, journal et revue finale.
14. [Superpowers v7.0.2 — `subagent-driven-development`](https://github.com/obra/superpowers/blob/v7.0.2/skills/subagent-driven-development/SKILL.md) : délégation séquentielle et revue par tâche.

Sources consultées le 10 décembre 2026.

