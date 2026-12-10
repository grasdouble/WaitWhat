---
sourceId: bend
title: Bend
description: Langage fonctionnel de programmation parallèle avec types dépendants et preuves formelles.
created: 2026-11-09T11:04:05Z
updated: 2026-12-04T00:15:15Z
primaryTheme: testing-and-verification
secondaryThemes:
  - Preuves formelles
  - Types dépendants
  - Programmation parallèle
sourceFingerprint: 715eed78f31a1390e859d3d8d4f69fa9cddc28013ceb921c8fc3890baf65ff71
---

Étude indépendante de [Bend](https://github.com/HigherOrderCO/Bend), langage de programmation développé par HigherOrderCO.

## Périmètre

Cette étude porte sur le langage et son écosystème actuel, en particulier Bend 2. Elle ne présume d’aucun projet d’adoption ni d’aucune intégration avec un autre dépôt. Bend 1 et HVM sont des technologies distinctes : les programmes Bend 1 ne sont pas compatibles avec Bend 2, selon le README du projet.

## Description initiale

Le dépôt présente Bend comme un langage de haut niveau destiné au calcul massivement parallèle. Il utilise un style fonctionnel et affine, et permet de décrire le parallélisme par décomposition récursive de tâches plutôt que par la gestion explicite de threads et de verrous. La documentation annonce des cibles C, Metal, CUDA et JavaScript ; les performances et la couverture effective de chaque cible restent à évaluer indépendamment.

Le dépôt décrit aussi un système de types dépendants et de « lois » (`law`) accompagnées de preuves, vérifiées par le compilateur. Ces capacités ne signifient pas que tous les composants sont formellement vérifiés : le README avertit notamment que le vérificateur courant peut contenir des bogues, que le noyau de preuve `--verdict` est vérifié mais que l’analyse et la traduction qui l’alimentent ne le sont pas entièrement, et que les backends peuvent diverger.

## Axes d’étude

- Installation, compilation et expérience de développement sur macOS et Linux.
- Modèle affine, types dépendants, syntaxe, documentation et courbe d’apprentissage.
- Parallélisme CPU/GPU, équilibre du travail, performances et reproductibilité des benchmarks.
- Portabilité et maturité des backends C, Metal, CUDA et JavaScript.
- Portée réelle des preuves, confiance dans la chaîne de vérification et limites des lois.
- Bibliothèque standard, effets, interopérabilité, outils d’édition et maintenance.
- Adéquation à des cas d’usage concrets par rapport à des langages plus établis.
## Contextes d’utilisation et lien avec l’IA

Bend est d’abord un langage de programmation : il sert à écrire des programmes, notamment des calculs parallèles adaptés au CPU ou au GPU. Ce n’est ni un modèle d’IA ni, à lui seul, un framework d’agents. Le guide décrit aussi des effets d’E/S, de fichiers et de réseau ; la pertinence pratique de ces usages dépend de la maturité des bibliothèques et des cibles.

Le lien avec l’IA est explicite dans le positionnement du projet : les lois (`law`) et leurs preuves sont proposées comme moyen de formaliser des invariants qu’un agent de programmation pourrait respecter et faire vérifier. C’est une aide potentielle au développement assisté par IA, pas une garantie générale qu’un programme ou un agent est sans bogues. La confiance dépend notamment du vérificateur, de la traduction vers le noyau de preuve et des backends ; les limites documentées plus haut s’appliquent.

En pratique, Bend paraît surtout pertinent à explorer pour des tâches où le parallélisme ou la vérification de propriétés sont centraux, et où les limites d’un langage jeune sont acceptables. Pour du développement applicatif général ou pour construire/orchestrer des agents IA, le dépôt consulté ne suffit pas à établir que Bend est un choix approprié.

Cette distinction s’appuie sur le [guide officiel](https://github.com/bendlang/bend/blob/main/guide/GUIDE.md), consulté le 9 novembre 2026. Les usages décrits sont le positionnement du projet, pas une validation indépendante de ses performances ou garanties.

## Première position

Bend est intéressant à examiner pour le parallélisme exprimé au niveau du langage et l’intégration de preuves de propriétés. Le projet se décrit toutefois comme jeune et énumère des limites importantes : bibliothèque standard réduite, absence de plusieurs fonctionnalités courantes, vérificateur et compilateur à auditer, compilation native parfois lente, et outils de débogage limités. Les annonces de performances et de sûreté doivent être traitées comme des affirmations du projet tant qu’elles n’ont pas été reproduites et que la chaîne de confiance n’a pas été examinée.

Aucune installation, compilation, exécution de programme ni reproduction de benchmark n’a été effectuée pour cette note initiale.

## Exemple de loi

Le README officiel illustre une loi arithmétique disant que l’ajout de zéro ne change pas un naturel, ainsi qu’une preuve par cas et induction :

```python
import Base

law add_zero:
  for x: Nat
  {Nat.add(x, 0n) == x : Nat}

def add_zero(x):
  match x:
    case 0n:
      {==}
    case 1n+xp:
      %add_zero(xp) : {1n+Nat.add(xp, 0n) == 1n+_ : Nat}
      {==}
```

La déclaration `law` énonce une propriété universelle (`for x: Nat`). La fonction de même nom fournit la preuve : cas de base pour zéro, puis cas inductif qui réutilise la preuve pour `xp` et réécrit l’expression. Le symbole `_` désigne ici la partie à compléter par la réécriture selon la syntaxe illustrée par le projet. Cet exemple est repris de la documentation ; il n’a pas été compilé dans le cadre de cette étude.

## Exemple de workflow avec un agent IA

Le README officiel illustre un jeu où la loi exige qu’aucune séquence de mouvements ne mène à la victoire :

```python
law you_cant_win:
  for moves: List<Game.Move>
  board = Game.replay(Game.start(), moves)
  {Game.is_won(board) == False{} : Bool}
```

Scénario décrit par le projet : un agent reçoit la demande de faire boucler le plateau sur ses bords. Il modifie le jeu et fournit une preuve pour `you_cant_win`. Si sa modification permet réellement de gagner, la preuve de cette loi ne passe pas et la vérification bloque cette version. C’est le mécanisme revendiqué ; le scénario et l’exemple n’ont pas été exécutés indépendamment dans cette étude.

La loi ne prouve que la propriété écrite : elle ne garantit ni que la règle représente correctement l’intention du produit, ni que le programme est exempt de tout autre défaut. Une loi mal spécifiée peut être prouvée sans protéger le comportement attendu.

## Exemple d’application à un projet React

Exemple de périmètre réaliste à prototyper : un panier d’achat React avec une règle métier « le total facturé ne dépasse jamais le sous-total ». L’agent peut modifier l’interface et la logique de remise ; une loi Bend pourrait formaliser cette propriété sur un modèle pur du panier et une fonction de calcul, puis son fichier de preuve serait vérifié en CI. Les tests React continueraient à vérifier l’interface et les interactions.

Ce n’est pas une intégration prête à l’emploi démontrée : il faudrait écrire le modèle et le calcul en Bend, puis établir comment les relier au code TypeScript et à la CI. La loi ne prouverait pas automatiquement l’implémentation React/TypeScript elle-même. Cette possibilité d’architecture reste une hypothèse à prototyper ; les sources consultées ne documentent pas une intégration React clé en main.

## Notes d’étude

Ajouter ici les constats datés au fil de la collecte. Distinguer les comportements observés des affirmations du projet et des hypothèses.

## Sources

- [Dépôt officiel HigherOrderCO/Bend](https://github.com/HigherOrderCO/Bend) — README consulté le 9 novembre 2026.
- [Guide officiel Bend](https://github.com/bendlang/bend/blob/main/guide/GUIDE.md) — parallélisme, preuves et positionnement vis-à-vis des IA, consulté le 9 novembre 2026.
- [Documentation de syntaxe](https://github.com/HigherOrderCO/bend/blob/main/docs/syntax.md).
- [Dépôt HVM2](https://github.com/HigherOrderCO/HVM2) — contexte du runtime, à examiner séparément.

