---
sourceId: typescript-mcp
title: SDK TypeScript de MCP
description: Comprendre comment le SDK équipe les agents IA, vérifier les chiffres npm et décider quand préférer MCP à une CLI ou à une intégration directe.
created: 2026-12-03T21:59:35Z
updated: 2026-12-04T00:15:15Z
primaryTheme: ai-tooling
secondaryThemes:
  - Agents IA
  - Model Context Protocol
sourceFingerprint: 4a78474da1f9ac7f526fdabb905ce23a724dd54906deef643eb439c290f3b4da
---

**Question :** quand est-il utile d’exposer une capacité métier à des agents IA via MCP plutôt que de leur faire appeler une CLI ou une API directement ? Le SDK TypeScript officiel facilite la création d’un serveur ou d’un client MCP. Il n’améliore pas le modèle en lui-même : il lui donne, via son application hôte, un moyen standardisé d’obtenir des données ou de déclencher une opération définie par le serveur.

## Ce que les chiffres du post montrent réellement

Les quatre chiffres cités dans le post LinkedIn sont reproductibles à l’arrondi près en additionnant les compteurs de trois paquets officiels. Les liens du tableau pointent vers l’[API publique des téléchargements npm](https://github.com/npm/registry/blob/main/docs/download-counts.md), interrogée pour chaque mois calendaire complet, bornes incluses. Le paquet historique v1 se nomme `@modelcontextprotocol/sdk` ; la [v2 stable](https://github.com/modelcontextprotocol/typescript-sdk#packages) sépare serveur et client en deux paquets.

| Mois 2026 | `sdk` (v1) | `server` (v2) | `client` (v2) | Somme | Chiffre cité |
| --- | ---: | ---: | ---: | ---: | ---: |
| Février | [71 656 771](https://api.npmjs.org/downloads/point/2026-02-01:2026-02-28/@modelcontextprotocol/sdk) | [0](https://api.npmjs.org/downloads/point/2026-02-01:2026-02-28/@modelcontextprotocol/server) | [0](https://api.npmjs.org/downloads/point/2026-02-01:2026-02-28/@modelcontextprotocol/client) | 71 656 771 | 71,7 M |
| Mars | [141 911 796](https://api.npmjs.org/downloads/point/2026-03-01:2026-03-31/@modelcontextprotocol/sdk) | [0](https://api.npmjs.org/downloads/point/2026-03-01:2026-03-31/@modelcontextprotocol/server) | [0](https://api.npmjs.org/downloads/point/2026-03-01:2026-03-31/@modelcontextprotocol/client) | 141 911 796 | 141,9 M |
| Octobre | [324 524 213](https://api.npmjs.org/downloads/point/2026-10-01:2026-10-31/@modelcontextprotocol/sdk) | [66 022 420](https://api.npmjs.org/downloads/point/2026-10-01:2026-10-31/@modelcontextprotocol/server) | [45 776 457](https://api.npmjs.org/downloads/point/2026-10-01:2026-10-31/@modelcontextprotocol/client) | 436 323 090 | 436,3 M |
| Novembre | [378 566 920](https://api.npmjs.org/downloads/point/2026-11-01:2026-11-30/@modelcontextprotocol/sdk) | [131 603 143](https://api.npmjs.org/downloads/point/2026-11-01:2026-11-30/@modelcontextprotocol/server) | [84 255 007](https://api.npmjs.org/downloads/point/2026-11-01:2026-11-30/@modelcontextprotocol/client) | 594 425 070 | 594,4 M |

**Ce qui est vérifié :** le volume npm augmente sur les quatre mois cités, y compris pour le seul paquet v1, qui passe de 71,7 à 378,6 millions entre février et novembre. Le chiffre de 594,4 millions n’est donc pas celui du seul paquet `sdk`.

**Ce que la mesure ne dit pas :** [npm compte les archives servies](https://blog.npmjs.org/post/92574016600/numeric-precision-matters-how-npm-download-counts-work.html), notamment aux CI, miroirs et robots. Un même build peut télécharger plusieurs des trois paquets, tandis qu’une réinstallation depuis le cache peut n’ajouter aucun téléchargement. C’est un signal de distribution, pas une mesure d’utilisateurs uniques, d’appels MCP en production ou d’efficacité des agents. Ces chiffres ne suffisent pas à trancher le slogan « MCP est mort ».

## Ce que le SDK permet

- **Écrire un serveur.** Avec `@modelcontextprotocol/server`, on enregistre des outils exécutables (`registerTool`), des ressources consultables par URI (par exemple une procédure d’exploitation) et des prompts réutilisables. Pour un outil, le SDK expose un schéma JSON au client, valide les arguments à l’exécution et permet de renvoyer un résultat structuré avec `outputSchema` et `structuredContent`. Le code métier reste dans le handler ou le service qu’il appelle. [Guide des outils](https://ts.sdk.modelcontextprotocol.io/v2/servers/tools) · [Primitives du protocole](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture#primitives)
- **Écrire un client.** Avec `@modelcontextprotocol/client`, une application peut se connecter à un serveur, découvrir notamment ses outils et les invoquer. Si l’agent tourne déjà dans un hôte compatible, cet hôte fournit le client : il n’y a pas à en écrire un pour chaque serveur. [Premier client](https://ts.sdk.modelcontextprotocol.io/v2/get-started/first-client) · [Intégration à VS Code, Claude Code et Cursor](https://ts.sdk.modelcontextprotocol.io/v2/get-started/real-host)
- **Choisir le transport et vérifier la compatibilité.** `stdio` convient à un processus local lancé par l’hôte ; Streamable HTTP permet un service distant partagé. La version npm du SDK ne suffit pas à déduire la révision du protocole servie : en v2, `serveStdio` et `createMcpHandler` peuvent servir à la fois les clients de 2025 et la révision `2026-07-28`, contrairement aux anciens points d’entrée de transport. Tester l’hôte et le transport ciblés avant de déployer. [Versions du protocole](https://ts.sdk.modelcontextprotocol.io/v2/protocol-versions) · [Guide de migration](https://ts.sdk.modelcontextprotocol.io/v2/migration/upgrade-to-v2)

```mermaid
sequenceDiagram
    participant H as Hôte et client MCP
    participant M as Modèle
    participant S as Serveur MCP TypeScript
    H->>S: tools/list
    S-->>H: Outils et schémas JSON
    H->>M: Question et outils disponibles
    M-->>H: Demande d’appel avec arguments
    H->>S: tools/call après approbation si requise
    S->>S: Validation puis exécution du handler
    S-->>H: Résultat de l’outil
    H->>M: Résultat à exploiter
```

*Flux documenté par le [guide d’intégration du SDK](https://ts.sdk.modelcontextprotocol.io/v2/get-started/real-host) : le modèle propose l’appel, l’hôte l’envoie et le serveur exécute le code métier.*

## En quoi cela aide un agent

| Besoin | Exemple | Gain attendu, non mesuré |
| --- | --- | --- |
| Obtenir un fait à jour | Pour « La release 1.4 est-elle prête ? », un outil reçoit la version et retourne l’état de la CI, les contrôles bloquants et leurs liens. | Moins de recherche manuelle et réponse vérifiable à partir des sources, si le service retourne des données fraîches. |
| Appliquer les mêmes règles partout | Un outil de consultation renvoie uniquement les contrôles du dépôt auquel l’utilisateur a accès, quel que soit l’hôte. | Une seule implémentation du filtrage et du format de retour, plutôt que des recettes différentes dans chaque hôte. |
| Réutiliser une intégration | Le même serveur est configuré dans deux hôtes utilisés par l’équipe. | Un seul contrat d’outil à maintenir ; la configuration, les approbations et la façon de présenter le résultat restent propres à chaque hôte. |

**Face à une CLI ou une API directe.** Une CLI à sortie JSON reste souvent le chemin le plus simple pour un seul agent qui dispose déjà d’un shell et d’une commande fiable. Un appel de fonction direct suffit si l’on contrôle une seule application hôte. MCP devient intéressant lorsque plusieurs hôtes doivent découvrir et invoquer les mêmes opérations, ou si l’on veut exposer une interface métier ciblée plutôt qu’un accès générique. Il ne remplace ni l’API métier derrière le serveur, ni le LSP pour la navigation dans le code : pour obtenir définitions et références TypeScript, utiliser le LSP natif de l’hôte quand il existe. Un pont MCP vers un LSP serait un serveur distinct, pas une capacité du SDK.

**Limites.** La validation du schéma vérifie la forme des arguments, pas le droit de consulter un dépôt ni la pertinence de l’appel. Appliquer le moindre privilège côté serveur, garder les jetons hors du contexte du modèle et traiter les descriptions ou commentaires récupérés comme des données non fiables, pas comme des instructions. Pour les écritures, contrôler l’autorisation côté serveur et prévoir une approbation explicite. Le protocole ne garantit ni que l’hôte expose toutes les primitives, ni que le modèle choisisse le bon outil. Un catalogue trop large ou des réponses trop longues peuvent aussi coûter du contexte ; le gain est à mesurer. [Périmètre du protocole](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture#scope) · [Bonnes pratiques de sécurité](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices)

## Décision proposée : essayer un outil en lecture seule

Prendre une requête récurrente, par exemple l’état d’une release, et exposer **la même logique** via un outil MCP TypeScript v2 en `stdio` et via une CLI JSON. Préparer trois cas avec des réponses de référence : contrôles au vert, contrôle bloquant, dépôt hors périmètre. Comparer CLI et MCP dans le même hôte à modèle et consigne identiques, puis vérifier que le serveur fonctionne dans un second hôte sans réécrire le handler. Relever l’exactitude des réponses et des liens, le nombre d’appels, la latence et, si l’hôte l’expose, le coût en tokens. Le cas hors périmètre ne doit retourner aucune donnée du dépôt.

Adopter MCP si le même serveur est utile dans les deux hôtes et maintient au moins la qualité de la CLI sans coût opérationnel disproportionné. Sinon, garder la CLI. Ce pilote est proposé, pas exécuté : les chiffres npm ont été vérifiés et les capacités du SDK proviennent de sa documentation officielle.

## Sources

- [API npm des compteurs de téléchargement](https://github.com/npm/registry/blob/main/docs/download-counts.md) et [méthode de comptage npm](https://blog.npmjs.org/post/92574016600/numeric-precision-matters-how-npm-download-counts-work.html).
- Requêtes de téléchargement npm :
  - Février : [`sdk`](https://api.npmjs.org/downloads/point/2026-02-01:2026-02-28/@modelcontextprotocol/sdk) · [`server`](https://api.npmjs.org/downloads/point/2026-02-01:2026-02-28/@modelcontextprotocol/server) · [`client`](https://api.npmjs.org/downloads/point/2026-02-01:2026-02-28/@modelcontextprotocol/client).
  - Mars : [`sdk`](https://api.npmjs.org/downloads/point/2026-03-01:2026-03-31/@modelcontextprotocol/sdk) · [`server`](https://api.npmjs.org/downloads/point/2026-03-01:2026-03-31/@modelcontextprotocol/server) · [`client`](https://api.npmjs.org/downloads/point/2026-03-01:2026-03-31/@modelcontextprotocol/client).
  - Octobre : [`sdk`](https://api.npmjs.org/downloads/point/2026-10-01:2026-10-31/@modelcontextprotocol/sdk) · [`server`](https://api.npmjs.org/downloads/point/2026-10-01:2026-10-31/@modelcontextprotocol/server) · [`client`](https://api.npmjs.org/downloads/point/2026-10-01:2026-10-31/@modelcontextprotocol/client).
  - Novembre : [`sdk`](https://api.npmjs.org/downloads/point/2026-11-01:2026-11-30/@modelcontextprotocol/sdk) · [`server`](https://api.npmjs.org/downloads/point/2026-11-01:2026-11-30/@modelcontextprotocol/server) · [`client`](https://api.npmjs.org/downloads/point/2026-11-01:2026-11-30/@modelcontextprotocol/client).
- SDK TypeScript : [paquets](https://github.com/modelcontextprotocol/typescript-sdk#packages), [outils côté serveur](https://ts.sdk.modelcontextprotocol.io/v2/servers/tools), [premier client](https://ts.sdk.modelcontextprotocol.io/v2/get-started/first-client), [intégration à un hôte](https://ts.sdk.modelcontextprotocol.io/v2/get-started/real-host), [versions du protocole](https://ts.sdk.modelcontextprotocol.io/v2/protocol-versions) et [migration v2](https://ts.sdk.modelcontextprotocol.io/v2/migration/upgrade-to-v2).
- Protocole MCP : [primitives](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture#primitives), [périmètre](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture#scope) et [bonnes pratiques de sécurité](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices).

