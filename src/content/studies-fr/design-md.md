---
sourceId: design-md
title: DESIGN.md
description: Comprendre le format DESIGN.md, son statut de standard, son intégration aux agents de code et la maintenance d’un fichier versionné ; comparer les catalogues réutilisables.
created: 2026-12-05T04:32:06Z
updated: 2026-12-05T04:33:02Z
primaryTheme: ai-tooling
secondaryThemes:
  - Systèmes de design
  - Génération d’interfaces
sourceFingerprint: 97821c94d0aea1b7fe60f223cf98c3573df79ce96719f9721a1234b94f2c91a3
---

**Question :** comment transmettre les règles d’un système de design aux humains, aux agents de code et aux outils de génération sans créer une deuxième source de vérité ? L’adoption vaut le coup si le document réduit les écarts entre écrans et le temps de revue. Un fichier qui répète les composants sans expliquer quand les utiliser ajoute surtout un coût de maintenance.

## Qu’est-ce que c’est ?

`DESIGN.md` est un fichier texte qui associe des **tokens de design en YAML** et des **règles d’usage en prose Markdown**. Un token donne un nom et une valeur à une décision réutilisable : `colors.primary` peut valoir `#1D4ED8`. La prose explique, par exemple, que cette couleur est réservée à l’action principale et ne doit pas servir à signaler une erreur. Dans le document, [les valeurs des tokens font foi et la prose explique leur emploi][spec].

Ce n’est ni une bibliothèque de composants, ni un export exhaustif de Figma, ni une feuille de style chargée par le navigateur. Un bouton accessible exige toujours une implémentation correcte, ses états et un comportement clavier testé. `AGENTS.md` est complémentaire : il peut indiquer à l’agent *quand* lire `DESIGN.md` et *quelles vérifications lancer* ; `DESIGN.md` décrit *comment l’interface doit se présenter et réagir*.

## Origine de `DESIGN.md`

En mars 2026, Google Labs [présente `DESIGN.md` dans Stitch][stitch-product], son outil de prototypage d’interfaces par IA. Stitch génère des maquettes d’écrans web ou mobiles à partir d’une description ou d’images de référence. Le fichier répond à un besoin précis : importer et exporter les règles visuelles d’un projet pour ne pas avoir à les redéfinir dans le suivant.

En avril 2026, Google Labs [publie le brouillon de la spécification][stitch] pour que d’autres outils puissent lire et produire le même format. Stitch est donc à l’origine du format, mais n’est pas nécessaire pour écrire ou utiliser le fichier.

## Est-ce un standard ?

- **Une spécification ouverte, oui.** La [spécification consultée][spec] est à l’état **`alpha`** et le dépôt, avec son outillage, est publié sous [Apache-2.0][google-license]. Le schéma peut évoluer : une fiche valide pour une version donnée n’est pas garantie valide pour toutes les suivantes.
- **Un standard formel ou universel, non.** C’est un format publié par Google Labs, avec des usages documentés au-delà de Stitch, par exemple la [fiche officielle d’Ant Design][ant]. Cela ne constitue ni une norme W3C/ISO, ni une garantie de découverte automatique, de conformité des parseurs ou de rendu identique entre agents.
- **DTCG est distinct.** Le [Design Tokens Format Module 2025.10][dtcg] décrit un format JSON d’échange de tokens qui inspire le schéma `DESIGN.md`. Sa version 2025.10 se déclare stable, mais le document précise qu’il ne s’agit pas d’une norme W3C. Exporter le YAML en DTCG ne transmet pas les règles en prose, ni les composants exécutables.

## Ce que définit la spécification

Le [schéma Google Labs][spec] permet le YAML en tête, entre deux lignes `---`, ou dans des blocs `yaml` intégrés au Markdown. Les deux modes peuvent cohabiter, mais **une clé de premier niveau ne peut être définie qu’une fois** : pas de `colors` en tête et de nouveau `colors` sous `## Colors`. Pour un premier fichier, mettre tout le YAML en tête simplifie la lecture et les diffs.

