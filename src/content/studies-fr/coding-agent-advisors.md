---
sourceId: coding-agent-advisors
title: Advisor dans Claude Code et Oh My Pi
description: Comparer l’Advisor de Claude Code, l’Advisor natif d’Oh My Pi et l’extension rpiv-advisor-omp pour choisir quand mobiliser un second modèle.
created: 2026-12-10T23:13:00Z
updated: 2026-12-10T23:13:00Z
primaryTheme: ai-harness
secondaryThemes:
  - Revue par un second modèle
  - Orchestration IA
sourceFingerprint: 48fbf579c80fe3ec7d8d4b1ced69f719d87615cc9bc5da3d95fd3197a7c9b226
---

**Question.** Comment obtenir un second avis pendant une tâche de développement sans changer de modèle principal ? Faut-il laisser l’exécutant décider quand consulter, ou faire intervenir un relecteur à des étapes définies ?

**Verdict.** Claude Code fournit une consultation ponctuelle native. L’Advisor natif d’Oh My Pi (OMP) est une relecture pilotée par la cadence de la session. Pour retrouver dans OMP le déclenchement par l’exécutant, **`rpiv-advisor-omp` est l’extension tierce la plus proche parmi les options examinées**. Elle présente toutefois une collision de commande avec OMP, et sa compatibilité n’a pas été vérifiée en exécution. Sans extension, un sous-agent `reviewer` est le choix le plus simple pour obtenir un avis ponctuel.

## Comparaison

