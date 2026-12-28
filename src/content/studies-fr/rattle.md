---
sourceId: rattle
title: Rattle
description: "Étude du langage système d’Anthropic : contrats AnTT, compilation vérifiée jusqu’au binaire x86-64 Linux et limites des garanties."
created: 2026-12-19T21:21:19Z
updated: 2026-12-28T22:58:02Z
primaryTheme: testing-and-verification
secondaryThemes:
  - Langages systèmes
  - Compilation vérifiée
sourceFingerprint: 73ecea51549402ddccb438c55f32b5d47844bc1358fc5fddbe4dbfffb788aeb2
---

**Question :** que garantit un exécutable vérifié avec Rattle, et ces garanties justifient-elles d’essayer le langage plutôt que de conserver Rust et ses outils habituels ?

**Avis :** étudier Rattle sur un petit composant autonome, sans dépendance native ni enjeu de production. Anthropic a publié le langage comme *research preview* non maintenue et déconseille son usage en production ainsi que la vérification de code non fiable ([1]). Cette étude est documentaire : aucun build Rattle ni benchmark n’a été exécuté.

## Origines et motivation

Anthropic a publié Rattle le **17 décembre 2026**. Le premier commit public, intitulé `Initial release`, a pour auteur Sujay Jayakar et réunit déjà le langage, l’assistant de preuve AnTT et le modèle x86/Linux. Cette date marque la publication ; les sources consultées ne datent pas le début du développement ([révision initiale](https://github.com/anthropics/rattle/commit/3237c1496bb7566637d2bacf51c67d8c984d4e56), [1]).

Rattle prolonge plusieurs travaux de recherche. **Rust et Polonius** inspirent le modèle d’emprunt ; **Iris et RustBelt** (2018) fournissent des outils pour raisonner sur la propriété et le partage de la mémoire, que **RefinedRust** (2024) prolonge pour la vérification fonctionnelle. Du côté de la compilation, **CompCert** inspire la manière de démontrer que les transformations du backend préservent le comportement du programme. La particularité de Rattle est de réunir ces approches dans un langage système conçu pour exprimer des contrats et les relier aux octets exécutés ([1], [5]).

**Pourquoi un nouveau langage ?** Anthropic part de l’hypothèse que les modèles de langage écriront une part croissante du code et pourront aussi aider à construire les preuves. L’objectif est que l’acceptation d’une preuve repose sur un vérificateur, pas sur la confiance accordée au modèle qui l’a proposée. Le projet cherche à rendre cette démarche applicable à des programmes système performants, avec des compilations assez rapides pour itérer. Cela ne dispense pas de relire la spécification : une preuve établit ce que dit le contrat, pas ce que son auteur voulait dire ([1], [3]).

## Du contrat au binaire

Rattle est un langage système à types dépendants dont la syntaxe et les règles d’emprunt s’inspirent de Rust. Le dialecte Rust permet de partir de certains programmes Rust sans contrats explicites pour vérifier leur sûreté mémoire ; ce n’est pas une promesse de compatibilité avec l’écosystème Rust. Pour spécifier le comportement, `requires` exprime ce que l’appelant doit établir et `ensures` ce que la fonction garantit. Ces contrats s’écrivent en AnTT, l’assistant de preuve du projet. Les obligations usuelles peuvent être résolues automatiquement ; d’autres demandent des tactiques ou des preuves manuelles. Les blocs `unsafe` entrent aussi dans le périmètre de la vérification ([1], [2]).

```mermaid
flowchart TD
  Source["Source Rattle"] --> Frontend["Front end de confiance"]
  Frontend --> Mir["MIR à sémantique formelle"]
  Mir --> Obligations["Obligations de preuve"]
  Contracts["Contrats AnTT"] --> Obligations
  Obligations --> Checker["Vérification par AnTT"]
  Mir --> Backend["Backend vérifié"]
  Backend --> Binary["Exécutable x86-64 Linux"]
  Binary --> Model["Comportement dans le modèle x86 et Linux"]
```

La preuve fonctionnelle porte sur la MIR (*Mid-level Intermediate Representation*) ; pour les programmes sans code étranger, le théorème du backend la relie au comportement des octets produits dans le modèle cible ([1]–[3]).

## Portée des garanties

| Cas | Ce que couvre la vérification | Ce qui reste à établir |
| --- | --- | --- |
| Build vérifié sans code étranger | Absence de comportement indéfini et respect du contrat de `main`, sous les hypothèses du modèle et de la base de confiance. | Le contrat exprime bien l’intention. Le front end a correctement traduit la source et le contrat : le langage de surface n’a pas de sémantique formelle définie. |
| Terminaison et ressources | La terminaison peut être prouvée sous conditions, notamment pour un `main` total sans I/O. | L’épuisement de la pile, du tas ou des threads peut toujours interrompre l’exécution. Aucune garantie de temps d’exécution, de consommation mémoire ou de canaux auxiliaires. |
| FFI, par exemple un appel C | Vérification jusqu’à la MIR, en traitant les contrats des fonctions étrangères comme des axiomes. | Il faut justifier ces contrats et faire confiance à la compilation et à l’édition de liens du binaire. Un axiome faux invalide jusqu’à la garantie de sûreté mémoire. |
| Build `--unproved` | Aucune garantie fournie par Rattle. | Ne pas assimiler ce mode à un build vérifié, même si le programme n’emploie pas `unsafe`. |

Le [modèle de menace ([3])](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/THREAT_MODEL.md) détaille la base de confiance : AnTT, le front end, le pilote du compilateur, les règles de build et le modèle x86/Linux, entre autres. La correspondance avec la machine réelle est testée, pas démontrée. Le backend a une preuve, mais l’exécutable `rattle` utilisé pour compiler n’est pas lui-même vérifié ([2], [3]).

Les auteurs signalent aussi des failles connues : le front end compile mal certains programmes sans le signaler, et ces programmes peuvent quand même passer la vérification ; AnTT a déjà accepté des énoncés faux, notamment à cause de caches périmés. De plus, un programme qui déborde immédiatement sa pile satisfait n’importe quel contrat : la preuve ne remplace pas l’exécution ([3]).

## Ce que montre `exprc`

Le petit compilateur `exprc` traduit des expressions arithmétiques sur 64 bits en exécutables ELF. Le contrat de `compile` affirme que, dans le modèle et sous les hypothèses explicites de lancement et de réussite des écritures, l’exécutable produit écrit le résultat de l’interpréteur sur la sortie standard et termine avec le statut zéro. En revanche, le pilote qui analyse l’entrée et écrit le fichier n’a pas de contrat fonctionnel : la propriété porte sur l’expression déjà analysée, pas sur tout le trajet depuis le texte saisi ([4]).

L’exemple rend visible un coût concret : les contrats ne peuvent pas appeler directement les fonctions Rattle. `exprc` réexprime donc l’évaluation en AnTT et prouve que l’interpréteur Rattle lui correspond. La duplication est vérifiée par cette preuve, mais les deux descriptions restent à écrire et à maintenir ([4]).

## Décision et premier essai

- **Garder Rust par défaut** pour un composant existant ou destiné à être déployé. Retenir Rattle pour explorer une propriété fonctionnelle précise que le typage et les tests seuls ne démontrent pas, sur un programme autonome compatible avec la cible.
- **Prévoir une machine Linux x86-64 avec AVX2.** Le bootstrap depuis les sources est annoncé à quatre à six heures sur 12 cœurs avec 32 Gio de RAM. La chaîne repose sur Bazel et ne propose pas de registre de paquets ; les objectifs de vitesse de compilation publiés ne sont pas des mesures reproduites ici ([1], [2]).
- **Essai proposé, non exécuté :** sur une chaîne déjà construite, vérifier une fonction pure de recherche du maximum dans une tranche non vide, avec un contrat exigeant que le résultat appartienne à la tranche et soit supérieur ou égal à chacun de ses éléments. Tester une tranche à un seul élément et une avec plusieurs maxima, puis remplacer le résultat par le premier élément et vérifier que la preuve échoue précisément sur la propriété de maximalité. Relever le temps de vérification et les preuves manuelles nécessaires après la correction. L’essai mérite d’être étendu si le contrat reste lisible et la boucle de vérification utilisable ; un résultat positif ne lève pas les réserves de production.

## Sources

Documentation consultée le 19 décembre 2026, à la [révision initiale `3237c14`](https://github.com/anthropics/rattle/commit/3237c1496bb7566637d2bacf51c67d8c984d4e56).

1. [Anthropic — présentation de Rattle, statut et limites](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/README.md).
2. [Rattle — fonctionnement, prérequis et bootstrap](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md).
3. [Rattle — modèle de menace et base de confiance](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/THREAT_MODEL.md).
4. [Rattle — `exprc`, exemple de compilateur vérifié](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/examples/exprc/README.md).
5. [Rattle — travaux antérieurs et emprunts par composant](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/RELATED_WORK.md).