| Élément | Rôle et piège à éviter |
| --- | --- |
| `version`, `name`, `description`, `omitted` | Métadonnées ; `version: alpha` désigne le format, pas la révision du design du produit. `omitted` permet de motiver des omissions intentionnelles plutôt que d’inventer des tokens. |
| `colors`, `typography`, `rounded`, `spacing`, `motion` | Valeurs nommées : couleurs CSS, échelles et durées. Écrire `"#1D4ED8"` entre guillemets en YAML ; une dimension se note par exemple `16px`, une durée `150ms`. |
| `components` | Propriétés de composants et variantes, avec des références YAML comme `"{colors.primary}"`. Cela décrit des valeurs, pas une implémentation. |
| Sections Markdown de niveau `##` | Ordre canonique : `Overview` → `Colors` → `Typography` → `Layout` → `Elevation & Depth` → `Shapes` → `Motion & Micro-interaction` → `Voice & Content Strategy` → `Components` → `Do's and Don'ts`. On peut omettre les sections non pertinentes ; garder les titres canoniques en anglais même si la prose est en français. |
| Références externes | La spécification consultée définit les références en code inline, par exemple `@components/button.html#button-primary`. Les chemins sont résolus depuis le dossier de `DESIGN.md`, sans sortir de ce dossier. Le support de résolution dépend du consommateur ; ne pas supposer que la CLI publiée implémente déjà toutes les règles de `main`. |

Les groupes `light` et `dark` dans `colors` ou `sm` et `lg` dans `typography` organisent les tokens ; ils n’activent ni le mode sombre ni des media queries. Le projet doit définir les thèmes et leurs seuils dans le code ou les préciser dans la prose. Deux titres de section identiques, deux clés YAML de premier niveau identiques ou des chemins de tokens qui se heurtent après aplatissement créent des ambiguïtés que la spécification rejette.

## Comment les outils l’utilisent

[Stitch][stitch] documente l’import et l’export des règles de design entre projets. Pour un agent de code générique, le chemin fiable est de **demander explicitement la lecture du fichier** : « Lis `DESIGN.md`, inspecte les tokens et composants existants, puis implémente cet écran sans ajouter de variantes non justifiées. » Quand l’hôte charge des instructions de projet, on peut y inscrire cette consigne ; [Codex documente la découverte de `AGENTS.md`][codex], ce qui ne prouve pas une découverte automatique de `DESIGN.md`.

```mermaid
flowchart LR
    Document["DESIGN.md"] -->|prose et tokens| Agent["Agent de code"]
    Document -->|tokens structurés| CLI["CLI Google Labs"]
    CLI --> Report["Rapport de lint"]
    CLI --> Export["Export de tokens"]
    System["Composants et thème existants"] --> Agent
    Agent --> UI["Interface à vérifier"]
```

*Deux usages complémentaires : l’agent interprète le document pour produire du code ; la CLI vérifie ou convertit les données sans rendre l’interface.*

Un même fichier peut donc être lisible par un agent mais incomplet pour un exporteur. Inversement, un fichier bien formé ne force pas l’agent à respecter ses règles. Pour tester une intégration, demander d’abord à l’agent de citer l’action primaire, le composant à réutiliser et un interdit du document, puis vérifier que le diff et l’écran obtenu suivent bien ces décisions.

## Construire un fichier utile

1. **Délimiter le périmètre.** Décrire le produit, ses écrans prioritaires et les décisions qui doivent rester cohérentes. Sur un existant, inventorier le thème et les composants livrés ; ne pas transformer une capture d’écran en spécification de toutes les interfaces du produit.
2. **Nommer les décisions.** Commencer par les rôles couleur, les niveaux de texte, les espacements et les composants récurrents. Préférer un rôle stable comme `primary` à un nom comme `blue-600` lorsqu’on parle d’usage. Distinguer action, état et surface ; préciser les états utiles à l’écran (focus, erreur, désactivé, chargement, vide).
3. **Donner des règles vérifiables.** Écrire « une action primaire par formulaire », « utiliser le composant d’erreur existant » ou « afficher le libellé et l’erreur en texte ». Ajouter les cas mobiles, le mode sombre et la réduction des animations s’ils sont pris en charge. La prose doit expliquer les arbitrages, pas recopier le YAML.
4. **Rattacher la fiche au code.** Garder les références vers les composants effectivement maintenus. Si une exception est nécessaire, en préciser le périmètre plutôt que d’introduire silencieusement une nouvelle valeur globale.

### Exemple à copier dans `DESIGN.md`

```markdown
---
version: alpha
name: Workshop Console
colors:
  primary: "#1D4ED8"
  on-primary: "#FFFFFF"
typography:
  body-md:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: 6px
spacing:
  md: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
---

## Overview

A calm admin console for editing and reviewing records.

## Colors

Reserve the primary color for the single action that completes the current task.

## Typography

Use the body style for form fields, labels, and button text.

## Layout

Use the spacing scale to separate form groups. Stack fields on narrow screens.

## Shapes

Use the shared radius on controls. Do not mix pill and rectangular buttons.

## Components

Use the primary button for Save changes. Keep focus visible and explain errors in text.

## Do's and Don'ts

- Do use explicit action labels.
- Don't rely on color alone to communicate an error.
```

