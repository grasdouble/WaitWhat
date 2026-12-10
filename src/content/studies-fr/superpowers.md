---
sourceId: superpowers
title: Superpowers
description: Évaluer Superpowers pour le cadrage, le TDD et la revue par sous-agents, face à un agent sans plugin et à BMad Method.
created: 2026-12-10T22:32:32Z
updated: 2026-12-10T22:32:32Z
primaryTheme: ai-development-workflows
secondaryThemes:
  - Agent Skills
  - Orchestration de sous-agents
  - TDD
sourceFingerprint: 17a8072359c025bb5a51d61eeb99de4684529edf6ff2d0590e4d5f850ae4c78a
---

## Question de décision

Pour une évolution logicielle qui touche plusieurs fichiers, le workflow de Superpowers réduit-il les écarts au besoin et les reprises assez pour justifier les échanges de cadrage, le plan et les revues supplémentaires ? La décision est de garder l’agent natif, d’utiliser Superpowers en mode `executing-plans` ou de réserver `subagent-driven-development` aux plans qui justifient une revue par tâche.

**Recommandation initiale :** tester `executing-plans` sur une évolution avec de vrais choix de conception et des critères d’acceptation testables. Garder l’agent natif pour les changements mécaniques ; essayer `subagent-driven-development` si les erreurs entre tâches coûtent cher et que le harness permet une revue indépendante. Cette recommandation repose sur l’étude des sources de la **v7.0.2**, pas sur des mesures locales. Aucun plugin n’a été installé ni exécuté pour cette étude.

## Ce que Superpowers ajoute au harness

Superpowers apporte des Agent Skills composables et des intégrations propres aux harnesses ; il ne remplace ni le modèle ni l’environnement qui exécute ses outils. Le [README de la v7.0.2][readme] documente notamment Claude Code, Codex, Cursor, GitHub Copilot CLI et OpenCode, avec une installation par harness. Une installation réussie ne prouve pas que tous disposent des mêmes outils de délégation ou des mêmes événements de session.

**Observé dans le code :** le [hook `SessionStart`][hook] lit `using-superpowers/SKILL.md` et renvoie son contenu dans le champ JSON attendu par le harness. Le [skill `using-superpowers`][bootstrap] demande ensuite au modèle de charger les skills pertinents avant d’agir, donne la priorité aux instructions utilisateur et écarte ce bootstrap pour un sous-agent déjà chargé d’une tâche précise. Le hook injecte des instructions ; il ne bloque pas une écriture qui arriverait avant l’approbation. Les permissions du harness et les protections Git restent les contrôles à utiliser pour les écritures, les commits et les opérations distantes. Ce point compte notamment parce que [`writing-plans`][plans] prévoit des étapes de commit.

## Workflow et points de contrôle

Pour un changement non trivial, [`brainstorming`][brainstorming] sépare le choix d’approche de l’approbation du design avant l’implémentation, avec des exceptions documentées pour un spike accepté ou une demande explicite de passer outre les questions. [`writing-plans`][plans] transforme le design en tâches testables, explicite les contraintes communes et soumet le plan à une revue humaine avant exécution.

```mermaid
flowchart TD
    Intent["brainstorming"] --> Design{"Design approuvé ?"}
    Design -->|Non| Intent
    Design -->|Oui| Plan["writing-plans"]
    Plan --> Handoff{"Plan validé et mode choisi"}
    Handoff -->|Inline| Inline["executing-plans"]
    Handoff -->|Sous-agents| SDD["subagent-driven-development"]
    SDD --> TaskReview["Revue par tâche"]
    TaskReview --> FinalReview["Revue de la branche"]
    Inline --> FinalReview
    FinalReview --> Finish["finishing-a-development-branch"]
```

*Parcours nominal documenté pour un changement non trivial ; les validations et revues ne sont pas des verrous imposés par le hook.*

