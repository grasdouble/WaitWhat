---
sourceId: tanstack-source
title: TanStack Source
description: "Évaluation de TanStack Source en private beta : forge agentique, sécurité CI, intégration GitHub, coûts et maturité."
created: 2026-12-22T08:33:05Z
updated: 2026-12-22T08:33:05Z
primaryTheme: developer-tooling
secondaryThemes:
  - Git
  - AI coding agents
  - CI/CD security
sourceFingerprint: 74fa7b82037d2b852fc4b2f2f9e12946de71a2b8fe3f42a07028fd59742a012e
---

**Question technique.** TanStack Source est-il suffisamment mûr et sûr pour être essayé comme forge d’équipe orientée agents, et faut-il l’utiliser seul ou en complément de GitHub ?

**Décision à éclairer.** Déterminer si un pilote limité vaut la peine, quels contrôles doivent précéder l’import d’un dépôt et quelles preuves manquent avant d’en faire la forge de référence.

**Recommandation initiale : pilote isolé si l’accès à la beta est accordé ; ne pas migrer une forge de production sur la seule base des garanties annoncées.** La documentation décrit une architecture intéressante de permissions et de séparation des secrets, mais les pages publiques consultées sont celles de l’éditeur. Aucun code du service, audit indépendant ou résultat de test de cette étude ne permet de vérifier que ces propriétés sont effectivement tenues en production. La beta privée, la réversibilité, le support et les garanties de service doivent être clarifiés avant tout dépôt sensible.

État documentaire au 22 décembre 2026. La beta privée a été annoncée le 17 décembre 2026 ; l’accès se fait par liste d’attente et approbation par groupes [1]. Cette étude repose sur les pages publiques, pas sur un compte Source ni sur une exécution réelle.

## Périmètre et architecture annoncée

TanStack Source se présente comme une forge Git complète, pas seulement comme un produit d’automatisation d’agents. Elle propose dépôts Git sur HTTPS, issues et pull requests, revue, CI, `src` (CLI), REST, MCP, agents intégrés, synchronisation bidirectionnelle avec GitHub et gestion de contenus privés [1], [2]. `src` est présenté comme ayant des commandes proches de `gh`; l’agent peut toutefois agir avec l’identité de l’utilisateur si le setup ordinaire est utilisé. Pour un périmètre moindre, la documentation décrit des tokens limités et des sessions d’agent propres à un dépôt [1], [3].

```mermaid
flowchart LR
  Human[Personne] -->|review, approve, merge| Forge[TanStack Source forge]
  Agent[Agent] -->|src, REST ou MCP| Forge
  Forge -->|event et trust level| Plan[Workflow TypeScript depuis la branche de base]
  Plan -->|permissions et egress autorisés| Job[Job CI en VM fraîche]
  Job -->|requête avec placeholder| Broker[Forge : contrôle et substitution du secret]
  Broker -->|valeur réelle vers l’hôte autorisé| Host[Service externe autorisé]
  Job -->|cache selon le niveau de confiance| Cache[Cache isolé par branche / PR / protected]
  Forge <-->|sync des éléments pris en charge| GitHub[GitHub]
```

*Flux décrit par les pages publiques de Source ; diagramme documentaire, non testé [1], [4], [5].*

## Vérification des promesses importantes