La [CLI de Google Labs][cli] propose `lint`, `diff`, `export` et `spec`. Voici des commandes avec une version épinglée ; `0.4.0` est la [version npm examinée][npm]. L’alias `designmd` évite l’ambiguïté d’un binaire nommé `design.md`.

Se référer à la spécification de la version utilisée pour les contrôles : par exemple, à la révision de `main` consultée, `motion` est documenté comme valeur de `omitted`, mais le linter `0.4.0` signale encore cette omission comme inconnue.

```sh
npx --yes --package=@google/design.md@0.4.0 designmd lint DESIGN.md
npx --yes --package=@google/design.md@0.4.0 designmd spec --rules
npx --yes --package=@google/design.md@0.4.0 designmd diff DESIGN.before.md DESIGN.md
npx --yes --package=@google/design.md@0.4.0 designmd export --format dtcg DESIGN.md > tokens.json
```

`diff` compare deux fichiers, dont une copie de la version de référence (`DESIGN.before.md` ici). `export` peut aussi produire un `theme.extend` pour Tailwind v3 (`json-tailwind`) ou un bloc `@theme` pour Tailwind v4 (`css-tailwind`). L’export peut réussir malgré des constats du lint : ne pas l’utiliser comme test de conformité.

## Maintenir le fichier sans divergence

| Situation | Source de vérité et règle de mise à jour |
| --- | --- |
| Le projet a déjà un thème ou des tokens maintenus | Garder les valeurs de référence dans le système de design. Faire référencer les composants et, si un export interne existe, générer la partie YAML depuis la même source. Ne pas modifier séparément deux palettes. |
| Le projet démarre avec `DESIGN.md` | Si le YAML devient la référence, dériver les fichiers de thème de ce YAML. Ne versionner les exports que s’ils sont consommés ; dans ce cas, vérifier qu’ils sont synchronisés. Garder la prose éditable et les composants sous test. |
| Un token, un état ou un composant change | Mettre à jour la valeur et la règle dans la même PR. Relire le diff de tokens, le changement de sens et les écrans affectés. Pour un renommage, migrer les références avant de supprimer l’ancien nom. |

Épingler la CLI en CI et relire son `spec --rules` lors des mises à jour. Traiter les erreurs de lint comme bloquantes ; décider explicitement quels avertissements doivent l’être aussi, car un code de sortie nul ne signifie pas zéro avertissement. Tester le rendu sur les tailles et thèmes pris en charge, ainsi que le focus, le clavier et les erreurs. Les contrastes contrôlés sur des paires de tokens ne suffisent pas à déclarer une interface conforme aux [WCAG 2.2][wcag].

**Essai d’adoption :** réaliser une liste et son formulaire d’édition, une fois sans fiche et une fois avec, à modèle, consigne et code initial identiques. Compter les valeurs hors thème et les composants redondants, et mesurer le temps de correction. Garder le fichier si au moins un de ces indicateurs s’améliore sans régression de navigation clavier, de contraste ni de comportement mobile ; refaire la comparaison en cas de résultat ambigu.

## Catalogues et collections de DESIGN.md

Un catalogue sert de point de départ, pas de preuve de conformité ni de licence pour les marques, polices, illustrations ou captures qu’il mentionne. Avant de republier une fiche, vérifier sa provenance, la licence du fichier précis et celles des éventuels assets. « Officiel », « gratuit » et « librement redistribuable » ne sont pas synonymes.

