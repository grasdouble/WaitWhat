---
sourceId: noodle
title: Noodle
description: Framework libre d’orchestration d’agents de développement par compétences, écrit en Go.
created: 2026-11-09T11:04:05Z
updated: 2026-12-04T01:07:00Z
primaryTheme: ai-orchestration
secondaryThemes:
  - Agents de développement
  - Gestion de backlog
sourceFingerprint: 2221050bb030c014a8a7cb17c6f18687bfc4c0b778616ef19e1b7fcbf5199da3
---

Étude indépendante de [Noodle](https://github.com/poteto/noodle), un framework libre d’orchestration d’agents par compétences, écrit en Go.

## Périmètre

Cette étude évalue Noodle comme outil autonome d’orchestration d’agents de développement.

## Première évaluation

Noodle décrit une boucle où un planificateur lit l’état du projet et son backlog, produit des ordres de travail et lance des agents chargés d’exécuter des compétences dans des worktrees Git isolés. Sa documentation présente des étapes de planification, d’exécution et d’intégration. Les modes supervisé et manuel laissent les changements terminés à la revue humaine ; le mode automatique peut les intégrer sans cette étape.

Valeur potentielle : coordonner de manière reproductible des agents de développement sur des tâches délimitées du backlog, avec un worktree par tâche et un flux de travail visible.

Questions à instruire avant toute adoption :

- Noodle prend-il en charge les interfaces de commande d’agent, les modèles/fournisseurs et l’authentification nécessaires dans l’environnement visé ?
- Quelle est la fiabilité réelle de la planification, de l’annulation, des nouvelles tentatives, de l’intégration des changements et de la synchronisation du backlog ?
- Quels droits sont accordés aux processus d’agents et aux scripts d’adaptateur, et quelles protections existent au-delà des worktrees Git ?
- Quels sont les coûts de jetons/API, la charge opérationnelle et les modes de défaillance à une concurrence réaliste ?
- Le flux de travail complète-t-il les pratiques de développement existantes ou fait-il doublon ?

Position initiale : évaluer Noodle au moyen d’un petit essai supervisé avant d’envisager un usage régulier. Ne pas considérer l’isolation par worktree comme une sandbox de sécurité ; ne pas activer l’intégration automatique avant d’avoir établi des contrôles adéquats de revue et de reprise.

## Éléments et limites

Cette première note s’appuie sur le README du dépôt, `INSTALL.md`, le guide de démarrage et la référence de configuration, consultés le 9 novembre 2026. Il s’agit uniquement d’une revue documentaire : Noodle n’a pas été installé ni exécuté, et aucune affirmation de compatibilité, de sécurité, de fiabilité ou de coût n’a été vérifiée indépendamment. Les métadonnées du dépôt consultées indiquaient Go et une licence MIT ; le nombre d’étoiles et d’issues varie et ne constitue pas une preuve d’adoption.

## Notes d’étude

Ajouter ici des notes datées au fur et à mesure de la collecte d’éléments. Distinguer les comportements observés des affirmations de la documentation et des hypothèses.

## Sources

- [Dépôt GitHub](https://github.com/poteto/noodle)
- [Instructions d’installation](https://raw.githubusercontent.com/poteto/noodle/main/INSTALL.md)
- [Guide de démarrage](https://poteto.github.io/noodle/getting-started)
- [Référence de configuration](https://poteto.github.io/noodle/reference/configuration)