| | [Advisor de Claude Code](https://code.claude.com/docs/en/advisor) | [Advisor natif d’OMP](https://omp.sh/docs/advisor) | [`rpiv-advisor-omp`](https://github.com/sunnymind369/rpiv-advisor-omp) |
|---|---|---|---|
| **Déclenchement** | L’exécutant appelle l’Advisor s’il en a besoin. Une consigne peut l’y inciter, sans garantie d’appel. | Une revue à chaque étape par défaut, à intervalle configurable ou à la fin (`agent-end`). | L’exécutant appelle `advisor()` sans argument ; les consignes de déclenchement ne sont pas des règles bloquantes. |
| **Accès de l’Advisor** | Transcript complet de la conversation, y compris appels et résultats d’outils ; pas d’accès direct au dépôt. | Contexte propre, alimenté par les nouveaux éléments du transcript. Lecture et recherche dans le dépôt par défaut ; droits configurables. | Branche active telle que résolue après compaction, plus inventaire des outils de la session ; aucun outil fourni à l’Advisor. |
| **Retour** | L’exécutant attend le conseil, puis poursuit. | Notes `nit`, `concern` et `blocker`. Une note peut réorienter, interrompre ou faire reprendre l’exécutant, selon la gravité et le mode. | Avis textuel retourné comme résultat d’outil ; l’exécutant garde la main. |
| **Modèles** | Couples Claude compatibles ; service expérimental exécuté côté Anthropic. | Rôle `advisor` ou modèles par relecteur, y compris chez un autre fournisseur. `WATCHDOG.md` définit les priorités, `WATCHDOG.yml` les relecteurs et leurs réglages. | Modèle distinct choisi dans le registre de modèles ; configuration propre à l’extension. |
| **Coût et latence** | Une consultation coûte des jetons au tarif du modèle Advisor, qui relit le contexte sans cache entre appels. | Requêtes indépendantes, éventuellement plusieurs par revue si l’Advisor enquête. `/advisor status` expose la consommation ; `syncBacklog` règle l’attente. | Appel séparé uniquement sur invocation. Le coût dépend du contexte transmis et du fournisseur ; aucune économie mesurée ici. |

## L’équivalent ponctuel dans Oh My Pi

Le [code du port `rpiv-advisor-omp`](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/execute.ts) reconstruit le contexte depuis la branche courante, retire l’appel `advisor()` en cours, puis appelle le modèle par `completeSimple` avec `tools: []`. Le code refuse une consultation concurrente pour la même session ou une répétition après un succès sans nouveau contexte pertinent. La [version du manifeste inspecté](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/package.json) est `1.17.1-omp.3`. Il s’agit d’une lecture du code, pas d’une validation sur une version d’OMP.

```mermaid
sequenceDiagram
    participant E as Exécutant OMP
    participant X as Extension rpiv-advisor-omp
    participant M as Modèle Advisor
    E->>X: Appelle advisor()
    X->>X: Reconstruit la branche active sans l’appel en cours
    X->>M: Envoie le contexte et l’inventaire sans outils exécutables
    M-->>X: Renvoie son avis textuel
    X-->>E: Rend le résultat de l’outil
```

*Flux déduit du code de l’extension ; aucun appel réel n’a été effectué pour cette étude.*

**Point de compatibilité.** L’extension [déclare `/advisor`](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/command.ts) pour choisir son modèle, mais OMP possède déjà cette commande et sa [documentation indique qu’une commande d’extension homonyme est ignorée](https://omp.sh/docs/extension-authoring#add-a-command). Ne pas suivre la procédure `/advisor` du README du port telle quelle. Pour un essai isolé, examiner une révision précise de l’extension, renseigner sa [configuration persistante](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/config.ts) (`~/.config/rpiv-advisor/advisor.json`, `modelKey` au format `fournisseur:id`), puis vérifier le chargement de l’outil via `omp --no-extensions -e /chemin/vers/rpiv-advisor-omp/index.ts`, selon les [options de chargement d’OMP](https://omp.sh/docs/extension-authoring#where-omp-loads-extensions-from). Ce contournement n’a pas été testé. `tools: []` empêche le **modèle Advisor** d’agir ; l’**extension** reste du code tiers exécuté par OMP et transmet le contexte au fournisseur sélectionné. Ne pas supposer que l’appel direct a les mêmes garanties de masquage des secrets que l’[Advisor natif](https://github.com/can1357/oh-my-pi/blob/main/docs/advisor-watchdog.md#what-the-advisor-sees).

**Sans extension.** Demander à l’exécutant de déléguer une question ciblée au sous-agent `reviewer`. OMP permet de définir un spécialiste avec un autre modèle et une liste d’outils réduite, par exemple `read`, `grep` et `glob` ([documentation des sous-agents](https://omp.sh/docs/subagent-authoring)). C’est une délégation avec un objectif explicite, pas un appel qui transmet automatiquement la branche à l’Advisor. Le [ticket OMP #6274](https://github.com/can1357/oh-my-pi/issues/6274) suit encore la proposition d’un outil natif à la demande. Le ticket [#16224](https://github.com/can1357/oh-my-pi/issues/16224) a été fermé comme doublon, pas comme fonctionnalité livrée.

## Choix et essai minimal

- **Décisions rares au milieu d’un travail surtout mécanique :** Claude Code si la combinaison de modèles convient ; sous-agent `reviewer` si l’on reste sur OMP et qu’une question ciblée suffit. Essayer le port uniquement si le transfert automatique du contexte est réellement utile.
- **Erreur à corriger avant qu’elle se propage :** relecture OMP au fil des étapes, avec un seul Advisor et des priorités précises dans `WATCHDOG.md`.
- **Revue finale plutôt que surveillance :** `advisor.reviewMode: agent-end` et `advisor.syncBacklog: strict`. OMP attend la revue programmée à la fin, ce qui augmente la latence finale sans reproduire une consultation à la demande en cours de tâche.

Pour départager le sous-agent et l’extension, prendre une petite tâche de refactor sur un dépôt sans données sensibles. Sur une session OMP isolée avec l’Advisor natif désactivé, vérifier qu’une tâche simple ne sollicite pas le second modèle, puis demander explicitement un avis après collecte de preuves. Relever si `advisor()` est disponible, si un seul appel aboutit, si le résultat relève un point vérifiable et si le temps et les jetons supplémentaires valent mieux qu’une délégation ciblée. Si le port ne charge pas proprement ou n’apporte pas d’élément supplémentaire, conserver `reviewer`.

## Sources

Consultées le 10 décembre 2026.

- Anthropic : [documentation de l’Advisor de Claude Code](https://code.claude.com/docs/en/advisor).
- Oh My Pi : [Advisor](https://omp.sh/docs/advisor), [comportement détaillé de l’Advisor natif](https://github.com/can1357/oh-my-pi/blob/main/docs/advisor-watchdog.md), [création d’extensions](https://omp.sh/docs/extension-authoring) et [configuration des sous-agents](https://omp.sh/docs/subagent-authoring).
- Oh My Pi : [proposition native de consultation à la demande (#6274)](https://github.com/can1357/oh-my-pi/issues/6274) et [demande d’un Advisor sans outils (#16224)](https://github.com/can1357/oh-my-pi/issues/16224).
- Port communautaire : [dépôt `rpiv-advisor-omp`](https://github.com/sunnymind369/rpiv-advisor-omp), [manifeste](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/package.json), [exécution](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/execute.ts), [commande](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/command.ts) et [configuration](https://github.com/sunnymind369/rpiv-advisor-omp/blob/main/advisor/config.ts).