| Catalogue | Ce qu’on y trouve | Réutilisation |
| --- | --- | --- |
| [Design.md Library][library] | 14 fiches originales lors de la consultation, dont [Meridian Dashboard][meridian] et des exemples de boutique ou de page éditoriale ; aperçus inclus dans les fiches inspectées. | **Premier choix pour un catalogue ouvert** : [MIT][library-license], y compris les contributions selon le [guide][library-contrib], qui exige l’originalité et la confirmation des droits. Pas un catalogue d’identités de marques. |
| [Exemples Google Labs][examples] | Trois exemples génériques du dépôt de référence. [Paws & Paths][paws] inclut les tokens DTCG et une configuration Tailwind v3. | Dépôt sous [Apache-2.0][google-license]. Utile pour apprendre le format et adapter un exemple, pas pour parcourir un grand catalogue. |
| [Official DESIGN.md][official] | Index de fiches publiées par les équipes elles-mêmes, par exemple [Ant Design][ant]. | Bon point de départ pour retrouver la source officielle ; la licence de l’index ne couvre pas automatiquement les fiches qu’il référence. |
| [Free Design.md Catalog][free] | 77 fiches de styles de marques et une CLI lors de la consultation. | [MIT à la racine][free-license] ; le [générateur et le catalogue éditable restent privés][free-contrib]. Provenance à vérifier au cas par cas. |
| [Awesome DESIGN.md][awesome] | Catalogue d’analyses tierces de sites connus, mêlant fiches en dépôt et liens getdesign.md. Une [révision historique][archive] conserve certains anciens aperçus en local. | Le dépôt affiche MIT, mais certaines fiches, comme [GitHub][github], renvoient à une [licence getdesign.md][getdesign-license] qui interdit notamment la redistribution. Ne pas assimiler licence du dépôt et licence de la fiche. |

## Sources

Sources consultées le 5 décembre 2026.

- Google Labs : [présentation de Stitch][stitch-product], [publication de la spécification `DESIGN.md`][stitch], [spécification au commit `db977b3`][spec], [licence Apache-2.0][google-license], [documentation de la CLI à la révision publiée][cli] et [métadonnées npm de la version 0.4.0][npm].
- Design Tokens Community Group : [Design Tokens Format Module 2025.10][dtcg]. OpenAI : [découverte de `AGENTS.md` dans Codex][codex]. W3C : [WCAG 2.2][wcag].
- Design.md Library : [catalogue][library], [licence MIT][library-license], [guide de contribution][library-contrib], [Meridian Dashboard][meridian].
- Google Labs : [collection d’exemples][examples] et [Paws & Paths][paws]. VoltAgent : [index des fiches officielles][official]. Ant Group : [fiche Ant Design][ant].
- Free Design.md : [catalogue][free], [licence MIT][free-license] et [processus de contribution][free-contrib].
- VoltAgent : [Awesome DESIGN.md][awesome], [révision historique du catalogue][archive], [fiche GitHub][github]. Getdesign.md : [licence des fiches][getdesign-license].

[stitch-product]: https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/
[stitch]: https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/
[spec]: https://github.com/google-labs-code/design.md/blob/db977b3c1d1f309269f43d5d17ae828d54bd6ae3/docs/spec.md
[google-license]: https://github.com/google-labs-code/design.md/blob/main/LICENSE
[cli]: https://github.com/google-labs-code/design.md/blob/9bf8eae67128b6cc55ad9bf86665767deb4c11cd/README.md#cli-reference
[npm]: https://registry.npmjs.org/@google%2fdesign.md/0.4.0
[dtcg]: https://www.designtokens.org/TR/2025.10/format/
[codex]: https://developers.openai.com/codex/guides/agents-md
[wcag]: https://www.w3.org/TR/WCAG22/
[library]: https://github.com/albemala/design-md-library/tree/main/design-md
[library-license]: https://github.com/albemala/design-md-library/blob/main/LICENSE
[library-contrib]: https://github.com/albemala/design-md-library/blob/main/CONTRIBUTING.md
[meridian]: https://github.com/albemala/design-md-library/tree/main/design-md/saas-dashboard
[examples]: https://github.com/google-labs-code/design.md/tree/main/examples
[paws]: https://github.com/google-labs-code/design.md/tree/main/examples/paws-and-paths
[official]: https://github.com/VoltAgent/official-design-md
[ant]: https://ant.design/design.md
[free]: https://github.com/zuchka/free-design-md-catalog
[free-license]: https://github.com/zuchka/free-design-md-catalog/blob/main/LICENSE
[free-contrib]: https://github.com/zuchka/free-design-md-catalog/blob/main/CONTRIBUTING.md
[awesome]: https://github.com/VoltAgent/awesome-design-md/blob/dd50aa80080529ed23ef8e5a908e3fbd298ce625/README.md
[archive]: https://github.com/VoltAgent/awesome-design-md/tree/ef729b271802ce7ed50f9e0928137b18942cde80/design-md
[github]: https://github.com/VoltAgent/awesome-design-md/blob/dd50aa80080529ed23ef8e5a908e3fbd298ce625/design-md/github/DESIGN.md
[getdesign-license]: https://getdesign.md/license

