---
sourceId: agent-to-agent
title: "Agent2Agent (A2A) : déléguer des tâches entre agents"
description: Comprendre le protocole Agent2Agent, le cycle d’une tâche distante et les critères pour le préférer à MCP, à une API métier ou à un orchestrateur local.
created: 2026-12-14T15:19:52Z
updated: 2026-12-14T15:19:52Z
primaryTheme: ai-orchestration
secondaryThemes:
  - Interopérabilité des agents
  - Protocoles
sourceFingerprint: 65af7ed730adf11657315a8bca794ebae62bce85551398fef86451b0062cf1ed
---

**Question :** quand vaut-il mieux déléguer un résultat à un agent distant que lui exposer des outils ou écrire une intégration propre à son API ?

**Conclusion :** A2A vaut un essai quand plusieurs agents, déployés et maintenus indépendamment, doivent se confier des tâches que l’appelant doit pouvoir suivre. Il standardise le contrat de délégation, pas la manière dont les agents raisonnent ni la manière dont le workflow global décide quoi faire. Un seul workflow sous le contrôle d’une équipe, ou une seule opération métier bien définie, ne justifie généralement pas une couche A2A.

Étude documentaire fondée sur la [spécification au tag v1.0.1][spec], qui utilise la version `1.0` sur le réseau. Les noms d’opération ci-dessous sont ceux de la version 1.0 ; les exemples 0.3 emploient notamment `message/send` à la place de `SendMessage` en JSON-RPC. A2A est un standard ouvert porté par l’[Agentic AI Foundation][aaif]. Aucun essai d’interopérabilité n’a été exécuté pour cette étude.

## Quel problème A2A résout-il ?

Sans contrat commun, le client doit apprendre l’API de chaque agent : où le joindre, quels travaux lui confier, comment suivre une exécution qui dure plusieurs minutes, comment fournir un renseignement manquant et où récupérer le résultat. Un appel de modèle ne règle pas ces questions. A2A standardise ces échanges à la frontière entre deux systèmes ; le serveur garde ses prompts, sa mémoire, ses outils et sa logique d’exécution privés. Ce découplage peut faire réutiliser le même client pour plusieurs agents, sans garantir qu’ils produisent des résultats interchangeables.

| Problème d’intégration | Ce qu’A2A apporte | Ce qui reste à décider |
| --- | --- | --- |
| Identifier les capacités d’un agent et savoir comment l’appeler | Une `Agent Card` qui décrit les capacités, les `Skills`, les interfaces réseau et les exigences d’authentification | Où trouver la carte, si l’agent est digne de confiance et si ses capacités conviennent au métier |
| Suivre un travail qui dépasse la durée d’un appel | Une `Task` identifiée, des états et des mécanismes pour lire ou recevoir les mises à jour | Délais, rétention, persistance après redémarrage, limites de reprise, déduplication et coût |
| Demander une précision, puis reprendre la même tâche | Un état `input-required` et une réponse rattachée à la tâche | Qui doit répondre, comment vérifier son autorité et que faire sans réponse |
| Récupérer un résultat exploitable | Des `Artifacts` pouvant contenir du texte, des fichiers ou des données structurées | Schéma métier, provenance, contrôles qualité, droits d’accès et durée de disponibilité |

## Comment ça marche ?

**Découvrir.** Le client est une application ou un agent ; le serveur A2A expose un agent distant. Le client obtient sa [carte][discovery] par configuration, via un catalogue de confiance ou sur un domaine connu à `/.well-known/agent-card.json`. La carte décrit notamment les capacités de suivi et les types de contenu acceptés. A2A ne normalise pas l’API d’un registre global et une `Skill` annoncée n’est ni une preuve de qualité ni une autorisation. Les deux parties doivent avoir une version et une liaison compatibles : la [spécification][spec] définit notamment JSON-RPC 2.0, gRPC et HTTP+JSON/REST. Vérifier la liaison réellement exposée ; la présence d’un SDK ne suffit pas.

**Déléguer.** Le client envoie un `Message`, composé de `Parts` (par exemple texte, référence de fichier ou données structurées). Le serveur peut répondre directement par un `Message` ou créer une `Task`. Le `taskId`, attribué par le serveur, désigne une exécution précise ; le `contextId` regroupe des échanges et éventuellement plusieurs tâches chez ce serveur. Ce n’est ni un identifiant d’autorisation ni une mémoire partagée entre agents. Une tâche peut livrer un ou plusieurs `Artifacts`, eux-mêmes composés de `Parts`.

```mermaid
sequenceDiagram
    participant C as Agent client
    participant S as Agent documentaire
    C->>S: Lire la Agent Card sur le domaine connu
    S-->>C: Skill d’analyse documentaire et interface A2A
    C->>S: SendMessage avec le dossier à analyser
    S-->>C: Task avec taskId et contextId
    C->>S: GetTask avec taskId
    S-->>C: Task input-required avec demande de précision
    C->>S: SendMessage avec taskId, contextId et précision
    S-->>C: Task mise à jour
    C->>S: GetTask avec taskId
    S-->>C: Task completed avec Artifact de synthèse
```

*Scénario illustratif non exécuté : un agent de support délègue une synthèse et répond à une demande de précision sans créer une nouvelle tâche.*

**Suivre.** Choisir le mode de suivi selon le besoin : `GetTask` pour interroger périodiquement l’état ; `SendStreamingMessage` ou `SubscribeToTask` si le serveur annonce `streaming` et que le client veut une progression en direct ; un webhook si le serveur annonce `pushNotifications` et que le client dispose d’un point de réception. Le [guide asynchrone][async] détaille ces modes. Une coupure de flux n’annule pas le travail : relire l’état par `GetTask`, puis se réabonner si la tâche est encore active et si nécessaire. `CancelTask` demande l’annulation sans la garantir ni annuler rétroactivement les effets déjà produits. `input-required` et `auth-required` ne sont pas des états terminaux ; après `completed`, `failed`, `canceled` ou `rejected`, une demande de correction doit lancer une nouvelle interaction, éventuellement dans le même `contextId` ([cycle de vie][lifecycle]).

