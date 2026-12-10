---
sourceId: langgraph-cli
title: LangGraph CLI
description: "Développement et déploiement de workflows IA avec LangGraph : usages, reprise avec validation humaine et critères d’adoption."
created: 2026-11-20T11:04:05Z
updated: 2026-12-04T01:07:00Z
primaryTheme: ai-orchestration
secondaryThemes:
  - Déploiement
  - Validation humaine
sourceFingerprint: c4bc9b319fd5b508b7c9048c765d28ba82f5fda6890a47ff8e5b5ff0d78d8aed
---

**Le gain n’est pas de mieux faire répondre un modèle : c’est de faire tourner un workflow IA comme un service**, avec des exécutions suivies, des états sauvegardés et des décisions humaines qui peuvent arriver après la requête initiale.

## Ce que la CLI apporte

- **LangGraph** définit le workflow en Python ou TypeScript : état, étapes, transitions et appels éventuels à un modèle ou à des outils. Le graphe peut tourner directement dans un script ou un backend existant, sans CLI.
- **LangGraph CLI** lit `langgraph.json`, qui associe des identifiants aux graphes exportés et déclare l’environnement de l’application. Elle crée un projet, lance le serveur de développement ou construit l’image du serveur.
- **LangSmith Agent Server** expose le workflow par API : une exécution (`run`) peut être rattachée à un fil (`thread`) qui porte l’état du graphe entre les appels. Le serveur gère notamment la file de tâches, le streaming et les points de reprise (`checkpoints`). **Studio** est l’interface de test et de débogage qui se connecte au serveur.

| Commande | Usage | Limite |
|---|---|---|
| `langgraph new` | Créer un projet depuis un modèle. | Le modèle de départ ne fournit pas la logique métier. |
| `langgraph dev` | Tester l’API sans Docker, avec rechargement automatique sur le port `2024` par défaut. | Stockage local de développement, pas une validation de la persistance en production. |
| `langgraph up` | Tester l’image, la configuration et la persistance avec Docker, PostgreSQL et Redis. | Plus lourd ; ce n’est pas une procédure de déploiement en production. |
| `langgraph build` / `langgraph dockerfile` | Construire l’image de l’Agent Server ou générer son Dockerfile. | Construire l’image ne provisionne pas le serveur ni ses dépendances. |
| `langgraph deploy` | Déployer sur LangSmith. | À distinguer d’un déploiement autonome sur sa propre infrastructure. |

Le [guide local Python](https://docs.langchain.com/oss/python/langgraph/local-server) part de Python 3.11 ou supérieur et de `pip install -U "langgraph-cli[inmem]"`. Dans un projet configuré, `langgraph dev` démarre l’API et indique les adresses de sa documentation et de Studio. En TypeScript, la [commande équivalente](https://docs.langchain.com/langsmith/cli) est `npx @langchain/langgraph-cli dev`.

## Où l’utiliser en IA

Les cas ci-dessous sont des **hypothèses d’usage**, pas des intégrations réalisées. Un workflow à chemins prédéfinis peut faire appel à un modèle pour une étape précise sans lui déléguer tout le contrôle.

| Usage | Apport du graphe ou du serveur | Quand rester plus simple |
|---|---|---|
| **Assistant documentaire (RAG)** | Chercher des passages, produire une réponse citée ou s’abstenir si les sources sont insuffisantes. Le serveur est utile si une interface doit suivre les étapes en direct ou reprendre un échange avec le même état. | Pour une recherche suivie d’une seule réponse, une fonction dans le backend existant peut suffire. Le serveur n’améliore pas la qualité du corpus ni des citations. |
| **Support client supervisé** | Classer un ticket, rechercher la procédure applicable et proposer un brouillon. Une validation humaine peut reprendre le même dossier des heures plus tard, sans relancer la rédaction. | Si l’outil de support connaît déjà le statut du brouillon et gère sa validation, intégrer la génération dans cet outil évite une seconde gestion d’état. |
| **Analyse documentaire longue** | Extraire les données, appliquer des règles déterministes et soumettre les cas ambigus à une personne. La file de tâches et les points de reprise sont utiles quand le travail dépasse la durée d’une requête HTTP. | Si l’extraction est un job indépendant et rejouable, une file de tâches existante suffit souvent. |

### Exemple : validation d’un brouillon de support

```mermaid
flowchart TD
    ticket["Ticket reçu"] --> draft["Recherche de sources et rédaction"]
    draft --> review["Interruption et sauvegarde de l’état"]
    review --> decision{"Reprise du même fil après décision humaine"}
    decision -->|Approuvé| send["Envoi via le système de support"]
    decision -->|Refusé| close["Clôture sans envoi"]
```

L’interruption conserve le brouillon pour la revue ; c’est le code métier qui décide quoi faire de la réponse humaine.

À la reprise, LangGraph recommence le nœud qui contient `interrupt()` : ne pas mettre l’envoi dans ce nœud avant l’interruption. Le système de support doit vérifier les droits de la personne qui approuve, et l’envoi doit être idempotent : rejouer la même approbation ne doit pas produire deux messages. Un point de reprise n’est ni une autorisation métier ni une garantie d’exécution unique d’un effet externe. Voir [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts) et la [reprise via l’API serveur](https://docs.langchain.com/langsmith/add-human-in-the-loop).

## Critère d’adoption

Commencer par **un appel au modèle ou un graphe dans le backend existant**. Tester l’Agent Server si plusieurs interfaces doivent piloter le même workflow, si l’exécution doit survivre à la requête qui l’a lancée, ou si une personne doit pouvoir reprendre un dossier après une interruption sans que le backend sache déjà le faire.

**Premier essai recommandé :** un ticket fictif, un brouillon et une validation. Vérifier d’abord dans `dev` que la réponse humaine reprend le bon fil et qu’un refus n’envoie rien. Avec `up`, vérifier ensuite qu’un redémarrage du serveur pendant l’attente conserve le brouillon, puis qu’une décision soumise deux fois ne produit qu’un envoi dans le système de test. Comparer enfin le volume d’infrastructure et de code à la même solution dans le backend existant.

**Contrainte de déploiement :** le parcours local officiel demande une clé API LangSmith, distincte d’une éventuelle clé de fournisseur de modèle. Le guide de l’Agent Server autonome documente PostgreSQL, Redis, une clé de licence et un accès sortant pour la vérification de licence et le rapport d’usage hors mode isolé. Vérifier ces conditions, ainsi que l’authentification et la destination des traces, avant d’y envoyer des données réelles.

Revue documentaire : les capacités décrites proviennent des sources officielles ; les scénarios d’usage et les recommandations restent à valider. Aucun Agent Server n’a été exécuté pour cette étude.

## Sources

- [Référence de LangGraph CLI](https://docs.langchain.com/langsmith/cli)
- [Guide de démarrage local en Python](https://docs.langchain.com/oss/python/langgraph/local-server)
- [Comparatif `dev` / `up`](https://docs.langchain.com/langsmith/local-dev-testing)
- [Agent Server : ressources, persistance et file de tâches](https://docs.langchain.com/langsmith/agent-server)
- [Déploiement autonome](https://docs.langchain.com/langsmith/deploy-standalone-server)
- [Patrons de workflows et d’agents](https://docs.langchain.com/oss/python/langgraph/workflows-agents)
- [Persistance LangGraph](https://docs.langchain.com/oss/python/langgraph/persistence)
- [Interruptions](https://docs.langchain.com/oss/python/langgraph/interrupts)
- [Reprise après validation humaine via l’API](https://docs.langchain.com/langsmith/add-human-in-the-loop)