| Affirmation | Évaluation | Ce que les sources établissent — et ce qu’elles n’établissent pas |
| --- | --- | --- |
| « Source est en private beta » | **Confirmé** | Le billet officiel daté du 17 décembre décrit une liste d’attente et des admissions en petits groupes. La disponibilité réelle reste donc contrôlée par l’éditeur [1]. |
| « Aucun secret ne se trouve dans le conteneur CI » | **Documenté par l’éditeur ; non vérifié indépendamment** | La documentation dit que le job voit un placeholder et que la forge substitue la valeur lors d’une requête vers un hôte autorisé. Elle expose aussi des niveaux `untrusted`, `trusted` et `protected`, des permissions bornées par niveau et des scopes de cache séparés [4]. Cela réduit des voies d’exfiltration, mais ne prouve pas l’absence de contournement dans le service, le broker, l’audit ou la configuration. Les permissions `egress` et les destinations des secrets restent à configurer et tester. |
| « Les forks ne peuvent pas contaminer les caches de confiance » | **Documenté ; à valider en pilote** | Selon la documentation, un run `untrusted` écrit dans son cache de PR et ne peut pas écrire dans celui lu par un run `trusted` ou `protected`. Le cache de dépendances est également décrit avec des disques séparés pour runs non fiables et protégés [4]. La séparation de politique est précise sur le papier ; son implémentation et les cas limites doivent être testés. |
| « Les inconnus ne peuvent pas atteindre les agents sans filtre » | **Partiellement étayé** | Le billet et la documentation décrivent une modération des nouvelles issues et PR : spam rejeté, prompt injection et texte ambigu retenus pour revue [1], [2]. Un filtre basé sur un modèle peut produire faux positifs et faux négatifs ; les sources consultées ne donnent ni taux d’erreur mesuré, ni jeu d’évaluation, ni garantie que toutes les entrées indirectes soient couvertes. Garder l’approbation humaine et ne pas traiter le filtrage comme une frontière de sécurité suffisante. |
| « La CI est presque deux fois plus rapide » | **Non confirmé indépendamment** | TanStack publie une comparaison de durée et de prix pour quelques runners, ainsi que des fonctions de cache [1]. La page consultée ne fournit pas un benchmark reproductible couvrant des projets, charges et configurations variés. Ne pas extrapoler le chiffre à la CI d’une équipe ; mesurer ses propres workflows et inclure les coûts de cache, runners et migrations. |
| « GitHub peut rester en place pendant l’essai » | **Documenté ; couverture à vérifier** | Source décrit la synchronisation bidirectionnelle des dépôts, issues, PR et commentaires et une migration progressive [1], [6]. Cela n’établit pas à lui seul une parité fonctionnelle générale, un retour sans perte ni une résolution sans conflit de tous les événements. Vérifier précisément les objets et workflows qui servent de source de vérité. |
| « Le prix est prévisible » | **Partiellement vérifiable** | Au 22 décembre 2026, la page tarifaire affiche Team à 29 USD par siège et par mois, 4 000 minutes CI et 8 USD de crédits IA par siège ; les minutes supplémentaires, le stockage, l’IA et les runners tiers peuvent ajouter des coûts [7]. La page ne suffit pas à estimer une facture réelle sans mesure de consommation, de concurrence agentique et de besoins de stockage. |

Le besoin de sécurité n’est pas théorique : le postmortem TanStack attribue la publication de 84 versions npm malveillantes en mai 2026 à une chaîne comprenant checkout de code de fork depuis `pull_request_target`, empoisonnement de cache partagé et extraction d’un jeton OIDC depuis un runner [8]. C’est un incident rapporté par l’éditeur lui-même, pas une preuve indépendante que Source empêche maintenant toute chaîne équivalente. GitHub documente aussi les risques de `pull_request_target` avec code non fiable, l’importance des permissions minimales et les limites des runners auto-hébergés [9]. Il faut comparer les configurations et résultats observés, pas opposer une promesse commerciale à une description générale de GitHub.

## Forces plausibles et risques à lever

| Domaine | Intérêt potentiel | Limite ou risque concret |
| --- | --- | --- |
| Flux agentique | Accès CLI, REST et MCP ; tokens dédiés ; attente de changements en flux ; sessions et workflows d’agents intégrés [1], [3]. | Le setup peut connecter un agent comme l’utilisateur et hériter de ses accès. Un token dédié par dépôt et avec permissions minimales est préférable. Le comportement des agents installés, leurs données envoyées aux fournisseurs de modèles et la révocation effective sont à tester. |
| Sécurité CI | Niveaux de confiance définis par les événements, workflows de base utilisés pour les permissions des PR, secrets substitués par la forge et caches séparés par niveau [4]. | Les garanties reposent sur une plateforme fermée et ses services de courtage. Pas de preuve indépendante consultée ; vérifier l’isolation des jobs, le filtrage réseau, les secrets transformés, les journaux et les scénarios d’abus avant d’y confier des identifiants. |
| Écosystème et migration | Git standard sur HTTPS, conversion de workflows GitHub Actions, synchro GitHub et possibilité de commencer par un seul dépôt [1], [6]. | La conversion TypeScript et la synchro peuvent changer la sémantique ou omettre des intégrations. Inventorier actions, environnements, règles, hooks, LFS, artefacts, webhooks et checks externes. Prévoir un retour testable vers GitHub. |
| Revue et responsabilité | Les agents peuvent résumer, auditer et aider à corriger, mais la documentation réserve aux personnes l’approbation et le merge [1]. | Les résultats d’un agent restent des suggestions ; ne pas en faire des checks bloquants sans mesurer les faux négatifs, faux positifs et effets sur la revue humaine. |
| Maturité et dépendance | Le catalogue public et la documentation sont déjà étendus, et le produit est utilisé par TanStack pour ses propres dépôts selon l’annonce [1], [2]. | Private beta récente : accès et changements de produit sous contrôle de l’éditeur. Les pages consultées ne permettent pas d’établir disponibilité contractuelle, support, restauration, export complet, rétention, résidence des données ou SLA. Demander ces éléments avant un usage critique. |
| Coût | Plans avec CI, crédits IA, cache et outils agentiques regroupés [7]. | Les crédits IA inclus ne remplacent pas le coût total des modèles ; les jobs d’agents consomment du calcul. Les machines personnalisées, runners, stockage et dépassements modifient le coût. Comparer à l’usage observé, pas aux tableaux comparatifs de l’éditeur. |

