---
sourceId: adversarial-code-review
title: Adversarial Code Review
description: Évaluer la revue d’un diff par un Critic Agent indépendant contre une Spec, en complément des tests et de la revue humaine.
created: 2026-12-10T22:32:32Z
updated: 2026-12-10T22:32:32Z
primaryTheme: testing-and-verification
secondaryThemes:
  - Revue de code
  - Agents IA
  - Conformité à la Spec
sourceFingerprint: 11e7ac23cd6f43185171534c5cdc1636ca5d0179a82f9856e042e329b1fa7941
---

**Question.** Une session de revue séparée détecte-t-elle des écarts au contrat que les tests et l’auto-revue du Builder Agent laissent passer, à un coût de triage acceptable ? La décision est de savoir s’il faut ajouter ce contrôle à la revue habituelle, et sur quels changements.

**Recommandation initiale.** Essayer un seul Critic Agent, non bloquant, sur des pull requests dont la Spec est explicite et où un écart aurait un impact tangible. Garder les tests et la décision humaine. N’ajouter des Critics parallèles que si le premier essai montre des défauts utiles et identifie un angle de revue insuffisamment couvert.

## Le pattern publié

Le **Builder Agent** implémente la demande. Dans une session neuve, le **Critic Agent** compare la Spec et le diff, sans reprendre l’historique de raisonnement du Builder Agent. Il cherche des écarts, pas une implémentation concurrente. AS DLC décrit un verdict `PASS` ou des constats qui précisent le contrat violé, l’impact, la correction et les tests nécessaires. Le **Moderator** est propre à la variante parallèle : il déduplique et priorise les constats de Critics en lecture seule avant de retourner une liste unique [1].

```mermaid
flowchart TD
    Builder["Builder Agent"] --> Quality{"Quality Gate"}
    Quality -->|Échec| Builder
    Quality -->|Réussite| Critic["Critic Agent · session neuve"]
    Context["Spec + diff de la révision"] --> Critic
    Critic -->|Écarts confirmés à corriger| Builder
    Critic -->|PASS| Human["Acceptance Gate · revue humaine"]
```

Variante à un seul Critic Agent, d’après le workflow et les trois niveaux de contrôle d’AS DLC [1, 2].

Le **Quality Gate** vérifie les propriétés déjà encodées dans les outils (compilation, lint, tests). Le **Review Gate** est probabiliste : il cherche notamment les écarts sémantiques ou architecturaux que ces vérifications n’exercent pas. L’**Acceptance Gate** reste humaine ; un `PASS` signifie qu’aucun écart n’a été signalé dans le contexte examiné, pas que la conformité est démontrée [1, 2].

## Quand ce contrôle apporte quelque chose

- **Contrat explicite, défaut discret.** Exemple documenté par AS DLC : un filtre temporel qui passait les tests chargeait les enregistrements avant de les filtrer en mémoire, alors que la Spec imposait le filtrage en base pour les grands jeux de données. C’est un cas rapporté, sans groupe de comparaison ; il illustre le type de défaut recherché, pas un gain mesuré [1]. Si un test ciblé peut ensuite vérifier l’invariant, le conserver comme contrôle déterministe.
- **Spec ambiguë ou modifiée dans la PR.** Distinguer une violation d’une question de spécification. Référencer la version de la Spec applicable au diff ; si la PR change le contrat, faire valider ce changement par une personne avant de l’utiliser comme référence de revue. Le **Blueprint** décrit les contraintes d’implémentation, le **Contract** les critères de vérification [3].
- **Contexte incomplet ou partagé.** Une session neuve supprime l’historique commun, pas les angles morts d’un même modèle ni les erreurs d’une Spec commune. Un diff isolé peut masquer un appelant ou un invariant inter-module. Donner au Critic Agent un accès en lecture aux fichiers pertinents de la même révision et lui faire signaler ce qu’il ne peut pas trancher. Pour un changement transversal, limiter la revue par contrat plutôt que tronquer silencieusement le diff.
- **Coût du bruit.** Plusieurs Critics peuvent signaler le même problème ou formuler des demandes contradictoires. Le Moderator traite les doublons, mais ne crée pas de preuve. Une remarque qui ne cite ni exigence ni élément du code vérifiable reste une question, pas un motif de rejet. Comparer le temps de triage aux défauts utiles avant d’augmenter le nombre de sessions.

**Élément empirique distinct.** Dans la prépublication *CR-Bench-v2*, les meilleurs systèmes évalués détectent environ un tiers des défauts de référence sur des tâches de revue dérivées de SWE-Bench, avec accès au dépôt [4]. Le benchmark ne compare pas le pattern AS DLC avec l’auto-revue du Builder Agent à Spec identique. Ce résultat rappelle qu’une revue automatisée peut manquer des défauts ; il ne prédit ni le rappel de ce pattern ni le gain de plusieurs Critics.

## Pilote proposé : mesurer le gain du changement de session

1. **Figer 12 diffs et leurs Specs.** Prendre des cas représentatifs où les Quality Gates sont verts : huit changements avec un écart connu et quatre sans écart connu. Faire établir la référence par une personne avant l’essai ; garder le corrigé hors du contexte des agents. Exemples : un filtrage exécuté au mauvais niveau, une borne inclusive traitée comme exclusive ou un ordre de résultats non garanti.
2. **Comparer deux revues du même diff.** Auto-revue dans la session du Builder Agent, puis revue indépendante dans une session sans transcript du Builder. Utiliser le même modèle, la même consigne de revue, le même budget et les mêmes artefacts ; enregistrer les versions du modèle, de la Spec et du prompt. Le traitement testé est la séparation du contexte, pas le choix du modèle.
3. **Arbitrer sans connaître l’origine des constats.** Exiger une référence au contrat, un emplacement dans le diff ou le code de la même révision et une conséquence observable. Compter les défauts connus retrouvés, les nouveaux défauts confirmés, les constats invalides et le temps humain de triage. Un défaut nouvellement confirmé ne devient pas un faux positif parce qu’il manquait à la référence. Séparer les questions de Spec et les préférences des défauts.
4. **Fixer le seuil avant l’essai.** Exemple de règle locale : continuer en mode consultatif si le Critic retrouve au moins deux défauts importants manqués par l’auto-revue, avec au plus un constat invalide par défaut confirmé et un temps médian de triage inférieur à cinq minutes par diff. Sinon, corriger d’abord la Spec, le périmètre de lecture ou les tests, selon la cause des erreurs. Ce petit échantillon sert à décider d’un essai plus large ; il ne justifie pas de bloquer les merges.

Aucune exécution du pilote ni mesure de coût n’a été réalisée pour cette étude.

## Sources

1. [AS DLC — Adversarial Code Review](https://asdlc.io/patterns/adversarial-code-review/), mise à jour du 5 octobre 2026 ; rôles, workflow et cas rapporté.
2. [AS DLC — Context Gates](https://asdlc.io/patterns/context-gates/), mise à jour du 15 juillet 2026 ; distinction entre Quality Gate, Review Gate et Acceptance Gate.
3. [AS DLC — Specs](https://asdlc.io/patterns/the-spec/), mise à jour du 5 octobre 2026 ; Blueprint et Contract.
4. [Pereira et al. — CR-Bench-v2: Evaluating the Real-World Utility of AI Code Review Agents](https://arxiv.org/abs/2611.02566), prépublication du 2 novembre 2026 ; benchmark et taux de détection.

Sources consultées le 10 décembre 2026.

