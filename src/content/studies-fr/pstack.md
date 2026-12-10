---
sourceId: pstack
title: pstack
description: Étude de pstack et du port multi-environnements pstack-claude, avec intégration OMP et workflows de vérification.
created: 2026-11-09T11:04:05Z
updated: 2026-12-04T00:15:15Z
primaryTheme: developer-tooling
secondaryThemes:
  - Agents de développement
  - Vérification logicielle
sourceFingerprint: ce49979bb1eccafb7edc640f6a50182e2aacc5b4419c4eae623cd3d4070d951c
---

Étude indépendante de **pstack**, le plugin d’ingénierie logicielle créé par poteto et publié dans le dépôt [cursor/plugins](https://github.com/cursor/plugins/tree/main/pstack), et de son port [michael-denyer/pstack-claude](https://github.com/michael-denyer/pstack-claude).

## Identification

Le nom `pstack` désigne plusieurs projets. Le projet d’origine est celui de Lauren Tan, alias poteto, dans `cursor/plugins`. `pstack-claude`, maintenu par Michael Denyer, en est un port avec adaptations multi-environnements et divergences de politique déclarées, pas simplement un autre nom du dépôt d’origine.

## Description initiale

D’après le README du plugin, pstack fournit un point d’entrée principal, `/poteto-mode`, qui sélectionne des playbooks et compétences selon la tâche. L’ensemble couvre notamment l’investigation, le débogage, les fonctionnalités, le refactoring, les tests, la vérification, les revues et l’orchestration de travaux multi-étapes. Le dépôt annonce des intégrations pour Cursor et Claude Code ; il indique aussi que certaines fonctions propres à Cursor sont ignorées dans l’adaptateur Claude Code.

Le projet vise à encadrer le travail des agents par des processus d’ingénierie rigoureux et vérifiables, plutôt qu’à automatiser uniquement la distribution des tâches entre agents. C’est une distinction importante avec Noodle, dont le positionnement est l’orchestration d’agents et de backlog.

## Compatibilité des plateformes

| Plateforme | Projet concerné et état documenté | Limites constatées |
|---|---|---|
| Cursor | Plateforme principale du pstack d’origine. | Les fonctions natives Cursor ne sont pas toutes reprises par le port. |
| Claude Code | Adaptateur du projet d’origine ; plugin dédié dans `pstack-claude`, qui traduit les consignes avant installation et ajoute le routage automatique. | Le port demande Claude Code 2.1.292 ou ultérieur ; les fonctions Cursor exclues ne sont pas restaurées. |
| OMP | `pstack-claude` documente une installation par marketplace, un routage avant les tours de l’agent principal et une traduction des outils et rôles. | Sur OMP 18.16.0, l’auteur rapporte des tests avec fournisseur synthétique pour l’installation locale, l’accès aux compétences et le réglage du routage. Le respect des workflows par un vrai modèle n’a pas été testé. |
| Codex, Pi, Copilot, Muse, OpenCode 2 et autres | Le port fournit plusieurs intégrations et tables de correspondance ; le niveau de vérification varie selon l’environnement. | La découverte des compétences, la délégation et le comportement réel du modèle sont des garanties distinctes ; consulter la matrice du port. |

**Conclusion actualisée le 13 novembre 2026 :** la réserve initiale sur OMP concernait le projet d’origine. Le port propose désormais une intégration documentée, mais cela ne prouve pas une équivalence fonctionnelle complète. Aucun essai local du plugin n’a été réalisé pour cette étude.

Voir les sources de compatibilité listées en fin de document.

## Axes d’étude

- Qualité, lisibilité et cohérence des compétences et playbooks.
- Compatibilité effective avec Cursor et Claude Code, versions requises et différences fonctionnelles.
- Utilité des workflows multi-agents et multi-modèles, dépendances et coûts.
- Permissions demandées, opérations autonomes possibles, intégration aux dépôts et garde-fous de fusion.
- Maintenance, fréquence des changements, licence et procédure de mise à jour.
- Adéquation avec les pratiques de travail visées, sans présumer d’un projet d’adoption.

## Première position

pstack paraît intéressant comme ensemble de procédures de travail pour agents de développement. Sa valeur pratique dépendra de leur qualité sur des tâches réelles et de leur compatibilité avec l’environnement utilisé. Le README contient des affirmations de l’auteur sur ses méthodes et ses résultats ; elles ne sont pas, à elles seules, des validations indépendantes. Aucune installation ou exécution n’a été effectuée pour cette note.

Revue documentaire initiale effectuée le 9 novembre 2026, complétée le 13 novembre 2026 par l’examen du port. Les constats ci-dessous reposent sur le README, la référence, les consignes du pilote, la correspondance OMP, les divergences déclarées et les métadonnées du paquet ; ils ne constituent ni un audit de sécurité ni une validation d’exécution.

## Notes d’étude

### Port pstack-claude, 13 novembre 2026

**Positionnement vérifié dans les fichiers consultés.** Le port est un ensemble de compétences, playbooks, agents, scripts et intégrations au logiciel hôte. Ce n’est ni un nouveau modèle ni un service autonome de gestion de projets. Le `package.json` consulté annonce la version `0.9.138` ; la référence dénombre 67 répertoires de compétences, dont 43 publics et 24 références `principle-*`. Ces valeurs décrivent la branche consultée, pas nécessairement une version publiée.

**Fonctionnement.** `poteto-mode` sélectionne un playbook selon la demande, puis déclenche investigation, conception, délégation, revue et vérification. Le routage automatique vise notamment les changements multi-fichiers, décisions d’architecture, bugs de cause inconnue et problèmes de performance. Les petites tâches peuvent être traitées directement. La plupart des règles sont des consignes à appliquer par le modèle, pas des contraintes d’exécution garanties par le plugin.

| Compétence | Usage documenté |
|---|---|
| `how`, `why`, `teach` | Comprendre un sous-système, ses raisons et son fonctionnement. |
| `architect` | Comparer des conceptions avant les changements franchissant une frontière de fonction. |
| `arena`, `swarm` | Comparer plusieurs tentatives ou répartir des travaux parallèles. |
| `interrogate`, `thermos` | Obtenir des revues contradictoires ou des audits de correction et de maintenabilité. |
| `create-verification-skill` | Créer une procédure de vérification propre au projet. |
| `create-formal-verification-skill` | Vérifier une propriété à risque avec un outil adapté, puis conserver une compétence réutilisable. Cela ne prouve pas l’ensemble du logiciel. |
| `babysit`, `fix-ci` | Suivre une PR et traiter les échecs ou commentaires selon le workflow retenu. |

**Différences avec l’amont.** Le port traduit les primitives Cursor avant installation, ajoute des intégrations propres aux environnements et déclare ses écarts dans `tools/forks.json`. Certaines règles de revue, d’isolation des agents et de livraison sont modifiées. Les playbooks `autopilot-full` et `autopilot-stack` s’arrêtent à l’état prêt à fusionner et laissent le clic de fusion à l’opérateur ; un playbook `shipping` séparé traite la livraison autorisée. Ce n’est donc pas une reproduction strictement identique de l’amont.

**Installation OMP documentée, non exécutée ici.**

```sh
omp plugin marketplace add michael-denyer/pstack-claude
omp plugin install --scope user pstack@pstack-claude
```

Redémarrer OMP après installation, désactivation ou désinstallation. Le README avertit que, sur OMP 18.16.0, le cache des plugins est partagé entre portées : une mise à jour ou suppression peut affecter d’autres installations. Les noms de compétences OMP ne prennent pas automatiquement le préfixe Claude Code `pstack:` ; utiliser les noms effectivement exposés par OMP.

La correspondance OMP utilise les outils et agents natifs, pas l’extension Pi. Les modèles doivent être choisis parmi ceux disponibles dans OMP ; ne pas y recopier les alias Claude. Le fichier global `~/.omp/pstack-models.md` permet notamment `session hook: off` pour désactiver le routage, avec effet entre profils ; redémarrer la session pour purger les consignes déjà injectées.

**Limites et risques.**

- Les règles imposent parfois plusieurs lectures de compétences, explorations et revues indépendantes. Un surcoût en jetons et en latence est plausible, mais aucun coût ni gain de qualité n’a été mesuré ici.
- Les panneaux multi-modèles dépendent des modèles et capacités de délégation réellement exposés par l’environnement. Sans réviseur indépendant disponible, le pilote prévoit de bloquer le jalon de revue, pas de remplacer celui-ci par une auto-revue.
- Le pilote autorise les travaux réversibles et certaines actions externes sans nouvelle demande ; il impose une pause pour les écritures irréversibles citées, dont déploiements et suppressions de données. Ces consignes ne remplacent pas les permissions du logiciel hôte.
- Le README déclare l’absence de serveur et de télémétrie pstack. Les contenus lus, y compris des historiques de session, sont néanmoins transmis au fournisseur du modèle ; les outils de PR utilisent l’authentification GitHub CLI.
- Certaines compétences de rédaction ou de modification de compétences dépendent de `plugin-dev`. La correspondance OMP demande de signaler son absence s’il n’est pas disponible. Le suivi de PR utilise notamment `gh` et des scripts Bun.
- Le paquet déclare une licence MIT et renvoie aux notices des composants importés. Cette observation ne remplace pas un examen juridique détaillé.

**Appréciation.** Intéressant pour rendre les investigations, revues et vérifications plus reproductibles, particulièrement sur les tâches complexes. Potentiellement trop procédural pour les changements triviaux. Pour OMP, privilégier un essai borné sur un dépôt sans enjeu, avec modèles et permissions maîtrisés, avant toute adoption globale. Les critères utiles sont la qualité du correctif, les preuves réellement produites, le coût, la latence et le respect des règles du projet. Ce jugement est une recommandation, pas un résultat de benchmark.

## Sources

- [Plugin pstack dans le dépôt officiel Cursor](https://github.com/cursor/plugins/tree/main/pstack)
- [README du plugin](https://github.com/cursor/plugins/blob/main/pstack/README.md)
- [PR d’ajout du plugin par poteto](https://github.com/cursor/plugins/pull/73)
- [Adaptateur Claude Code de pstack](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)
- [Dépôt du port pstack-claude](https://github.com/michael-denyer/pstack-claude)
- [Matrice des environnements et vérifications du port](https://github.com/michael-denyer/pstack-claude/blob/main/docs/reference.md#runtime-support)
- [Correspondance des outils OMP](https://github.com/michael-denyer/pstack-claude/blob/main/plugins/pstack/skills/poteto-mode/references/omp-tools.md)
- Documentation interne d’OMP, `skills.md` — règles de découverte des compétences.
- [README du port, installation et traitement des données](https://github.com/michael-denyer/pstack-claude/blob/main/README.md)
- [Référence, compétences et dépendances](https://github.com/michael-denyer/pstack-claude/blob/main/docs/reference.md)
- [Pilote poteto-mode, déclencheurs, autonomie et revues](https://github.com/michael-denyer/pstack-claude/blob/main/plugins/pstack/skills/poteto-mode/SKILL.md)
- [Divergences de politique déclarées](https://github.com/michael-denyer/pstack-claude/blob/main/tools/forks.json)
- [Métadonnées du paquet](https://github.com/michael-denyer/pstack-claude/blob/main/package.json)