| Option | Compromis | Situation à tester |
| --- | --- | --- |
| Agent natif, sans plugin | L’équipe conserve ses règles et ses outils sans ajouter le cadrage de Superpowers. La qualité dépend du workflow natif et des consignes du dépôt. | Correction mécanique ou workflow d’équipe déjà bien établi. |
| [`executing-plans`][inline] | Un contexte d’implémentation, TDD par tâche, puis une revue de branche en contexte neuf si le harness permet la délégation. Sinon, une auto-revue séparée est prévue et signalée comme moins indépendante. | Évolution avec un plan utile, mais sans besoin de revue indépendante à chaque tâche. |
| [`subagent-driven-development`][sdd] | Un nouvel agent d’implémentation par tâche, revue de conformité et de qualité par tâche, puis revue de branche. Les contextes et les revues supplémentaires augmentent le travail à mesurer. | Plusieurs tâches distinctes, où détecter tôt un écart évite des reprises importantes. |

Le mode `subagent-driven-development` ne signifie pas exécution parallèle : le [skill][sdd] interdit de lancer simultanément plusieurs sous-agents d’implémentation. Les deux modes documentent un worktree isolé et un journal de progression par plan pour reprendre après compaction du contexte ([mode inline][inline], [mode sous-agents][sdd]). Ce journal est distinct de l’historique Git : il est local et ignoré par Git, donc ne constitue pas un dossier d’audit durable.

## Niveau de preuve et limites

- **Résultat publié par les mainteneurs, non reproduit ici :** les [notes de la v7.0.2][release] rapportent 23 questions de remplissage contre 41 en v7.0.1, et 0 démarrage avant approbation contre 4, sur 33 conversations évaluées à l’aveugle. Cela renseigne sur le cadrage entre deux versions du plugin, pas sur la qualité du code, le coût total ou le gain face à un agent sans plugin.
- **Variabilité du déclenchement :** les [notes de version][release] documentent des corrections de bootstrap propres à plusieurs harnesses. Vérifier sur le harness retenu que le bon skill se charge, notamment lors d’une nouvelle session et, si le scénario l’exige, après compaction.
- **Hypothèse à tester :** le plan et les revues peuvent réduire les oublis sur une évolution multi-fichiers. Ils peuvent aussi augmenter le temps actif et le nombre d’interventions humaines sans amélioration observable, notamment si les critères d’acceptation sont déjà complets.

## Comparaison avec BMad Method