## Essai minimal qui pourrait faire évoluer la recommandation

**Précondition :** obtenir un accès à la beta et confirmer que les conditions de confidentialité conviennent. Ne pas importer de secrets, de code client ni de dépôt de production pour le premier essai.

1. Créer une organisation et un dépôt jetables avec un workflow de test sans identifiants réels. Installer `src`; comparer les droits d’un agent connecté comme l’utilisateur, d’un token à portée réduite et d’une session `src agent start`. Vérifier révocation, accès cross-repo et absence d’approbation/merge par l’agent.
2. Tester les trois niveaux CI sur un dépôt de démonstration : PR d’un fork, PR d’un membre autorisé, puis branche protégée. Tenter l’accès aux secrets, au token d’écriture, aux caches et aux hôtes non autorisés. Utiliser uniquement des valeurs-canaris jetables et des endpoints contrôlés ; examiner les audits et les logs après chaque essai. Confirmer qu’un run non fiable ne peut ni recevoir un secret réel ni écrire dans un cache consommé par un run protégé.
3. Convertir un seul workflow GitHub Actions représentatif et comparer ses triggers, permissions, artefacts, caches, actions tierces, concurrence et temps de bout en bout avec le workflow original. Évaluer les résultats sur plusieurs exécutions, pas sur un seul passage.
4. Activer la synchro avec un dépôt GitHub de test. Vérifier le sens de chaque événement pris en charge, les conflits, l’identité des auteurs, les checks, les releases et la reprise après interruption. Déclencher un retour vers GitHub et vérifier qu’aucun historique ou artefact nécessaire ne manque.
5. Calculer le coût d’un mois représentatif à partir des minutes CI, des jobs agents, du stockage, des crédits et runners externes. Demander au fournisseur les réponses écrites sur les données, rétention, export, reprise après incident, support et SLA.

**Critères de poursuite :** droits agent réellement limités et révocables ; séparation des secrets et caches démontrée par les tests canaris ; workflows migrés sans régression de contrôle ; synchronisation et retour compris ; coûts, rétention et support compatibles avec le risque. Si la beta ne permet pas de vérifier une propriété de sécurité ou de réversibilité, conserver GitHub comme source de vérité et limiter l’essai à des dépôts non sensibles.

## Conclusion

TanStack Source cible explicitement les équipes qui confient une part du développement à des agents et propose une forge assez large pour couvrir dépôts, revue, CI et automatisations. Les mécanismes de trust levels, secrets substitués et caches séparés sont les éléments techniques les plus différenciants dans la documentation. Ce sont aussi les points les plus critiques à ne pas considérer comme prouvés par la seule documentation du fournisseur.

La décision raisonnable aujourd’hui est **un pilote à faible risque, pas une migration générale**. La beta privée et l’absence de validation directe interdisent de conclure à une maturité ou une sécurité de production. Une validation pratique des contrôles, de la portabilité et du coût pourrait justifier une extension ; un accès limité, une exportation incomplète ou une preuve de sécurité insuffisante doit maintenir GitHub comme forge principale.

## Sources

Sources consultées le 22 décembre 2026.

1. [TanStack — TanStack Source Is in Private Beta](https://tanstack.com/blog/tanstack-source-private-beta)
2. [TanStack Source — Documentation et fonctionnement de la forge](https://source.tanstack.com/docs)
3. [TanStack Source — Set up your coding agent](https://source.tanstack.com/docs/agent-setup) et [Let your agent ask for a token](https://source.tanstack.com/docs/tokens-agent-request)
4. [TanStack Source — Trust levels and secrets](https://source.tanstack.com/docs/ci/trust-and-secrets)
5. [TanStack Source — Run Source jobs on your machines](https://source.tanstack.com/docs/ci/runner-contract)
6. [TanStack Source — Sync with GitHub](https://source.tanstack.com/docs/github-sync) et [Switch from GitHub](https://source.tanstack.com/docs/switch-from-github)
7. [TanStack Source — Plans & pricing](https://source.tanstack.com/pricing)
8. [TanStack — Postmortem: TanStack npm supply-chain compromise](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem)
9. [GitHub — Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use)