## Quand l’utiliser ?

| Situation | Choix de départ | Pourquoi |
| --- | --- | --- |
| Un assistant de support délègue l’analyse d’un dossier à un agent d’une autre équipe, avec suivi et résultat à récupérer | **A2A** | Les déploiements sont indépendants et le client délègue un résultat, sans prescrire les étapes de l’analyse |
| Un hôte doit exposer à son agent un moteur de recherche, une base documentaire ou des actions métier réutilisables | **MCP** | L’interface expose des outils, ressources ou prompts ; l’hôte conserve la coordination ([architecture MCP][mcp]) |
| Un service doit lire un statut ou calculer un prix selon un schéma stable | **API métier / RPC** | Un contrat typé suffit ; inutile d’ajouter une `Agent Card` et un cycle de tâche si le client n’en a pas besoin |
| Plusieurs rôles IA tournent dans le même produit, et une équipe contrôle l’ordre, les retries et les validations | **Orchestrateur local ou moteur de workflow** | Le problème principal est de piloter les étapes et leur reprise, pas de négocier une interface avec un agent indépendant |

Les deux protocoles peuvent cohabiter : l’assistant délègue la synthèse via **A2A** ; l’agent documentaire utilise **MCP** pour accéder à sa propre base. La différence concerne la responsabilité, pas la présence d’un flux réseau ou d’une interaction : MCP peut aussi demander une précision au client. Voir la [comparaison officielle][comparison]. Si une API asynchrone existe déjà, elle peut couvrir tout le besoin ; A2A devient intéressant quand le **même contrat** doit servir plusieurs intégrations indépendantes.

## Ce qu’il faut encore concevoir

- **Confiance et permissions.** Partir d’agents autorisés par configuration ou par catalogue, authentifier chaque requête selon le profil choisi et autoriser chaque action et accès aux données côté serveur. Les exigences annoncées dans la carte ne fournissent pas les identifiants. Une demande `auth-required` ne justifie jamais d’insérer un secret dans le texte d’un message. Utiliser TLS et limiter les données transmises ; traiter les messages et artefacts comme des entrées externes, pas comme des instructions privilégiées. Voir le [guide entreprise][security].
- **Fiabilité et contrôle.** L’orchestrateur garde le choix de l’agent, les dépendances, les budgets, les seuils de qualité et les validations humaines. Définir comment rapprocher une soumission de son résultat si la réponse initiale se perd ; ne pas relancer à l’aveugle une action à effet de bord. Journaliser les identifiants de tâche et de trace sans recopier les documents sensibles. Si les webhooks sont nécessaires, limiter les destinations et authentifier les notifications.
- **Interopérabilité métier.** Convenir du schéma des `Artifacts`, des codes métier, des critères d’acceptation et des limites de taille ou de latence. Deux agents peuvent accepter le même `Message` et interpréter la consigne différemment. Tester le contrat métier en plus du protocole et vérifier les capacités optionnelles dans les versions de SDK réellement déployées ([SDKs officiels][sdk]).

## Essai avant adoption

Choisir une seule tâche documentaire sans effet de bord, avec des données fictives. Brancher le même client sur deux serveurs A2A maintenus ou implémentés séparément ; définir un schéma commun de synthèse et commencer avec une carte configurée et `GetTask`, sans webhook ni découverte dynamique. Comparer à l’API HTTP asynchrone la plus simple qui couvre le même besoin.

Vérifier quatre cas : une synthèse attendue ; une précision qui reprend le même `taskId` ; une interruption du client *après* réception du `taskId`, suivie d’une relecture de l’état sans nouvelle soumission ; et un accès à la tâche refusé à un autre compte. Mesurer le code d’intégration à modifier pour changer de serveur, le délai de bout en bout et la part de livrables conformes au schéma et au contenu attendu. **Adopter si le second serveur se branche sans nouvelle logique de suivi et si les deux respectent les critères métier et d’exploitation.** Sinon, garder l’interface la plus simple ou corriger d’abord le contrat métier.

## Sources

Sources consultées le 14 décembre 2026.

- [Spécification A2A au tag v1.0.1][spec] : objets, opérations, liaisons et versionnement.
- [Agent Discovery][discovery], [Life of a Task][lifecycle] et [Streaming & Asynchronous Operations][async].
- [A2A and MCP][comparison] et [architecture MCP, révision 2026-07-28][mcp].
- [Enterprise Features][security], [SDKs officiels][sdk] et [annonce d’entrée dans l’Agentic AI Foundation][aaif].

[spec]: https://github.com/a2aproject/A2A/blob/v1.0.1/docs/specification.md
[discovery]: https://a2a-protocol.org/latest/topics/agent-discovery/
[lifecycle]: https://a2a-protocol.org/latest/topics/life-of-a-task/
[async]: https://a2a-protocol.org/latest/topics/streaming-and-async/
[comparison]: https://a2a-protocol.org/latest/topics/a2a-and-mcp/
[mcp]: https://modelcontextprotocol.io/specification/2026-07-28/architecture/index
[security]: https://a2a-protocol.org/latest/topics/enterprise-ready/
[sdk]: https://a2a-protocol.org/latest/sdk/
[aaif]: https://a2a-protocol.org/latest/blog/2026/08/27/a-new-chapter-for-a2a-joining-the-agentic-ai-foundation/