**Superpowers v7.0.2 structure l’exécution d’un changement ; BMad Method v7.2.1 ajoute un suivi partagé de la livraison.** Le premier part d’une spec et d’un plan d’implémentation, le second peut partir d’une demande directe ou d’une story rattachée à un epic [plan Superpowers][plans] · [build BMad][bmad-build]. La [comparaison dans l’étude BMad](/studies/bmad-method/#comparaison-avec-superpowers) détaille l’autre point de vue.

| Besoin | Superpowers v7.0.2 | BMad Method v7.2.1 |
| --- | --- | --- |
| Mieux exécuter une évolution déjà suivie dans un tracker | Design approuvé, plan Markdown et TDD par tâche. `executing-plans` suffit comme premier essai quand une revue en fin de branche est acceptable [cadrage][brainstorming] · [exécution inline][inline]. | `bmad-build` peut traiter une demande sans ticket ; le ticket tree est utile si l’équipe veut aussi suivre les stories et leurs dépendances [build][bmad-build] · [ticket tree][bmad-tickets]. |
| Détecter un écart avant la tâche suivante | `subagent-driven-development` ajoute un nouvel implémenteur et une revue de conformité et de qualité à chaque tâche, sans paralléliser l’implémentation [mode sous-agents][sdd]. | Le build fait une revue `quick` par défaut ; `bmad-code-review` permet une revue distincte, `thorough` par défaut. Ce n’est pas la même cadence qu’une revue à chaque tâche du plan [build][bmad-build] · [revue][bmad-review]. |
| Reprendre un travail entre personnes ou sessions | La spec et le plan se transmettent ; le journal local sert à reprendre l’exécution, pas à publier un état de livraison pour l’équipe [plan][plans] · [journal][inline]. | Tickets, dépendances, statuts et plans suivent plusieurs stories. `tickets.py trace` audite les liens des exigences jusqu’aux plans, sans prouver que le comportement est correct [ticket tree][bmad-tickets] · [notes v7.2][bmad-release]. |

**Règle de choix.** Garder Superpowers si le point faible est le passage d’un besoin connu à un diff testé et relu. Essayer BMad si le point faible est la coordination : retrouver ce qui justifie une story, ce qui la bloque et quelles preuves restent à produire. Éviter de maintenir deux plans pour la même story tant que le bénéfice n’a pas été mesuré.

**Essai comparatif, non exécuté.** En complément du pilote ci-dessous, prendre deux stories dépendantes et faire reprendre la seconde en session neuve, sans le transcript de la première. À dépôt de départ, modèle, harness, permissions et tests d’acceptation identiques, comparer le temps de tenue des artefacts et le temps nécessaire pour retrouver l’exigence, sa preuve et l’état de la dépendance. Si la spec et le plan Superpowers suffisent à cette reprise, le suivi supplémentaire de BMad ne se justifie pas sur ce scénario.

## Essai minimal avant adoption

Sur un dépôt jetable, prendre une évolution à deux tâches : ajouter une option de configuration avec un défaut rétrocompatible, puis l’exposer via une CLI avec validation explicite des valeurs invalides. Préparer des tests d’acceptation indépendants du code écrit par l’agent : ancien comportement sans option, valeur explicite valide, valeur invalide rejetée. Conserver le même commit de départ, le même modèle, le même harness, les mêmes permissions et le même énoncé dans deux sessions neuves : agent natif, puis Superpowers en `executing-plans`. Ne partager ni plan ni patch entre les sessions et ne publier aucun résultat sur un dépôt distant.

Relever les tests d’acceptation réussis au premier passage, les corrections demandées après revue, les interventions humaines, le temps jusqu’à une branche acceptable et les tokens s’ils sont disponibles. Noter séparément le chargement du bon skill, l’absence d’écriture d’implémentation avant validation et toute tentative de commit non autorisée. Exclure le mode testé si ces contraintes ne sont pas respectées. S’il ne réduit ni les écarts d’acceptation ni les reprises, garder l’agent natif. Si la revue finale découvre un problème qui aurait pu être arrêté à la première tâche, rejouer le scénario en `subagent-driven-development` pour mesurer le coût d’une revue intermédiaire. Un seul scénario sert à décider si l’essai mérite d’être élargi, pas à conclure à un gain général.

## Sources

Sources amont consultées le 10 décembre 2026 ; code et documentation Superpowers au tag `v7.0.2`, références BMad pour la série v7.

- [README : installation par harness et workflow de base][readme]
- [Code du hook `SessionStart` : injection du bootstrap][hook]
- [Skill `using-superpowers` : sélection et priorité des skills][bootstrap]
- [Skill `brainstorming` : conception et approbation][brainstorming]
- [Skill `writing-plans` : contrat du plan et validation avant exécution][plans]
- [Skill `executing-plans` : exécution inline et revue finale][inline]
- [Skill `subagent-driven-development` : journal, délégation et revues][sdd]
- [Notes de publication de la v7.0.2 : évaluations de brainstorming et corrections d’intégration][release]
- [BMad Method — Build and Verify : build direct ou sur story et revue intégrée][bmad-build]
- [BMad Method — Review a Change : revue distincte et profondeurs][bmad-review]
- [BMad Method — The Ticket Tree : dépendances, statuts et traçabilité][bmad-tickets]
- [BMad Method — release v7.2.0 : audit déterministe des liens][bmad-release]

[readme]: https://github.com/obra/superpowers/blob/v7.0.2/README.md
[hook]: https://github.com/obra/superpowers/blob/v7.0.2/hooks/session-start
[bootstrap]: https://github.com/obra/superpowers/blob/v7.0.2/skills/using-superpowers/SKILL.md
[brainstorming]: https://github.com/obra/superpowers/blob/v7.0.2/skills/brainstorming/SKILL.md
[plans]: https://github.com/obra/superpowers/blob/v7.0.2/skills/writing-plans/SKILL.md
[inline]: https://github.com/obra/superpowers/blob/v7.0.2/skills/executing-plans/SKILL.md
[sdd]: https://github.com/obra/superpowers/blob/v7.0.2/skills/subagent-driven-development/SKILL.md
[release]: https://github.com/obra/superpowers/releases/tag/v7.0.2
[bmad-build]: https://docs.bmad-method.org/build/build-and-verify/
[bmad-review]: https://docs.bmad-method.org/build/review-a-change/
[bmad-tickets]: https://docs.bmad-method.org/reference/ticket-tree/
[bmad-release]: https://github.com/bmad-code-org/BMAD-METHOD/releases/tag/v7.2.0

