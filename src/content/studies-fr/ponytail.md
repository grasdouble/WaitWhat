---
sourceId: ponytail
title: Ponytail
description: Évaluer si Ponytail aide un agent de code à réutiliser l’existant et à réduire la taille des changements sans perdre en qualité.
created: 2026-12-17T11:31:28Z
updated: 2026-12-17T11:31:28Z
primaryTheme: ai-development-workflows
secondaryThemes:
  - Agent Skills
  - Réutilisation du code
  - Évaluation des agents
sourceFingerprint: eac6d52a853aee712b4863acc74aae7be1c66c837f6c397ca0706c5b245f3dbd
---

## Question de décision

Sur un dépôt où l’agent peut réutiliser des composants ou des fonctions existants, Ponytail produit-il des changements plus simples à relire sans sacrifier le comportement demandé ? Faut-il activer le plugin ou garder une consigne ciblée dans les règles du dépôt ?

**Recommandation initiale :** essayer le skill seul, à la demande, sur une évolution ciblée avant d’activer le plugin par défaut. Les résultats publiés justifient un essai, pas une promesse d’économie ni une garantie de qualité. Étude documentaire de la [v5.4.0][release] : aucune installation ni exécution de Ponytail.

## Fonctionnement

Ponytail est un ensemble d’Agent Skills et d’adaptateurs sous licence MIT. Son cœur est un [prompt Markdown][skill], pas un modèle, un analyseur statique ou un réducteur de contexte. Le skill demande à l’agent de lire le code concerné, de repérer les appelants, les tests et la configuration à adapter, puis de prendre la première solution qui satisfait toute la demande.

```mermaid
flowchart TD
    Scope["Lire le code touché et repérer les appelants"] --> Need{"Ce code est-il nécessaire ?"}
    Need -->|Non| Omit["Ne pas l’ajouter"]
    Need -->|Oui| Reuse{"L’existant couvre-t-il le besoin ?"}
    Reuse -->|Oui| Existing["Réutiliser le dépôt, le standard, la plateforme ou une dépendance installée"]
    Reuse -->|Non| Minimal["Écrire le minimum lisible"]
    Existing --> Check["Traiter les appelants et tester la nouvelle logique non triviale"]
    Minimal --> Check
    Check --> Report["Signaler les vérifications omises et les risques restants"]
```

*Parcours de décision demandé par le skill principal ; l’agent suit des consignes, pas un contrôle bloquant.*

Le mode `full` applique ces règles par défaut ; `lite` signale une solution plus petite sans l’imposer et `ultra` demande de remettre en question le périmètre avant d’implémenter. Le [skill][skill] exclut explicitement les économies sur la validation aux frontières de confiance, la gestion d’erreurs qui prévient la perte de données, la sécurité, l’accessibilité et les exigences exprimées. Un compromis connu peut être consigné dans un commentaire `shortcut:` qui indique sa limite et quand le remplacer.

**Chargement selon le harness.** Les [adaptateurs][portability] vont du fichier `AGENTS.md` compact au plugin avec gestion de session. Dans Claude Code, la [configuration des hooks][hooks] déclare notamment `SessionStart` et `UserPromptSubmit` pour l’activation et le suivi du mode ; Oh My Pi réutilise l’extension Pi et, selon l’amont, reçoit les règles à chaque tour. Le fichier d’instructions seul ne fournit pas ces mécanismes de session. Ni les instructions ni leur injection ne remplacent les permissions du harness ou les tests d’acceptation.

[`/ponytail-review`][review] relit un diff et le code qui en dépend, en privilégiant la justesse, la sécurité, la charge et les tests avant la concision. [`/ponytail-audit`][audit] applique cette grille à une zone plus large après avoir repéré les flux importants. La [v5.4.0][release] ajoute `/ponytail-task-to-pr`, un workflow distinct qui ouvre une PR et enchaîne des revues ; il n’est pas nécessaire pour évaluer le skill de base.

## Résultats publiés et limites

Le [benchmark amont][benchmark] compare Ponytail 5, Ponytail v4.13 et le même agent sans skill : Claude Code CLI 2.1.288, Opus 5.5, 39 tâches et cinq répétitions par tâche et par variante. Bash est désactivé dans les trois variantes : le banc exécute les vérifications après livraison. Aucune mesure n’a été reproduite ici.

| Indicateur publié | Sans skill | Ponytail 5 |
| --- | ---: | ---: |
| Lignes livrées, par rapport à la référence | Référence | −53 % |
| Jetons de sortie, par rapport à la référence | Référence | −45 % |
| Coût et durée, par rapport à la référence | Référence | −26 % et −41 % |
| Réussites aux vérifications cachées sur les 18 tâches contrôlées | 86/90 | 87/90 |
| Présence d’un test lorsque la logique le justifie, selon le protocole | 68 % | 98 % |
| Défauts injectés détectés, parmi les cas où un test existe | 77 % | 69 % |

**Ce que ces résultats étayent.** L’agent a livré moins de code et écrit plus souvent un test dans ce protocole ; les vérifications cachées ne montrent pas de gain net de justesse. La présence accrue de tests ne prouve pas qu’un test donné est meilleur. Les 21 autres tâches n’ont pas les mêmes vérifications fonctionnelles et ne doivent pas être agrégées avec les 18 tâches contrôlées pour conclure à une qualité équivalente.

**Hypothèses à vérifier.** Le gain paraît plausible sur un dépôt où les primitives existantes sont faciles à découvrir et où l’agent a tendance à ajouter des wrappers ou des dépendances. Il peut être moindre sur un dépôt qui impose déjà ces règles, ou si une solution courte masque une contrainte métier durable. Le protocole ne compare pas le skill à une consigne ciblée équivalente et ne mesure pas un cycle interactif avec exécution et débogage. Il ne valide ni d’autres modèles ou harnesses ni le plugin v5.4.0 dans son ensemble.

## Essai minimal avant adoption

Sur un dépôt jetable, demander d’ajouter une option de filtrage à une CLI disposant déjà d’un parseur et d’une validation partagés. Préparer trois vérifications indépendantes : comportement inchangé sans option, filtrage correct avec une valeur valide et rejet explicite d’une valeur invalide. Depuis le même commit de départ, lancer trois sessions neuves avec le même modèle, le même harness, les mêmes outils et le même énoncé : agent natif, agent natif avec une consigne de réutilisation et de test ciblée, puis skill Ponytail épinglé en mode `full`. Garder les hooks et le workflow de PR hors de l’essai.

Comparer d’abord les vérifications d’acceptation et les corrections demandées en revue, puis la réutilisation effective, les dépendances ajoutées et le temps jusqu’à un diff acceptable. Relever les jetons si le harness les expose, sans prendre la taille du diff comme critère de qualité. Si Ponytail ne fait pas mieux que la consigne courte à comportement égal, garder cette dernière ; s’il évite du code ou des reprises, répéter sur une seconde tâche avant d’envisager l’activation systématique.

## Sources

Sources amont consultées le 17 décembre 2026 ; documentation au tag `v5.4.0`, résultats du benchmark Ponytail 5 datés du 7 octobre 2026.

- [Notes de version v5.4.0 : nouveau workflow de PR][release]
- [Skill principal : règles, niveaux et vérifications][skill]
- [Portabilité : adaptateurs et différences de chargement][portability]
- [Configuration des hooks Claude Code et Codex][hooks]
- [Skill de revue d’un changement][review]
- [Skill d’audit d’un dépôt][audit]
- [Rapport du benchmark : protocole, résultats et reproduction][benchmark]

[release]: https://github.com/DietrichGebert/ponytail/releases/tag/v5.4.0
[skill]: https://github.com/DietrichGebert/ponytail/blob/v5.4.0/skills/ponytail/SKILL.md
[portability]: https://github.com/DietrichGebert/ponytail/blob/v5.4.0/docs/agent-portability.md
[hooks]: https://github.com/DietrichGebert/ponytail/blob/v5.4.0/hooks/claude-codex-hooks.json
[review]: https://github.com/DietrichGebert/ponytail/blob/v5.4.0/skills/ponytail-review/SKILL.md
[audit]: https://github.com/DietrichGebert/ponytail/blob/v5.4.0/skills/ponytail-audit/SKILL.md
[benchmark]: https://github.com/DietrichGebert/ponytail/blob/v5.4.0/benchmarks/results/2026-10-07-agentic.md

